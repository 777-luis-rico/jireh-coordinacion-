create type public.rol_usuario as enum (
  'administrador',
  'coordinador',
  'mesero',
  'cocina'
);

create type public.tipo_producto as enum (
  'platillo',
  'combo',
  'bebida'
);

create type public.estado_evento as enum (
  'borrador',
  'programado',
  'activo',
  'finalizado',
  'cancelado'
);

create type public.estado_orden as enum (
  'pendiente',
  'recibida_por_cocina',
  'en_preparacion',
  'lista_para_entregar',
  'entregada',
  'cancelada'
);

create type public.tipo_modificacion as enum (
  'preferencia',
  'preparacion',
  'alergia_restriccion'
);

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre_completo text not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.perfiles_roles (
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  rol public.rol_usuario not null,
  primary key (perfil_id, rol)
);

create function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre_completo)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nombre_completo'), ''),
      new.email,
      new.phone,
      new.id::text
    )
  );

  return new;
end;
$$;

create trigger auth_users_crear_perfil
after insert on auth.users
for each row execute function public.crear_perfil_nuevo_usuario();

create table public.trabajadores (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid unique references public.perfiles (id) on delete set null,
  nombre_completo text not null,
  telefono text,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.equipos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  descripcion text,
  coordinador_id uuid references public.trabajadores (id) on delete set null,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.integrantes_equipos (
  equipo_id uuid not null references public.equipos (id) on delete cascade,
  trabajador_id uuid not null references public.trabajadores (id) on delete cascade,
  asignado_en timestamptz not null default now(),
  primary key (equipo_id, trabajador_id)
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null,
  descripcion text,
  fecha_inicio date not null,
  fecha_fin date,
  ubicacion text not null,
  estado public.estado_evento not null default 'borrador',
  coordinador_id uuid references public.trabajadores (id) on delete set null,
  creado_por uuid references public.perfiles (id) on delete set null default auth.uid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint eventos_fechas_validas check (
    fecha_fin is null or fecha_fin >= fecha_inicio
  )
);

create table public.jornadas (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete restrict,
  nombre text not null,
  descripcion text,
  inicia_en timestamptz not null,
  termina_en timestamptz not null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint jornadas_horario_valido check (termina_en > inicia_en),
  constraint jornadas_evento_nombre_unico unique (evento_id, nombre)
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  descripcion text,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  tipo public.tipo_producto not null,
  categoria_id uuid references public.categorias (id) on delete set null,
  ruta_imagen text,
  precio numeric(12, 2) check (precio is null or precio >= 0),
  activo boolean not null default true,
  creado_por uuid references public.perfiles (id) on delete set null default auth.uid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint productos_ruta_imagen_no_vacia check (
    ruta_imagen is null or length(trim(ruta_imagen)) > 0
  )
);

create table public.ingredientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.producto_ingredientes (
  producto_id uuid not null references public.productos (id) on delete cascade,
  ingrediente_id uuid not null references public.ingredientes (id) on delete restrict,
  primary key (producto_id, ingrediente_id)
);

create table public.componentes_combo (
  combo_id uuid not null references public.productos (id) on delete restrict,
  producto_id uuid not null references public.productos (id) on delete restrict,
  cantidad integer not null default 1 check (cantidad > 0),
  primary key (combo_id, producto_id),
  constraint componentes_combo_no_autorreferencia check (combo_id <> producto_id)
);

create table public.menus (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  activo boolean not null default true,
  creado_por uuid references public.perfiles (id) on delete set null default auth.uid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.productos_menu (
  menu_id uuid not null references public.menus (id) on delete cascade,
  producto_id uuid not null references public.productos (id) on delete restrict,
  activo boolean not null default true,
  precio numeric(12, 2) check (precio is null or precio >= 0),
  primary key (menu_id, producto_id)
);

create table public.modificaciones_permitidas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo public.tipo_modificacion not null,
  descripcion text,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  constraint modificaciones_permitidas_nombre_tipo_unico unique (nombre, tipo)
);

create table public.producto_modificaciones (
  producto_id uuid not null references public.productos (id) on delete cascade,
  modificacion_id uuid not null references public.modificaciones_permitidas (id) on delete restrict,
  primary key (producto_id, modificacion_id)
);

create table public.asignaciones_servicio (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete restrict,
  equipo_id uuid not null references public.equipos (id) on delete restrict,
  menu_id uuid references public.menus (id) on delete set null,
  ubicacion_entrega text,
  creado_por uuid references public.perfiles (id) on delete set null default auth.uid(),
  creado_en timestamptz not null default now(),
  constraint asignaciones_jornada_equipo_unica unique (jornada_id, equipo_id)
);

create table public.personal_asignado (
  asignacion_id uuid not null references public.asignaciones_servicio (id) on delete cascade,
  trabajador_id uuid not null references public.trabajadores (id) on delete restrict,
  asignado_en timestamptz not null default now(),
  primary key (asignacion_id, trabajador_id)
);

create table public.ordenes (
  id uuid primary key default gen_random_uuid(),
  asignacion_id uuid not null references public.asignaciones_servicio (id) on delete restrict,
  mesero_id uuid not null references public.trabajadores (id) on delete restrict,
  ubicacion_entrega text not null,
  estado public.estado_orden not null default 'pendiente',
  tiempo_estimado_minutos integer check (
    tiempo_estimado_minutos is null or tiempo_estimado_minutos >= 0
  ),
  notas text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  enviado_en timestamptz not null default now(),
  entregado_en timestamptz,
  cancelado_en timestamptz
);

create table public.detalles_orden (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references public.ordenes (id) on delete restrict,
  producto_id uuid references public.productos (id) on delete set null,
  nombre_producto text not null,
  descripcion_producto text,
  precio_unitario numeric(12, 2) not null check (precio_unitario >= 0),
  cantidad integer not null check (cantidad > 0),
  creado_en timestamptz not null default now()
);

create table public.modificaciones_solicitadas (
  id uuid primary key default gen_random_uuid(),
  detalle_orden_id uuid not null references public.detalles_orden (id) on delete restrict,
  modificacion_id uuid references public.modificaciones_permitidas (id) on delete set null,
  tipo public.tipo_modificacion not null,
  descripcion text not null,
  creado_en timestamptz not null default now(),
  constraint modificaciones_solicitadas_descripcion_no_vacia check (
    length(trim(descripcion)) > 0
  )
);

create table public.historial_estados_orden (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references public.ordenes (id) on delete restrict,
  estado public.estado_orden not null,
  cambiado_por uuid references public.perfiles (id) on delete set null default auth.uid(),
  cambiado_en timestamptz not null default now(),
  nota text
);

create table public.historial_cambios_orden (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references public.ordenes (id) on delete restrict,
  cambiado_por uuid references public.perfiles (id) on delete set null default auth.uid(),
  cambiado_en timestamptz not null default now(),
  motivo text not null,
  cambios jsonb not null,
  constraint historial_cambios_motivo_no_vacio check (length(trim(motivo)) > 0)
);

create index trabajadores_perfil_id_idx on public.trabajadores (perfil_id);
create index integrantes_equipos_trabajador_idx on public.integrantes_equipos (trabajador_id);
create index eventos_estado_fecha_idx on public.eventos (estado, fecha_inicio);
create index jornadas_evento_inicio_idx on public.jornadas (evento_id, inicia_en);
create index productos_categoria_activo_idx on public.productos (categoria_id, activo);
create index productos_menu_producto_idx on public.productos_menu (producto_id);
create index asignaciones_equipo_idx on public.asignaciones_servicio (equipo_id);
create index personal_asignado_trabajador_idx on public.personal_asignado (trabajador_id);
create index ordenes_asignacion_estado_idx on public.ordenes (asignacion_id, estado, creado_en desc);
create index ordenes_mesero_creado_idx on public.ordenes (mesero_id, creado_en desc);
create index detalles_orden_orden_idx on public.detalles_orden (orden_id);
create index modificaciones_solicitadas_detalle_idx on public.modificaciones_solicitadas (detalle_orden_id);
create index historial_estados_orden_orden_idx on public.historial_estados_orden (orden_id, cambiado_en desc);
create index historial_cambios_orden_orden_idx on public.historial_cambios_orden (orden_id, cambiado_en desc);

create function public.usuario_tiene_rol(roles_permitidos public.rol_usuario[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfiles_roles as pr
    join public.perfiles as p on p.id = pr.perfil_id
    where pr.perfil_id = (select auth.uid())
      and pr.rol = any (roles_permitidos)
      and p.activo
  );
$$;

create function public.usuario_es_integrante_del_equipo(equipo uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.trabajadores as t
    join public.integrantes_equipos as ie on ie.trabajador_id = t.id
    where t.perfil_id = (select auth.uid())
      and t.activo
      and ie.equipo_id = equipo
  );
$$;

create function public.usuario_tiene_acceso_asignacion(asignacion uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.asignaciones_servicio as a
    join public.personal_asignado as pa on pa.asignacion_id = a.id
    join public.trabajadores as t on t.id = pa.trabajador_id
    where a.id = asignacion
      and t.perfil_id = (select auth.uid())
      and t.activo
  )
  or exists (
    select 1
    from public.asignaciones_servicio as a
    join public.equipos as e on e.id = a.equipo_id
    join public.trabajadores as t on t.id = e.coordinador_id
    where a.id = asignacion
      and t.perfil_id = (select auth.uid())
      and t.activo
  );
$$;

create function public.usuario_tiene_acceso_orden(orden uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.ordenes as o
    join public.asignaciones_servicio as a on a.id = o.asignacion_id
    where o.id = orden
      and (
        public.usuario_tiene_acceso_asignacion(a.id)
        or exists (
          select 1
          from public.trabajadores as t
          where t.id = o.mesero_id
            and t.perfil_id = (select auth.uid())
            and t.activo
        )
      )
  );
$$;

revoke all on function public.usuario_tiene_rol(public.rol_usuario[]) from public;
revoke all on function public.usuario_es_integrante_del_equipo(uuid) from public;
revoke all on function public.usuario_tiene_acceso_asignacion(uuid) from public;
revoke all on function public.usuario_tiene_acceso_orden(uuid) from public;
grant execute on function public.usuario_tiene_rol(public.rol_usuario[]) to authenticated;
grant execute on function public.usuario_es_integrante_del_equipo(uuid) to authenticated;
grant execute on function public.usuario_tiene_acceso_asignacion(uuid) to authenticated;
grant execute on function public.usuario_tiene_acceso_orden(uuid) to authenticated;

create function public.registrar_historial_estado_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.historial_estados_orden (orden_id, estado, cambiado_por)
    values (new.id, new.estado, auth.uid());
  elsif new.estado is distinct from old.estado then
    insert into public.historial_estados_orden (orden_id, estado, cambiado_por)
    values (new.id, new.estado, auth.uid());
  end if;

  return new;
end;
$$;

create function public.validar_cambio_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.tiempo_estimado_minutos is distinct from old.tiempo_estimado_minutos
    and not (
      public.usuario_tiene_rol(array['cocina', 'administrador', 'coordinador']::public.rol_usuario[])
    )
  then
    raise exception 'Solo cocina o coordinación puede cambiar el tiempo estimado';
  end if;

  if new.estado is distinct from old.estado then
    if old.estado in ('entregada', 'cancelada') then
      raise exception 'No se puede cambiar una orden finalizada';
    elsif public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]) then
      null;
    elsif public.usuario_tiene_rol(array['cocina']::public.rol_usuario[]) then
      if not (
        (old.estado = 'pendiente' and new.estado = 'recibida_por_cocina')
        or (old.estado = 'recibida_por_cocina' and new.estado = 'en_preparacion')
        or (old.estado = 'en_preparacion' and new.estado = 'lista_para_entregar')
      ) then
        raise exception 'Transición de estado no permitida para cocina';
      end if;
    elsif public.usuario_tiene_rol(array['mesero']::public.rol_usuario[]) then
      if not (
        (old.estado = 'lista_para_entregar' and new.estado = 'entregada')
        or (
          old.estado = 'pendiente'
          and new.estado = 'cancelada'
          and exists (
            select 1
            from public.trabajadores as t
            where t.id = old.mesero_id
              and t.perfil_id = (select auth.uid())
              and t.activo
          )
        )
      ) then
        raise exception 'Transición de estado no permitida para mesero';
      end if;
    else
      raise exception 'No tienes permiso para cambiar el estado de esta orden';
    end if;

    if new.estado = 'entregada' then
      new.entregado_en = now();
    elsif new.estado = 'cancelada' then
      new.cancelado_en = now();
    end if;
  end if;

  return new;
