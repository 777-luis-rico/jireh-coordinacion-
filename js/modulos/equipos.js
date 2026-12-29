import { clienteSupabase } from "../configuracion/supabase.js";
import { DOM } from "../ui/elementos.js";
import { crearElemento, mostrarEstado, mostrarToastCatalogo } from "../ui/utilidades.js";

let equiposDisponibles = [];
let equiposActuales = [];
let equipoGestionadoId = null;
let integranteEditando = null;

export function obtenerEquiposDisponibles() {
    return equiposDisponibles;
}

export function obtenerEquiposActuales() {
    return equiposActuales;
}

function obtenerEstadoGestion() {
    return DOM.equipos.vistaGestionIntegrantes.querySelector(".estado-equipos")
        ?? DOM.equipos.estadoLista;
}

function obtenerRolesIntegrante(integrante) {
    return Array.isArray(integrante.roles)
        ? integrante.roles.filter((rol) => rol === "mesero" || rol === "cocina")
        : [];
}

function crearBadgeRolIntegrante(rol) {
    const esCocina = rol === "cocina";
    return crearElemento(
        "span",
        `badge-rol-integrante ${esCocina ? "rol-cocina" : "rol-mesero"}`,
        esCocina ? "Cocinero" : "Mesero"
    );
}

function crearAvatarIntegrante(integrante) {
    const nombre = integrante.nombre_completo?.trim() ?? "";
    const inicial = Array.from(nombre)[0]?.toLocaleUpperCase("es-MX") ?? "?";
    return crearElemento("span", "avatar-integrante-equipo", inicial);
}

function crearTarjetaEquipo(equipo) {
    const item = crearElemento("li", "elemento-equipo");
    const tarjeta = crearElemento("article", "tarjeta-equipo");
    const contenido = crearElemento("div", "contenido-tarjeta-equipo");
    const integrantes = Array.isArray(equipo.integrantes) ? equipo.integrantes : [];
    const cabecera = crearElemento("div", "cabecera-tarjeta-equipo");
    cabecera.append(
        crearElemento("h2", "", equipo.nombre),
        crearElemento(
            "span",
            `estado-equipo ${equipo.activo ? "estado-equipo-activo" : "estado-equipo-inactivo"}`,
            equipo.activo ? "Activo" : "Inactivo"
        )
    );
    contenido.append(cabecera);
    contenido.append(crearElemento(
        "p",
        "descripcion-tarjeta-equipo",
        equipo.descripcion || "Sin descripción"
    ));

    const conteoRoles = {
        mesero: integrantes.filter((integrante) => obtenerRolesIntegrante(integrante).includes("mesero")).length,
        cocina: integrantes.filter((integrante) => obtenerRolesIntegrante(integrante).includes("cocina")).length
    };
    const resumenRoles = [];
    if (conteoRoles.mesero) {
        resumenRoles.push(`${conteoRoles.mesero} ${conteoRoles.mesero === 1 ? "mesero" : "meseros"}`);
    }
    if (conteoRoles.cocina) {
        resumenRoles.push(`${conteoRoles.cocina} ${conteoRoles.cocina === 1 ? "cocinero" : "cocineros"}`);
    }
    contenido.append(crearElemento(
        "p",
        "resumen-equipo",
        `${integrantes.length} ${integrantes.length === 1 ? "integrante" : "integrantes"}${resumenRoles.length ? ` • ${resumenRoles.join(", ")}` : ""}`
    ));

    const listaMiembros = crearElemento("ul", "resumen-miembros-equipo");
    if (integrantes.length) {
        integrantes.forEach((integrante) => {
            const miembro = crearElemento("li", "miembro-resumen-equipo");
            const datos = crearElemento("div", "datos-miembro-resumen");
            datos.append(
                crearElemento("strong", "", integrante.nombre_completo),
                crearElemento("span", "", integrante.correo || "Sin correo")
            );
            miembro.append(crearAvatarIntegrante(integrante), datos);
            const insignias = crearElemento("div", "roles-resumen-equipo");
            const roles = obtenerRolesIntegrante(integrante);
            if (roles.length) {
                roles.forEach((rol) => insignias.append(crearBadgeRolIntegrante(rol)));
            } else {
                insignias.append(crearElemento("span", "badge-rol-integrante", "Sin rol"));
            }
            miembro.append(insignias);
            listaMiembros.append(miembro);
        });
    } else {
        listaMiembros.append(crearElemento(
            "li",
            "sin-miembros-equipo",
            "Sin integrantes asignados todavía. Haz clic en gestionar para añadir personal."
        ));
    }
    contenido.append(listaMiembros);

    const acciones = crearElemento("div", "acciones-equipo");
    const botonGestionar = crearElemento("button", "boton boton-gestionar-equipo", "Gestionar integrantes");
    botonGestionar.type = "button";
    botonGestionar.dataset.gestionarEquipo = equipo.id;
    const botonEditar = crearElemento("button", "boton boton-editar-equipo", "Editar");
    botonEditar.type = "button";
    botonEditar.dataset.editarEquipo = equipo.id;
    const botonEliminar = crearElemento("button", "boton boton-eliminar-equipo", "Eliminar");
    botonEliminar.type = "button";
    botonEliminar.dataset.eliminarEquipo = equipo.id;
    acciones.append(botonGestionar, botonEditar, botonEliminar);

    const formulario = crearElemento("form", "formulario-editar-equipo");
    formulario.dataset.formularioEquipo = "true";
    formulario.dataset.equipoId = equipo.id;
    formulario.hidden = true;
    const campoNombre = crearElemento("label", "campo-evento");
    campoNombre.append(crearElemento("span", "", "Nombre del equipo"));
    const nombre = crearElemento("input");
    nombre.name = "nombre";
    nombre.type = "text";
    nombre.maxLength = 80;
    nombre.required = true;
    nombre.value = equipo.nombre;
    campoNombre.append(nombre);
    const campoDescripcion = crearElemento("label", "campo-evento");
    campoDescripcion.append(crearElemento("span", "", "Descripción"));
    const descripcion = crearElemento("textarea");
    descripcion.name = "descripcion";
    descripcion.rows = 2;
    descripcion.maxLength = 500;
    descripcion.value = equipo.descripcion ?? "";
    campoDescripcion.append(descripcion);
    const accionesEdicion = crearElemento("div", "acciones-formulario-catalogo");
    const botonGuardar = crearElemento("button", "boton boton-primario", "Guardar cambios");
    botonGuardar.type = "submit";
    const botonCancelar = crearElemento("button", "boton boton-secundario", "Cancelar");
    botonCancelar.type = "button";
    botonCancelar.dataset.cancelarEdicionEquipo = "true";
    accionesEdicion.append(botonGuardar, botonCancelar);
    formulario.append(
        campoNombre,
        campoDescripcion,
        crearElemento("p", "estado-equipos", ""),
        accionesEdicion
    );

    tarjeta.append(contenido, acciones, formulario);
    item.append(tarjeta);
    return item;
}

