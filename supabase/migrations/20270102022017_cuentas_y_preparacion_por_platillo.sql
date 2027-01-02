alter table public.ordenes
  add column tipo_orden text not null default 'individual'
  check (tipo_orden in ('individual', 'conjunta'));

alter table public.ordenes
  add column cuentas_separadas boolean not null default false;

alter table public.detalles_orden
  add column estado_preparacion text not null default 'pendiente'
  check (estado_preparacion in (
    'pendiente',
    'en_preparacion',
    'lista_para_entregar',
    'entregada',
    'cancelada'
  ));

create table public.cuentas_cobro (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references public.ordenes (id) on delete restrict,
  pagador text not null check (
    length(trim(pagador)) between 1 and 200
  ),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'pagada', 'por_verificar', 'cancelada')),
  metodo_pago text check (
    metodo_pago is null
    or metodo_pago in ('efectivo', 'tarjeta', 'transferencia', 'otro')
  ),
  cobrado_en timestamptz,
  cobrado_por uuid references public.trabajadores (id) on delete restrict,
  creado_en timestamptz not null default now(),
  constraint cuentas_cobro_pago_completo check (
    (estado = 'pagada'
      and metodo_pago is not null
      and cobrado_en is not null
      and cobrado_por is not null)
    or (estado <> 'pagada'
      and metodo_pago is null
      and cobrado_en is null
      and cobrado_por is null)
  )
);

create unique index cuentas_cobro_orden_pagador_idx
  on public.cuentas_cobro (orden_id, lower(pagador));

alter table public.detalles_orden
  add column cuenta_cobro_id uuid
  references public.cuentas_cobro (id) on delete restrict;

insert into public.cuentas_cobro (orden_id, pagador, estado)
select
  orden.id,
  orden.ubicacion_entrega,
  case
    when orden.estado = 'cancelada'::public.estado_orden then 'cancelada'
    else 'por_verificar'
  end
from public.ordenes as orden;

update public.detalles_orden as detalle
set cuenta_cobro_id = cuenta.id
from public.cuentas_cobro as cuenta
where cuenta.orden_id = detalle.orden_id;

alter table public.detalles_orden
  alter column cuenta_cobro_id set not null;

create index detalles_orden_cuenta_cobro_idx
  on public.detalles_orden (cuenta_cobro_id);

update public.detalles_orden as detalle
set estado_preparacion = case orden.estado
  when 'en_preparacion'::public.estado_orden then 'en_preparacion'
  when 'lista_para_entregar'::public.estado_orden then 'lista_para_entregar'
  when 'entregada'::public.estado_orden then 'entregada'
  when 'cancelada'::public.estado_orden then 'cancelada'
  else 'pendiente'
end
from public.ordenes as orden
where orden.id = detalle.orden_id;

do $$
declare
  v_detalle record;
  v_numero integer;
  v_nuevo_detalle_id uuid;
  v_modificacion record;
begin
  for v_detalle in
    select *
    from public.detalles_orden
    where cantidad > 1
  loop
    update public.detalles_orden
    set cantidad = 1
    where id = v_detalle.id;

    for v_numero in 2..v_detalle.cantidad
    loop
      insert into public.detalles_orden (
        orden_id,
        producto_id,
        nombre_producto,
        descripcion_producto,
        precio_unitario,
        cantidad,
        creado_en,
        estado_preparacion,
        cuenta_cobro_id
      )
      values (
        v_detalle.orden_id,
        v_detalle.producto_id,
        v_detalle.nombre_producto,
        v_detalle.descripcion_producto,
        v_detalle.precio_unitario,
        1,
        v_detalle.creado_en,
        v_detalle.estado_preparacion,
        v_detalle.cuenta_cobro_id
      )
      returning id into v_nuevo_detalle_id;

      for v_modificacion in
        select tipo, modificacion_id, descripcion, creado_en
        from public.modificaciones_solicitadas
        where detalle_orden_id = v_detalle.id
      loop
        insert into public.modificaciones_solicitadas (
          detalle_orden_id,
          tipo,
          modificacion_id,
          descripcion,
          creado_en
        )
        values (
          v_nuevo_detalle_id,
          v_modificacion.tipo,
          v_modificacion.modificacion_id,
          v_modificacion.descripcion,
          v_modificacion.creado_en
        );
      end loop;
    end loop;
  end loop;
