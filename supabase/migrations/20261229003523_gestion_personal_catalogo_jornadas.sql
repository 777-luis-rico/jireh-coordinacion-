alter table public.trabajadores
add column correo text;

update public.trabajadores as trabajador
set correo = cuenta.email
from auth.users as cuenta
where cuenta.id = trabajador.perfil_id
  and trabajador.correo is null;

create unique index trabajadores_correo_unico
on public.trabajadores (pg_catalog.lower(pg_catalog.btrim(correo)))
where correo is not null;

create table public.trabajadores_roles (
  trabajador_id uuid not null references public.trabajadores (id) on delete cascade,
  rol public.rol_usuario not null
    check (rol in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)),
  creado_en timestamptz not null default pg_catalog.now(),
  primary key (trabajador_id, rol)
);

insert into public.trabajadores_roles (trabajador_id, rol)
select trabajador.id, perfil_rol.rol
from public.trabajadores as trabajador
join public.perfiles_roles as perfil_rol
  on perfil_rol.perfil_id = trabajador.perfil_id
where perfil_rol.rol in ('mesero'::public.rol_usuario, 'cocina'::public.rol_usuario)
on conflict do nothing;

create table public.productos_asignacion (
  asignacion_id uuid not null references public.asignaciones_servicio (id) on delete cascade,
  producto_id uuid not null references public.productos (id) on delete restrict,
  cantidad integer not null check (cantidad >= 0),
  primary key (asignacion_id, producto_id)
);

alter table public.trabajadores_roles enable row level security;
alter table public.productos_asignacion enable row level security;

revoke all on public.trabajadores_roles, public.productos_asignacion
from public, anon, authenticated;
grant select, insert, update, delete on public.trabajadores_roles
to authenticated;
grant select on public.productos_asignacion to authenticated;