function renderizarGestionIntegrantes(equipo) {
    if (!equipo || DOM.equipos.vistaGestionIntegrantes.hidden) {
        return;
    }

    DOM.equipos.vistaGestionIntegrantes.textContent = "";
    const botonVolver = crearElemento("button", "boton-volver-catalogo", "← Volver a Equipos");
    botonVolver.type = "button";
    botonVolver.dataset.volverListaEquipos = "true";
    const cabecera = crearElemento("div", "cabecera-gestion-equipo");
    const titulo = crearElemento("h1", "", `Gestionar integrantes: ${equipo.nombre}`);
    const estado = crearElemento(
        "span",
        `estado-equipo ${equipo.activo ? "estado-equipo-activo" : "estado-equipo-inactivo"}`,
        equipo.activo ? "Activo" : "Inactivo"
    );
    cabecera.append(titulo, estado);
    const integrantes = Array.isArray(equipo.integrantes) ? equipo.integrantes : [];
    const descripcion = crearElemento(
        "p",
        "descripcion-gestion-equipo",
        equipo.descripcion || "Sin descripción"
    );
    descripcion.append(document.createTextNode(` (${integrantes.length} integrantes actuales)`));

    const botonAgregar = crearElemento(
        "button",
        "boton boton-primario boton-catalogo-anadir",
        "＋ Añadir integrante"
    );
    botonAgregar.type = "button";
    botonAgregar.dataset.agregarIntegrante = "true";
    botonAgregar.disabled = !equipo.activo;
    const separador = crearElemento("div", "separador-catalogo");
    separador.append(crearElemento("span", "", `Integrantes asignados (${integrantes.length})`));
    const lista = crearElemento("ul", "lista-integrantes-gestion");

    if (integrantes.length) {
        integrantes.forEach((integrante) => {
            const fila = crearElemento("li", "fila-integrante-gestion");
            const persona = crearElemento("div", "persona-integrante-gestion");
            const datos = crearElemento("div", "datos-integrante");
            datos.append(
                crearElemento("strong", "", integrante.nombre_completo),
                crearElemento("span", "", integrante.correo || "Sin correo")
            );
            persona.append(crearAvatarIntegrante(integrante), datos);
            const roles = crearElemento("div", "roles-integrante-gestion");
            const rolesIntegrante = obtenerRolesIntegrante(integrante);
            if (rolesIntegrante.length) {
                rolesIntegrante.forEach((rol) => roles.append(crearBadgeRolIntegrante(rol)));
            } else {
                roles.append(crearElemento("span", "badge-rol-integrante", "Sin rol"));
            }
            const accionesFila = crearElemento("div", "acciones-integrante-gestion");
            const botonEditarRol = crearElemento("button", "boton boton-editar-rol", "Editar rol");
            botonEditarRol.type = "button";
            botonEditarRol.dataset.editarRolIntegrante = integrante.id;
            botonEditarRol.dataset.equipoId = equipo.id;
            const botonQuitar = crearElemento("button", "boton boton-quitar-integrante", "Quitar del equipo");
            botonQuitar.type = "button";
            botonQuitar.dataset.quitarIntegrante = integrante.id;
            botonQuitar.dataset.equipoId = equipo.id;
            botonQuitar.dataset.nombreIntegrante = integrante.nombre_completo;
            accionesFila.append(botonEditarRol, botonQuitar);
            fila.append(persona, roles, accionesFila);
            lista.append(fila);
        });
    } else {
        lista.append(crearElemento(
            "li",
            "sin-miembros-equipo",
            "Sin integrantes asignados todavía. Añade personal para comenzar."
        ));
    }

    DOM.equipos.vistaGestionIntegrantes.append(
        botonVolver,
        cabecera,
        descripcion,
        botonAgregar,
        separador,
        crearElemento("p", "estado-equipos", ""),
        lista
    );
}

