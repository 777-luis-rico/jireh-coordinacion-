create table private.equipo_claves_acceso (
  evento_id uuid not null references public.eventos (id) on delete cascade,
  equipo_id uuid not null references public.equipos (id) on delete cascade,
  clave text not null unique check (clave ~ '^[A-Z]{2}[0-9]{2}$'),
  creado_en timestamptz not null default pg_catalog.now(),
  primary key (evento_id, equipo_id)
);

alter table private.equipo_claves_acceso enable row level security;
revoke all on table private.equipo_claves_acceso from public, anon, authenticated;

create function private.generar_clave_corta()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_clave text := '';
  v_byte integer;
  v_posicion integer;
begin
  for v_posicion in 1..4 loop
    loop
      v_byte := pg_catalog.get_byte(extensions.gen_random_bytes(1), 0);
      if v_posicion <= 2 and v_byte < 234 then
        v_clave := v_clave || pg_catalog.substr(
          'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
          (v_byte % 26) + 1,
          1
        );
        exit;
      elsif v_posicion > 2 and v_byte < 250 then
        v_clave := v_clave || pg_catalog.substr(
          '0123456789',
          (v_byte % 10) + 1,
          1
        );
        exit;
      end if;
    end loop;
  end loop;

  return v_clave;
end;
$$;
revoke all on function private.generar_clave_corta() from public, anon, authenticated;

create function private.asignar_clave_equipo_evento(
  p_evento_id uuid,
  p_equipo_id uuid,
  p_forzar_regeneracion boolean
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_clave text;
  v_intento integer;
begin
  if not p_forzar_regeneracion then
    select acceso.clave
    into v_clave
    from private.equipo_claves_acceso as acceso
    where acceso.evento_id = p_evento_id
      and acceso.equipo_id = p_equipo_id;

    if found then
      return v_clave;
    end if;
  end if;

  for v_intento in 1..50 loop
    v_clave := private.generar_clave_corta();

    begin
      insert into private.equipo_claves_acceso (evento_id, equipo_id, clave)
      values (p_evento_id, p_equipo_id, v_clave)
      on conflict (evento_id, equipo_id)
      do update set
        clave = excluded.clave,
        creado_en = pg_catalog.now();

      return v_clave;
    exception
      when unique_violation then
        if v_intento = 50 then
          raise exception using
            errcode = '54000',
            message = 'No se pudo generar una clave única para el equipo';
        end if;
    end;
  end loop;

  raise exception using
    errcode = '54000',
    message = 'No se pudo generar una clave para el equipo';
end;
$$;
revoke all on function private.asignar_clave_equipo_evento(uuid, uuid, boolean)
  from public, anon, authenticated;

create function private.generar_clave_equipo_asignacion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_evento_id uuid;
begin
  select jornada.evento_id
  into v_evento_id
  from public.jornadas as jornada
  join public.eventos as evento
    on evento.id = jornada.evento_id
    and evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
  join public.equipos as equipo
    on equipo.id = new.equipo_id
    and equipo.activo
  where jornada.id = new.jornada_id
    and jornada.termina_en > pg_catalog.now();

  if found then
    perform private.asignar_clave_equipo_evento(v_evento_id, new.equipo_id, false);
  end if;

  return new;
end;
$$;
revoke all on function private.generar_clave_equipo_asignacion()
  from public, anon, authenticated;

create trigger asignaciones_generar_clave_equipo
after insert or update on public.asignaciones_servicio
for each row execute function private.generar_clave_equipo_asignacion();

do $$
declare
  v_asignacion record;
  v_evento record;
  v_clave text;
begin
  for v_asignacion in
    select distinct jornada.evento_id, asignacion.equipo_id
    from public.jornadas as jornada
    join public.asignaciones_servicio as asignacion
      on asignacion.jornada_id = jornada.id
    join public.eventos as evento
      on evento.id = jornada.evento_id
      and evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
    join public.equipos as equipo
      on equipo.id = asignacion.equipo_id
      and equipo.activo
    where jornada.termina_en > pg_catalog.now()
  loop
    perform private.asignar_clave_equipo_evento(
      v_asignacion.evento_id,
      v_asignacion.equipo_id,
      false
    );
  end loop;

  for v_evento in
    select evento.id
    from public.eventos as evento
    where evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
  loop
    v_clave := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');

    update public.eventos
    set clave_acceso_hash = extensions.digest(
      pg_catalog.convert_to(v_clave, 'UTF8'),
      'sha256'
    )
    where id = v_evento.id;

    insert into private.evento_claves_acceso (evento_id, clave)
    values (v_evento.id, v_clave)
    on conflict (evento_id)
    do update set
      clave = excluded.clave,
      creado_en = pg_catalog.now();
  end loop;
end;
$$;

alter function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) rename to crear_evento_completo_con_claves_base;
revoke all on function public.crear_evento_completo_con_claves_base(
  text, text, text, text, integer, integer, boolean, jsonb
) from public, anon, authenticated;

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
  v_resultado jsonb;
  v_claves_equipos jsonb;
  v_evento_id uuid;