end;
$$;

create trigger ordenes_validar_cambio
before update of estado, tiempo_estimado_minutos on public.ordenes
for each row execute function public.validar_cambio_orden();

create trigger ordenes_registrar_historial_estado
after insert or update on public.ordenes
for each row execute function public.registrar_historial_estado_orden();

create function public.actualizar_fecha_modificacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

create trigger perfiles_actualizar_fecha
before update on public.perfiles
for each row execute function public.actualizar_fecha_modificacion();
create trigger trabajadores_actualizar_fecha
before update on public.trabajadores
for each row execute function public.actualizar_fecha_modificacion();
create trigger equipos_actualizar_fecha
before update on public.equipos
for each row execute function public.actualizar_fecha_modificacion();
create trigger eventos_actualizar_fecha
before update on public.eventos
for each row execute function public.actualizar_fecha_modificacion();
create trigger jornadas_actualizar_fecha
before update on public.jornadas
for each row execute function public.actualizar_fecha_modificacion();
create trigger productos_actualizar_fecha
before update on public.productos
for each row execute function public.actualizar_fecha_modificacion();
create trigger menus_actualizar_fecha
before update on public.menus
for each row execute function public.actualizar_fecha_modificacion();
create trigger ordenes_actualizar_fecha
before update on public.ordenes
for each row execute function public.actualizar_fecha_modificacion();