function renderizarEquipos(equipos) {
    equiposActuales = equipos;
    equiposDisponibles = equipos.filter((equipo) => equipo.activo);
    DOM.equipos.lista.textContent = "";

    if (!equipos.length) {
        mostrarEstado(DOM.equipos.estadoLista, "Todavía no hay equipos. Crea el primero para comenzar.");
    } else {
        mostrarEstado(DOM.equipos.estadoLista, "");
        equipos.forEach((equipo) => DOM.equipos.lista.append(crearTarjetaEquipo(equipo)));
    }

    if (equipoGestionadoId && !DOM.equipos.vistaGestionIntegrantes.hidden) {
        const equipo = equiposActuales.find((opcion) => opcion.id === equipoGestionadoId);
        if (equipo) {
            renderizarGestionIntegrantes(equipo);
        } else {
            mostrarListaEquipos();
        }
    }
}

function mostrarErrorCargaEquipos(mensaje) {
    if (DOM.equipos.vistaGestionIntegrantes.hidden) {
        mostrarEstado(DOM.equipos.estadoLista, mensaje, true);
    } else {
        mostrarEstado(obtenerEstadoGestion(), mensaje, true);
    }
}

export async function cargarEquipos() {
    let respuesta;
    try {
        respuesta = await clienteSupabase.rpc("listar_equipos_panel");
    } catch (error) {
        console.error("Error inesperado al cargar los equipos:", error);
        equiposActuales = [];
        equiposDisponibles = [];
        mostrarErrorCargaEquipos("No se pudieron cargar los equipos. Recarga la página.");
        return false;
    }

    if (respuesta.error) {
        console.error("Error al consultar los equipos:", respuesta.error);
        equiposActuales = [];
        equiposDisponibles = [];
        mostrarErrorCargaEquipos("No se pudieron cargar los equipos. Recarga la página.");
        return false;
    }

    if (!Array.isArray(respuesta.data)) {
        console.error("La respuesta de listar_equipos_panel no es una lista:", respuesta.data);
        equiposActuales = [];
        equiposDisponibles = [];
        mostrarErrorCargaEquipos("No se pudo interpretar la lista de equipos.");
        return false;
    }

    renderizarEquipos(respuesta.data);
    return true;
}

