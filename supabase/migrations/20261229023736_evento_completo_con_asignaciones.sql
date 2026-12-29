alter table public.eventos
add column duracion_horas integer
  check (duracion_horas is null or duracion_horas between 1 and 168),
add column tiene_varias_jornadas boolean not null default false,
add column invitados_aproximados integer
  check (invitados_aproximados is null or invitados_aproximados between 0 and 1000000);

create function public.crear_evento_completo(
  p_nombre text,
  p_tipo text,
  p_descripcion text,
  p_ubicacion text,
  p_duracion_horas integer,
  p_invitados_aproximados integer,
  p_tiene_varias_jornadas boolean,
  p_jornadas jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jornada jsonb;
  v_equipo jsonb;
  v_producto jsonb;
  v_nombre_jornada text;
  v_fecha date;
  v_fecha_fin date;
  v_fecha_minima date;
  v_fecha_maxima date;
  v_inicia_en timestamptz;
  v_termina_en timestamptz;
  v_equipo_id uuid;
  v_producto_id uuid;
  v_cantidad integer;
  v_evento_id uuid;
  v_jornada_id uuid;
  v_asignacion_id uuid;
  v_jornada_ids uuid[] := array[]::uuid[];
  v_clave text;
  v_estado public.estado_evento;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para crear eventos';
  end if;

  if p_nombre is null
    or pg_catalog.btrim(p_nombre) = ''
    or p_tipo is null
    or pg_catalog.btrim(p_tipo) = ''
    or p_ubicacion is null
    or pg_catalog.btrim(p_ubicacion) = ''
    or p_tiene_varias_jornadas is null
    or (p_duracion_horas is not null and p_duracion_horas not between 1 and 168)
    or (p_duracion_horas is null and not p_tiene_varias_jornadas)
    or (p_invitados_aproximados is not null and p_invitados_aproximados not between 0 and 1000000)
    or coalesce(pg_catalog.jsonb_typeof(p_jornadas), 'null') <> 'array'
  then
    raise exception using errcode = '22023', message = 'Revisa los datos generales del evento';
  end if;

  if pg_catalog.jsonb_array_length(p_jornadas) = 0
    or (
      pg_catalog.jsonb_array_length(p_jornadas) > 1
      and not p_tiene_varias_jornadas
    )
  then
    raise exception using errcode = '22023', message = 'Agrega jornadas y marca la opción de varias jornadas';
  end if;

  for v_jornada in
    select value
    from pg_catalog.jsonb_array_elements(p_jornadas)
  loop
    if pg_catalog.jsonb_typeof(v_jornada) <> 'object'
      or coalesce(pg_catalog.jsonb_typeof(v_jornada->'equipos'), 'null') <> 'array'
      or coalesce(pg_catalog.jsonb_typeof(v_jornada->'productos'), 'null') <> 'array'
    then
      raise exception using errcode = '22023', message = 'Hay una jornada con datos no válidos';
    end if;

    v_nombre_jornada := nullif(pg_catalog.btrim(v_jornada->>'nombre'), '');
    v_fecha := (v_jornada->>'fecha_inicio')::date;
    v_fecha_fin := (v_jornada->>'fecha_fin')::date;
    v_inicia_en := (v_jornada->>'inicia_en')::timestamptz;
    v_termina_en := (v_jornada->>'termina_en')::timestamptz;

    if v_nombre_jornada is null
      or v_fecha is null
      or v_fecha_fin is null
      or v_fecha_fin < v_fecha
      or v_inicia_en is null
      or v_termina_en is null
      or v_termina_en <= v_inicia_en
    then
      raise exception using errcode = '22023', message = 'Revisa el nombre, fecha y horario de cada jornada';
    end if;

    v_fecha_minima := case
      when v_fecha_minima is null then v_fecha
      else least(v_fecha_minima, v_fecha)
    end;
    v_fecha_maxima := case
      when v_fecha_maxima is null then v_fecha_fin
      else greatest(v_fecha_maxima, v_fecha_fin)
    end;

    if (
      select pg_catalog.count(*)
      from pg_catalog.jsonb_array_elements(v_jornada->'equipos')
    ) <> (
      select pg_catalog.count(distinct value #>> '{}')
      from pg_catalog.jsonb_array_elements(v_jornada->'equipos')
    ) then
      raise exception using errcode = '22023', message = 'No repitas equipos en una misma jornada';
    end if;

    if (
      select pg_catalog.count(*)
      from pg_catalog.jsonb_array_elements(v_jornada->'productos')
    ) <> (
      select pg_catalog.count(distinct value->>'producto_id')
      from pg_catalog.jsonb_array_elements(v_jornada->'productos')
    ) then
      raise exception using errcode = '22023', message = 'No repitas productos en una misma jornada';
    end if;

    if pg_catalog.jsonb_array_length(v_jornada->'productos') > 0
      and pg_catalog.jsonb_array_length(v_jornada->'equipos') = 0
    then
      raise exception using errcode = '22023', message = 'Asigna un equipo a las jornadas que tengan productos';
    end if;

    for v_equipo in
      select value
      from pg_catalog.jsonb_array_elements(v_jornada->'equipos')
    loop
      if pg_catalog.jsonb_typeof(v_equipo) <> 'string' then
        raise exception using errcode = '22023', message = 'La lista de equipos no es válida';
      end if;

      v_equipo_id := (v_equipo #>> '{}')::uuid;
      if not exists (
        select 1
        from public.equipos as equipo
        where equipo.id = v_equipo_id
          and equipo.activo
      ) then
        raise exception using errcode = '22023', message = 'Selecciona equipos activos';
      end if;
    end loop;

    for v_producto in
      select value
      from pg_catalog.jsonb_array_elements(v_jornada->'productos')
    loop
      if pg_catalog.jsonb_typeof(v_producto) <> 'object'
        or v_producto->>'producto_id' is null
        or v_producto->>'cantidad' is null
        or pg_catalog.jsonb_typeof(v_producto->'cantidad') <> 'number'
        or (v_producto->>'cantidad') !~ '^(0|[1-9][0-9]*)$'
      then
        raise exception using errcode = '22023', message = 'La lista de productos no es válida';
      end if;

      v_producto_id := (v_producto->>'producto_id')::uuid;
      v_cantidad := (v_producto->>'cantidad')::integer;
      if v_cantidad not between 0 and 2147483647
        or not exists (
          select 1
          from public.productos as producto
          where producto.id = v_producto_id
            and producto.activo
        )
      then
        raise exception using errcode = '22023', message = 'Selecciona productos activos y cantidades válidas';
      end if;
    end loop;
  end loop;

  if (
    select pg_catalog.count(*)
    from pg_catalog.jsonb_array_elements(p_jornadas)
  ) <> (
    select pg_catalog.count(distinct pg_catalog.lower(pg_catalog.btrim(value->>'nombre')))
    from pg_catalog.jsonb_array_elements(p_jornadas)
  ) then
    raise exception using errcode = '22023', message = 'Cada jornada debe tener un nombre diferente';
  end if;

  if not exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_jornadas) as jornada(value)
    where (jornada.value->>'termina_en')::timestamptz > pg_catalog.now()
  ) then
    raise exception using errcode = '22023', message = 'Agrega al menos una jornada que no haya terminado';
  end if;

  select case
    when pg_catalog.bool_and((jornada.value->>'termina_en')::timestamptz <= pg_catalog.now())
      then 'finalizado'::public.estado_evento
    when pg_catalog.bool_or(
      (jornada.value->>'inicia_en')::timestamptz <= pg_catalog.now()
      and (jornada.value->>'termina_en')::timestamptz > pg_catalog.now()
    )
      then 'activo'::public.estado_evento
    else 'programado'::public.estado_evento
  end
  into v_estado
  from pg_catalog.jsonb_array_elements(p_jornadas) as jornada(value);

  v_clave := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.eventos (
    nombre,
    tipo,
    descripcion,
    fecha_inicio,
    fecha_fin,
    ubicacion,
    estado,
    duracion_horas,
    tiene_varias_jornadas,
    invitados_aproximados,
    creado_por,
    clave_acceso_hash
  )
  values (
    pg_catalog.btrim(p_nombre),
    pg_catalog.btrim(p_tipo),
    nullif(pg_catalog.btrim(p_descripcion), ''),
    v_fecha_minima,
    v_fecha_maxima,
    pg_catalog.btrim(p_ubicacion),
    v_estado,
    p_duracion_horas,
    p_tiene_varias_jornadas,
    p_invitados_aproximados,
    auth.uid(),
    extensions.digest(pg_catalog.convert_to(v_clave, 'UTF8'), 'sha256')
  )
  returning id into v_evento_id;

  for v_jornada in
    select value
    from pg_catalog.jsonb_array_elements(p_jornadas)
  loop
    insert into public.jornadas (evento_id, nombre, inicia_en, termina_en)
    values (
      v_evento_id,
      pg_catalog.btrim(v_jornada->>'nombre'),
      (v_jornada->>'inicia_en')::timestamptz,
      (v_jornada->>'termina_en')::timestamptz
    )
    returning id into v_jornada_id;
    v_jornada_ids := pg_catalog.array_append(v_jornada_ids, v_jornada_id);

    for v_equipo in
      select value
      from pg_catalog.jsonb_array_elements(v_jornada->'equipos')
    loop
      v_equipo_id := (v_equipo #>> '{}')::uuid;
      insert into public.asignaciones_servicio (jornada_id, equipo_id, menu_id, creado_por)
      values (v_jornada_id, v_equipo_id, null, auth.uid())
      returning id into v_asignacion_id;

      for v_producto in
        select value
        from pg_catalog.jsonb_array_elements(v_jornada->'productos')
      loop
        insert into public.productos_asignacion (asignacion_id, producto_id, cantidad)
        values (
          v_asignacion_id,
          (v_producto->>'producto_id')::uuid,
          (v_producto->>'cantidad')::integer
        );
      end loop;
    end loop;
  end loop;

  insert into private.evento_claves_acceso (evento_id, clave)
  values (v_evento_id, v_clave);

  return pg_catalog.jsonb_build_object(
    'evento_id', v_evento_id,
    'jornada_ids', pg_catalog.to_jsonb(v_jornada_ids),
    'clave_acceso', v_clave
  );
end;
$$;

create or replace function public.consultar_evento_personal(p_clave text, p_correo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_correo text;
  v_trabajador_id uuid;
  v_evento_id uuid;
begin
  v_correo := pg_catalog.lower(pg_catalog.btrim(p_correo));
  if p_clave is null
    or p_clave !~ '^[a-f0-9]{64}$'
    or v_correo is null
    or v_correo !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  then
    return null;
  end if;

  select trabajador.id
  into v_trabajador_id
  from public.trabajadores as trabajador
  where pg_catalog.lower(pg_catalog.btrim(trabajador.correo)) = v_correo
    and trabajador.activo
    and exists (
      select 1
      from public.trabajadores_roles as rol
      where rol.trabajador_id = trabajador.id
    )
  limit 1;

  if v_trabajador_id is null then
    return null;
  end if;

  select evento.id
  into v_evento_id
  from public.eventos as evento
  where evento.clave_acceso_hash = extensions.digest(
      pg_catalog.convert_to(p_clave, 'UTF8'),
      'sha256'
    )
    and evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
    and exists (
      select 1
      from public.jornadas as jornada
      join public.asignaciones_servicio as asignacion
        on asignacion.jornada_id = jornada.id
      join public.integrantes_equipos as integrante
        on integrante.equipo_id = asignacion.equipo_id
      join public.equipos as equipo
        on equipo.id = asignacion.equipo_id
        and equipo.activo
      where jornada.evento_id = evento.id
        and jornada.termina_en > pg_catalog.now()
        and integrante.trabajador_id = v_trabajador_id
    );

  if v_evento_id is null then
    return null;
  end if;

  return (
    select pg_catalog.jsonb_build_object(
      'evento', pg_catalog.jsonb_build_object(
        'id', evento.id,
        'nombre', evento.nombre,
        'tipo', evento.tipo,
        'descripcion', evento.descripcion,
        'ubicacion', evento.ubicacion,
        'fecha_inicio', evento.fecha_inicio,
        'fecha_fin', evento.fecha_fin,
        'estado', evento.estado
      ),
      'trabajador', pg_catalog.jsonb_build_object(
        'id', trabajador.id,
        'nombre_completo', trabajador.nombre_completo,
        'correo', trabajador.correo,
        'roles', (
          select coalesce(
            pg_catalog.jsonb_agg(rol.rol::text order by rol.rol::text),
            '[]'::jsonb
          )
          from public.trabajadores_roles as rol
          where rol.trabajador_id = trabajador.id
        )
      ),
      'jornadas', (
        select coalesce(
          pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'id', jornada.id,
              'nombre', jornada.nombre,
              'inicia_en', jornada.inicia_en,
              'termina_en', jornada.termina_en,
              'asignaciones', (
                select coalesce(
                  pg_catalog.jsonb_agg(
                    pg_catalog.jsonb_build_object(
                      'id', asignacion.id,
                      'equipo_id', equipo.id,
                      'equipo_nombre', equipo.nombre,
                      'menu', pg_catalog.jsonb_build_object(
                        'id', menu.id,
                        'nombre', coalesce(menu.nombre, 'Productos asignados'),
                        'productos', (
                          select coalesce(
                            pg_catalog.jsonb_agg(
                              pg_catalog.jsonb_build_object(
                                'id', producto.id,
                                'nombre', producto.nombre,
                                'descripcion', producto.descripcion,
                                'tipo', producto.tipo::text,
                                'ruta_imagen', producto.ruta_imagen,
                                'precio', producto.precio,
                                'cantidad', producto_asignacion.cantidad,
                                'ingredientes', (
                                  select coalesce(
                                    pg_catalog.jsonb_agg(ingrediente.nombre order by ingrediente.nombre),
                                    '[]'::jsonb
                                  )
                                  from public.producto_ingredientes as producto_ingrediente
                                  join public.ingredientes as ingrediente
                                    on ingrediente.id = producto_ingrediente.ingrediente_id
                                    and ingrediente.activo
                                  where producto_ingrediente.producto_id = producto.id
                                ),
                                'componentes', (
                                  select coalesce(
                                    pg_catalog.jsonb_agg(
                                      pg_catalog.jsonb_build_object(
                                        'id', componente.id,
                                        'nombre', componente.nombre,
                                        'cantidad', combo.cantidad,
                                        'ruta_imagen', componente.ruta_imagen
                                      )
                                      order by componente.nombre
                                    ),
                                    '[]'::jsonb
                                  )
                                  from public.componentes_combo as combo
                                  join public.productos as componente
                                    on componente.id = combo.producto_id
                                    and componente.activo
                                  where combo.combo_id = producto.id
                                )
                              )
                              order by producto.nombre
                            ),
                            '[]'::jsonb
                          )
                          from public.productos_asignacion as producto_asignacion
                          join public.productos as producto
                            on producto.id = producto_asignacion.producto_id
                            and producto.activo
                          where producto_asignacion.asignacion_id = asignacion.id
                        )
                      )
                    )
                    order by equipo.nombre
                  ),
                  '[]'::jsonb
                )
                from public.asignaciones_servicio as asignacion
                join public.equipos as equipo
                  on equipo.id = asignacion.equipo_id
                join public.integrantes_equipos as integrante
                  on integrante.equipo_id = equipo.id
                left join public.menus as menu
                  on menu.id = asignacion.menu_id
                  and menu.activo
                where asignacion.jornada_id = jornada.id
                  and integrante.trabajador_id = trabajador.id
                  and equipo.activo
              )
            )
            order by jornada.inicia_en
          ),
          '[]'::jsonb
        )
        from public.jornadas as jornada
        where jornada.evento_id = evento.id
          and jornada.termina_en > pg_catalog.now()
          and exists (
            select 1
            from public.asignaciones_servicio as asignacion
            join public.integrantes_equipos as integrante
              on integrante.equipo_id = asignacion.equipo_id
            join public.equipos as equipo
              on equipo.id = asignacion.equipo_id
              and equipo.activo
            where asignacion.jornada_id = jornada.id
              and integrante.trabajador_id = trabajador.id
          )
      )
    )
    from public.eventos as evento
    join public.trabajadores as trabajador on trabajador.id = v_trabajador_id
    where evento.id = v_evento_id
  );
end;
$$;

revoke all on function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) from public, anon, authenticated;
grant execute on function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) to authenticated;