alter table public.perfiles enable row level security;
alter table public.perfiles_roles enable row level security;
alter table public.trabajadores enable row level security;
alter table public.equipos enable row level security;
alter table public.integrantes_equipos enable row level security;
alter table public.eventos enable row level security;
alter table public.jornadas enable row level security;
alter table public.categorias enable row level security;
alter table public.productos enable row level security;
alter table public.ingredientes enable row level security;
alter table public.producto_ingredientes enable row level security;
alter table public.componentes_combo enable row level security;
alter table public.menus enable row level security;
alter table public.productos_menu enable row level security;
alter table public.modificaciones_permitidas enable row level security;
alter table public.producto_modificaciones enable row level security;
alter table public.asignaciones_servicio enable row level security;
alter table public.personal_asignado enable row level security;
alter table public.ordenes enable row level security;
alter table public.detalles_orden enable row level security;
alter table public.modificaciones_solicitadas enable row level security;
alter table public.historial_estados_orden enable row level security;
alter table public.historial_cambios_orden enable row level security;

revoke all on
  public.perfiles,
  public.perfiles_roles,
  public.trabajadores,
  public.equipos,
  public.integrantes_equipos,
  public.eventos,
  public.jornadas,
  public.categorias,
  public.productos,
  public.ingredientes,
  public.producto_ingredientes,
  public.componentes_combo,
  public.menus,
  public.productos_menu,
  public.modificaciones_permitidas,
  public.producto_modificaciones,
  public.asignaciones_servicio,
  public.personal_asignado,
  public.ordenes,
  public.detalles_orden,
  public.modificaciones_solicitadas,
  public.historial_estados_orden,
  public.historial_cambios_orden