function mostrarListaEquipos() {
    equipoGestionadoId = null;
    integranteEditando = null;
    DOM.equipos.vistaLista.hidden = false;
    DOM.equipos.vistaFormulario.hidden = true;
    DOM.equipos.vistaGestionIntegrantes.hidden = true;
    DOM.equipos.vistaFormularioIntegrante.hidden = true;
    DOM.equipos.formulario.reset();
    DOM.equipos.formularioIntegrante.reset();
    mostrarEstado(DOM.equipos.estado, "");
}

function mostrarFormularioEquipo() {
    DOM.equipos.formulario.reset();
    mostrarEstado(DOM.equipos.estado, "");
    DOM.equipos.vistaLista.hidden = true;
    DOM.equipos.vistaFormulario.hidden = false;
    DOM.equipos.vistaGestionIntegrantes.hidden = true;
    DOM.equipos.vistaFormularioIntegrante.hidden = true;
    equipoGestionadoId = null;
}

function mostrarGestionEquipo(equipoId) {
    const equipo = equiposActuales.find((opcion) => opcion.id === equipoId);
    if (!equipo) {
        mostrarEstado(DOM.equipos.estadoLista, "No se encontró el equipo seleccionado.", true);
        return;
    }

    equipoGestionadoId = equipoId;
    DOM.equipos.vistaLista.hidden = true;
    DOM.equipos.vistaFormulario.hidden = true;
    DOM.equipos.vistaGestionIntegrantes.hidden = false;
    DOM.equipos.vistaFormularioIntegrante.hidden = true;
    renderizarGestionIntegrantes(equipo);
}

function mostrarFormularioIntegrante(equipo, integrante = null) {
    integranteEditando = integrante;
    DOM.equipos.formularioIntegrante.reset();
    DOM.equipos.formularioIntegrante.dataset.equipoId = equipo.id;
    DOM.equipos.camposIntegranteNuevo.hidden = Boolean(integrante);
    DOM.equipos.datosIntegranteEdicion.hidden = !integrante;
    DOM.equipos.formularioIntegrante.elements.nombre.required = !integrante;
    DOM.equipos.formularioIntegrante.elements.correo.required = !integrante;
    DOM.equipos.tituloFormularioIntegrante.textContent =
        integrante ? "Editar rol del integrante" : "Añadir nuevo integrante";
    DOM.equipos.equipoFormularioIntegrante.textContent = equipo.nombre;
    DOM.equipos.descripcionFormulario.textContent = equipo.nombre;

    if (integrante) {
        DOM.equipos.nombreIntegranteEdicion.textContent = integrante.nombre_completo;
        DOM.equipos.correoIntegranteEdicion.textContent = integrante.correo || "Sin correo";
    }

    const rolesIntegrante = integrante ? obtenerRolesIntegrante(integrante) : [];
    const rolSeleccionado = rolesIntegrante.includes("cocina") && !rolesIntegrante.includes("mesero")
        ? "cocina"
        : "mesero";
    DOM.equipos.formularioIntegrante.querySelectorAll("input[name='rol']").forEach((opcion) => {
        opcion.checked = opcion.value === (integrante ? rolSeleccionado : "mesero");
    });
    DOM.equipos.textoBotonGuardarIntegrante.textContent =
        integrante ? "Guardar rol" : "Guardar integrante";
    mostrarEstado(DOM.equipos.estadoFormularioIntegrante, "");
    DOM.equipos.vistaLista.hidden = true;
    DOM.equipos.vistaFormulario.hidden = true;
    DOM.equipos.vistaGestionIntegrantes.hidden = true;
    DOM.equipos.vistaFormularioIntegrante.hidden = false;
}

function volverAGestionIntegrantes() {
    DOM.equipos.formularioIntegrante.reset();
    integranteEditando = null;
    mostrarEstado(DOM.equipos.estadoFormularioIntegrante, "");
    DOM.equipos.vistaFormularioIntegrante.hidden = true;
    DOM.equipos.vistaGestionIntegrantes.hidden = false;
    const equipo = equiposActuales.find((opcion) => opcion.id === equipoGestionadoId);
    if (equipo) {
        renderizarGestionIntegrantes(equipo);
    } else {
        mostrarListaEquipos();
    }
}