begin
  v_resultado := public.crear_evento_completo_con_claves_base(
    p_nombre,
    p_tipo,
    p_descripcion,
    p_ubicacion,
    p_duracion_horas,
    p_invitados_aproximados,
    p_tiene_varias_jornadas,
    p_jornadas
  );
  v_evento_id := (v_resultado->>'evento_id')::uuid;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'equipo_id', equipo.id,
        'equipo_nombre', equipo.nombre,
        'clave_acceso', acceso.clave
      )
      order by equipo.nombre
    ),
    '[]'::jsonb
  )
  into v_claves_equipos
  from private.equipo_claves_acceso as acceso
  join public.equipos as equipo
    on equipo.id = acceso.equipo_id
  where acceso.evento_id = v_evento_id;

  return (v_resultado - 'clave_acceso')
    || pg_catalog.jsonb_build_object('claves_equipos', v_claves_equipos);
end;
$$;
revoke all on function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) from public, anon, authenticated;
grant execute on function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) to authenticated;

alter function public.listar_eventos_panel()
  rename to listar_eventos_panel_evento_base;
revoke all on function public.listar_eventos_panel_evento_base()
  from public, anon, authenticated;

create function public.listar_eventos_panel()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eventos jsonb;
begin
  v_eventos := public.listar_eventos_panel_evento_base();

  return (
    select coalesce(
      pg_catalog.jsonb_agg(
        (evento.value - 'clave_acceso')
        || pg_catalog.jsonb_build_object(
          'claves_equipos',
          coalesce((
            select pg_catalog.jsonb_agg(
              pg_catalog.jsonb_build_object(
                'equipo_id', equipo.id,
                'equipo_nombre', equipo.nombre,
                'clave_acceso', acceso.clave
              )
              order by equipo.nombre
            )
            from private.equipo_claves_acceso as acceso
            join public.equipos as equipo
              on equipo.id = acceso.equipo_id
            where acceso.evento_id = (evento.value->>'id')::uuid
          ), '[]'::jsonb)
        )
        order by evento.ordinality
      ),
      '[]'::jsonb
    )
    from pg_catalog.jsonb_array_elements(v_eventos)
      with ordinality as evento(value, ordinality)
  );
end;
$$;
revoke all on function public.listar_eventos_panel()
  from public, anon, authenticated;
grant execute on function public.listar_eventos_panel()
  to authenticated;