end;
$$;

alter table public.cuentas_cobro enable row level security;
revoke all on table public.cuentas_cobro from public, anon, authenticated;

create or replace function public.listar_ordenes_cocina(
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_ordenes jsonb;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'cocina'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La sesión de cocina expiró. Inicia sesión de nuevo.'
    );
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', orden.id,
        'nombre', orden.ubicacion_entrega,
        'mesa', null,
        'mesero', mesero.nombre_completo,
        'estado', orden.estado::text,
        'personalizacion_general', orden.notas,
        'creado_en', orden.creado_en,
        'platillos', coalesce((
          select pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'id', detalle.id,
              'nombre', detalle.nombre_producto,
              'cantidad', detalle.cantidad,
              'descripcion', detalle.descripcion_producto,
              'imagen', producto.ruta_imagen,
              'estado_preparacion', detalle.estado_preparacion,
              'personalizaciones', coalesce((
                select pg_catalog.jsonb_agg(
                  modificacion.descripcion order by modificacion.creado_en
                )
                from public.modificaciones_solicitadas as modificacion
                where modificacion.detalle_orden_id = detalle.id
              ), '[]'::jsonb)
            )
            order by detalle.creado_en, detalle.id
          )
          from public.detalles_orden as detalle
          left join public.productos as producto
            on producto.id = detalle.producto_id
          where detalle.orden_id = orden.id
        ), '[]'::jsonb)
      )
      order by orden.creado_en
    ),
    '[]'::jsonb
  )
  into v_ordenes
  from public.ordenes as orden
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  join public.trabajadores as mesero
    on mesero.id = orden.mesero_id
  where asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now()
    and orden.estado in (
      'pendiente'::public.estado_orden,
      'recibida_por_cocina'::public.estado_orden,
      'en_preparacion'::public.estado_orden
    );

  return pg_catalog.jsonb_build_object('ok', true, 'ordenes', v_ordenes);
end;
$$;

create or replace function public.actualizar_estado_orden_cocina(
  p_orden_id uuid,
  p_correo text,
  p_clave text,
  p_estado public.estado_orden
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'cocina'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null
    or p_orden_id is null
    or p_estado is distinct from 'recibida_por_cocina'::public.estado_orden
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'Inicia y marca cada platillo por separado desde su detalle.'
    );
  end if;

  perform 1
  from public.ordenes as orden
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where orden.id = p_orden_id
    and orden.estado = 'pendiente'::public.estado_orden
    and asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now()
  for update of orden;

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden ya cambió de estado o no pertenece a tu equipo.'
    );
  end if;

  perform pg_catalog.set_config(
    'jireh.orden_rpc_transition',
    p_orden_id::text || ':recibida_por_cocina',
    true
  );

  update public.ordenes
  set estado = 'recibida_por_cocina'::public.estado_orden
  where id = p_orden_id
    and estado = 'pendiente'::public.estado_orden;

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden ya fue recibida por otra persona.'
    );
  end if;

  return pg_catalog.jsonb_build_object('ok', true, 'orden_id', p_orden_id);
end;
$$;

