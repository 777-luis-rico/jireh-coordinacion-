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
      'activo'::public.estado_evento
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
        and jornada.termina_en > pg_catalog.now()
    )
  order by
    (evento.estado = 'activo'::public.estado_evento) desc,
    evento.fecha_inicio,
    evento.id
  limit 1;
end;
$$;

revoke all on function private.buscar_contexto_personal(text, text, public.rol_usuario)
  from public, anon, authenticated;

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
    and jornada.termina_en > pg_catalog.now()
  order by
    (jornada.inicia_en <= pg_catalog.now()) desc,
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
      order by jornada.inicia_en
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
    and jornada.termina_en > pg_catalog.now();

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
    'productos', v_productos
  );
end;
$$;

create or replace function public.iniciar_sesion_cocina(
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
  v_trabajador jsonb;
  v_equipo jsonb;
  v_evento jsonb;
  v_jornadas jsonb;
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
      'mensaje', 'Correo o clave incorrectos, o no tienes una asignación vigente en cocina.'
    );
  end if;

  select pg_catalog.jsonb_build_object(
      'id', trabajador.id,
      'nombre_completo', trabajador.nombre_completo,
      'correo', trabajador.correo,
      'rol', 'cocina'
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

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'asignacion_id', asignacion.id,
        'jornada_id', jornada.id,
        'jornada_nombre', jornada.nombre,
        'inicia_en', jornada.inicia_en,
        'termina_en', jornada.termina_en
      )
      order by jornada.inicia_en
    ),
    '[]'::jsonb
  )
  into v_jornadas
  from public.asignaciones_servicio as asignacion
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now();

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'trabajador', v_trabajador,
    'equipo', v_equipo,
    'evento', v_evento,
    'jornadas', v_jornadas
  );
end;
$$;

create function public.listar_ordenes_cocina(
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
              'personalizaciones', coalesce((
                select pg_catalog.jsonb_agg(modificacion.descripcion order by modificacion.creado_en)
                from public.modificaciones_solicitadas as modificacion
                where modificacion.detalle_orden_id = detalle.id
              ), '[]'::jsonb)
            )
            order by detalle.creado_en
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

create function public.actualizar_estado_orden_cocina(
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
  v_estado_anterior public.estado_orden;
begin
  select contexto.trabajador_id, contexto.equipo_id, contexto.evento_id
  into v_trabajador_id, v_equipo_id, v_evento_id
  from private.buscar_contexto_personal(
    p_correo,
    p_clave,
    'cocina'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null or p_orden_id is null then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No se pudo validar la sesión o la orden.'
    );
  end if;

  v_estado_anterior := case p_estado
    when 'recibida_por_cocina'::public.estado_orden
      then 'pendiente'::public.estado_orden
    when 'en_preparacion'::public.estado_orden
      then 'recibida_por_cocina'::public.estado_orden
    when 'lista_para_entregar'::public.estado_orden
      then 'en_preparacion'::public.estado_orden
    else null
  end;

  if v_estado_anterior is null then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La transición de estado no está permitida.'
    );
  end if;

  perform 1
  from public.ordenes as orden
  join public.asignaciones_servicio as asignacion
    on asignacion.id = orden.asignacion_id
  join public.jornadas as jornada
    on jornada.id = asignacion.jornada_id
  where orden.id = p_orden_id
    and orden.estado = v_estado_anterior
    and asignacion.equipo_id = v_equipo_id
    and jornada.evento_id = v_evento_id
    and jornada.termina_en > pg_catalog.now();

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden ya cambió de estado o no pertenece a tu equipo.'
    );
  end if;

  perform pg_catalog.set_config(
    'jireh.orden_rpc_transition',
    p_orden_id::text || ':' || p_estado::text,
    true
  );

  update public.ordenes
  set estado = p_estado
  where id = p_orden_id
    and estado = v_estado_anterior;

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden ya fue actualizada por otro usuario.'
    );
  end if;

  return pg_catalog.jsonb_build_object('ok', true, 'orden_id', p_orden_id);
end;
$$;