create policy trabajadores_roles_coordinacion
on public.trabajadores_roles for all to authenticated
using (
  (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
)
with check (
  (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
);

create policy productos_asignacion_coordinacion_leer
on public.productos_asignacion for select to authenticated
using (
  (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
  or private.usuario_tiene_acceso_asignacion(asignacion_id)
);

create policy productos_asignacion_coordinacion_gestionar
on public.productos_asignacion for all to authenticated
using (
  (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
)
with check (
  (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'menu-product-images',
  'menu-product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy menu_product_images_read
on storage.objects for select to public
using (bucket_id = 'menu-product-images');

create policy menu_product_images_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'menu-product-images'
  and (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
);

create policy menu_product_images_update
on storage.objects for update to authenticated
using (
  bucket_id = 'menu-product-images'
  and (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
)
with check (
  bucket_id = 'menu-product-images'
  and (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
);

create policy menu_product_images_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'menu-product-images'
  and (select private.usuario_tiene_rol(
    array['administrador', 'coordinador']::public.rol_usuario[]
  ))
);

create function public.listar_equipos_panel()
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
                  'roles', (
                    select coalesce(
                      pg_catalog.jsonb_agg(rol.rol::text order by rol.rol::text),
                      '[]'::jsonb
                    )
                    from public.trabajadores_roles as rol
                    where rol.trabajador_id = trabajador.id
                  )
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

create function public.asignar_trabajador_a_equipo(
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

  insert into public.integrantes_equipos (equipo_id, trabajador_id)
  values (p_equipo_id, v_trabajador_id)
  on conflict do nothing;

  return pg_catalog.jsonb_build_object(
    'id', v_trabajador_id,
    'nombre_completo', pg_catalog.btrim(p_nombre),
    'correo', v_correo,
    'rol', p_rol::text
  );
end;
$$;

create function public.quitar_trabajador_de_equipo(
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

  return true;
end;
$$;

create function public.crear_producto_con_detalles(
  p_nombre text,
  p_descripcion text,
  p_tipo public.tipo_producto,
  p_precio numeric,
  p_ruta_imagen text,
  p_ingredientes jsonb,
  p_componentes_combo jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_producto_id uuid;
  v_item jsonb;
  v_nombre_ingrediente text;
  v_ingrediente_id uuid;
  v_componente_id uuid;
  v_cantidad integer;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para crear productos';
  end if;

  if p_nombre is null or pg_catalog.btrim(p_nombre) = ''
    or p_tipo is null
    or p_precio < 0
    or p_ruta_imagen is null
    or p_ruta_imagen !~ (
      '^' || auth.uid()::text || '/[A-Za-z0-9._-]+\.(jpg|png|webp|avif)$'
    )
    or coalesce(pg_catalog.jsonb_typeof(p_ingredientes), 'null') <> 'array'
    or coalesce(pg_catalog.jsonb_typeof(p_componentes_combo), 'null') <> 'array'
  then
    raise exception using errcode = '22023', message = 'Revisa los datos y la imagen del producto';
  end if;

  if p_tipo = 'combo'::public.tipo_producto
    and pg_catalog.jsonb_array_length(p_componentes_combo) = 0
  then
    raise exception using errcode = '22023', message = 'Un combo debe incluir al menos un producto';
  end if;

  if p_tipo <> 'combo'::public.tipo_producto
    and pg_catalog.jsonb_array_length(p_componentes_combo) > 0
  then
    raise exception using errcode = '22023', message = 'Solo los combos pueden incluir componentes';
  end if;

  insert into public.productos (
    nombre,
    descripcion,
    tipo,
    precio,
    ruta_imagen,
    creado_por
  )
  values (
    pg_catalog.btrim(p_nombre),
    nullif(pg_catalog.btrim(p_descripcion), ''),
    p_tipo,
    p_precio,
    p_ruta_imagen,
    auth.uid()
  )
  returning id into v_producto_id;

  for v_item in
    select value
    from pg_catalog.jsonb_array_elements(p_ingredientes)
  loop
    if pg_catalog.jsonb_typeof(v_item) <> 'string' then
      raise exception using errcode = '22023', message = 'La lista de ingredientes no es válida';
    end if;

    v_nombre_ingrediente := nullif(pg_catalog.btrim(v_item #>> '{}'), '');
    if v_nombre_ingrediente is null then
      continue;
    end if;

    insert into public.ingredientes (nombre)
    values (v_nombre_ingrediente)
    on conflict (nombre) do update set nombre = excluded.nombre
    returning id into v_ingrediente_id;

    insert into public.producto_ingredientes (producto_id, ingrediente_id)
    values (v_producto_id, v_ingrediente_id)
    on conflict do nothing;
  end loop;

  for v_item in
    select value
    from pg_catalog.jsonb_array_elements(p_componentes_combo)
  loop
    if pg_catalog.jsonb_typeof(v_item) <> 'object'
      or v_item->>'producto_id' is null
      or v_item->>'cantidad' is null
    then
      raise exception using errcode = '22023', message = 'Los componentes del combo no son válidos';
    end if;

    v_componente_id := (v_item->>'producto_id')::uuid;
    v_cantidad := (v_item->>'cantidad')::integer;
    if v_cantidad < 1
      or not exists (
        select 1
        from public.productos as producto
        where producto.id = v_componente_id
          and producto.activo
          and producto.tipo <> 'combo'::public.tipo_producto
      )
    then
      raise exception using errcode = '22023', message = 'El combo contiene un producto no disponible';
    end if;

    insert into public.componentes_combo (combo_id, producto_id, cantidad)
    values (v_producto_id, v_componente_id, v_cantidad);
  end loop;

  return v_producto_id;
end;
$$;

create function public.crear_menu_con_productos(
  p_nombre text,
  p_descripcion text,
  p_productos jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_menu_id uuid;
  v_item jsonb;
  v_producto_id uuid;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para crear menús';
  end if;

  if p_nombre is null
    or pg_catalog.btrim(p_nombre) = ''
    or coalesce(pg_catalog.jsonb_typeof(p_productos), 'null') <> 'array'
  then
    raise exception using errcode = '22023', message = 'Escribe el nombre y selecciona productos para el menú';
  end if;

  if pg_catalog.jsonb_array_length(p_productos) = 0 then
    raise exception using errcode = '22023', message = 'Selecciona al menos un producto para el menú';
  end if;

  if (
    select pg_catalog.count(*)
    from pg_catalog.jsonb_array_elements(p_productos)
  ) <> (
    select pg_catalog.count(distinct value #>> '{}')
    from pg_catalog.jsonb_array_elements(p_productos)
  ) then
    raise exception using errcode = '22023', message = 'No repitas productos en el menú';
  end if;

  insert into public.menus (nombre, descripcion, creado_por)
  values (
    pg_catalog.btrim(p_nombre),
    nullif(pg_catalog.btrim(p_descripcion), ''),
    auth.uid()
  )
  returning id into v_menu_id;

  for v_item in
    select value
    from pg_catalog.jsonb_array_elements(p_productos)
  loop
    if pg_catalog.jsonb_typeof(v_item) <> 'string' then
      raise exception using errcode = '22023', message = 'La lista de productos no es válida';
    end if;

    v_producto_id := (v_item #>> '{}')::uuid;
    if not exists (
      select 1
      from public.productos as producto
      where producto.id = v_producto_id
        and producto.activo
    ) then
      raise exception using errcode = '22023', message = 'El menú contiene un producto no disponible';
    end if;

    insert into public.productos_menu (menu_id, producto_id)
    values (v_menu_id, v_producto_id);
  end loop;

  return v_menu_id;
end;
$$;

create function public.crear_evento_con_jornadas(
  p_nombre text,
  p_tipo text,
  p_descripcion text,
  p_ubicacion text,
  p_jornadas jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jornada jsonb;
  v_nombre_jornada text;
  v_fecha_inicio date;
  v_fecha_fin date;
  v_inicia_en timestamptz;
  v_termina_en timestamptz;
  v_fecha_minima date;
  v_fecha_maxima date;
  v_evento_id uuid;
  v_jornada_id uuid;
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
    or coalesce(pg_catalog.jsonb_typeof(p_jornadas), 'null') <> 'array'
  then
    raise exception using errcode = '22023', message = 'Revisa los datos y agrega al menos una jornada';
  end if;

  if pg_catalog.jsonb_array_length(p_jornadas) = 0 then
    raise exception using errcode = '22023', message = 'Agrega al menos una jornada';
  end if;

  for v_jornada in
    select value
    from pg_catalog.jsonb_array_elements(p_jornadas)
  loop
    if pg_catalog.jsonb_typeof(v_jornada) <> 'object' then
      raise exception using errcode = '22023', message = 'Hay una jornada con datos no válidos';
    end if;

    v_nombre_jornada := nullif(pg_catalog.btrim(v_jornada->>'nombre'), '');
    v_fecha_inicio := (v_jornada->>'fecha_inicio')::date;
    v_fecha_fin := (v_jornada->>'fecha_fin')::date;
    v_inicia_en := (v_jornada->>'inicia_en')::timestamptz;
    v_termina_en := (v_jornada->>'termina_en')::timestamptz;

    if v_nombre_jornada is null
      or v_fecha_inicio is null
      or v_fecha_fin is null
      or v_inicia_en is null
      or v_termina_en is null
      or v_fecha_fin < v_fecha_inicio
      or v_termina_en <= v_inicia_en
    then
      raise exception using errcode = '22023', message = 'Revisa el nombre, las fechas y el horario de cada jornada';
    end if;

    v_fecha_minima := case
      when v_fecha_minima is null then v_fecha_inicio
      else least(v_fecha_minima, v_fecha_inicio)
    end;
    v_fecha_maxima := case
      when v_fecha_maxima is null then v_fecha_fin
      else greatest(v_fecha_maxima, v_fecha_fin)
    end;
  end loop;

  if not exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_jornadas) as jornada(value)
    where (jornada.value->>'termina_en')::timestamptz > pg_catalog.now()
  ) then
    raise exception using errcode = '22023', message = 'Agrega al menos una jornada que no haya terminado';
  end if;

  if (
    select pg_catalog.count(*)
    from pg_catalog.jsonb_array_elements(p_jornadas) as jornada(value)
  ) <> (
    select pg_catalog.count(distinct pg_catalog.lower(pg_catalog.btrim(jornada.value->>'nombre')))
    from pg_catalog.jsonb_array_elements(p_jornadas) as jornada(value)
  ) then
    raise exception using errcode = '22023', message = 'Cada jornada debe tener un nombre diferente';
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
                          'menu_nombre', menu.nombre,
                          'productos', (
                            select coalesce(
                              pg_catalog.jsonb_agg(
                                pg_catalog.jsonb_build_object(
                                  'producto_id', producto.id,
                                  'nombre', producto.nombre,
                                  'cantidad', producto_asignacion.cantidad
                                )
                                order by producto.nombre
                              ),
                              '[]'::jsonb
                            )
                            from public.productos_asignacion as producto_asignacion
                            join public.productos as producto
                              on producto.id = producto_asignacion.producto_id
                            where producto_asignacion.asignacion_id = asignacion.id
                          )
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

create function public.asignar_menu_a_jornada_con_cantidades(
  p_jornada_id uuid,
  p_equipo_id uuid,
  p_menu_id uuid,
  p_cantidades jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_asignacion_id uuid;
  v_menu_producto_count integer;
  v_item jsonb;
  v_producto_id uuid;
  v_cantidad integer;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para asignar menús';
  end if;

  if coalesce(pg_catalog.jsonb_typeof(p_cantidades), 'null') <> 'array' then
    raise exception using errcode = '22023', message = 'Las cantidades del menú no son válidas';
  end if;

  if not exists (
    select 1
    from public.jornadas as jornada
    join public.eventos as evento on evento.id = jornada.evento_id
    where jornada.id = p_jornada_id
      and evento.estado in ('programado'::public.estado_evento, 'activo'::public.estado_evento)
  ) then
    raise exception using errcode = '22023', message = 'La jornada no está disponible';
  end if;

  if not exists (
    select 1
    from public.equipos as equipo
    where equipo.id = p_equipo_id
      and equipo.activo
  ) or not exists (
    select 1
    from public.menus as menu
    where menu.id = p_menu_id
      and menu.activo
  ) then
    raise exception using errcode = '22023', message = 'Selecciona un equipo y un menú activos';
  end if;

  select pg_catalog.count(*)::integer
  into v_menu_producto_count
  from public.productos_menu as producto_menu
  join public.productos as producto on producto.id = producto_menu.producto_id
  where producto_menu.menu_id = p_menu_id
    and producto_menu.activo
    and producto.activo;

  if v_menu_producto_count = 0
    or pg_catalog.jsonb_array_length(p_cantidades) <> v_menu_producto_count
    or (
      select pg_catalog.count(distinct (elemento.value->>'producto_id'))
      from pg_catalog.jsonb_array_elements(p_cantidades) as elemento(value)
    ) <> v_menu_producto_count
  then
    raise exception using errcode = '22023', message = 'Indica una cantidad para cada producto del menú';
  end if;

  for v_item in
    select value
    from pg_catalog.jsonb_array_elements(p_cantidades)
  loop
    if pg_catalog.jsonb_typeof(v_item) <> 'object'
      or v_item->>'producto_id' is null
      or v_item->>'cantidad' is null
    then
      raise exception using errcode = '22023', message = 'Hay una cantidad de producto no válida';
    end if;

    v_producto_id := (v_item->>'producto_id')::uuid;
    v_cantidad := (v_item->>'cantidad')::integer;
    if v_cantidad < 0
      or not exists (
        select 1
        from public.productos_menu as producto_menu
        join public.productos as producto on producto.id = producto_menu.producto_id
        where producto_menu.menu_id = p_menu_id
          and producto_menu.producto_id = v_producto_id
          and producto_menu.activo
          and producto.activo
      )
    then
      raise exception using errcode = '22023', message = 'La cantidad debe ser un entero válido para un producto del menú';
    end if;
  end loop;

  insert into public.asignaciones_servicio (jornada_id, equipo_id, menu_id, creado_por)
  values (p_jornada_id, p_equipo_id, p_menu_id, auth.uid())
  on conflict (jornada_id, equipo_id)
  do update set
    menu_id = excluded.menu_id,
    creado_por = excluded.creado_por
  returning id into v_asignacion_id;

  delete from public.productos_asignacion
  where asignacion_id = v_asignacion_id;

  for v_item in
    select value
    from pg_catalog.jsonb_array_elements(p_cantidades)
  loop
    insert into public.productos_asignacion (asignacion_id, producto_id, cantidad)
    values (
      v_asignacion_id,
      (v_item->>'producto_id')::uuid,
      (v_item->>'cantidad')::integer
    );
  end loop;

  return v_asignacion_id;
end;
$$;

create function public.consultar_evento_personal(p_clave text, p_correo text)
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
      join public.menus as menu
        on menu.id = asignacion.menu_id
        and menu.activo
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
                        'nombre', menu.nombre,
                        'productos', (
                          select coalesce(
                            pg_catalog.jsonb_agg(
                              pg_catalog.jsonb_build_object(
                                'id', producto.id,
                                'nombre', producto.nombre,
                                'descripcion', producto.descripcion,
                                'tipo', producto.tipo::text,
                                'ruta_imagen', producto.ruta_imagen,
                                'precio', coalesce(producto_menu.precio, producto.precio),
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
                          from public.productos_menu as producto_menu
                          join public.productos as producto
                            on producto.id = producto_menu.producto_id
                          join public.productos_asignacion as producto_asignacion
                            on producto_asignacion.asignacion_id = asignacion.id
                            and producto_asignacion.producto_id = producto.id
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
                join public.integrantes_equipos as integrante
                  on integrante.equipo_id = equipo.id
                join public.menus as menu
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
            join public.menus as menu
              on menu.id = asignacion.menu_id
              and menu.activo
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

revoke all on function public.listar_equipos_panel()
from public, anon, authenticated;
revoke all on function public.asignar_trabajador_a_equipo(uuid, text, text, public.rol_usuario)
from public, anon, authenticated;
revoke all on function public.quitar_trabajador_de_equipo(uuid, uuid)
from public, anon, authenticated;
revoke all on function public.crear_producto_con_detalles(
  text, text, public.tipo_producto, numeric, text, jsonb, jsonb
) from public, anon, authenticated;
revoke all on function public.crear_menu_con_productos(text, text, jsonb)
from public, anon, authenticated;
revoke all on function public.crear_evento_con_jornadas(text, text, text, text, jsonb)
from public, anon, authenticated;
revoke all on function public.asignar_menu_a_jornada_con_cantidades(uuid, uuid, uuid, jsonb)
from public, anon, authenticated;
revoke all on function public.asignar_menu_a_jornada(uuid, uuid, uuid)
from public, anon, authenticated;
revoke all on function public.consultar_evento_personal(text, text)
from public, anon, authenticated;
revoke all on function public.obtener_menu_evento_por_clave(text)
from public, anon, authenticated;

grant execute on function public.listar_equipos_panel()
to authenticated;
grant execute on function public.asignar_trabajador_a_equipo(uuid, text, text, public.rol_usuario)
to authenticated;
grant execute on function public.quitar_trabajador_de_equipo(uuid, uuid)
to authenticated;
grant execute on function public.crear_producto_con_detalles(
  text, text, public.tipo_producto, numeric, text, jsonb, jsonb
) to authenticated;
grant execute on function public.crear_menu_con_productos(text, text, jsonb)
to authenticated;
grant execute on function public.crear_evento_con_jornadas(text, text, text, text, jsonb)
to authenticated;
grant execute on function public.asignar_menu_a_jornada_con_cantidades(uuid, uuid, uuid, jsonb)
to authenticated;
grant execute on function public.consultar_evento_personal(text, text)
to anon, authenticated;