create function public.actualizar_estado_platillo_cocina(
  p_orden_id uuid,
  p_detalle_orden_id uuid,
  p_correo text,
  p_clave text,
  p_estado text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_estado_orden public.estado_orden;
  v_estado_actual text;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'cocina'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null
    or p_orden_id is null
    or p_detalle_orden_id is null
    or p_estado is null
    or p_estado not in ('en_preparacion', 'lista_para_entregar')
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No se pudo validar la sesión, el platillo o el estado.'
    );
  end if;

  select orden.estado
  into v_estado_orden
  from public.ordenes as orden
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where orden.id = p_orden_id
    and asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now()
    and orden.estado in (
      'recibida_por_cocina'::public.estado_orden,
      'en_preparacion'::public.estado_orden
    )
  for update of orden;

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden ya cambió de estado o no pertenece a tu equipo.'
    );
  end if;

  select detalle.estado_preparacion
  into v_estado_actual
  from public.detalles_orden as detalle
  where detalle.id = p_detalle_orden_id
    and detalle.orden_id = p_orden_id
  for update;

  if not found
    or (p_estado = 'en_preparacion' and v_estado_actual <> 'pendiente')
    or (p_estado = 'lista_para_entregar' and v_estado_actual <> 'en_preparacion')
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'El platillo ya cambió de estado o no pertenece a esta orden.'
    );
  end if;

  update public.detalles_orden
  set estado_preparacion = p_estado
  where id = p_detalle_orden_id;

  if p_estado = 'en_preparacion'
    and v_estado_orden = 'recibida_por_cocina'::public.estado_orden
  then
    perform pg_catalog.set_config(
      'jireh.orden_rpc_transition',
      p_orden_id::text || ':en_preparacion',
      true
    );
    update public.ordenes
    set estado = 'en_preparacion'::public.estado_orden
    where id = p_orden_id
      and estado = 'recibida_por_cocina'::public.estado_orden;
  elsif p_estado = 'lista_para_entregar'
    and not exists (
      select 1
      from public.detalles_orden as detalle
      where detalle.orden_id = p_orden_id
        and detalle.estado_preparacion not in (
          'lista_para_entregar',
          'entregada'
        )
    )
  then
    perform pg_catalog.set_config(
      'jireh.orden_rpc_transition',
      p_orden_id::text || ':lista_para_entregar',
      true
    );
    update public.ordenes
    set estado = 'lista_para_entregar'::public.estado_orden
    where id = p_orden_id
      and estado = 'en_preparacion'::public.estado_orden;
  end if;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'orden_id', p_orden_id,
    'detalle_orden_id', p_detalle_orden_id,
    'estado', p_estado
  );
end;
$$;

create or replace function public.listar_entregas_listas(
  p_asignacion_id uuid,
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_entregas jsonb;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null or not exists (
    select 1
    from public.asignaciones_servicio as asignacion
    join public.jornadas as jornada
      on jornada.id = asignacion.jornada_id
    where asignacion.id = p_asignacion_id
      and asignacion.equipo_id = v_equipo_id
      and jornada.evento_id = v_evento_id
      and jornada.termina_en > pg_catalog.now()
  ) then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No se pudo validar la sesión o la asignación.'
    );
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', orden.id,
        'ubicacion_entrega', orden.ubicacion_entrega,
        'notas', orden.notas,
        'estado', orden.estado::text,
        'creado_en', orden.creado_en,
        'items', (
          select coalesce(
            pg_catalog.jsonb_agg(
              pg_catalog.jsonb_build_object(
                'id', detalle.id,
                'nombre', detalle.nombre_producto,
                'cantidad', detalle.cantidad,
                'personalizaciones', coalesce((
                  select pg_catalog.jsonb_agg(
                    modificacion.descripcion order by modificacion.creado_en
                  )
                  from public.modificaciones_solicitadas as modificacion
                  where modificacion.detalle_orden_id = detalle.id
                ), '[]'::jsonb)
              )
              order by detalle.creado_en, detalle.id
            ),
            '[]'::jsonb
          )
          from public.detalles_orden as detalle
          where detalle.orden_id = orden.id
            and detalle.estado_preparacion = 'lista_para_entregar'
        )
      )
      order by orden.actualizado_en
    ),
    '[]'::jsonb
  )
  into v_entregas
  from public.ordenes as orden
  where orden.asignacion_id = p_asignacion_id
    and orden.mesero_id = v_trabajador_id
    and orden.estado <> 'cancelada'::public.estado_orden
    and exists (
      select 1
      from public.detalles_orden as detalle
      where detalle.orden_id = orden.id
        and detalle.estado_preparacion = 'lista_para_entregar'
    );

  return pg_catalog.jsonb_build_object('ok', true, 'entregas', v_entregas);
