create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

alter function public.usuario_tiene_rol(public.rol_usuario[]) set schema private;
alter function public.usuario_es_integrante_del_equipo(uuid) set schema private;
alter function public.usuario_tiene_acceso_asignacion(uuid) set schema private;
alter function public.usuario_tiene_acceso_orden(uuid) set schema private;

revoke all on function private.usuario_tiene_rol(public.rol_usuario[]) from public, anon, authenticated;
revoke all on function private.usuario_es_integrante_del_equipo(uuid) from public, anon, authenticated;
revoke all on function private.usuario_tiene_acceso_asignacion(uuid) from public, anon, authenticated;
revoke all on function private.usuario_tiene_acceso_orden(uuid) from public, anon, authenticated;

grant execute on function private.usuario_tiene_rol(public.rol_usuario[]) to authenticated;
grant execute on function private.usuario_es_integrante_del_equipo(uuid) to authenticated;
grant execute on function private.usuario_tiene_acceso_asignacion(uuid) to authenticated;
grant execute on function private.usuario_tiene_acceso_orden(uuid) to authenticated;
