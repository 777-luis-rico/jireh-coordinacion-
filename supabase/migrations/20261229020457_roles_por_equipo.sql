alter table public.integrantes_equipos
add column rol public.rol_usuario;

update public.integrantes_equipos as integrante
set rol = coalesce(
  (
    select trabajador_rol.rol
    from public.trabajadores_roles as trabajador_rol
    where trabajador_rol.trabajador_id = integrante.trabajador_id
    order by case trabajador_rol.rol
      when 'mesero'::public.rol_usuario then 0
      when 'cocina'::public.rol_usuario then 1
      else 2
    end
    limit 1
  ),
  'mesero'::public.rol_usuario
);

alter table public.integrantes_equipos
alter column rol set not null;

alter table public.integrantes_equipos
add constraint integrantes_equipos_rol_valido
check (rol in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario));

create or replace function public.listar_equipos_panel()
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
    raise exception using errcode = '42501', message = 'No tienes permiso para consultar los equipos';
  end if;

  return (
    select coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', equipo.id,
          'nombre', equipo.nombre,
          'descripcion', equipo.descripcion,
          'activo', equipo.activo,
          'integrantes', (
            select coalesce(
              pg_catalog.jsonb_agg(
                pg_catalog.jsonb_build_object(
                  'id', trabajador.id,
                  'nombre_completo', trabajador.nombre_completo,
                  'correo', trabajador.correo,
                  'roles', pg_catalog.jsonb_build_array(integrante.rol::text)
                )
                order by trabajador.nombre_completo
              ),
              '[]'::jsonb
            )
            from public.integrantes_equipos as integrante
            join public.trabajadores as trabajador
              on trabajador.id = integrante.trabajador_id
            where integrante.equipo_id = equipo.id
          )
        )
        order by equipo.nombre
      ),
      '[]'::jsonb
    )
    from public.equipos as equipo
  );
end;
$$;

create or replace function public.asignar_trabajador_a_equipo(
  p_equipo_id uuid,
  p_nombre text,
  p_correo text,
  p_rol public.rol_usuario
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajador_id uuid;
  v_correo text;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para asignar personal';
  end if;

  v_correo := pg_catalog.lower(pg_catalog.btrim(p_correo));
  if p_equipo_id is null
    or p_nombre is null
    or pg_catalog.btrim(p_nombre) = ''
    or v_correo is null
    or v_correo !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_rol is null
    or p_rol not in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
  then
    raise exception using errcode = '22023', message = 'Revisa el nombre, correo y rol del trabajador';
  end if;

  if not exists (
    select 1
    from public.equipos as equipo
    where equipo.id = p_equipo_id
      and equipo.activo
  ) then
    raise exception using errcode = '22023', message = 'El equipo no está disponible';
  end if;

  select trabajador.id
  into v_trabajador_id
  from public.trabajadores as trabajador
  where pg_catalog.lower(pg_catalog.btrim(trabajador.correo)) = v_correo
  for update;

  if v_trabajador_id is null then
    insert into public.trabajadores (nombre_completo, correo)
    values (pg_catalog.btrim(p_nombre), v_correo)
    returning id into v_trabajador_id;
  else
    update public.trabajadores
    set
      nombre_completo = pg_catalog.btrim(p_nombre),
      correo = v_correo,
      activo = true,
      actualizado_en = pg_catalog.now()
    where id = v_trabajador_id;
  end if;

  insert into public.trabajadores_roles (trabajador_id, rol)
  values (v_trabajador_id, p_rol)
  on conflict do nothing;

  insert into public.integrantes_equipos (equipo_id, trabajador_id, rol)
  values (p_equipo_id, v_trabajador_id, p_rol)
  on conflict (equipo_id, trabajador_id)
  do update set rol = excluded.rol;

  delete from public.trabajadores_roles as trabajador_rol
  where trabajador_rol.trabajador_id = v_trabajador_id
    and trabajador_rol.rol in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
    and not exists (
      select 1
      from public.integrantes_equipos as integrante
      where integrante.trabajador_id = v_trabajador_id
        and integrante.rol = trabajador_rol.rol
    );

  return pg_catalog.jsonb_build_object(
    'id', v_trabajador_id,
    'nombre_completo', pg_catalog.btrim(p_nombre),
    'correo', v_correo,
    'rol', p_rol::text
  );
end;
$$;

create function public.actualizar_rol_integrante_equipo(
  p_equipo_id uuid,
  p_trabajador_id uuid,
  p_rol public.rol_usuario
)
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
    raise exception using errcode = '42501', message = 'No tienes permiso para modificar equipos';
  end if;

  if p_equipo_id is null
    or p_trabajador_id is null
    or p_rol is null
    or p_rol not in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
  then
    raise exception using errcode = '22023', message = 'Revisa el equipo, trabajador y rol';
  end if;

  update public.integrantes_equipos
  set rol = p_rol
  where equipo_id = p_equipo_id
    and trabajador_id = p_trabajador_id;

  if not found then
    raise exception using errcode = '22023', message = 'El trabajador no pertenece a ese equipo';
  end if;

  delete from public.trabajadores_roles as trabajador_rol
  where trabajador_rol.trabajador_id = p_trabajador_id
    and trabajador_rol.rol in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
    and not exists (
      select 1
      from public.integrantes_equipos as integrante
      where integrante.trabajador_id = p_trabajador_id
        and integrante.rol = trabajador_rol.rol
    );

  insert into public.trabajadores_roles (trabajador_id, rol)
  values (p_trabajador_id, p_rol)
  on conflict do nothing;

  return true;
end;
$$;

create or replace function public.quitar_trabajador_de_equipo(
  p_equipo_id uuid,
  p_trabajador_id uuid
)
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
    raise exception using errcode = '42501', message = 'No tienes permiso para modificar equipos';
  end if;

  delete from public.integrantes_equipos
  where equipo_id = p_equipo_id
    and trabajador_id = p_trabajador_id;

  if not found then
    raise exception using errcode = '22023', message = 'El trabajador no pertenece a ese equipo';
  end if;

  delete from public.trabajadores_roles as trabajador_rol
  where trabajador_rol.trabajador_id = p_trabajador_id
    and trabajador_rol.rol in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
    and not exists (
      select 1
      from public.integrantes_equipos as integrante
      where integrante.trabajador_id = p_trabajador_id
        and integrante.rol = trabajador_rol.rol
    );

  return true;
end;
$$;

revoke all on function public.actualizar_rol_integrante_equipo(uuid, uuid, public.rol_usuario)
from public, anon, authenticated;
grant execute on function public.actualizar_rol_integrante_equipo(uuid, uuid, public.rol_usuario)
to authenticated;
