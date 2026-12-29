create function public.actualizar_producto_con_detalles(
  p_producto_id uuid,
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
    raise exception using errcode = '42501', message = 'No tienes permiso para editar productos';
  end if;

  if p_producto_id is null
    or p_nombre is null
    or pg_catalog.btrim(p_nombre) = ''
    or p_tipo is null
    or p_precio < 0
    or (
      p_ruta_imagen is not null
      and p_ruta_imagen !~ (
        '^' || auth.uid()::text || '/[A-Za-z0-9._-]+\.(jpg|png|webp|avif)$'
      )
    )
    or coalesce(pg_catalog.jsonb_typeof(p_ingredientes), 'null') <> 'array'
    or coalesce(pg_catalog.jsonb_typeof(p_componentes_combo), 'null') <> 'array'
  then
    raise exception using errcode = '22023', message = 'Revisa los datos del producto';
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

  if p_tipo = 'combo'::public.tipo_producto
    and exists (
      select 1
      from public.componentes_combo as componente
      where componente.producto_id = p_producto_id
    )
  then
    raise exception using errcode = '22023', message = 'Un combo no puede formar parte de otro combo';
  end if;

  update public.productos
  set
    nombre = pg_catalog.btrim(p_nombre),
    descripcion = nullif(pg_catalog.btrim(p_descripcion), ''),
    tipo = p_tipo,
    precio = p_precio,
    ruta_imagen = coalesce(p_ruta_imagen, ruta_imagen)
  where id = p_producto_id
    and activo;

  if not found then
    raise exception using errcode = 'P0002', message = 'El producto ya no está activo';
  end if;

  delete from public.producto_ingredientes
  where producto_id = p_producto_id;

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
    values (p_producto_id, v_ingrediente_id)
    on conflict do nothing;
  end loop;

  delete from public.componentes_combo
  where combo_id = p_producto_id;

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
    values (p_producto_id, v_componente_id, v_cantidad);
  end loop;

  return p_producto_id;
end;
$$;

create function public.actualizar_menu_con_productos(
  p_menu_id uuid,
  p_nombre text,
  p_descripcion text,
  p_productos jsonb,
  p_ruta_imagen text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_producto_id uuid;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para editar menús';
  end if;

  if p_menu_id is null
    or p_nombre is null
    or pg_catalog.btrim(p_nombre) = ''
    or coalesce(pg_catalog.jsonb_typeof(p_productos), 'null') <> 'array'
    or (
      p_ruta_imagen is not null
      and p_ruta_imagen !~ (
        '^' || auth.uid()::text || '/[A-Za-z0-9._-]+\.(jpg|png|webp|avif)$'
      )
    )
  then
    raise exception using errcode = '22023', message = 'Revisa los datos del menú';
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

  update public.menus
  set
    nombre = pg_catalog.btrim(p_nombre),
    descripcion = nullif(pg_catalog.btrim(p_descripcion), ''),
    ruta_imagen = coalesce(p_ruta_imagen, ruta_imagen)
  where id = p_menu_id
    and activo;

  if not found then
    raise exception using errcode = 'P0002', message = 'El menú ya no está activo';
  end if;

  delete from public.productos_menu
  where menu_id = p_menu_id;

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
    values (p_menu_id, v_producto_id);
  end loop;

  return p_menu_id;
end;
$$;

revoke all on function public.actualizar_producto_con_detalles(
  uuid, text, text, public.tipo_producto, numeric, text, jsonb, jsonb
) from public, anon, authenticated;
revoke all on function public.actualizar_menu_con_productos(uuid, text, text, jsonb, text)
from public, anon, authenticated;

grant execute on function public.actualizar_producto_con_detalles(
  uuid, text, text, public.tipo_producto, numeric, text, jsonb, jsonb
) to authenticated;
grant execute on function public.actualizar_menu_con_productos(uuid, text, text, jsonb, text)
to authenticated;