end;
$$;

create function public.marcar_platillo_entregado(
  p_orden_id uuid,
  p_detalle_orden_id uuid,
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_estado_orden public.estado_orden;
  v_estado_platillo text;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null
    or p_orden_id is null
    or p_detalle_orden_id is null
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No se pudo validar la sesión o el platillo.'
    );
  end if;

  select orden.estado
  into v_estado_orden
  from public.ordenes as orden
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where orden.id = p_orden_id
    and orden.mesero_id = v_trabajador_id
    and asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now()
    and orden.estado <> 'cancelada'::public.estado_orden
  for update of orden;

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden no pertenece a tu equipo o ya fue finalizada.'
    );
  end if;

  select detalle.estado_preparacion
  into v_estado_platillo
  from public.detalles_orden as detalle
  where detalle.id = p_detalle_orden_id
    and detalle.orden_id = p_orden_id
  for update;

  if not found or v_estado_platillo <> 'lista_para_entregar' then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'El platillo ya fue entregado o todavía no está listo.'
    );
  end if;

  update public.detalles_orden
  set estado_preparacion = 'entregada'
  where id = p_detalle_orden_id;

  if v_estado_orden = 'lista_para_entregar'::public.estado_orden
    and not exists (
      select 1
      from public.detalles_orden as detalle
      where detalle.orden_id = p_orden_id
        and detalle.estado_preparacion <> 'entregada'
    )
  then
    perform pg_catalog.set_config(
      'jireh.orden_rpc_transition',
      p_orden_id::text || ':entregada',
      true
    );
    update public.ordenes
    set estado = 'entregada'::public.estado_orden
    where id = p_orden_id
      and estado = 'lista_para_entregar'::public.estado_orden;
  end if;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'orden_id', p_orden_id,
    'detalle_orden_id', p_detalle_orden_id,
    'estado_orden', case
      when not exists (
        select 1
        from public.detalles_orden as detalle
        where detalle.orden_id = p_orden_id
          and detalle.estado_preparacion <> 'entregada'
      ) then 'entregada'
      else v_estado_orden::text
    end
  );
end;
$$;