create function public.regenerar_clave_equipo_evento(
  p_evento_id uuid,
  p_equipo_id uuid
)
returns text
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
    raise exception using errcode = '42501', message = 'No tienes permiso para cambiar la clave';
  end if;

  if not exists (
    select 1
    from public.eventos as evento
    join public.jornadas as jornada
      on jornada.evento_id = evento.id
      and jornada.termina_en > pg_catalog.now()
    join public.asignaciones_servicio as asignacion
      on asignacion.jornada_id = jornada.id
      and asignacion.equipo_id = p_equipo_id
    join public.equipos as equipo
      on equipo.id = asignacion.equipo_id
      and equipo.activo
    where evento.id = p_evento_id
      and evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
  ) then
    raise exception using errcode = '22023', message = 'No se encontró un equipo activo asignado a un evento disponible';
  end if;

  return private.asignar_clave_equipo_evento(p_evento_id, p_equipo_id, true);
end;
$$;
revoke all on function public.regenerar_clave_equipo_evento(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.regenerar_clave_equipo_evento(uuid, uuid)
  to authenticated;

alter function public.consultar_evento_personal(text, text)
  rename to consultar_evento_personal_evento_base;
revoke all on function public.consultar_evento_personal_evento_base(text, text)
  from public, anon, authenticated;

create function public.consultar_evento_personal(p_clave text, p_correo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_clave text;
  v_clave_evento text;
  v_equipo_id uuid;
  v_evento jsonb;
  v_jornadas jsonb;
begin
  v_clave := pg_catalog.upper(pg_catalog.btrim(p_clave));
  if v_clave is null or v_clave !~ '^[A-Z]{2}[0-9]{2}$' then
    return null;
  end if;

  select acceso.equipo_id, clave_evento.clave
  into v_equipo_id, v_clave_evento
  from private.equipo_claves_acceso as acceso
  join private.evento_claves_acceso as clave_evento
    on clave_evento.evento_id = acceso.evento_id
  join public.eventos as evento
    on evento.id = acceso.evento_id
    and evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
  where acceso.clave = v_clave;

  if v_equipo_id is null or v_clave_evento is null then
    return null;
  end if;

  v_evento := public.consultar_evento_personal_evento_base(v_clave_evento, p_correo);
  if v_evento is null then
    return null;
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_set(
        jornada.value,
        '{asignaciones}',
        (
          select coalesce(
            pg_catalog.jsonb_agg(asignacion.value order by asignacion.ordinality),
            '[]'::jsonb
          )
          from pg_catalog.jsonb_array_elements(
            coalesce(jornada.value->'asignaciones', '[]'::jsonb)
          ) with ordinality as asignacion(value, ordinality)
          where asignacion.value->>'equipo_id' = v_equipo_id::text
        )
      )
      order by jornada.ordinality
    ),
    '[]'::jsonb
  )
  into v_jornadas
  from pg_catalog.jsonb_array_elements(
    coalesce(v_evento->'jornadas', '[]'::jsonb)
  ) with ordinality as jornada(value, ordinality)
  where exists (
    select 1
    from pg_catalog.jsonb_array_elements(
      coalesce(jornada.value->'asignaciones', '[]'::jsonb)
    ) as asignacion(value)
    where asignacion.value->>'equipo_id' = v_equipo_id::text
  );

  if pg_catalog.jsonb_array_length(v_jornadas) = 0 then
    return null;
  end if;

  return pg_catalog.jsonb_set(v_evento, '{jornadas}', v_jornadas);
end;
$$;
revoke all on function public.consultar_evento_personal(text, text)
  from public, anon, authenticated;
grant execute on function public.consultar_evento_personal(text, text)
  to anon, authenticated;

revoke all on function public.obtener_menu_evento_por_clave(text)
  from public, anon, authenticated;
grant execute on function public.obtener_menu_evento_por_clave(text)
  to authenticated;

drop function public.regenerar_clave_evento(uuid);

revoke all on function public.crear_evento_con_jornada(
  text, text, text, date, date, text, text, timestamptz, timestamptz
) from public, anon, authenticated;
revoke all on function public.crear_evento_con_jornadas(
  text, text, text, text, jsonb
) from public, anon, authenticated;
