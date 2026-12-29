alter table public.asignaciones_servicio
  add column cantidad_menu integer
    check (cantidad_menu is null or cantidad_menu > 0),
  add column tipo_preparacion text not null default 'llevar'
    check (tipo_preparacion in ('llevar', 'preparar_en_evento')),
  add constraint asignaciones_menu_cantidad_valida
    check (cantidad_menu is null or menu_id is not null),
  add constraint asignaciones_preparacion_solo_menu
    check (
      menu_id is not null
      or (cantidad_menu is null and tipo_preparacion = 'llevar')
    );

alter table public.productos_asignacion
  alter column cantidad drop not null,
  add column tipo_preparacion text not null default 'llevar'
    check (tipo_preparacion in ('llevar', 'preparar_en_evento')),
  add constraint productos_asignacion_preparacion_valida
    check (
      (tipo_preparacion = 'llevar' and cantidad is not null and cantidad >= 0)
      or (tipo_preparacion = 'preparar_en_evento' and cantidad is null)
    );

alter function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) rename to crear_evento_completo_base;
revoke all on function public.crear_evento_completo_base(
  text, text, text, text, integer, integer, boolean, jsonb
) from public, anon, authenticated;

alter function public.consultar_evento_personal(text, text)
  rename to consultar_evento_personal_base;
revoke all on function public.consultar_evento_personal_base(text, text)
  from public, anon, authenticated;

alter function public.asignar_menu_a_jornada_con_cantidades(uuid, uuid, uuid, jsonb)
  rename to asignar_menu_a_jornada_con_cantidades_base;