create or replace function public.marcar_orden_entregada(
  p_orden_id uuid,
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return pg_catalog.jsonb_build_object(
    'ok', false,
    'mensaje', 'Marca cada platillo como entregado por separado.'
  );
end;
$$;

create function public.crear_orden_mesero_con_cuentas(
  p_asignacion_id uuid,
  p_tipo_orden text,
  p_cuentas_separadas boolean,
  p_ubicacion_entrega text,
  p_notas text,
  p_items jsonb,
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_orden_id uuid;
  v_asignacion record;
  v_item jsonb;
  v_detalle_id uuid;
  v_cuenta_id uuid;
  v_producto public.productos%rowtype;
  v_personalizacion text;
  v_pagador text;
  v_precio numeric;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null
    or p_asignacion_id is null
    or p_tipo_orden is null
    or p_tipo_orden not in ('individual', 'conjunta')
    or p_cuentas_separadas is null
    or (p_cuentas_separadas and p_tipo_orden <> 'conjunta')
    or p_ubicacion_entrega is null
    or pg_catalog.btrim(p_ubicacion_entrega) = ''
    or pg_catalog.char_length(p_ubicacion_entrega) > 200
    or coalesce(pg_catalog.jsonb_typeof(p_items), 'null') <> 'array'
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La sesión, el tipo, el destino o los artículos no son válidos.'
    );
  end if;

  if pg_catalog.jsonb_array_length(p_items) = 0
    or pg_catalog.jsonb_array_length(p_items) > 50
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden debe incluir de 1 a 50 artículos.'
    );
  end if;

  select asignacion.id, asignacion.menu_id
  into v_asignacion
  from public.asignaciones_servicio as asignacion
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where asignacion.id = p_asignacion_id
    and asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now();

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La asignación ya no está disponible para tu equipo.'
    );
  end if;

  if p_notas is not null and pg_catalog.char_length(p_notas) > 1000 then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'Las notas generales son demasiado largas.'
    );
  end if;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
  loop
    if pg_catalog.jsonb_typeof(v_item) <> 'object'
      or v_item->>'producto_id' is null
      or coalesce(v_item->>'cantidad', '') <> '1'
      or (
        p_cuentas_separadas
        and (
          nullif(pg_catalog.btrim(v_item->>'pagador'), '') is null
          or pg_catalog.char_length(v_item->>'pagador') > 200
        )
      )
      or (
        v_item->>'personalizacion' is not null
        and pg_catalog.char_length(v_item->>'personalizacion') > 500
      )
    then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'mensaje', 'Hay un artículo, pagador o personalización no válida.'
      );
    end if;

    select producto.*
    into v_producto
    from public.productos as producto
    where producto.id = (v_item->>'producto_id')::uuid
      and producto.activo
      and (
        exists (
          select 1
          from public.productos_asignacion as producto_asignado
          where producto_asignado.asignacion_id = v_asignacion.id
            and producto_asignado.producto_id = producto.id
        )
        or exists (
          select 1
          from public.productos_menu as producto_menu
          where producto_menu.menu_id = v_asignacion.menu_id
            and producto_menu.producto_id = producto.id
            and producto_menu.activo
        )
      );

    if not found then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'mensaje', 'La orden contiene un producto que no pertenece al menú asignado.'
      );
    end if;
  end loop;

  insert into public.ordenes (
    asignacion_id,
    mesero_id,
    ubicacion_entrega,
    tipo_orden,
    cuentas_separadas,
    estado,
    notas,
    enviado_en
  )
  values (
    v_asignacion.id,
    v_trabajador_id,
    pg_catalog.btrim(p_ubicacion_entrega),
    p_tipo_orden,
    p_cuentas_separadas,
    'pendiente'::public.estado_orden,
    nullif(pg_catalog.btrim(p_notas), ''),
    pg_catalog.now()
  )
  returning id into v_orden_id;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
  loop
    select producto.*
    into v_producto
    from public.productos as producto
    where producto.id = (v_item->>'producto_id')::uuid;

    select case
      when exists (
        select 1
        from public.productos_asignacion as producto_asignado
        where producto_asignado.asignacion_id = v_asignacion.id
          and producto_asignado.producto_id = v_producto.id
      ) then coalesce(v_producto.precio, 0)
      else coalesce((
        select producto_menu.precio
        from public.productos_menu as producto_menu
        where producto_menu.menu_id = v_asignacion.menu_id
          and producto_menu.producto_id = v_producto.id
          and producto_menu.activo
      ), v_producto.precio, 0)
    end
    into v_precio;

    v_pagador := case
      when p_tipo_orden = 'individual' or not p_cuentas_separadas
        then pg_catalog.btrim(p_ubicacion_entrega)
      else pg_catalog.btrim(v_item->>'pagador')
    end;

    select cuenta.id
    into v_cuenta_id
    from public.cuentas_cobro as cuenta
    where cuenta.orden_id = v_orden_id
      and pg_catalog.lower(cuenta.pagador) = pg_catalog.lower(v_pagador);

    if not found then
      insert into public.cuentas_cobro (orden_id, pagador)
      values (v_orden_id, v_pagador)
      returning id into v_cuenta_id;
    end if;

    insert into public.detalles_orden (
      orden_id,
      producto_id,
      nombre_producto,
      descripcion_producto,
      precio_unitario,
      cantidad,
      cuenta_cobro_id,
      estado_preparacion
    )
    values (
      v_orden_id,
      v_producto.id,
      v_producto.nombre,
      v_producto.descripcion,
      v_precio,
      1,
      v_cuenta_id,
      'pendiente'
    )
    returning id into v_detalle_id;

    v_personalizacion := nullif(
      pg_catalog.btrim(v_item->>'personalizacion'),
      ''
    );
    if v_personalizacion is not null then
      insert into public.modificaciones_solicitadas (
        detalle_orden_id,
        tipo,
        descripcion
      )
      values (
        v_detalle_id,
        'preferencia'::public.tipo_modificacion,
        v_personalizacion
      );
    end if;
  end loop;

  return pg_catalog.jsonb_build_object('ok', true, 'orden_id', v_orden_id);
