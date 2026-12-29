alter table public.eventos
add column clave_acceso_hash bytea;

create unique index eventos_clave_acceso_hash_unica
on public.eventos (clave_acceso_hash)
where clave_acceso_hash is not null;

alter table public.eventos
add constraint eventos_clave_acceso_hash_longitud
check (clave_acceso_hash is null or pg_catalog.octet_length(clave_acceso_hash) = 32);

create function public.crear_evento_con_jornada(
  p_nombre text,
  p_tipo text,
  p_descripcion text,
  p_fecha_inicio date,
  p_fecha_fin date,
  p_ubicacion text,
  p_jornada_nombre text,
  p_inicia_en timestamptz,
  p_termina_en timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_evento_id uuid;
  v_jornada_id uuid;
  v_clave text;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para crear eventos';
  end if;

  if p_nombre is null or pg_catalog.btrim(p_nombre) = ''
    or p_tipo is null or pg_catalog.btrim(p_tipo) = ''
    or p_ubicacion is null or pg_catalog.btrim(p_ubicacion) = ''
    or p_jornada_nombre is null or pg_catalog.btrim(p_jornada_nombre) = ''
    or p_fecha_inicio is null
    or p_inicia_en is null
    or p_termina_en is null
    or p_termina_en <= p_inicia_en
    or (p_fecha_fin is not null and p_fecha_fin < p_fecha_inicio)
  then
    raise exception using errcode = '22023', message = 'Revisa los datos y el horario del evento';
  end if;

  v_clave := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.eventos (
    nombre,
    tipo,
    descripcion,
    fecha_inicio,
    fecha_fin,
    ubicacion,
    estado,
    creado_por,
    clave_acceso_hash
  )
  values (
    pg_catalog.btrim(p_nombre),
    pg_catalog.btrim(p_tipo),
    nullif(pg_catalog.btrim(p_descripcion), ''),
    p_fecha_inicio,
    p_fecha_fin,
    pg_catalog.btrim(p_ubicacion),
    'programado',
    auth.uid(),
    extensions.digest(pg_catalog.convert_to(v_clave, 'UTF8'), 'sha256')
  )
  returning id into v_evento_id;

  insert into public.jornadas (
    evento_id,
    nombre,
    inicia_en,
    termina_en
  )
  values (
    v_evento_id,
    pg_catalog.btrim(p_jornada_nombre),
    p_inicia_en,
    p_termina_en
  )
  returning id into v_jornada_id;

  return pg_catalog.jsonb_build_object(
    'evento_id', v_evento_id,
    'jornada_id', v_jornada_id,
    'clave_acceso', v_clave
  );
end;
$$;

create function public.listar_eventos_panel()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para consultar eventos';
  end if;

  return (
    select coalesce(
      pg_catalog.jsonb_agg(eventos.evento_json order by eventos.fecha_inicio, eventos.creado_en),
      '[]'::jsonb
    )
    from (
      select
        evento.fecha_inicio,
        evento.creado_en,
        pg_catalog.jsonb_build_object(
          'id', evento.id,
          'nombre', evento.nombre,
          'tipo', evento.tipo,
          'descripcion', evento.descripcion,
          'fecha_inicio', evento.fecha_inicio,
          'fecha_fin', evento.fecha_fin,
          'ubicacion', evento.ubicacion,
          'estado', evento.estado,
          'coordinador_nombre', coalesce(perfil.nombre_completo, 'Coordinador'),
          'jornadas', (
            select coalesce(
              pg_catalog.jsonb_agg(
                pg_catalog.jsonb_build_object(
                  'id', jornada.id,
                  'nombre', jornada.nombre,
                  'descripcion', jornada.descripcion,
                  'inicia_en', jornada.inicia_en,
                  'termina_en', jornada.termina_en,
                  'asignaciones', (
                    select coalesce(
                      pg_catalog.jsonb_agg(
                        pg_catalog.jsonb_build_object(
                          'id', asignacion.id,
                          'equipo_id', equipo.id,
                          'equipo_nombre', equipo.nombre,
                          'menu_id', menu.id,
                          'menu_nombre', menu.nombre
                        )
                        order by equipo.nombre
                      ),
                      '[]'::jsonb
                    )
                    from public.asignaciones_servicio as asignacion
                    join public.equipos as equipo
                      on equipo.id = asignacion.equipo_id
                    left join public.menus as menu
                      on menu.id = asignacion.menu_id
                    where asignacion.jornada_id = jornada.id
                  )
                )
                order by jornada.inicia_en
              ),
              '[]'::jsonb
            )
            from public.jornadas as jornada
            where jornada.evento_id = evento.id
          )
        ) as evento_json
      from public.eventos as evento
      left join public.perfiles as perfil
        on perfil.id = evento.creado_por
      where evento.estado in ('programado', 'activo')
    ) as eventos
  );
end;
$$;

create function public.asignar_menu_a_jornada(
  p_jornada_id uuid,
  p_equipo_id uuid,
  p_menu_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_asignacion_id uuid;
  v_estado_evento public.estado_evento;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para asignar menús';
  end if;

  select evento.estado
  into v_estado_evento
  from public.jornadas as jornada
  join public.eventos as evento
    on evento.id = jornada.evento_id
  where jornada.id = p_jornada_id;

  if not found or v_estado_evento not in ('programado', 'activo') then
    raise exception using errcode = '22023', message = 'La jornada no pertenece a un evento disponible';
  end if;

  if not exists (
    select 1
    from public.equipos as equipo
    where equipo.id = p_equipo_id
      and equipo.activo
  ) then
    raise exception using errcode = '22023', message = 'Selecciona un equipo activo';
  end if;

  if not exists (
    select 1
    from public.menus as menu
    where menu.id = p_menu_id
      and menu.activo
  ) then
    raise exception using errcode = '22023', message = 'Selecciona un menú activo';
  end if;

  insert into public.asignaciones_servicio (
    jornada_id,
    equipo_id,
    menu_id,
    creado_por
  )
  values (
    p_jornada_id,
    p_equipo_id,
    p_menu_id,
    auth.uid()
  )
  on conflict (jornada_id, equipo_id)
  do update set
    menu_id = excluded.menu_id,
    creado_por = excluded.creado_por
  returning id into v_asignacion_id;

  return v_asignacion_id;
end;
$$;

create function public.regenerar_clave_evento(p_evento_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clave text;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para cambiar la clave';
  end if;

  v_clave := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');

  update public.eventos
  set clave_acceso_hash = extensions.digest(
    pg_catalog.convert_to(v_clave, 'UTF8'),
    'sha256'
  )
  where id = p_evento_id
    and estado in ('programado', 'activo');

  if not found then
    raise exception using errcode = '22023', message = 'No se encontró un evento disponible';
  end if;

  return v_clave;
end;
$$;

create function public.obtener_menu_evento_por_clave(p_clave text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with evento_acceso as (
    select evento.*
    from public.eventos as evento
    where p_clave ~ '^[a-fA-F0-9]{64}$'
      and evento.clave_acceso_hash = extensions.digest(
        pg_catalog.convert_to(pg_catalog.lower(pg_catalog.btrim(p_clave)), 'UTF8'),
        'sha256'
      )
      and evento.estado in ('programado', 'activo')
  )
  select pg_catalog.jsonb_build_object(
    'evento', pg_catalog.jsonb_build_object(
      'id', evento.id,
      'nombre', evento.nombre,
      'tipo', evento.tipo,
      'descripcion', evento.descripcion,
      'fecha_inicio', evento.fecha_inicio,
      'fecha_fin', evento.fecha_fin,
      'ubicacion', evento.ubicacion,
      'estado', evento.estado
    ),
    'jornadas', (
      select coalesce(
        pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id', jornada.id,
            'nombre', jornada.nombre,
            'descripcion', jornada.descripcion,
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
                      'nombre', menu.nombre,
                      'descripcion', menu.descripcion,
                      'productos', (
                        select coalesce(
                          pg_catalog.jsonb_agg(
                            pg_catalog.jsonb_build_object(
                              'id', producto.id,
                              'nombre', producto.nombre,
                              'descripcion', producto.descripcion,
                              'tipo', producto.tipo,
                              'ruta_imagen', producto.ruta_imagen,
                              'precio', coalesce(producto_menu.precio, producto.precio),
                              'componentes_combo', (
                                select coalesce(
                                  pg_catalog.jsonb_agg(
                                    pg_catalog.jsonb_build_object(
                                      'producto_id', componente.id,
                                      'nombre', componente.nombre,
                                      'cantidad', componente_combo.cantidad
                                    )
                                    order by componente.nombre
                                  ),
                                  '[]'::jsonb
                                )
                                from public.componentes_combo as componente_combo
                                join public.productos as componente
                                  on componente.id = componente_combo.producto_id
                                where componente_combo.combo_id = producto.id
                                  and componente.activo
                              )
                            )
                            order by producto.nombre
                          ),
                          '[]'::jsonb
                        )
                        from public.productos_menu as producto_menu
                        join public.productos as producto
                          on producto.id = producto_menu.producto_id
                        where producto_menu.menu_id = menu.id
                          and producto_menu.activo
                          and producto.activo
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
              join public.menus as menu
                on menu.id = asignacion.menu_id
              where asignacion.jornada_id = jornada.id
                and menu.activo
            )
          )
          order by jornada.inicia_en
        ),
        '[]'::jsonb
      )
      from public.jornadas as jornada
      where jornada.evento_id = evento.id
    )
  )
  from evento_acceso as evento;
$$;

revoke all on function public.crear_evento_con_jornada(
  text, text, text, date, date, text, text, timestamptz, timestamptz
) from public, anon, authenticated;
revoke all on function public.listar_eventos_panel()
from public, anon, authenticated;
revoke all on function public.asignar_menu_a_jornada(uuid, uuid, uuid)
from public, anon, authenticated;
revoke all on function public.regenerar_clave_evento(uuid)
from public, anon, authenticated;
revoke all on function public.obtener_menu_evento_por_clave(text)
from public, anon, authenticated;

grant execute on function public.crear_evento_con_jornada(
  text, text, text, date, date, text, text, timestamptz, timestamptz
) to authenticated;
grant execute on function public.listar_eventos_panel()
to authenticated;
grant execute on function public.asignar_menu_a_jornada(uuid, uuid, uuid)
to authenticated;
grant execute on function public.regenerar_clave_evento(uuid)
to authenticated;
grant execute on function public.obtener_menu_evento_por_clave(text)
to anon, authenticated;