revoke all on function public.asignar_menu_a_jornada_con_cantidades_base(
  uuid, uuid, uuid, jsonb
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
  v_jornada jsonb;
  v_producto jsonb;
  v_equipo jsonb;
  v_jornada_base jsonb;
  v_productos_base jsonb;
  v_jornadas_base jsonb := '[]'::jsonb;
  v_resultado jsonb;
  v_tipo_asignacion text;
  v_tipo_preparacion text;
  v_menu_id uuid;
  v_producto_id uuid;
  v_equipo_id uuid;
  v_jornada_id uuid;
  v_asignacion_id uuid;
  v_cantidad integer;
  v_cantidad_menu integer;
  v_indice bigint;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para crear eventos';
  end if;

  if coalesce(pg_catalog.jsonb_typeof(p_jornadas), 'null') <> 'array' then
    raise exception using errcode = '22023', message = 'Las jornadas del evento no son válidas';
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

    v_tipo_asignacion := v_jornada->>'tipo_asignacion';
    v_productos_base := '[]'::jsonb;
    if v_tipo_asignacion = 'productos' then
      if v_jornada->>'menu_id' is not null then
        raise exception using errcode = '22023', message = 'Elige productos o menú para cada jornada, no ambos';
      end if;

      for v_producto in
        select value
        from pg_catalog.jsonb_array_elements(v_jornada->'productos')
      loop
        if pg_catalog.jsonb_typeof(v_producto) <> 'object'
          or v_producto->>'producto_id' is null
        then
          raise exception using errcode = '22023', message = 'Hay un producto no válido';
        end if;

        v_producto_id := (v_producto->>'producto_id')::uuid;
        v_tipo_preparacion := v_producto->>'tipo_preparacion';
        if v_tipo_preparacion = 'llevar' then
          if pg_catalog.jsonb_typeof(v_producto->'cantidad') <> 'number'
            or (v_producto->>'cantidad') !~ '^(0|[1-9][0-9]*)$'
          then
            raise exception using errcode = '22023', message = 'Indica una cantidad entera para cada producto que se llevará';
          end if;

          v_cantidad := (v_producto->>'cantidad')::integer;
          if v_cantidad < 1 then
            raise exception using errcode = '22023', message = 'Las cantidades para llevar deben ser mayores que cero';
          end if;
        elsif v_tipo_preparacion = 'preparar_en_evento' then
          if coalesce(pg_catalog.jsonb_typeof(v_producto->'cantidad'), 'missing') <> 'null' then
            raise exception using errcode = '22023', message = 'Los productos preparados en el evento no deben llevar cantidad de transporte';
          end if;
          v_cantidad := 0;
        else
          raise exception using errcode = '22023', message = 'Selecciona cómo se preparará cada producto';
        end if;

        v_productos_base := v_productos_base || pg_catalog.jsonb_build_array(
          pg_catalog.jsonb_build_object(
            'producto_id', v_producto_id,
            'cantidad', v_cantidad
          )
        );
      end loop;
    elsif v_tipo_asignacion = 'menu' then
      if pg_catalog.jsonb_array_length(v_jornada->'productos') <> 0
        or v_jornada->>'menu_id' is null
      then
        raise exception using errcode = '22023', message = 'Selecciona un menú sin agregar productos individuales';
      end if;

      v_menu_id := (v_jornada->>'menu_id')::uuid;
      v_tipo_preparacion := v_jornada->>'tipo_preparacion_menu';
      if not exists (
        select 1
        from public.menus as menu
        where menu.id = v_menu_id
          and menu.activo
      ) then
        raise exception using errcode = '22023', message = 'Selecciona un menú activo';
      end if;

      if v_tipo_preparacion = 'llevar' then
        if pg_catalog.jsonb_typeof(v_jornada->'cantidad_menu') <> 'number'
          or (v_jornada->>'cantidad_menu') !~ '^(0|[1-9][0-9]*)$'
        then
          raise exception using errcode = '22023', message = 'Indica cuántas porciones del menú se llevarán';
        end if;

        v_cantidad_menu := (v_jornada->>'cantidad_menu')::integer;
        if v_cantidad_menu < 1 then
          raise exception using errcode = '22023', message = 'La cantidad de porciones debe ser mayor que cero';
        end if;
      elsif v_tipo_preparacion = 'preparar_en_evento' then
        if coalesce(pg_catalog.jsonb_typeof(v_jornada->'cantidad_menu'), 'missing') <> 'null' then
          raise exception using errcode = '22023', message = 'No indiques porciones para un menú que se preparará en el evento';
        end if;
        v_cantidad_menu := null;
      else
        raise exception using errcode = '22023', message = 'Selecciona cómo se preparará el menú';
      end if;

      if pg_catalog.jsonb_array_length(v_jornada->'equipos') = 0 then
        raise exception using errcode = '22023', message = 'Asigna al menos un equipo al menú';
      end if;
    else
      raise exception using errcode = '22023', message = 'Selecciona productos o un menú para cada jornada';
    end if;

    v_jornada_base := v_jornada || pg_catalog.jsonb_build_object('productos', v_productos_base);
    v_jornadas_base := v_jornadas_base || pg_catalog.jsonb_build_array(v_jornada_base);
  end loop;

  v_resultado := public.crear_evento_completo_base(
    p_nombre,
    p_tipo,
    p_descripcion,
    p_ubicacion,
    p_duracion_horas,
    p_invitados_aproximados,
    p_tiene_varias_jornadas,
    v_jornadas_base
  );

  for v_jornada, v_indice in
    select value, ordinality
    from pg_catalog.jsonb_array_elements(p_jornadas) with ordinality
  loop
    v_jornada_id := (v_resultado->'jornada_ids'->>(v_indice - 1))::uuid;
    v_tipo_asignacion := v_jornada->>'tipo_asignacion';

    for v_equipo in
      select value
      from pg_catalog.jsonb_array_elements(v_jornada->'equipos')
    loop
      v_equipo_id := (v_equipo #>> '{}')::uuid;
      select asignacion.id
      into v_asignacion_id
      from public.asignaciones_servicio as asignacion
      where asignacion.jornada_id = v_jornada_id
        and asignacion.equipo_id = v_equipo_id;

      if v_tipo_asignacion = 'menu' then
        v_menu_id := (v_jornada->>'menu_id')::uuid;
        v_tipo_preparacion := v_jornada->>'tipo_preparacion_menu';
        v_cantidad_menu := case
          when v_tipo_preparacion = 'llevar' then (v_jornada->>'cantidad_menu')::integer
          else null
        end;

        update public.asignaciones_servicio
        set menu_id = v_menu_id,
            cantidad_menu = v_cantidad_menu,
            tipo_preparacion = v_tipo_preparacion
        where id = v_asignacion_id;

        insert into public.productos_asignacion (
          asignacion_id,
          producto_id,
          cantidad,
          tipo_preparacion
        )
        select
          v_asignacion_id,
          producto_menu.producto_id,
          case when v_tipo_preparacion = 'llevar' then v_cantidad_menu else null end,
          v_tipo_preparacion
        from public.productos_menu as producto_menu
        join public.productos as producto
          on producto.id = producto_menu.producto_id
          and producto.activo
        where producto_menu.menu_id = v_menu_id
          and producto_menu.activo;
      else
        update public.asignaciones_servicio
        set menu_id = null,
            cantidad_menu = null,
            tipo_preparacion = 'llevar'
        where id = v_asignacion_id;

        for v_producto in
          select value
          from pg_catalog.jsonb_array_elements(v_jornada->'productos')
        loop
          update public.productos_asignacion
          set cantidad = case
                when v_producto->>'tipo_preparacion' = 'llevar'
                  then (v_producto->>'cantidad')::integer
                else null
              end,
              tipo_preparacion = v_producto->>'tipo_preparacion'
          where asignacion_id = v_asignacion_id
            and producto_id = (v_producto->>'producto_id')::uuid;
        end loop;
      end if;
    end loop;
  end loop;

  return v_resultado;
end;
$$;

create function public.listar_eventos_panel_con_preparacion()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eventos jsonb;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    raise exception using errcode = '42501', message = 'No tienes permiso para consultar eventos';
  end if;

  v_eventos := public.listar_eventos_panel();
  return (
    select coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_set(
          evento.value,
          '{jornadas}',
          coalesce((
            select pg_catalog.jsonb_agg(
              pg_catalog.jsonb_set(
                jornada.value,
                '{asignaciones}',
                coalesce((
                  select pg_catalog.jsonb_agg(
                    asignacion.value || pg_catalog.jsonb_build_object(
                      'cantidad_menu', servicio.cantidad_menu,
                      'tipo_preparacion', servicio.tipo_preparacion,
                      'productos', case
                        when servicio.menu_id is not null
                          and (
                            servicio.cantidad_menu is not null
                            or servicio.tipo_preparacion = 'preparar_en_evento'
                          )
                          then '[]'::jsonb
                        else coalesce((
                          select pg_catalog.jsonb_agg(
                            producto.value || pg_catalog.jsonb_build_object(
                              'tipo_preparacion', producto_asignacion.tipo_preparacion
                            )
                            order by producto.ordinality
                          )
                          from pg_catalog.jsonb_array_elements(
                            coalesce(asignacion.value->'productos', '[]'::jsonb)
                          ) with ordinality as producto(value, ordinality)
                          left join public.productos_asignacion as producto_asignacion
                            on producto_asignacion.asignacion_id = servicio.id
                            and producto_asignacion.producto_id =
                              (producto.value->>'producto_id')::uuid
                        ), '[]'::jsonb)
                      end
                    )
                    order by asignacion.ordinality
                  )
                  from pg_catalog.jsonb_array_elements(
                    coalesce(jornada.value->'asignaciones', '[]'::jsonb)
                  ) with ordinality as asignacion(value, ordinality)
                  join public.asignaciones_servicio as servicio
                    on servicio.id = (asignacion.value->>'id')::uuid
                ), '[]'::jsonb)
              )
              order by jornada.ordinality
            )
            from pg_catalog.jsonb_array_elements(
              coalesce(evento.value->'jornadas', '[]'::jsonb)
            ) with ordinality as jornada(value, ordinality)
          ), '[]'::jsonb)
        )
        order by evento.ordinality
      ),
      '[]'::jsonb
    )
    from pg_catalog.jsonb_array_elements(v_eventos) with ordinality as evento(value, ordinality)
  );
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
  v_evento jsonb;
