create or replace function private.buscar_contexto_personal(
  p_correo text,
  p_clave text,
  p_rol public.rol_usuario
)
returns table (
  trabajador_id uuid,
  equipo_id uuid,
  evento_id uuid
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_correo is null
    or p_clave is null
    or p_rol is null
    or p_rol not in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
    or pg_catalog.btrim(p_correo) = ''
    or pg_catalog.upper(pg_catalog.btrim(p_clave)) !~ '^[A-Z]{2}[0-9]{2}$'
  then
    return;
  end if;

  return query
  select trabajador.id, equipo.id, evento.id
  from private.equipo_claves_acceso as clave
  join public.eventos as evento
    on evento.id = clave.evento_id
    and evento.estado in (
      'programado'::public.estado_evento,
      'activo'::public.estado_evento,
      'finalizado'::public.estado_evento
    )
  join public.equipos as equipo
    on equipo.id = clave.equipo_id
    and equipo.activo
  join public.integrantes_equipos as integrante
    on integrante.equipo_id = equipo.id
    and integrante.rol = p_rol
  join public.trabajadores as trabajador
    on trabajador.id = integrante.trabajador_id
    and trabajador.activo
  where pg_catalog.lower(pg_catalog.btrim(trabajador.correo))
      = pg_catalog.lower(pg_catalog.btrim(p_correo))
    and clave.clave = pg_catalog.upper(pg_catalog.btrim(p_clave))
    and exists (
      select 1
      from public.asignaciones_servicio as asignacion
      join public.jornadas as jornada
        on jornada.id = asignacion.jornada_id
      where asignacion.equipo_id = equipo.id
        and jornada.evento_id = evento.id
        and (
          jornada.termina_en > pg_catalog.now()
          or exists (
            select 1
            from public.ordenes as orden
            where orden.asignacion_id = asignacion.id
              and orden.enviado_en <= jornada.termina_en
              and orden.estado <> 'cancelada'::public.estado_orden
          )
        )
    )
  order by
    (evento.estado = 'activo'::public.estado_evento) desc,
    evento.fecha_inicio,
    evento.id
  limit 1;
end;
$$;

create or replace function public.iniciar_sesion_equipo(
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
  v_asignacion_id uuid;
  v_menu_id uuid;
  v_trabajador jsonb;
  v_equipo jsonb;
  v_evento jsonb;
  v_jornadas jsonb;
  v_productos jsonb;
  v_acepta_ordenes boolean;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'Correo o clave incorrectos, o no tienes una asignación vigente como mesero.'
    );
  end if;

  select pg_catalog.jsonb_build_object(
      'id', trabajador.id,
      'nombre_completo', trabajador.nombre_completo,
      'correo', trabajador.correo,
      'rol', 'mesero'
    )
  into v_trabajador
  from public.trabajadores as trabajador
  where trabajador.id = v_trabajador_id;

  select pg_catalog.jsonb_build_object(
      'id', equipo.id,
      'nombre', equipo.nombre
    )
  into v_equipo
  from public.equipos as equipo
  where equipo.id = v_equipo_id;

  select pg_catalog.jsonb_build_object(
      'id', evento.id,
      'nombre', evento.nombre,
      'tipo', evento.tipo,
      'ubicacion', evento.ubicacion,
      'estado', evento.estado
    )
  into v_evento
  from public.eventos as evento
  where evento.id = v_evento_id;

  select asignacion.id, asignacion.menu_id
  into v_asignacion_id, v_menu_id
  from public.asignaciones_servicio as asignacion
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and (
      jornada.termina_en > pg_catalog.now()
      or exists (
        select 1
        from public.ordenes as orden
        where orden.asignacion_id = asignacion.id
          and orden.enviado_en <= jornada.termina_en
          and orden.estado <> 'cancelada'::public.estado_orden
      )
    )
  order by
    (jornada.inicia_en <= pg_catalog.now() and jornada.termina_en > pg_catalog.now()) desc,
    (jornada.termina_en > pg_catalog.now()) desc,
    jornada.inicia_en
  limit 1;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'asignacion_id', asignacion.id,
        'jornada_id', jornada.id,
        'jornada_nombre', jornada.nombre,
        'inicia_en', jornada.inicia_en,
        'termina_en', jornada.termina_en,
        'menu_id', asignacion.menu_id,
        'menu_nombre', menu.nombre,
        'tipo_preparacion', asignacion.tipo_preparacion
      )
      order by
        (jornada.inicia_en <= pg_catalog.now() and jornada.termina_en > pg_catalog.now()) desc,
        (jornada.termina_en > pg_catalog.now()) desc,
        jornada.inicia_en
    ),
    '[]'::jsonb
  )
  into v_jornadas
  from public.asignaciones_servicio as asignacion
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  left join public.menus as menu
    on menu.id = asignacion.menu_id
  where asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and (
      jornada.termina_en > pg_catalog.now()
      or exists (
        select 1
        from public.ordenes as orden
        where orden.asignacion_id = asignacion.id
          and orden.enviado_en <= jornada.termina_en
          and orden.estado <> 'cancelada'::public.estado_orden
      )
    );

  select exists (
    select 1
    from public.asignaciones_servicio as asignacion
    join public.jornadas as jornada
      on jornada.id = asignacion.jornada_id
    where asignacion.equipo_id = v_equipo_id
      and jornada.evento_id = v_evento_id
      and jornada.termina_en > pg_catalog.now()
  )
  into v_acepta_ordenes;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', producto.id,
        'nombre', producto.nombre,
        'descripcion', producto.descripcion,
        'tipo', producto.tipo::text,
        'precio', coalesce(producto.precio, 0),
        'ruta_imagen', producto.ruta_imagen,
        'cantidad_asignada', asignacion_producto.cantidad,
        'tipo_preparacion', asignacion_producto.tipo_preparacion
      )
      order by producto.nombre
    ),
    '[]'::jsonb
  )
  into v_productos
  from public.productos_asignacion as asignacion_producto
  join public.productos as producto
    on producto.id = asignacion_producto.producto_id
    and producto.activo
  where asignacion_producto.asignacion_id = v_asignacion_id;

  if pg_catalog.jsonb_array_length(v_productos) = 0 and v_menu_id is not null then
    select coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', producto.id,
          'nombre', producto.nombre,
          'descripcion', producto.descripcion,
          'tipo', producto.tipo::text,
          'precio', coalesce(producto_menu.precio, producto.precio, 0),
          'ruta_imagen', producto.ruta_imagen,
          'cantidad_asignada', null,
          'tipo_preparacion', null
        )
        order by producto.nombre
      ),
      '[]'::jsonb
    )
    into v_productos
    from public.productos_menu as producto_menu
    join public.productos as producto
      on producto.id = producto_menu.producto_id
      and producto.activo
    where producto_menu.menu_id = v_menu_id
      and producto_menu.activo;
  end if;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'trabajador', v_trabajador,
    'equipo', v_equipo,
    'evento', v_evento,
    'jornadas', v_jornadas,
    'productos', v_productos,
    'acepta_ordenes', v_acepta_ordenes
  );
