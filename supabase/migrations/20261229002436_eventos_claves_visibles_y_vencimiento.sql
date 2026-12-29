create table private.evento_claves_acceso (
  evento_id uuid primary key references public.eventos (id) on delete cascade,
  clave text not null unique
    check (clave ~ '^[a-f0-9]{64}$'),
  creado_en timestamptz not null default pg_catalog.now()
);

alter table private.evento_claves_acceso enable row level security;
revoke all on table private.evento_claves_acceso from public, anon, authenticated;

update public.eventos as evento
set estado = 'finalizado'
where evento.estado in ('programado', 'activo')
  and (
    (
      exists (
        select 1
        from public.jornadas as jornada
        where jornada.evento_id = evento.id
      )
      and not exists (
        select 1
        from public.jornadas as jornada
        where jornada.evento_id = evento.id
          and jornada.termina_en > pg_catalog.now()
      )
    )
    or (
      not exists (
        select 1
        from public.jornadas as jornada
        where jornada.evento_id = evento.id
      )
      and coalesce(evento.fecha_fin, evento.fecha_inicio) < current_date
    )
  );

do $$
declare
  v_evento_id uuid;
  v_clave text;
begin
  for v_evento_id in
    select evento.id
    from public.eventos as evento
    where evento.estado in ('programado', 'activo')
  loop
    v_clave := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');

    insert into private.evento_claves_acceso (evento_id, clave)
    values (v_evento_id, v_clave);

    update public.eventos
    set clave_acceso_hash = extensions.digest(
      pg_catalog.convert_to(v_clave, 'UTF8'),
      'sha256'
    )
    where id = v_evento_id;
  end loop;
end;
$$;

create or replace function public.crear_evento_con_jornada(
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
  v_estado public.estado_evento;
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
  v_estado := case
    when p_termina_en <= pg_catalog.now() then 'finalizado'::public.estado_evento
    when p_inicia_en <= pg_catalog.now() then 'activo'::public.estado_evento
    else 'programado'::public.estado_evento
  end;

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
    v_estado,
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

  insert into private.evento_claves_acceso (evento_id, clave)
  values (v_evento_id, v_clave);

  return pg_catalog.jsonb_build_object(
    'evento_id', v_evento_id,
    'jornada_id', v_jornada_id,
    'clave_acceso', v_clave
  );
end;
$$;

create or replace function public.listar_eventos_panel()
returns jsonb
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
    raise exception using errcode = '42501', message = 'No tienes permiso para consultar eventos';
  end if;

  update public.eventos as evento
  set estado = 'finalizado'
  where evento.estado in ('programado', 'activo')
    and (
      (
        exists (
          select 1
          from public.jornadas as jornada
          where jornada.evento_id = evento.id
        )
        and not exists (
          select 1
          from public.jornadas as jornada
          where jornada.evento_id = evento.id
            and jornada.termina_en > pg_catalog.now()
        )
      )
      or (
        not exists (
          select 1
          from public.jornadas as jornada
          where jornada.evento_id = evento.id
        )
        and coalesce(evento.fecha_fin, evento.fecha_inicio) < current_date
      )
    );

  update public.eventos as evento
  set estado = 'activo'
  where evento.estado = 'programado'
    and exists (
      select 1
      from public.jornadas as jornada
      where jornada.evento_id = evento.id
        and jornada.inicia_en <= pg_catalog.now()
        and jornada.termina_en > pg_catalog.now()
    );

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
          'clave_acceso', acceso.clave,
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
      left join private.evento_claves_acceso as acceso
        on acceso.evento_id = evento.id
      where (
        evento.estado = 'activo'
        and exists (
          select 1
          from public.jornadas as jornada
          where jornada.evento_id = evento.id
            and jornada.termina_en > pg_catalog.now()
        )
      ) or (
        evento.estado = 'programado'
        and exists (
          select 1
          from public.jornadas as jornada
          where jornada.evento_id = evento.id
            and jornada.inicia_en > pg_catalog.now()
        )
      )
    ) as eventos
  );
end;
$$;

create or replace function public.regenerar_clave_evento(p_evento_id uuid)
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

  insert into private.evento_claves_acceso (evento_id, clave)
  values (p_evento_id, v_clave)
  on conflict (evento_id)
  do update set
    clave = excluded.clave,
    creado_en = pg_catalog.now();

  return v_clave;
end;
$$;

create function public.cancelar_evento_programado(p_evento_id uuid)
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

  update public.eventos
  set estado = 'cancelado'
  where id = p_evento_id
    and estado = 'programado';

  if not found then
    raise exception using errcode = '22023', message = 'Solo se pueden cancelar eventos próximos';
  end if;

  return true;
end;
$$;

revoke all on function public.crear_evento_con_jornada(
  text, text, text, date, date, text, text, timestamptz, timestamptz
) from public, anon, authenticated;
revoke all on function public.listar_eventos_panel()
from public, anon, authenticated;
revoke all on function public.regenerar_clave_evento(uuid)
from public, anon, authenticated;
revoke all on function public.cancelar_evento_programado(uuid)
from public, anon, authenticated;

grant execute on function public.crear_evento_con_jornada(
  text, text, text, date, date, text, text, timestamptz, timestamptz
) to authenticated;
grant execute on function public.listar_eventos_panel()
to authenticated;
grant execute on function public.regenerar_clave_evento(uuid)
to authenticated;
grant execute on function public.cancelar_evento_programado(uuid)
to authenticated;