function validarCallbacks({ alActualizarOpciones, alActualizarEventos }) {
    if (
        typeof alActualizarOpciones !== "function"
        || typeof alActualizarEventos !== "function"
    ) {
        throw new TypeError(
            "inicializarEquipos requiere las funciones alActualizarOpciones y alActualizarEventos."
        );
    }
}

export function inicializarEquipos({ alActualizarOpciones, alActualizarEventos }) {
    validarCallbacks({ alActualizarOpciones, alActualizarEventos });

    async function actualizarDatosRelacionados() {
        await alActualizarOpciones();
        await alActualizarEventos();
    }

    DOM.equipos.botonNuevo.addEventListener("click", mostrarFormularioEquipo);
    DOM.equipos.botonVolver.addEventListener("click", mostrarListaEquipos);
    DOM.equipos.botonCancelar.addEventListener("click", mostrarListaEquipos);
    DOM.equipos.botonVolverGestion.addEventListener("click", volverAGestionIntegrantes);
    DOM.equipos.botonCancelarIntegrante.addEventListener("click", volverAGestionIntegrantes);

    DOM.equipos.formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarEstado(DOM.equipos.estado, "");
        const descripcionIngresada = new FormData(DOM.equipos.formulario).get("descripcion");
        const descripcion = typeof descripcionIngresada === "string"
            ? descripcionIngresada.trim()
            : "";
        DOM.equipos.botonCrear.disabled = true;
        DOM.equipos.botonCrear.textContent = "Creando...";

        try {
            const { data: equipo, error } = await clienteSupabase.rpc("crear_equipo_numerado", {
                p_descripcion: descripcion || null
            });

            if (error) {
                console.error("Error al crear el equipo:", error);
                mostrarEstado(DOM.equipos.estado, "No se pudo crear el equipo. Inténtalo de nuevo.", true);
                return;
            }
            if (!equipo || typeof equipo.nombre !== "string") {
                console.error("La creación del equipo no devolvió un nombre válido:", equipo);
                mostrarEstado(DOM.equipos.estado, "No se pudo confirmar el nombre del equipo creado.", true);
                return;
            }

            mostrarListaEquipos();
            await actualizarDatosRelacionados();
            mostrarToastCatalogo("Equipo creado", `${equipo.nombre} se creó correctamente.`);
        } catch (error) {
            console.error("Error inesperado al crear el equipo:", error);
            mostrarEstado(DOM.equipos.estado, "No se pudo crear el equipo. Inténtalo de nuevo.", true);
        } finally {
            DOM.equipos.botonCrear.disabled = false;
            DOM.equipos.botonCrear.textContent = "Guardar equipo";
        }
    });

    async function archivarEquipo(evento) {
        const boton = evento.target.closest("[data-eliminar-equipo]");
        if (!boton || !DOM.equipos.lista.contains(boton)) {
            return;
        }

        const equipo = equiposActuales.find((opcion) => opcion.id === boton.dataset.eliminarEquipo);
        if (!equipo || !window.confirm(
            `¿Quieres eliminar ${equipo.nombre}? Se conservará el historial existente.`
        )) {
            return;
        }

        boton.disabled = true;
        try {
            const { error } = await clienteSupabase
                .from("equipos")
                .update({ activo: false })
                .eq("id", equipo.id)
                .select("id")
                .single();

            if (error) {
                console.error("Error al eliminar el equipo:", error);
                mostrarEstado(
                    DOM.equipos.estadoLista,
                    "No se pudo eliminar el equipo. Inténtalo de nuevo.",
                    true
                );
                return;
            }

            await actualizarDatosRelacionados();
            mostrarToastCatalogo("Equipo eliminado", `${equipo.nombre} se marcó como inactivo.`);
        } catch (error) {
            console.error("Error inesperado al eliminar el equipo:", error);
            mostrarEstado(DOM.equipos.estadoLista, "No se pudo eliminar el equipo. Inténtalo de nuevo.", true);
        } finally {
            boton.disabled = false;
        }
    }

    function manejarAccionesListaEquipos(evento) {
        const botonGestionar = evento.target.closest("[data-gestionar-equipo]");
        if (botonGestionar && DOM.equipos.lista.contains(botonGestionar)) {
            mostrarGestionEquipo(botonGestionar.dataset.gestionarEquipo);
            return;
        }

        const botonEditar = evento.target.closest("[data-editar-equipo]");
        if (botonEditar && DOM.equipos.lista.contains(botonEditar)) {
            const formulario = botonEditar.closest(".tarjeta-equipo").querySelector("[data-formulario-equipo]");
            formulario.hidden = !formulario.hidden;
            if (!formulario.hidden) {
                formulario.querySelector("input[name='nombre']").focus();
            }
            return;
        }

        const botonCancelar = evento.target.closest("[data-cancelar-edicion-equipo]");
        if (botonCancelar && DOM.equipos.lista.contains(botonCancelar)) {
            const formulario = botonCancelar.closest("[data-formulario-equipo]");
            formulario.hidden = true;
            mostrarEstado(formulario.querySelector(".estado-equipos"), "");
            return;
        }

        archivarEquipo(evento);
    }

    async function guardarCambiosEquipo(evento) {
        const formulario = evento.target.closest("[data-formulario-equipo]");
        if (!formulario || !DOM.equipos.lista.contains(formulario)) {
            return;
        }

        evento.preventDefault();
        const estado = formulario.querySelector(".estado-equipos");
        mostrarEstado(estado, "");
        const boton = formulario.querySelector("button[type='submit']");
        const datos = new FormData(formulario);
        const nombreIngresado = datos.get("nombre");
        const descripcionIngresada = datos.get("descripcion");
        const nombre = typeof nombreIngresado === "string" ? nombreIngresado.trim() : "";
        const descripcion = typeof descripcionIngresada === "string"
            ? descripcionIngresada.trim()
            : "";

        if (!nombre) {
            mostrarEstado(estado, "Escribe el nombre del equipo.", true);
            return;
        }

        boton.disabled = true;
        try {
            const { error } = await clienteSupabase
                .from("equipos")
                .update({ nombre, descripcion: descripcion || null })
                .eq("id", formulario.dataset.equipoId)
                .select("id")
                .single();

            if (error) {
                console.error("Error al modificar el equipo:", error);
                mostrarEstado(
                    estado,
                    "No se pudo guardar. Verifica que otro equipo no tenga ese nombre e inténtalo de nuevo.",
                    true
                );
                return;
            }

            await actualizarDatosRelacionados();
            mostrarToastCatalogo("Equipo actualizado", "Los cambios del equipo se guardaron correctamente.");
        } catch (error) {
            console.error("Error inesperado al modificar el equipo:", error);
            mostrarEstado(estado, "No se pudieron guardar los cambios del equipo.", true);
        } finally {
            boton.disabled = false;
        }
    }

    async function asignarTrabajadorEquipo(evento) {
        evento.preventDefault();
        const boton = DOM.equipos.botonGuardarIntegrante;
        const datos = new FormData(DOM.equipos.formularioIntegrante);
        const nombre = datos.get("nombre");
        const correo = datos.get("correo");
        const rol = datos.get("rol");
        const editandoRol = Boolean(integranteEditando);
        const nombreIntegrante = integranteEditando?.nombre_completo;
        boton.disabled = true;
        mostrarEstado(
            DOM.equipos.estadoFormularioIntegrante,
            editandoRol ? "Actualizando rol..." : "Asignando trabajador..."
        );

        try {
            let error;
            if (editandoRol) {
                ({ error } = await clienteSupabase.rpc("actualizar_rol_integrante_equipo", {
                    p_equipo_id: DOM.equipos.formularioIntegrante.dataset.equipoId,
                    p_trabajador_id: integranteEditando.id,
                    p_rol: rol
                }));
            } else {
                if (typeof nombre !== "string" || typeof correo !== "string" || typeof rol !== "string") {
                    mostrarEstado(
                        DOM.equipos.estadoFormularioIntegrante,
                        "Completa los datos del trabajador.",
                        true
                    );
                    return;
                }
                ({ error } = await clienteSupabase.rpc("asignar_trabajador_a_equipo", {
                    p_equipo_id: DOM.equipos.formularioIntegrante.dataset.equipoId,
                    p_nombre: nombre.trim(),
                    p_correo: correo.trim(),
                    p_rol: rol
                }));
            }

            if (error) {
                console.error("Error al guardar el integrante del equipo:", error);
                mostrarEstado(
                    DOM.equipos.estadoFormularioIntegrante,
                    editandoRol
                        ? "No se pudo actualizar el rol. Inténtalo de nuevo."
                        : "No se pudo asignar al trabajador. Revisa sus datos e inténtalo de nuevo.",
                    true
                );
                return;
            }

            const equipo = equiposActuales.find(
                (opcion) => opcion.id === DOM.equipos.formularioIntegrante.dataset.equipoId
            );
            const nombreEquipo = equipo?.nombre ?? "el equipo";
            const mensajeToast = editandoRol
                ? `Se actualizó el rol de ${nombreIntegrante} en ${nombreEquipo}.`
                : `Se asignó a ${nombre.trim()} al equipo ${nombreEquipo}.`;
            volverAGestionIntegrantes();
            await cargarEquipos();
            await alActualizarEventos();
            mostrarToastCatalogo(
                editandoRol ? "Rol actualizado" : "Integrante añadido",
                mensajeToast
            );
        } catch (error) {
            console.error("Error inesperado al guardar el integrante:", error);
            mostrarEstado(
                DOM.equipos.estadoFormularioIntegrante,
                "No se pudo guardar. Inténtalo de nuevo.",
                true
            );
        } finally {
            boton.disabled = false;
        }
    }

    async function quitarTrabajadorEquipo(evento) {
        const boton = evento.target.closest("[data-quitar-integrante]");
        if (!boton || !DOM.equipos.vistaGestionIntegrantes.contains(boton)) {
            return;
        }

        const nombre = boton.dataset.nombreIntegrante || "este trabajador";
        if (!window.confirm(`¿Quieres quitar a ${nombre} del equipo?`)) {
            return;
        }

        boton.disabled = true;
        try {
            const { data: quitado, error } = await clienteSupabase.rpc(
                "quitar_trabajador_de_equipo",
                {
                    p_equipo_id: boton.dataset.equipoId,
                    p_trabajador_id: boton.dataset.quitarIntegrante
                }
            );

            if (error || quitado !== true) {
                if (error) {
                    console.error("Error al quitar el trabajador del equipo:", error);
                } else {
                    console.error("La operación no confirmó que se quitó al trabajador:", quitado);
                }
                mostrarEstado(obtenerEstadoGestion(), "No se pudo quitar al trabajador del equipo.", true);
                return;
            }

            await cargarEquipos();
            await alActualizarEventos();
            mostrarToastCatalogo("Integrante quitado", `${nombre} ya no pertenece a este equipo.`);
        } catch (error) {
            console.error("Error inesperado al quitar al trabajador:", error);
            mostrarEstado(obtenerEstadoGestion(), "No se pudo quitar al trabajador del equipo.", true);
        } finally {
            boton.disabled = false;
        }
    }

    function manejarAccionesGestionIntegrantes(evento) {
        const equipo = equiposActuales.find((opcion) => opcion.id === equipoGestionadoId);
        if (!equipo) {
            return;
        }

        const botonAgregar = evento.target.closest("[data-agregar-integrante]");
        if (botonAgregar && DOM.equipos.vistaGestionIntegrantes.contains(botonAgregar)) {
            mostrarFormularioIntegrante(equipo);
            return;
        }

        const botonEditarRol = evento.target.closest("[data-editar-rol-integrante]");
        if (botonEditarRol && DOM.equipos.vistaGestionIntegrantes.contains(botonEditarRol)) {
            const integrante = equipo.integrantes.find(
                (opcion) => opcion.id === botonEditarRol.dataset.editarRolIntegrante
            );
            if (integrante) {
                mostrarFormularioIntegrante(equipo, integrante);
            }
            return;
        }

        quitarTrabajadorEquipo(evento);
    }

    DOM.equipos.formularioIntegrante.addEventListener("submit", asignarTrabajadorEquipo);
    DOM.equipos.lista.addEventListener("submit", guardarCambiosEquipo);
    DOM.equipos.lista.addEventListener("click", manejarAccionesListaEquipos);
    DOM.equipos.vistaGestionIntegrantes.addEventListener("click", (evento) => {
        const botonVolver = evento.target.closest("[data-volver-lista-equipos]");
        if (botonVolver) {
            mostrarListaEquipos();
            return;
        }
        manejarAccionesGestionIntegrantes(evento);
    });
}