create or replace function public.crear_orden_mesero(
  p_asignacion_id uuid,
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
  v_producto public.productos%rowtype;
  v_cantidad integer;
  v_precio numeric;
  v_personalizacion text;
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
    or p_ubicacion_entrega is null
    or pg_catalog.btrim(p_ubicacion_entrega) = ''
    or pg_catalog.char_length(p_ubicacion_entrega) > 200
    or coalesce(pg_catalog.jsonb_typeof(p_items), 'null') <> 'array'
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La sesión, el destino o los artículos de la orden no son válidos.'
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
      or coalesce(v_item->>'cantidad', '') !~ '^[1-9][0-9]{0,2}$'
    then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'mensaje', 'Hay un artículo o cantidad no válida en la orden.'
      );
    end if;

    v_cantidad := (v_item->>'cantidad')::integer;
    if v_item->>'personalizacion' is not null
      and pg_catalog.char_length(v_item->>'personalizacion') > 500
    then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'mensaje', 'Una personalización supera el límite permitido.'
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
    estado,
    notas,
    enviado_en
  )
  values (
    v_asignacion.id,
    v_trabajador_id,
    pg_catalog.btrim(p_ubicacion_entrega),
    'pendiente'::public.estado_orden,
    nullif(pg_catalog.btrim(p_notas), ''),
    pg_catalog.now()
  )
  returning id into v_orden_id;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
  loop
    v_cantidad := (v_item->>'cantidad')::integer;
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

    insert into public.detalles_orden (
      orden_id,
      producto_id,
      nombre_producto,
      descripcion_producto,
      precio_unitario,
      cantidad
    )
    values (
      v_orden_id,
      v_producto.id,
      v_producto.nombre,
      v_producto.descripcion,
      v_precio,
      v_cantidad
    )
    returning id into v_detalle_id;

    v_personalizacion := nullif(pg_catalog.btrim(v_item->>'personalizacion'), '');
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
        'items', coalesce((
          select pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'nombre', detalle.nombre_producto,
              'cantidad', detalle.cantidad,
              'personalizaciones', coalesce((
                select pg_catalog.jsonb_agg(modificacion.descripcion order by modificacion.creado_en)
                from public.modificaciones_solicitadas as modificacion
                where modificacion.detalle_orden_id = detalle.id
              ), '[]'::jsonb)
            )
            order by detalle.creado_en
          )
          from public.detalles_orden as detalle
          where detalle.orden_id = orden.id
        ), '[]'::jsonb)
      )
      order by orden.actualizado_en
    ),
    '[]'::jsonb
  )
  into v_entregas
  from public.ordenes as orden
  where orden.asignacion_id = p_asignacion_id
    and orden.estado = 'lista_para_entregar'::public.estado_orden;

  return pg_catalog.jsonb_build_object('ok', true, 'entregas', v_entregas);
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
    'mesero'::public.rol_usuario
  ) as contexto;

  if v_trabajador_id is null or p_orden_id is null or not exists (
    select 1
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
      and orden.estado = 'lista_para_entregar'::public.estado_orden
  ) then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden no está lista o no pertenece a tu equipo.'
    );
  end if;

  perform pg_catalog.set_config(
    'jireh.orden_rpc_transition',
    p_orden_id::text || ':entregada',
    true
  );

  update public.ordenes
  set estado = 'entregada'::public.estado_orden
  where id = p_orden_id
    and mesero_id = v_trabajador_id
    and estado = 'lista_para_entregar'::public.estado_orden;

  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'La orden ya fue entregada por otro usuario.'
    );
  end if;

  return pg_catalog.jsonb_build_object('ok', true, 'orden_id', p_orden_id);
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

    v_transicion_rpc := pg_catalog.current_setting(
      'jireh.orden_rpc_transition',
      true
    );
    if v_transicion_rpc is not null then
      if v_transicion_rpc <> (new.id::text || ':' || new.estado::text)
        or not (
          (old.estado = 'pendiente' and new.estado = 'recibida_por_cocina')
          or (old.estado = 'recibida_por_cocina' and new.estado = 'en_preparacion')
          or (old.estado = 'en_preparacion' and new.estado = 'lista_para_entregar')
          or (old.estado = 'lista_para_entregar' and new.estado = 'entregada')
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
        (old.estado = 'pendiente' and new.estado = 'recibida_por_cocina')
        or (old.estado = 'recibida_por_cocina' and new.estado = 'en_preparacion')
        or (old.estado = 'en_preparacion' and new.estado = 'lista_para_entregar')
      ) then
        raise exception 'Transición de estado no permitida para cocina';
      end if;
    elsif private.usuario_tiene_rol(array['mesero']::public.rol_usuario[]) then
      if not (
        (old.estado = 'lista_para_entregar' and new.estado = 'entregada')
        or (
          old.estado = 'pendiente'
          and new.estado = 'cancelada'
          and exists (
            select 1
            from public.trabajadores as trabajador
            where trabajador.id = old.mesero_id
              and trabajador.perfil_id = (select auth.uid())
              and trabajador.activo
          )
        )
      ) then
        raise exception 'Transición de estado no permitida para mesero';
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

revoke all on function public.consultar_evento_personal(text, text)
  from public, anon;
grant execute on function public.consultar_evento_personal(text, text)
  to authenticated;

revoke all on function public.crear_orden_mesero(uuid, uuid, text, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.listar_entregas_listas(uuid)
  from public, anon, authenticated;
revoke all on function public.marcar_orden_entregada(uuid)
  from public, anon, authenticated;

revoke all on function public.iniciar_sesion_equipo(text, text)
  from public, anon, authenticated;
grant execute on function public.iniciar_sesion_equipo(text, text)
  to anon, authenticated;
revoke all on function public.iniciar_sesion_cocina(text, text)
  from public, anon, authenticated;
grant execute on function public.iniciar_sesion_cocina(text, text)
  to anon, authenticated;
revoke all on function public.listar_ordenes_cocina(text, text)
  from public, anon, authenticated;
grant execute on function public.listar_ordenes_cocina(text, text)
  to anon, authenticated;
revoke all on function public.actualizar_estado_orden_cocina(
  uuid, text, text, public.estado_orden
) from public, anon, authenticated;
grant execute on function public.actualizar_estado_orden_cocina(
  uuid, text, text, public.estado_orden
) to anon, authenticated;
revoke all on function public.crear_orden_mesero(
  uuid, text, text, jsonb, text, text
) from public, anon, authenticated;
grant execute on function public.crear_orden_mesero(
  uuid, text, text, jsonb, text, text
) to anon, authenticated;
revoke all on function public.listar_entregas_listas(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.listar_entregas_listas(uuid, text, text)
  to anon, authenticated;
revoke all on function public.marcar_orden_entregada(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.marcar_orden_entregada(uuid, text, text)
  to anon, authenticated;