end;
$$;

create function public.listar_cuentas_mesero(
  p_asignacion_id uuid,
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_cuentas jsonb;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null or not exists (
    select 1
    from public.asignaciones_servicio as asignacion
    join public.jornadas as jornada
      on jornada.id = asignacion.jornada_id
    where asignacion.id = p_asignacion_id
      and asignacion.equipo_id = v_equipo_id
      and jornada.evento_id = v_evento_id
      and jornada.termina_en > pg_catalog.now()
  ) then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No se pudo validar la sesión o la asignación.'
    );
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', cuenta.id,
        'pagador', cuenta.pagador,
        'estado', cuenta.estado,
        'metodo_pago', cuenta.metodo_pago,
        'cobrado_en', cuenta.cobrado_en,
        'tipo_orden', orden.tipo_orden,
        'cuentas_separadas', orden.cuentas_separadas,
        'orden_id', orden.id,
        'ubicacion_entrega', orden.ubicacion_entrega,
        'notas', orden.notas,
        'creado_en', orden.creado_en,
        'total', coalesce((
          select pg_catalog.sum(detalle.precio_unitario * detalle.cantidad)
          from public.detalles_orden as detalle
          where detalle.cuenta_cobro_id = cuenta.id
        ), 0),
        'items', coalesce((
          select pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'nombre', detalle.nombre_producto,
              'cantidad', detalle.cantidad,
              'precio_unitario', detalle.precio_unitario,
              'personalizaciones', coalesce((
                select pg_catalog.jsonb_agg(
                  modificacion.descripcion order by modificacion.creado_en
                )
                from public.modificaciones_solicitadas as modificacion
                where modificacion.detalle_orden_id = detalle.id
              ), '[]'::jsonb)
            )
            order by detalle.creado_en, detalle.id
          )
          from public.detalles_orden as detalle
          where detalle.cuenta_cobro_id = cuenta.id
        ), '[]'::jsonb)
      )
      order by orden.creado_en desc, cuenta.pagador
    ),
    '[]'::jsonb
  )
  into v_cuentas
  from public.cuentas_cobro as cuenta
  join public.ordenes as orden
    on orden.id = cuenta.orden_id
  where orden.asignacion_id = p_asignacion_id
    and orden.mesero_id = v_trabajador_id
    and orden.estado <> 'cancelada'::public.estado_orden;

  return pg_catalog.jsonb_build_object('ok', true, 'cuentas', v_cuentas);
end;
$$;

create function public.cobrar_cuenta_mesero(
  p_cuenta_id uuid,
  p_metodo_pago text,
  p_correo text,
  p_clave text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_equipo_id uuid;
  v_evento_id uuid;
  v_estado_cuenta text;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null
    or p_cuenta_id is null
    or p_metodo_pago is null
    or p_metodo_pago not in ('efectivo', 'tarjeta', 'transferencia', 'otro')
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La sesión, la cuenta o el método de pago no son válidos.'
    );
  end if;

  select cuenta.estado
  into v_estado_cuenta
  from public.cuentas_cobro as cuenta
  join public.ordenes as orden
    on orden.id = cuenta.orden_id
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where cuenta.id = p_cuenta_id
    and orden.mesero_id = v_trabajador_id
    and asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now()
    and orden.estado <> 'cancelada'::public.estado_orden
  for update of cuenta;

  if not found or v_estado_cuenta <> 'pendiente' then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La cuenta ya fue cobrada o no pertenece a tu equipo.'
    );
  end if;

  update public.cuentas_cobro
  set estado = 'pagada',
      metodo_pago = p_metodo_pago,
      cobrado_en = pg_catalog.now(),
      cobrado_por = v_trabajador_id
  where id = p_cuenta_id
    and estado = 'pendiente';

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La cuenta ya fue cobrada por otra persona.'
    );
  end if;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'cuenta_id', p_cuenta_id,
    'metodo_pago', p_metodo_pago,
    'cobrado_en', pg_catalog.now()
  );