from anon, authenticated;
grant select on
  public.perfiles,
  public.perfiles_roles,
  public.trabajadores,
  public.equipos,
  public.integrantes_equipos,
  public.eventos,
  public.jornadas,
  public.categorias,
  public.productos,
  public.ingredientes,
  public.producto_ingredientes,
  public.componentes_combo,
  public.menus,
  public.productos_menu,
  public.modificaciones_permitidas,
  public.producto_modificaciones,
  public.asignaciones_servicio,
  public.personal_asignado,
  public.ordenes,
  public.detalles_orden,
  public.modificaciones_solicitadas,
  public.historial_estados_orden,
  public.historial_cambios_orden
to authenticated;

grant insert, update on
  public.perfiles,
  public.trabajadores,
  public.equipos,
  public.integrantes_equipos,
  public.eventos,
  public.jornadas,
  public.categorias,
  public.productos,
  public.ingredientes,
  public.producto_ingredientes,
  public.componentes_combo,
  public.menus,
  public.productos_menu,
  public.modificaciones_permitidas,
  public.producto_modificaciones,
  public.asignaciones_servicio,
  public.personal_asignado,
  public.ordenes,
  public.detalles_orden,
  public.modificaciones_solicitadas,
  public.historial_cambios_orden
to authenticated;