end;
$$;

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
    and orden.enviado_en <= jornada.termina_en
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
    and orden.enviado_en <= jornada.termina_en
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

create or replace function public.actualizar_estado_platillo_cocina(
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
    and orden.enviado_en <= jornada.termina_en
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
      and (
        jornada.termina_en > pg_catalog.now()
        or exists (
          select 1
          from public.ordenes as orden
          where orden.asignacion_id = asignacion.id
            and orden.enviado_en <= jornada.termina_en
            and orden.estado <> 'cancelada'::public.estado_orden
        )
      )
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
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and orden.enviado_en <= jornada.termina_en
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

create or replace function public.marcar_platillo_entregado(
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
    and orden.enviado_en <= jornada.termina_en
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

create or replace function public.listar_cuentas_mesero(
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
      and (
        jornada.termina_en > pg_catalog.now()
        or exists (
          select 1
          from public.ordenes as orden
          where orden.asignacion_id = asignacion.id
            and orden.enviado_en <= jornada.termina_en
            and orden.estado <> 'cancelada'::public.estado_orden
        )
      )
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
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and orden.enviado_en <= jornada.termina_en
    and orden.mesero_id = v_trabajador_id
    and orden.estado <> 'cancelada'::public.estado_orden;

  return pg_catalog.jsonb_build_object('ok', true, 'cuentas', v_cuentas);
end;
$$;

create or replace function public.cobrar_cuenta_mesero(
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
    and orden.enviado_en <= jornada.termina_en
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

create or replace function public.cancelar_evento_programado(p_evento_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para cancelar eventos';
  end if;

  update public.eventos as evento
  set estado = 'cancelado'
  where evento.id = p_evento_id
    and evento.estado = 'programado'
    and exists (
      select 1
      from public.jornadas as jornada
      where jornada.evento_id = evento.id
        and jornada.inicia_en > pg_catalog.now()
    )
    and not exists (
      select 1
      from public.jornadas as jornada
      where jornada.evento_id = evento.id
        and jornada.inicia_en <= pg_catalog.now()
    )
    and not exists (
      select 1
      from public.jornadas as jornada
      join public.asignaciones_servicio as asignacion
        on asignacion.jornada_id = jornada.id
      join public.ordenes as orden
        on orden.asignacion_id = asignacion.id
      where jornada.evento_id = evento.id
    );

  if not found then
    raise exception using
      errcode = '22023',
      message = 'Solo se pueden cancelar eventos próximos sin órdenes y antes de su inicio';
  end if;

  return true;
end;
$$;