end;
$$;

create function public.listar_registros_cobros_coordinador()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_registros jsonb;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No tienes permiso para consultar los registros de cobro.'
    );
  end if;

  with cuentas_registro as (
    select
      cuenta.id,
      cuenta.pagador,
      cuenta.estado,
      cuenta.metodo_pago,
      cuenta.cobrado_en,
      orden.id as orden_id,
      orden.tipo_orden,
      orden.cuentas_separadas,
      orden.ubicacion_entrega,
      orden.creado_en,
      evento.nombre as evento,
      mesero.nombre_completo as mesero,
      coalesce(
        pg_catalog.sum(detalle.precio_unitario * detalle.cantidad),
        0
      ) as total
    from public.cuentas_cobro as cuenta
    join public.ordenes as orden
      on orden.id = cuenta.orden_id
    join public.asignaciones_servicio as asignacion
      on asignacion.id = orden.asignacion_id
    join public.jornadas as jornada
      on jornada.id = asignacion.jornada_id
    join public.eventos as evento
      on evento.id = jornada.evento_id
    join public.trabajadores as mesero
      on mesero.id = orden.mesero_id
    left join public.detalles_orden as detalle
      on detalle.cuenta_cobro_id = cuenta.id
    where orden.estado <> 'cancelada'::public.estado_orden
      and cuenta.estado <> 'cancelada'
    group by
      cuenta.id,
      orden.id,
      evento.id,
      mesero.id
  )
  select pg_catalog.jsonb_build_object(
    'ok', true,
    'total_vendido', coalesce(pg_catalog.sum(total), 0),
    'total_cobrado', coalesce(
      pg_catalog.sum(total) filter (where estado = 'pagada'),
      0
    ),
    'total_pendiente', coalesce(
      pg_catalog.sum(total) filter (where estado = 'pendiente'),
      0
    ),
    'total_por_verificar', coalesce(
      pg_catalog.sum(total) filter (where estado = 'por_verificar'),
      0
    ),
    'registros', coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', id,
          'orden_id', orden_id,
          'pagador', pagador,
          'estado', estado,
          'metodo_pago', metodo_pago,
          'cobrado_en', cobrado_en,
          'tipo_orden', tipo_orden,
          'cuentas_separadas', cuentas_separadas,
          'ubicacion_entrega', ubicacion_entrega,
          'creado_en', creado_en,
          'evento', evento,
          'mesero', mesero,
          'total', total,
          'items', (
            select coalesce(
              pg_catalog.jsonb_agg(
                pg_catalog.jsonb_build_object(
                  'nombre', detalle.nombre_producto,
                  'cantidad', detalle.cantidad,
                  'precio_unitario', detalle.precio_unitario,
                  'personalizaciones', coalesce((
                    select pg_catalog.jsonb_agg(
                      modificacion.descripcion order by modificacion.creado_en
                    )
                    from public.modificaciones_solicitadas as modificacion
                    where modificacion.detalle_orden_id = detalle.id
                  ), '[]'::jsonb)
                )
                order by detalle.creado_en, detalle.id
              ),
              '[]'::jsonb
            )
            from public.detalles_orden as detalle
            where detalle.cuenta_cobro_id = cuentas_registro.id
          )
        )
        order by cobrado_en desc nulls last, creado_en desc
      ),
      '[]'::jsonb
    )
  )
  into v_registros
  from cuentas_registro;

  return v_registros;
end;
$$;

create or replace function public.validar_cambio_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_transicion_rpc text;
  v_puede_finalizar_preparacion boolean;
  v_puede_marcar_entregada boolean;