revoke update on public.perfiles from authenticated;
grant update (nombre_completo) on public.perfiles to authenticated;
grant insert, delete on public.perfiles_roles to authenticated;
revoke update on public.ordenes from authenticated;
grant update (estado, tiempo_estimado_minutos) on public.ordenes to authenticated;

create policy perfiles_roles_leer_propio_o_admin
on public.perfiles_roles for select to authenticated
using (
  perfil_id = (select auth.uid())
  or (select public.usuario_tiene_rol(array['administrador']::public.rol_usuario[]))
);

create policy perfiles_leer_propio_o_admin
on public.perfiles for select to authenticated
using (
  id = (select auth.uid())
  or (select public.usuario_tiene_rol(array['administrador']::public.rol_usuario[]))
);

create policy perfiles_actualizar_propio
on public.perfiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy perfiles_roles_admin_gestionar
on public.perfiles_roles for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador']::public.rol_usuario[])));

create policy trabajadores_leer_asignados
on public.trabajadores for select to authenticated
using (
  perfil_id = (select auth.uid())
  or (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
  or exists (
    select 1
    from public.integrantes_equipos as ie
    where ie.trabajador_id = trabajadores.id
      and public.usuario_es_integrante_del_equipo(ie.equipo_id)
  )
);

create policy trabajadores_admin_coordinador_gestionar
on public.trabajadores for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy equipos_leer_asignados
on public.equipos for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
  or public.usuario_es_integrante_del_equipo(id)
);

create policy equipos_admin_coordinador_gestionar
on public.equipos for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy integrantes_equipos_leer_equipo
on public.integrantes_equipos for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
  or public.usuario_es_integrante_del_equipo(equipo_id)
);

create policy integrantes_equipos_admin_coordinador_gestionar
on public.integrantes_equipos for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy eventos_admin_coordinador_gestionar
on public.eventos for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy eventos_equipo_asignado_leer
on public.eventos for select to authenticated
using (
  exists (
    select 1
    from public.jornadas as j
    join public.asignaciones_servicio as a on a.jornada_id = j.id
    where j.evento_id = eventos.id
      and public.usuario_tiene_acceso_asignacion(a.id)
  )
);

create policy jornadas_admin_coordinador_gestionar
on public.jornadas for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy jornadas_equipo_asignado_leer
on public.jornadas for select to authenticated
using (
  exists (
    select 1
    from public.asignaciones_servicio as a
    where a.jornada_id = jornadas.id
      and public.usuario_tiene_acceso_asignacion(a.id)
  )
);

create policy categorias_personal_leer
on public.categorias for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy categorias_admin_coordinador_gestionar
on public.categorias for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy productos_personal_leer
on public.productos for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy productos_admin_coordinador_gestionar
on public.productos for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy ingredientes_personal_leer
on public.ingredientes for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy ingredientes_admin_coordinador_gestionar
on public.ingredientes for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy producto_ingredientes_personal_leer
on public.producto_ingredientes for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy producto_ingredientes_admin_coordinador_gestionar
on public.producto_ingredientes for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy componentes_combo_personal_leer
on public.componentes_combo for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy componentes_combo_admin_coordinador_gestionar
on public.componentes_combo for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy menus_personal_leer
on public.menus for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy menus_admin_coordinador_gestionar
on public.menus for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy productos_menu_personal_leer
on public.productos_menu for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy productos_menu_admin_coordinador_gestionar
on public.productos_menu for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy modificaciones_permitidas_personal_leer
on public.modificaciones_permitidas for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy modificaciones_permitidas_admin_coordinador_gestionar
on public.modificaciones_permitidas for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy producto_modificaciones_personal_leer
on public.producto_modificaciones for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador', 'mesero', 'cocina']::public.rol_usuario[]))
);

