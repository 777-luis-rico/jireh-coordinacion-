alter table public.menus
  add column ruta_imagen text,
  add constraint menus_ruta_imagen_no_vacia check (
    ruta_imagen is null or length(trim(ruta_imagen)) > 0
  );

create function public.crear_menu_con_imagen(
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
  v_menu_id uuid;
begin
  if p_ruta_imagen is not null
    and p_ruta_imagen !~ (
      '^' || auth.uid()::text || '/[A-Za-z0-9._-]+\.(jpg|png|webp|avif)$'
    )
  then
    raise exception using errcode = '22023', message = 'La ruta de la imagen del menú no es válida';
  end if;

  v_menu_id := public.crear_menu_con_productos(
    p_nombre,
    p_descripcion,
    p_productos
  );

  update public.menus
  set ruta_imagen = p_ruta_imagen
  where id = v_menu_id;

  return v_menu_id;
end;
$$;

revoke all on function public.crear_menu_con_imagen(text, text, jsonb, text)
from public, anon, authenticated;

grant execute on function public.crear_menu_con_imagen(text, text, jsonb, text)
to authenticated;