begin
  v_evento := public.consultar_evento_personal_base(p_clave, p_correo);
  if v_evento is null then
    return null;
  end if;

  return pg_catalog.jsonb_set(
    v_evento,
    '{jornadas}',
    coalesce((
      select pg_catalog.jsonb_agg(
        pg_catalog.jsonb_set(
          jornada.value,
          '{asignaciones}',
          coalesce((
            select pg_catalog.jsonb_agg(
              asignacion.value || pg_catalog.jsonb_build_object(
                'menu_id', servicio.menu_id,
                'cantidad_menu', servicio.cantidad_menu,
                'tipo_preparacion', servicio.tipo_preparacion,
                'menu', case
                  when servicio.menu_id is null then asignacion.value->'menu'
                  else coalesce(asignacion.value->'menu', '{}'::jsonb)
                    || pg_catalog.jsonb_build_object(
                      'cantidad', servicio.cantidad_menu,
                      'tipo_preparacion', servicio.tipo_preparacion,
                      'productos', coalesce((
                        select pg_catalog.jsonb_agg(
                          producto.value || pg_catalog.jsonb_build_object(
                            'tipo_preparacion',
                            coalesce(producto_asignacion.tipo_preparacion, servicio.tipo_preparacion)
                          )
                          order by producto.ordinality
                        )
                        from pg_catalog.jsonb_array_elements(
                          coalesce(asignacion.value #> '{menu,productos}', '[]'::jsonb)
                        ) with ordinality as producto(value, ordinality)
                        left join public.productos_asignacion as producto_asignacion
                          on producto_asignacion.asignacion_id = servicio.id
                          and producto_asignacion.producto_id = (producto.value->>'id')::uuid
                      ), '[]'::jsonb)
                    )
                end
              )
              order by asignacion.ordinality
            )
            from pg_catalog.jsonb_array_elements(
              coalesce(jornada.value->'asignaciones', '[]'::jsonb)
            ) with ordinality as asignacion(value, ordinality)
            join public.asignaciones_servicio as servicio
              on servicio.id = (asignacion.value->>'id')::uuid
          ), '[]'::jsonb)
        )
        order by jornada.ordinality
      )
      from pg_catalog.jsonb_array_elements(
        coalesce(v_evento->'jornadas', '[]'::jsonb)
      ) with ordinality as jornada(value, ordinality)
    ), '[]'::jsonb)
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
begin
  v_asignacion_id := public.asignar_menu_a_jornada_con_cantidades_base(
    p_jornada_id,
    p_equipo_id,
    p_menu_id,
    p_cantidades
  );

  update public.asignaciones_servicio
  set cantidad_menu = null,
      tipo_preparacion = 'llevar'
  where id = v_asignacion_id;

  return v_asignacion_id;
end;
$$;

revoke all on function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) from public, anon, authenticated;
grant execute on function public.crear_evento_completo(
  text, text, text, text, integer, integer, boolean, jsonb
) to authenticated;

revoke all on function public.listar_eventos_panel_con_preparacion()
  from public, anon, authenticated;
grant execute on function public.listar_eventos_panel_con_preparacion()
  to authenticated;

revoke all on function public.consultar_evento_personal(text, text)
  from public, anon, authenticated;
grant execute on function public.consultar_evento_personal(text, text)
  to anon, authenticated;

revoke all on function public.asignar_menu_a_jornada_con_cantidades(
  uuid, uuid, uuid, jsonb
) from public, anon, authenticated;
grant execute on function public.asignar_menu_a_jornada_con_cantidades(
  uuid, uuid, uuid, jsonb
) to authenticated;