create policy producto_modificaciones_admin_coordinador_gestionar
on public.producto_modificaciones for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy asignaciones_admin_coordinador_gestionar
on public.asignaciones_servicio for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy asignaciones_equipo_personal_leer
on public.asignaciones_servicio for select to authenticated
using (public.usuario_tiene_acceso_asignacion(id));

create policy personal_asignado_equipo_personal_leer
on public.personal_asignado for select to authenticated
using (
  (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
  or public.usuario_tiene_acceso_asignacion(asignacion_id)
);

create policy personal_asignado_admin_coordinador_gestionar
on public.personal_asignado for all to authenticated
using ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])))
with check ((select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[])));

create policy ordenes_leer_asignacion_o_propietario
on public.ordenes for select to authenticated
using (
  public.usuario_tiene_acceso_asignacion(asignacion_id)
  or exists (
    select 1
    from public.trabajadores as t
    where t.id = mesero_id
      and t.perfil_id = (select auth.uid())
      and t.activo
  )
  or (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
);

create policy ordenes_mesero_crear_en_asignacion
on public.ordenes for insert to authenticated
with check (
  exists (
    select 1
    from public.trabajadores as t
    where t.id = mesero_id
      and t.perfil_id = (select auth.uid())
      and t.activo
  )
  and public.usuario_tiene_acceso_asignacion(asignacion_id)
  and (select public.usuario_tiene_rol(array['mesero']::public.rol_usuario[]))
  and estado = 'pendiente'
  and tiempo_estimado_minutos is null
  and entregado_en is null
  and cancelado_en is null
);

create policy ordenes_personal_actualizar_estado
on public.ordenes for update to authenticated
using (
  public.usuario_tiene_acceso_asignacion(asignacion_id)
  or (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
)
with check (
  public.usuario_tiene_acceso_asignacion(asignacion_id)
  or (select public.usuario_tiene_rol(array['administrador', 'coordinador']::public.rol_usuario[]))
);

create policy detalles_orden_leer_orden
on public.detalles_orden for select to authenticated
using (public.usuario_tiene_acceso_orden(orden_id));

create policy detalles_orden_mesero_crear
on public.detalles_orden for insert to authenticated
with check (
  exists (
    select 1
    from public.ordenes as o
    join public.trabajadores as t on t.id = o.mesero_id
    where o.id = orden_id
      and o.estado = 'pendiente'
      and t.perfil_id = (select auth.uid())
      and t.activo
  )
);

create policy modificaciones_solicitadas_leer_orden
on public.modificaciones_solicitadas for select to authenticated
using (
  exists (
    select 1
    from public.detalles_orden as d
    where d.id = detalle_orden_id
      and public.usuario_tiene_acceso_orden(d.orden_id)
  )
);

create policy modificaciones_solicitadas_mesero_crear
on public.modificaciones_solicitadas for insert to authenticated
with check (
  exists (
    select 1
    from public.detalles_orden as d
    join public.ordenes as o on o.id = d.orden_id
    join public.trabajadores as t on t.id = o.mesero_id
    where d.id = detalle_orden_id
      and o.estado = 'pendiente'
      and t.perfil_id = (select auth.uid())
      and t.activo
  )
);

create policy historial_estados_orden_leer_orden
on public.historial_estados_orden for select to authenticated
using (public.usuario_tiene_acceso_orden(orden_id));

create policy historial_cambios_orden_leer_orden
on public.historial_cambios_orden for select to authenticated
using (public.usuario_tiene_acceso_orden(orden_id));

create policy historial_cambios_orden_motivo_y_cambios
on public.historial_cambios_orden for insert to authenticated
with check (
  cambiado_por = (select auth.uid())
  and public.usuario_tiene_acceso_orden(orden_id)
);

grant usage on type public.rol_usuario to authenticated;
grant usage on type public.tipo_producto to authenticated;
grant usage on type public.estado_evento to authenticated;
grant usage on type public.estado_orden to authenticated;
grant usage on type public.tipo_modificacion to authenticated;

revoke all on function public.registrar_historial_estado_orden() from public, anon, authenticated;
revoke all on function public.validar_cambio_orden() from public, anon, authenticated;
revoke all on function public.actualizar_fecha_modificacion() from public, anon, authenticated;
revoke all on function public.crear_perfil_nuevo_usuario() from public, anon, authenticated;