begin
  if new.tiempo_estimado_minutos is distinct from old.tiempo_estimado_minutos
    and not private.usuario_tiene_rol(
      array['cocina', 'administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception 'Solo cocina o coordinación puede cambiar el tiempo estimado';
  end if;

  if new.estado is distinct from old.estado then
    if old.estado in ('entregada', 'cancelada') then
      raise exception 'No se puede cambiar una orden finalizada';
    end if;

    v_puede_finalizar_preparacion := not exists (
      select 1
      from public.detalles_orden as detalle
      where detalle.orden_id = new.id
        and detalle.estado_preparacion not in (
          'lista_para_entregar',
          'entregada'
        )
    );
    v_puede_marcar_entregada := not exists (
      select 1
      from public.detalles_orden as detalle
      where detalle.orden_id = new.id
        and detalle.estado_preparacion <> 'entregada'
    );

    v_transicion_rpc := pg_catalog.current_setting(
      'jireh.orden_rpc_transition',
      true
    );
    if v_transicion_rpc is not null then
      if v_transicion_rpc <> (new.id::text || ':' || new.estado::text)
        or not (
          (old.estado = 'pendiente' and new.estado = 'recibida_por_cocina')
          or (old.estado = 'recibida_por_cocina' and new.estado = 'en_preparacion')
          or (
            old.estado = 'en_preparacion'
            and new.estado = 'lista_para_entregar'
            and v_puede_finalizar_preparacion
          )
          or (
            old.estado = 'lista_para_entregar'
            and new.estado = 'entregada'
            and v_puede_marcar_entregada
          )
        )
      then
        raise exception 'Transición de estado no permitida para la sesión del equipo';
      end if;
    elsif private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    ) then
      null;
    elsif private.usuario_tiene_rol(array['cocina']::public.rol_usuario[]) then
      if not (
        old.estado = 'pendiente'
        and new.estado = 'recibida_por_cocina'
      ) then
        raise exception 'La cocina debe actualizar cada platillo por separado';
      end if;
    elsif private.usuario_tiene_rol(array['mesero']::public.rol_usuario[]) then
      if not (
        old.estado = 'lista_para_entregar'
        and new.estado = 'entregada'
        and v_puede_marcar_entregada
      ) then
        raise exception 'El mesero debe marcar cada platillo como entregado';
      end if;
    else
      raise exception 'No tienes permiso para cambiar el estado de esta orden';
    end if;

    if new.estado = 'entregada' then
      new.entregado_en = pg_catalog.now();
    elsif new.estado = 'cancelada' then
      new.cancelado_en = pg_catalog.now();
    end if;
  end if;

  return new;
end;
$$;

revoke all on table public.cuentas_cobro from public, anon, authenticated;
revoke all on function public.crear_orden_mesero(
  uuid, text, text, jsonb, text, text
) from public, anon, authenticated;
grant execute on function public.crear_orden_mesero_con_cuentas(
  uuid, text, boolean, text, text, jsonb, text, text
) to anon, authenticated;
grant execute on function public.actualizar_estado_platillo_cocina(
  uuid, uuid, text, text, text
) to anon, authenticated;
grant execute on function public.marcar_platillo_entregado(
  uuid, uuid, text, text
) to anon, authenticated;
grant execute on function public.listar_cuentas_mesero(
  uuid, text, text
) to anon, authenticated;
grant execute on function public.cobrar_cuenta_mesero(
  uuid, text, text, text
) to anon, authenticated;
grant execute on function public.listar_registros_cobros_coordinador()
  to authenticated;

revoke all on function public.crear_orden_mesero_con_cuentas(
  uuid, text, boolean, text, text, jsonb, text, text
) from public;
revoke all on function public.actualizar_estado_platillo_cocina(
  uuid, uuid, text, text, text
) from public;
revoke all on function public.marcar_platillo_entregado(
  uuid, uuid, text, text
) from public;
revoke all on function public.listar_cuentas_mesero(
  uuid, text, text
) from public;
revoke all on function public.cobrar_cuenta_mesero(
  uuid, text, text, text
) from public;
revoke all on function public.listar_registros_cobros_coordinador()
  from public, anon;
