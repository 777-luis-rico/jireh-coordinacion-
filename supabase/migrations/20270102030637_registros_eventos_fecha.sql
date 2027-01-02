create or replace function public.listar_registros_cobros_coordinador()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_registros jsonb;
begin
  if auth.uid() is null
    or not private.usuario_tiene_rol(
      array['administrador', 'coordinador']::public.rol_usuario[]
    )
  then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'mensaje', 'No tienes permiso para consultar los registros de cobro.'
    );
  end if;

  with cuentas_registro as (
    select
      cuenta.id,
      cuenta.pagador,
      cuenta.estado,
      cuenta.metodo_pago,
      cuenta.cobrado_en,
      orden.id as orden_id,
      orden.tipo_orden,
      orden.cuentas_separadas,
      orden.ubicacion_entrega,
      orden.creado_en,
      evento.id as evento_id,
      evento.nombre as evento,
      evento.fecha_inicio as evento_fecha_inicio,
      evento.fecha_fin as evento_fecha_fin,
      mesero.nombre_completo as mesero,
      coalesce(
        pg_catalog.sum(detalle.precio_unitario * detalle.cantidad),
        0
      ) as total
    from public.cuentas_cobro as cuenta
    join public.ordenes as orden
      on orden.id = cuenta.orden_id
    join public.asignaciones_servicio as asignacion
      on asignacion.id = orden.asignacion_id
    join public.jornadas as jornada
      on jornada.id = asignacion.jornada_id
    join public.eventos as evento
      on evento.id = jornada.evento_id
    join public.trabajadores as mesero
      on mesero.id = orden.mesero_id
    left join public.detalles_orden as detalle
      on detalle.cuenta_cobro_id = cuenta.id
    where orden.estado <> 'cancelada'::public.estado_orden
      and cuenta.estado <> 'cancelada'
    group by
      cuenta.id,
      orden.id,
      evento.id,
      evento.fecha_inicio,
      evento.fecha_fin,
      mesero.id
  )
  select pg_catalog.jsonb_build_object(
    'ok', true,
    'total_vendido', coalesce(pg_catalog.sum(total), 0),
    'total_cobrado', coalesce(
      pg_catalog.sum(total) filter (where estado = 'pagada'),
      0
    ),
    'total_pendiente', coalesce(
      pg_catalog.sum(total) filter (where estado = 'pendiente'),
      0
    ),
    'total_por_verificar', coalesce(
      pg_catalog.sum(total) filter (where estado = 'por_verificar'),
      0
    ),
    'registros', coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', id,
          'orden_id', orden_id,
          'pagador', pagador,
          'estado', estado,
          'metodo_pago', metodo_pago,
          'cobrado_en', cobrado_en,
          'tipo_orden', tipo_orden,
          'cuentas_separadas', cuentas_separadas,
          'ubicacion_entrega', ubicacion_entrega,
          'creado_en', creado_en,
          'evento_id', evento_id,
          'evento', evento,
          'evento_fecha_inicio', evento_fecha_inicio,
          'evento_fecha_fin', evento_fecha_fin,
          'mesero', mesero,
          'total', total,
          'items', (
            select coalesce(
              pg_catalog.jsonb_agg(
                pg_catalog.jsonb_build_object(
                  'nombre', detalle.nombre_producto,
                  'cantidad', detalle.cantidad,
                  'precio_unitario', detalle.precio_unitario,
                  'personalizaciones', coalesce((
                    select pg_catalog.jsonb_agg(
                      modificacion.descripcion order by modificacion.creado_en
                    )
                    from public.modificaciones_solicitadas as modificacion
                    where modificacion.detalle_orden_id = detalle.id
                  ), '[]'::jsonb)
                )
                order by detalle.creado_en, detalle.id
              ),
              '[]'::jsonb
            )
            from public.detalles_orden as detalle
            where detalle.cuenta_cobro_id = cuentas_registro.id
          )
        )
        order by cobrado_en desc nulls last, creado_en desc
      ),
      '[]'::jsonb
    )
  )
  into v_registros
  from cuentas_registro;

  return v_registros;
end;
$$;
