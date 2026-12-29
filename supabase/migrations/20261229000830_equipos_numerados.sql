create sequence public.equipos_numero_seq;

select pg_catalog.setval(
  'public.equipos_numero_seq'::regclass,
  coalesce(
    (
      select max((pg_catalog.regexp_match(equipo.nombre, '^Equipo ([0-9]+)$'))[1]::bigint)
      from public.equipos as equipo
      where equipo.nombre ~ '^Equipo [0-9]+$'
    ),
    0
  ) + 1,
  false
);

create function public.crear_equipo_numerado(p_descripcion text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_equipo_id uuid;
  v_nombre text;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para crear equipos';
  end if;

  if p_descripcion is not null and pg_catalog.char_length(p_descripcion) > 500 then
    raise exception using errcode = '22023', message = 'La descripción del equipo es demasiado larga';
  end if;

  loop
    v_nombre := pg_catalog.format(
      'Equipo %s',
      pg_catalog.nextval('public.equipos_numero_seq'::regclass)
    );

    insert into public.equipos (nombre, descripcion)
    values (v_nombre, nullif(pg_catalog.btrim(p_descripcion), ''))
    on conflict (nombre) do nothing
    returning id into v_equipo_id;

    if found then
      return pg_catalog.jsonb_build_object(
        'id', v_equipo_id,
        'nombre', v_nombre,
        'descripcion', nullif(pg_catalog.btrim(p_descripcion), ''),
        'activo', true
      );
    end if;
  end loop;
end;
$$;

revoke all on function public.crear_equipo_numerado(text)
from public, anon, authenticated;

grant execute on function public.crear_equipo_numerado(text)
to authenticated;
