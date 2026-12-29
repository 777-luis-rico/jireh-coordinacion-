import { clienteSupabase } from "./configuracion/supabase.js";

const mensajeCarga = document.getElementById("mensaje-carga");
const botonCerrarSesion = document.getElementById("boton-cerrar-sesion");
const vistaPanel = document.getElementById("vista-panel");
const vistaEventosActivos = document.getElementById("eventos-activos");
const vistaProximosEventos = document.getElementById("proximos-eventos");
const vistaAgregarEvento = document.getElementById("agregar-evento");
const vistaEquipos = document.getElementById("equipos");
const vistaProductos = document.getElementById("platillos");
const vistaMenus = document.getElementById("menus");
const vistaPerfil = document.getElementById("perfil");
const enlacePerfil = document.getElementById("enlace-perfil");
const enlacesNavegacion = document.querySelectorAll(".enlace-nav");
const listaEventosActivos = document.getElementById("lista-eventos-activos");
const listaProximosEventos = document.getElementById("lista-proximos-eventos");
const estadoEventosActivos = document.getElementById("estado-eventos-activos");
const estadoProximosEventos = document.getElementById("estado-proximos-eventos");
const vistaListaEquipos = document.getElementById("vista-lista-equipos");
const vistaFormularioEquipo = document.getElementById("vista-formulario-equipo");
const vistaGestionIntegrantes = document.getElementById("vista-gestion-integrantes");
const vistaFormularioIntegrante = document.getElementById("vista-formulario-integrante");
const listaEquipos = document.getElementById("lista-equipos");
const estadoListaEquipos = document.getElementById("estado-lista-equipos");
const estadoEquipos = document.getElementById("estado-equipos");
const formularioEquipo = document.getElementById("formulario-equipo");
const botonCrearEquipo = document.getElementById("boton-crear-equipo");
const botonNuevoEquipo = document.getElementById("boton-nuevo-equipo");
const botonVolverEquipos = document.getElementById("volver-equipos");
const botonCancelarEquipo = document.getElementById("cancelar-equipo");
const formularioIntegrante = document.getElementById("formulario-integrante");
const botonVolverGestionIntegrantes = document.getElementById("volver-gestion-integrantes");
const botonCancelarIntegrante = document.getElementById("cancelar-integrante");
const botonGuardarIntegrante = document.getElementById("boton-guardar-integrante");
const textoBotonGuardarIntegrante = document.getElementById("texto-boton-guardar-integrante");
const estadoFormularioIntegrante = document.getElementById("estado-formulario-integrante");
const camposIntegranteNuevo = document.getElementById("campos-integrante-nuevo");
const datosIntegranteEdicion = document.getElementById("datos-integrante-edicion");
const nombreIntegranteEdicion = document.getElementById("nombre-integrante-edicion");
const correoIntegranteEdicion = document.getElementById("correo-integrante-edicion");
const tituloFormularioIntegrante = document.getElementById("titulo-formulario-integrante");
const equipoFormularioIntegrante = document.getElementById("equipo-formulario-integrante");
const descripcionEquipoFormulario = document.getElementById("descripcion-equipo-formulario");
const listaJornadasFormulario = document.getElementById("lista-jornadas-formulario");
const checkboxEventoPorJornadas = document.getElementById("evento-por-jornadas");
const botonAgregarJornada = document.getElementById("boton-agregar-jornada");
const selectorDuracionEvento = document.getElementById("evento-duracion");
const selectorTipoEvento = document.getElementById("evento-tipo");
const campoTipoEventoOtro = document.getElementById("evento-tipo-otro");
const botonCancelarEvento = document.getElementById("boton-cancelar-evento");
const estadoProductos = document.getElementById("estado-productos");
const estadoMenus = document.getElementById("estado-menus");
const estadoFormularioProducto = document.getElementById("estado-formulario-producto");
const estadoFormularioMenu = document.getElementById("estado-formulario-menu");
const listaProductos = document.getElementById("lista-productos");
const listaMenus = document.getElementById("lista-menus");
const formularioProducto = document.getElementById("formulario-producto");
const formularioMenu = document.getElementById("formulario-menu");
const vistaListaProductos = document.getElementById("vista-lista-productos");
const vistaFormularioProducto = document.getElementById("vista-formulario-producto");
const vistaListaMenus = document.getElementById("vista-lista-menus");
const vistaFormularioMenu = document.getElementById("vista-formulario-menu");
const botonNuevoProducto = document.getElementById("boton-nuevo-producto");
const botonNuevoMenu = document.getElementById("boton-nuevo-menu");
const botonVolverProductos = document.getElementById("volver-productos");
const botonVolverMenus = document.getElementById("volver-menus");
const botonCancelarProducto = document.getElementById("cancelar-producto");
const botonCancelarMenu = document.getElementById("cancelar-menu");
const selectorTipoProducto = document.getElementById("producto-tipo");
const campoComponentesCombo = document.getElementById("componentes-combo");
const opcionesComponentesCombo = document.getElementById("opciones-componentes-combo");
const opcionesProductosMenu = document.getElementById("opciones-productos-menu");
const botonCrearProducto = document.getElementById("boton-crear-producto");
const botonCrearMenu = document.getElementById("boton-crear-menu");
const campoImagenProducto = document.getElementById("producto-imagen");
const imagenActualProducto = document.getElementById("producto-imagen-actual");
const vistaPreviaImagenProducto = document.getElementById("producto-imagen-previa");
const imagenActualMenu = document.getElementById("menu-imagen-actual");
const vistaPreviaImagenMenu = document.getElementById("menu-imagen-previa");
const toastCatalogo = document.getElementById("toast-catalogo");
const tituloToastCatalogo = document.getElementById("titulo-toast-catalogo");
const mensajeToastCatalogo = document.getElementById("mensaje-toast-catalogo");
const botonCerrarToastCatalogo = document.getElementById("cerrar-toast-catalogo");
const tituloFormularioProducto = document.getElementById("titulo-formulario-producto");
const tituloFormularioMenu = document.getElementById("titulo-formulario-menu");
const contadorEventosActivos = document.getElementById("contador-eventos-activos");
const contadorProximosEventos = document.getElementById("contador-proximos-eventos");
const estadoResumenEventosActivos = document.getElementById("estado-resumen-eventos-activos");
const estadoResumenProximosEventos = document.getElementById("estado-resumen-proximos-eventos");
const ayudaResumenEventosActivos = document.getElementById("ayuda-resumen-eventos-activos");
const ayudaResumenProximosEventos = document.getElementById("ayuda-resumen-proximos-eventos");
const vistasNavegacion = new Map([
    ["#inicio", vistaPanel],
    ["#eventos-activos", vistaEventosActivos],
    ["#proximos-eventos", vistaProximosEventos],
    ["#agregar-evento", vistaAgregarEvento],
    ["#equipos", vistaEquipos],
    ["#platillos", vistaProductos],
    ["#menus", vistaMenus],
    ["#perfil", vistaPerfil]
]);
const formularioEvento = document.getElementById("formulario-evento");
const botonGuardarEvento = document.getElementById("boton-guardar-evento");
const estadoFormularioEvento = document.getElementById("estado-formulario-evento");
const nombreCoordinadorEvento = document.getElementById("coordinador-evento");
const formularioPerfil = document.getElementById("formulario-perfil");
const campoNombrePerfil = document.getElementById("nombre-perfil");
const botonGuardarPerfil = document.getElementById("boton-guardar-perfil");
const estadoPerfil = document.getElementById("estado-perfil");
const botonCambiarAvatar = document.getElementById("boton-cambiar-avatar");
const archivoAvatar = document.getElementById("archivo-avatar");
const estadoAvatar = document.getElementById("estado-avatar");
const nombreCoordinador = document.getElementById("nombre-coordinador");
const inicialesAvatarMenu = document.getElementById("iniciales-avatar-menu");
const imagenAvatarMenu = document.getElementById("imagen-avatar-menu");
const nombreCompletoPerfil = document.getElementById("nombre-completo-perfil");
const nombreVistaPerfil = document.getElementById("nombre-vista-perfil");
const inicialesAvatarPerfil = document.getElementById("iniciales-avatar-perfil");
const imagenAvatarPerfil = document.getElementById("imagen-avatar-perfil");
const correoPerfil = document.getElementById("correo-perfil");
const correoVistaPerfil = document.getElementById("correo-vista-perfil");
const bucketAvatares = "coordinator-avatars";
const bucketImagenesProductos = "menu-product-images";
const tamanoMaximoAvatar = 5 * 1024 * 1024;
const tamanoMaximoImagenProducto = 5 * 1024 * 1024;
const extensionesProductos = new Map([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
    ["image/avif", "avif"]
]);
const extensionesImagen = new Map([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
    ["image/avif", "avif"],
    ["image/gif", "gif"],
    ["image/heic", "heic"],
    ["image/heif", "heif"],
    ["image/heic-sequence", "heic"],
    ["image/heif-sequence", "heif"]
]);
let idPerfilActual = null;
let avatarPathActual = null;
let eventosActuales = [];
let equiposDisponibles = [];
let equiposActuales = [];
let menusDisponibles = [];
let productosDisponibles = [];
let ingredientesPorProducto = new Map();
let componentesPorProducto = new Map();
let productoEditandoId = null;
let menuEditandoId = null;
let temporizadorToastCatalogo;
let equipoGestionadoId = null;
let integranteEditando = null;
let indiceJornadaFormulario = 0;
let errorOpcionesAsignacion = null;

function actualizarNombreVisible(nombre) {
    const palabras = nombre.trim().split(/\s+/).filter(Boolean);
    const iniciales = palabras
        .slice(0, 2)
        .map((palabra) => Array.from(palabra)[0].toLocaleUpperCase("es-MX"))
        .join("") || "CO";

    nombreCoordinador.textContent = nombre;
    inicialesAvatarMenu.textContent = iniciales;
    inicialesAvatarPerfil.textContent = iniciales;
    nombreCompletoPerfil.textContent = nombre;
    nombreVistaPerfil.textContent = nombre;
    nombreCoordinadorEvento.textContent = nombre;
}

function actualizarVista() {
    const hashActual = window.location.hash === "#menus-productos"
        ? "#menus"
        : window.location.hash || "#inicio";
    const vistaActual = vistasNavegacion.has(hashActual) ? hashActual : "#inicio";

    vistasNavegacion.forEach((vista, hash) => {
        vista.hidden = hash !== vistaActual;
    });
    enlacesNavegacion.forEach((enlace) => {
        const enlaceActivo = enlace.getAttribute("href") === vistaActual;
        enlace.classList.toggle("activo", enlaceActivo);
        if (enlaceActivo) {
            enlace.setAttribute("aria-current", "page");
        } else {
            enlace.removeAttribute("aria-current");
        }
    });

    if (vistaActual === "#perfil") {
        enlacePerfil.setAttribute("aria-current", "page");
    } else {
        enlacePerfil.removeAttribute("aria-current");
    }
}

function mostrarEstado(elemento, mensaje, esError = false) {
    elemento.textContent = mensaje;
    elemento.classList.toggle("error", esError);
}

function mostrarToastCatalogo(titulo, mensaje) {
    window.clearTimeout(temporizadorToastCatalogo);
    tituloToastCatalogo.textContent = titulo;
    mensajeToastCatalogo.textContent = mensaje;
    toastCatalogo.hidden = false;
    temporizadorToastCatalogo = window.setTimeout(() => {
        toastCatalogo.hidden = true;
    }, 5000);
}

function crearElemento(tag, className, texto) {
    const elemento = document.createElement(tag);
    if (className) {
        elemento.className = className;
    }
    if (texto !== undefined) {
        elemento.textContent = texto;
    }
    return elemento;
}

function formatearFecha(fecha) {
    if (!fecha) {
        return "Sin fecha de finalización";
    }

    return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function formatearFechaHora(fechaHora) {
    if (!fechaHora) {
        return "Horario no disponible";
    }

    return new Date(fechaHora).toLocaleString("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function agregarDetalleEvento(lista, titulo, valor) {
    if (!valor) {
        return;
    }

    const detalle = crearElemento("div", "detalle-evento");
    detalle.append(
        crearElemento("dt", "", titulo),
        crearElemento("dd", "", valor)
    );
    lista.append(detalle);
}

function actualizarCamposCantidad(formulario) {
    const contenedor = formulario.querySelector(".cantidades-asignacion");
    const menuId = formulario.querySelector("select[name='menu_id']").value;
    const menu = menusDisponibles.find((opcion) => opcion.id === menuId);
    contenedor.textContent = "";

    if (!menuId) {
        contenedor.hidden = true;
        return;
    }

    contenedor.hidden = false;
    contenedor.append(crearElemento("h3", "", "Cantidad para esta jornada y equipo"));

    if (!menu || !menu.productos.length) {
        contenedor.append(crearElemento(
            "p",
            "estado-asignacion error",
            "El menú no tiene productos activos. Agrega productos antes de asignarlo."
        ));
        return;
    }

    menu.productos.forEach((producto) => {
        const campo = crearElemento("label", "campo-evento");
        campo.append(crearElemento("span", "", producto.nombre));
        const cantidad = crearElemento("input");
        cantidad.type = "number";
        cantidad.name = `cantidad_${producto.id}`;
        cantidad.min = "0";
        cantidad.step = "1";
        cantidad.value = "0";
        cantidad.required = true;
        cantidad.dataset.cantidadProducto = producto.id;
        campo.append(cantidad);
        contenedor.append(campo);
    });
}

function crearFormularioAsignacion(evento) {
    const detalles = crearElemento("details", "asignacion-evento");
    detalles.append(crearElemento("summary", "", "Asignar menú por jornada y equipo"));
    const jornadas = Array.isArray(evento.jornadas) ? evento.jornadas : [];

    if (errorOpcionesAsignacion) {
        detalles.append(crearElemento("p", "estado-asignacion error", errorOpcionesAsignacion));
        return detalles;
    }

    if (!jornadas.length) {
        detalles.append(crearElemento("p", "estado-asignacion", "Este evento no tiene jornadas disponibles."));
        return detalles;
    }

    if (!equiposDisponibles.length || !menusDisponibles.length) {
        detalles.append(crearElemento(
            "p",
            "estado-asignacion",
            "Registra al menos un equipo y un menú activo para poder asignarlos a esta jornada."
        ));
        return detalles;
    }

    const formulario = crearElemento("form", "formulario-asignacion");
    formulario.dataset.formularioAsignacion = "true";
    formulario.append(crearElemento(
        "p",
        "nota-evento campo-evento-completo",
        "Guardar otra asignación para la misma jornada y equipo reemplaza los productos o el menú y sus cantidades."
    ));

    const controles = [
        {
            nombre: "jornada_id",
            etiqueta: "Jornada",
            opciones: jornadas.map((jornada) => [jornada.id, jornada.nombre])
        },
        {
            nombre: "equipo_id",
            etiqueta: "Equipo",
            opciones: equiposDisponibles.map((equipo) => [equipo.id, equipo.nombre])
        },
        {
            nombre: "menu_id",
            etiqueta: "Menú",
            opciones: menusDisponibles.map((menu) => [menu.id, menu.nombre])
        }
    ];

    controles.forEach(({ nombre, etiqueta, opciones }) => {
        const campo = crearElemento("label", "campo-evento");
        campo.append(crearElemento("span", "", etiqueta));
        const selector = crearElemento("select");
        selector.name = nombre;
        selector.required = true;
        selector.append(new Option(`Selecciona ${etiqueta.toLocaleLowerCase("es-MX")}`, ""));
        opciones.forEach(([valor, texto]) => {
            selector.append(new Option(texto, valor));
        });
        campo.append(selector);
        formulario.append(campo);
    });

    const cantidades = crearElemento("div", "cantidades-asignacion");
    cantidades.hidden = true;
    formulario.append(cantidades);
    formulario.querySelector("select[name='menu_id']").addEventListener("change", () => {
        actualizarCamposCantidad(formulario);
    });

    const boton = crearElemento("button", "boton boton-primario", "Guardar asignación");
    boton.type = "submit";
    formulario.append(boton);
    formulario.append(crearElemento("p", "estado-asignacion", ""));
    detalles.append(formulario);
    return detalles;
}

function describirProductoAsignado(producto) {
    if (producto.tipo_preparacion === "preparar_en_evento") {
        return `${producto.nombre}: se prepara en el evento`;
    }

    return Number.isSafeInteger(producto.cantidad)
        ? `${producto.nombre}: ${producto.cantidad} por equipo para llevar`
        : `${producto.nombre}: cantidad no especificada`;
}

function describirAsignacionEvento(asignacion) {
    const equipo = asignacion.equipo_nombre || "Equipo";
    const productos = Array.isArray(asignacion.productos) ? asignacion.productos : [];
    if (asignacion.menu_id) {
        const menu = asignacion.menu_nombre || "Menú";
        const cantidadMenu = Number.isSafeInteger(asignacion.cantidad_menu)
            ? `${asignacion.cantidad_menu} porciones por equipo para llevar`
            : asignacion.tipo_preparacion === "preparar_en_evento"
                ? "se prepara en el evento"
                : "";
        const detalleProductos = productos.map(describirProductoAsignado).join(", ");
        const detalles = [cantidadMenu, detalleProductos].filter(Boolean).join("; ");
        return `${equipo}: ${menu}${detalles ? ` (${detalles})` : ""}`;
    }

    return productos.length
        ? `${equipo}: ${productos.map(describirProductoAsignado).join(", ")}`
        : `${equipo}: sin alimentos asignados`;
}

function crearTarjetaEvento(evento) {
    const item = crearElemento("li", "elemento-evento");
    const tarjeta = crearElemento("article", "tarjeta-evento");
    const cabecera = crearElemento("div", "cabecera-evento");
    const titulo = crearElemento("h2", "", evento.nombre);
    const estado = crearElemento(
        "span",
        `etiqueta-estado-evento estado-${evento.estado}`,
        evento.estado === "activo" ? "Activo" : "Programado"
    );
    cabecera.append(titulo, estado);
    tarjeta.append(cabecera);

    if (evento.descripcion) {
        tarjeta.append(crearElemento("p", "descripcion-evento", evento.descripcion));
    }

    const detalles = crearElemento("dl", "detalles-evento");
    agregarDetalleEvento(detalles, "Tipo", evento.tipo);
    agregarDetalleEvento(detalles, "Ubicación", evento.ubicacion);
    agregarDetalleEvento(
        detalles,
        "Fechas",
        evento.fecha_fin && evento.fecha_fin !== evento.fecha_inicio
            ? `${formatearFecha(evento.fecha_inicio)} - ${formatearFecha(evento.fecha_fin)}`
            : formatearFecha(evento.fecha_inicio)
    );
    agregarDetalleEvento(detalles, "Coordinador asignado", evento.coordinador_nombre);
    tarjeta.append(detalles);

    const jornadas = Array.isArray(evento.jornadas) ? evento.jornadas : [];
    jornadas.forEach((jornada) => {
        const bloqueJornada = crearElemento("section", "resumen-jornada");
        bloqueJornada.append(
            crearElemento("h3", "", jornada.nombre),
            crearElemento(
                "p",
                "",
                `${formatearFechaHora(jornada.inicia_en)} - ${formatearFechaHora(jornada.termina_en)}`
            )
        );

        const asignaciones = Array.isArray(jornada.asignaciones) ? jornada.asignaciones : [];
        if (asignaciones.length) {
            const listaAsignaciones = crearElemento("ul", "lista-asignaciones");
            asignaciones.forEach((asignacion) => {
                listaAsignaciones.append(crearElemento(
                    "li",
                    "",
                    describirAsignacionEvento(asignacion)
                ));
            });
            bloqueJornada.append(listaAsignaciones);
        } else {
            bloqueJornada.append(crearElemento(
                "p",
                "estado-asignacion",
                "Aún no hay platillos, productos ni menús asignados a esta jornada."
            ));
        }

        tarjeta.append(bloqueJornada);
    });

    const controles = crearElemento("div", "controles-evento");
    const resultadoClave = crearElemento("div", "resultado-clave-tarjeta");
    resultadoClave.append(
        crearElemento("strong", "etiqueta-clave-evento", "Claves de acceso por equipo"),
        crearElemento(
            "p",
            "ayuda-claves-equipo",
            "Cada integrante usa el correo registrado y la clave de su equipo."
        )
    );

    const clavesEquipos = Array.isArray(evento.claves_equipos) ? evento.claves_equipos : [];
    if (clavesEquipos.length === 0) {
        resultadoClave.append(crearElemento(
            "p",
            "estado-clave",
            "Asigna un equipo a una jornada para generar su clave."
        ));
    }

    clavesEquipos.forEach((claveEquipo) => {
        if (
            !claveEquipo
            || typeof claveEquipo.equipo_id !== "string"
            || typeof claveEquipo.equipo_nombre !== "string"
            || typeof claveEquipo.clave_acceso !== "string"
        ) {
            console.error("El servidor devolvió una clave de equipo no válida:", claveEquipo);
            return;
        }

        const filaClave = crearElemento("div", "fila-clave-equipo");
        filaClave.dataset.claveEquipo = claveEquipo.equipo_id;
        filaClave.append(
            crearElemento("strong", "nombre-clave-equipo", claveEquipo.equipo_nombre),
            crearElemento("code", "clave-evento", claveEquipo.clave_acceso)
        );

        const accionesClave = crearElemento("div", "acciones-clave-equipo");
        const botonCopiar = crearElemento("button", "boton boton-secundario", "Copiar");
        botonCopiar.type = "button";
        botonCopiar.dataset.copiarClaveEquipo = "true";
        const botonRegenerar = crearElemento("button", "boton boton-secundario", "Regenerar");
        botonRegenerar.type = "button";
        botonRegenerar.dataset.rotarClaveEvento = evento.id;
        botonRegenerar.dataset.rotarClaveEquipo = claveEquipo.equipo_id;
        accionesClave.append(botonCopiar, botonRegenerar);

        filaClave.append(accionesClave, crearElemento("p", "estado-clave", ""));
        resultadoClave.append(filaClave);
    });

    tarjeta.append(resultadoClave);

    if (evento.estado === "programado") {
        const botonQuitar = crearElemento("button", "boton boton-peligro", "Quitar evento");
        botonQuitar.type = "button";
        botonQuitar.dataset.cancelarEvento = evento.id;
        controles.append(botonQuitar);
    }
    controles.append(crearElemento("p", "estado-acciones-evento", ""));
    tarjeta.append(controles);

    tarjeta.append(crearFormularioAsignacion(evento));
    item.append(tarjeta);
    return item;
}

function renderizarEventos(eventos, lista, estado, mensajeVacio) {
    lista.textContent = "";
    estado.classList.remove("error");

    if (!eventos.length) {
        mostrarEstado(estado, mensajeVacio);
        return;
    }

    mostrarEstado(estado, "");
    eventos.forEach((evento) => {
        lista.append(crearTarjetaEvento(evento));
    });
}

function actualizarContadores() {
    const activos = eventosActuales.filter((evento) => evento.estado === "activo").length;
    const programados = eventosActuales.filter((evento) => evento.estado === "programado").length;

    contadorEventosActivos.textContent = String(activos);
    contadorProximosEventos.textContent = String(programados);
    estadoResumenEventosActivos.textContent = activos ? "En curso" : "Sin eventos";
    estadoResumenProximosEventos.textContent = programados ? "Programados" : "Sin eventos";
    ayudaResumenEventosActivos.textContent = activos === 1
        ? "1 servicio en curso"
        : activos
            ? `${activos} servicios en curso`
            : "No hay servicios en curso";
    ayudaResumenProximosEventos.textContent = programados === 1
        ? "1 evento programado"
        : programados
            ? `${programados} eventos programados`
            : "No hay eventos programados";
}

async function cargarOpcionesAsignacion() {
    let respuestas;
    try {
        respuestas = await Promise.all([
            clienteSupabase
                .from("equipos")
                .select("id, nombre")
                .eq("activo", true)
                .order("nombre"),
            clienteSupabase
                .from("menus")
                .select("id, nombre, descripcion, ruta_imagen")
                .eq("activo", true)
                .order("nombre"),
            clienteSupabase
                .from("productos")
                .select("id, nombre, descripcion, tipo, precio, ruta_imagen")
                .eq("activo", true)
                .order("nombre"),
            clienteSupabase
                .from("ingredientes")
                .select("id, nombre")
                .eq("activo", true)
                .order("nombre"),
            clienteSupabase
                .from("producto_ingredientes")
                .select("producto_id, ingrediente_id"),
            clienteSupabase
                .from("productos_menu")
                .select("menu_id, producto_id")
                .eq("activo", true),
            clienteSupabase
                .from("componentes_combo")
                .select("combo_id, producto_id, cantidad")
        ]);
    } catch (error) {
        console.error("Error inesperado al cargar las opciones de asignación:", error);
        equiposDisponibles = [];
        menusDisponibles = [];
        productosDisponibles = [];
        ingredientesPorProducto = new Map();
        componentesPorProducto = new Map();
        errorOpcionesAsignacion = "No se pudieron cargar los equipos y menús.";
        actualizarOpcionesFormularioJornadas();
        mostrarEstado(estadoProductos, errorOpcionesAsignacion, true);
        mostrarEstado(estadoMenus, errorOpcionesAsignacion, true);
        renderizarCatalogo();
        return;
    }

    const [
        respuestaEquipos,
        respuestaMenus,
        respuestaProductos,
        respuestaIngredientes,
        respuestaProductoIngredientes,
        respuestaProductosMenu,
        respuestaComponentesCombo
    ] = respuestas;

    const errores = [];
    [
        [respuestaEquipos, "los equipos activos"],
        [respuestaMenus, "los menús activos"],
        [respuestaProductos, "los productos activos"],
        [respuestaIngredientes, "los ingredientes"],
        [respuestaProductoIngredientes, "los ingredientes de productos"],
        [respuestaProductosMenu, "los productos de los menús"],
        [respuestaComponentesCombo, "los componentes de los combos"]
    ].forEach(([respuesta, entidad]) => {
        if (respuesta.error) {
            console.error(`Error al cargar ${entidad}:`, respuesta.error);
            errores.push(`No se pudieron cargar ${entidad}.`);
        }
    });

    if (errores.length) {
        equiposDisponibles = [];
        menusDisponibles = [];
        productosDisponibles = [];
        ingredientesPorProducto = new Map();
        componentesPorProducto = new Map();
        errorOpcionesAsignacion = errores.join(" ");
        actualizarOpcionesFormularioJornadas();
        mostrarEstado(estadoProductos, errorOpcionesAsignacion, true);
        mostrarEstado(estadoMenus, errorOpcionesAsignacion, true);
        renderizarCatalogo();
        return;
    }

    equiposDisponibles = respuestaEquipos.data ?? [];
    productosDisponibles = respuestaProductos.data ?? [];
    const productosPorId = new Map(productosDisponibles.map((producto) => [producto.id, producto]));
    const nombresIngredientes = new Map(
        (respuestaIngredientes.data ?? []).map((ingrediente) => [ingrediente.id, ingrediente.nombre])
    );
    ingredientesPorProducto = new Map();
    (respuestaProductoIngredientes.data ?? []).forEach((relacion) => {
        const nombre = nombresIngredientes.get(relacion.ingrediente_id);
        if (!nombre) {
            return;
        }
        const ingredientes = ingredientesPorProducto.get(relacion.producto_id) ?? [];
        ingredientes.push(nombre);
        ingredientesPorProducto.set(relacion.producto_id, ingredientes);
    });
    componentesPorProducto = new Map();
    (respuestaComponentesCombo.data ?? []).forEach((relacion) => {
        const producto = productosPorId.get(relacion.producto_id);
        if (!producto) {
            return;
        }
        const componentes = componentesPorProducto.get(relacion.combo_id) ?? [];
        componentes.push({ ...producto, cantidad: relacion.cantidad });
        componentesPorProducto.set(relacion.combo_id, componentes);
    });

    const productosPorMenu = new Map();
    (respuestaProductosMenu.data ?? []).forEach((relacion) => {
        const producto = productosPorId.get(relacion.producto_id);
        if (!producto) {
            return;
        }
        const productos = productosPorMenu.get(relacion.menu_id) ?? [];
        productos.push(producto);
        productosPorMenu.set(relacion.menu_id, productos);
    });
    menusDisponibles = (respuestaMenus.data ?? []).map((menu) => ({
        ...menu,
        productos: productosPorMenu.get(menu.id) ?? []
    }));
    errorOpcionesAsignacion = errores.length ? errores.join(" ") : null;
    actualizarOpcionesFormularioJornadas();
    mostrarEstado(estadoProductos, "");
    mostrarEstado(estadoMenus, "");
    renderizarCatalogo();
}

function obtenerNombreTipoProducto(tipo) {
    return {
        platillo: "Platillo",
        bebida: "Bebida o producto",
        combo: "Combo"
    }[tipo] ?? "Producto";
}

function crearBotonAccionCatalogo(texto, clase, atributo, identificador) {
    const boton = crearElemento("button", `boton ${clase} boton-accion-catalogo`, texto);
    boton.type = "button";
    boton.dataset[atributo] = identificador;
    return boton;
}

function obtenerUrlImagenCatalogo(ruta) {
    return clienteSupabase.storage
        .from(bucketImagenesProductos)
        .getPublicUrl(ruta).data.publicUrl;
}

function renderizarCatalogo() {
    listaProductos.textContent = "";
    opcionesComponentesCombo.textContent = "";
    opcionesProductosMenu.textContent = "";
    listaMenus.textContent = "";

    if (!productosDisponibles.length) {
        listaProductos.append(crearElemento("li", "estado-catalogo-vacio", "Todavía no hay productos añadidos."));
        opcionesProductosMenu.append(crearElemento(
            "p",
            "estado-catalogo-vacio",
            "Agrega productos antes de crear un menú."
        ));
    }

    productosDisponibles.forEach((producto) => {
        const elemento = crearElemento("li", "elemento-catalogo");
        const tarjeta = crearElemento("article", "tarjeta-catalogo");
        const encabezado = crearElemento("div", "encabezado-tarjeta-producto");
        const imagen = crearElemento("img", "imagen-producto");
        imagen.alt = `Imagen de ${producto.nombre}`;
        imagen.loading = "lazy";
        if (producto.ruta_imagen) {
            imagen.src = obtenerUrlImagenCatalogo(producto.ruta_imagen);
            imagen.onerror = () => {
                imagen.hidden = true;
                console.error(`No se pudo mostrar la imagen del producto ${producto.id}.`);
            };
        } else {
            imagen.hidden = true;
        }

        const informacion = crearElemento("div", "informacion-catalogo");
        const tituloYTipo = crearElemento("div", "titulo-tipo-producto");
        tituloYTipo.append(
            crearElemento("h3", "", producto.nombre),
            crearElemento("span", "etiqueta-tipo-producto", obtenerNombreTipoProducto(producto.tipo))
        );
        informacion.append(
            tituloYTipo,
            crearElemento("p", "", producto.descripcion || "Sin descripción")
        );
        const ingredientes = ingredientesPorProducto.get(producto.id) ?? [];
        informacion.append(crearElemento(
            "p",
            "detalle-catalogo",
            `Ingredientes: ${ingredientes.length ? ingredientes.join(", ") : "No especificados"}`
        ));
        const componentes = componentesPorProducto.get(producto.id) ?? [];
        if (componentes.length) {
            informacion.append(crearElemento(
                "p",
                "detalle-catalogo",
                `Incluye: ${componentes.map((componente) => `${componente.cantidad} × ${componente.nombre}`).join(", ")}`
            ));
        }
        encabezado.append(imagen, informacion);

        const pie = crearElemento("div", "pie-tarjeta-catalogo");
        const precio = producto.precio !== null && producto.precio !== undefined
            ? `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })
                .format(Number(producto.precio))} MXN`
            : "Precio no definido";
        const acciones = crearElemento("div", "acciones-tarjeta-catalogo");
        acciones.append(
            crearBotonAccionCatalogo("Editar", "boton-secundario", "editarProducto", producto.id),
            crearBotonAccionCatalogo("Eliminar", "boton-peligro", "eliminarProducto", producto.id)
        );
        pie.append(crearElemento("strong", "precio-catalogo", precio), acciones);
        tarjeta.append(encabezado, pie);
        elemento.append(tarjeta);
        listaProductos.append(elemento);
    });

    productosDisponibles
        .filter((producto) => producto.tipo !== "combo" && producto.id !== productoEditandoId)
        .forEach((producto) => {
            const opcion = crearElemento("label", "opcion-componente-combo");
            const checkbox = crearElemento("input");
            checkbox.type = "checkbox";
            checkbox.value = producto.id;
            checkbox.dataset.productoComponente = producto.id;
            const nombre = crearElemento("span", "", producto.nombre);
            const cantidad = crearElemento("input");
            cantidad.type = "number";
            cantidad.min = "1";
            cantidad.step = "1";
            cantidad.value = "1";
            cantidad.required = true;
            cantidad.dataset.cantidadComponente = producto.id;
            cantidad.setAttribute("aria-label", `Cantidad de ${producto.nombre} en el combo`);
            opcion.append(checkbox, nombre, cantidad);
            opcionesComponentesCombo.append(opcion);
        });

    if (!productosDisponibles.some((producto) => producto.tipo !== "combo")) {
        opcionesComponentesCombo.append(crearElemento(
            "p",
            "estado-catalogo-vacio",
            "Registra al menos un platillo o bebida antes de crear un combo."
        ));
    }

    productosDisponibles.forEach((producto) => {
        const opcion = crearElemento("label", "opcion-producto-menu");
        const checkbox = crearElemento("input");
        checkbox.type = "checkbox";
        checkbox.name = "productos";
        checkbox.value = producto.id;
        opcion.append(
            checkbox,
            crearElemento("span", "", `${producto.nombre} · ${obtenerNombreTipoProducto(producto.tipo)}`)
        );
        opcionesProductosMenu.append(opcion);
    });

    if (menusDisponibles.length) {
        menusDisponibles.forEach((menu) => {
            const elemento = crearElemento("li", "elemento-catalogo");
            const tarjeta = crearElemento("article", "tarjeta-menu");
            const imagen = crearElemento("img", "imagen-menu");
            const imagenVacia = crearElemento("div", "imagen-menu-vacia", "Imagen pendiente");
            imagen.alt = `Imagen de ${menu.nombre}`;
            imagen.loading = "lazy";
            if (menu.ruta_imagen) {
                imagen.src = obtenerUrlImagenCatalogo(menu.ruta_imagen);
                imagen.onerror = () => {
                    imagen.hidden = true;
                    imagenVacia.hidden = false;
                    console.error(`No se pudo mostrar la imagen del menú ${menu.id}.`);
                };
                imagenVacia.hidden = true;
            } else {
                imagen.hidden = true;
                imagenVacia.hidden = false;
            }
            const encabezado = crearElemento("div", "encabezado-tarjeta-menu");
            const estado = crearElemento("span", "estado-menu-activo", "Activo");
            encabezado.append(crearElemento("h3", "", menu.nombre), estado);
            tarjeta.append(
                imagen,
                imagenVacia,
                encabezado,
                crearElemento("p", "", menu.descripcion || "Sin descripción")
            );
            const cantidadProductos = menu.productos.length;
            const sonPlatillos = menu.productos.every((producto) => producto.tipo === "platillo");
            const unidad = sonPlatillos ? "platillo" : "producto";
            const cantidad = crearElemento(
                "p",
                "detalle-menu",
                `${cantidadProductos} ${unidad}${cantidadProductos === 1 ? "" : "s"} incluido${cantidadProductos === 1 ? "" : "s"}`
            );
            const acciones = crearElemento("div", "acciones-tarjeta-catalogo");
            acciones.append(
                crearBotonAccionCatalogo("Editar", "boton-secundario", "editarMenu", menu.id),
                crearBotonAccionCatalogo("Eliminar", "boton-peligro", "eliminarMenu", menu.id)
            );
            tarjeta.append(cantidad, acciones);
            elemento.append(tarjeta);
            listaMenus.append(elemento);
        });
    } else {
        listaMenus.append(crearElemento("li", "estado-catalogo-vacio", "Todavía no hay menús creados."));
    }

    campoComponentesCombo.hidden = selectorTipoProducto.value !== "combo";
}

function mostrarImagenActual(contenedor, imagen, ruta, nombre) {
    if (!ruta) {
        contenedor.hidden = true;
        imagen.removeAttribute("src");
        return;
    }

    imagen.alt = `Imagen actual de ${nombre}`;
    imagen.src = obtenerUrlImagenCatalogo(ruta);
    contenedor.hidden = false;
}

function abrirFormularioProducto(producto = null) {
    formularioProducto.reset();
    mostrarEstado(estadoFormularioProducto, "");
    productoEditandoId = producto?.id ?? null;
    tituloFormularioProducto.textContent = producto ? "Editar producto" : "Añadir nuevo producto";
    campoImagenProducto.required = !producto;
    vistaListaProductos.hidden = true;
    vistaFormularioProducto.hidden = false;
    campoComponentesCombo.hidden = selectorTipoProducto.value !== "combo";
    mostrarImagenActual(
        imagenActualProducto,
        vistaPreviaImagenProducto,
        producto?.ruta_imagen,
        producto?.nombre ?? "producto"
    );

    if (producto) {
        formularioProducto.elements.namedItem("nombre").value = producto.nombre;
        selectorTipoProducto.value = producto.tipo;
        formularioProducto.elements.namedItem("descripcion").value = producto.descripcion ?? "";
        formularioProducto.elements.namedItem("ingredientes").value =
            (ingredientesPorProducto.get(producto.id) ?? []).join(", ");
        formularioProducto.elements.namedItem("precio").value = producto.precio ?? "";
        campoComponentesCombo.hidden = producto.tipo !== "combo";
        const casillaPropia = opcionesComponentesCombo.querySelector(
            `[data-producto-componente="${producto.id}"]`
        );
        if (casillaPropia) {
            casillaPropia.disabled = true;
        }
        (componentesPorProducto.get(producto.id) ?? []).forEach((componente) => {
            const casilla = opcionesComponentesCombo.querySelector(
                `[data-producto-componente="${componente.id}"]`
            );
            const cantidad = opcionesComponentesCombo.querySelector(
                `[data-cantidad-componente="${componente.id}"]`
            );
            if (casilla && cantidad) {
                casilla.checked = true;
                cantidad.value = String(componente.cantidad);
            }
        });
    } else {
        renderizarCatalogo();
    }
}

function cerrarFormularioProducto() {
    formularioProducto.reset();
    productoEditandoId = null;
    campoImagenProducto.required = true;
    campoComponentesCombo.hidden = true;
    mostrarImagenActual(imagenActualProducto, vistaPreviaImagenProducto, null, "");
    mostrarEstado(estadoFormularioProducto, "");
    vistaFormularioProducto.hidden = true;
    vistaListaProductos.hidden = false;
    renderizarCatalogo();
}

function abrirFormularioMenu(menu = null) {
    formularioMenu.reset();
    mostrarEstado(estadoFormularioMenu, "");
    menuEditandoId = menu?.id ?? null;
    tituloFormularioMenu.textContent = menu ? "Editar menú" : "Añadir nuevo menú";
    vistaListaMenus.hidden = true;
    vistaFormularioMenu.hidden = false;
    mostrarImagenActual(
        imagenActualMenu,
        vistaPreviaImagenMenu,
        menu?.ruta_imagen,
        menu?.nombre ?? "menú"
    );

    if (menu) {
        formularioMenu.elements.namedItem("nombre").value = menu.nombre;
        formularioMenu.elements.namedItem("descripcion").value = menu.descripcion ?? "";
        const productosSeleccionados = new Set(menu.productos.map((producto) => producto.id));
        opcionesProductosMenu.querySelectorAll("input[name='productos']").forEach((casilla) => {
            casilla.checked = productosSeleccionados.has(casilla.value);
        });
    } else {
        renderizarCatalogo();
    }
}

function cerrarFormularioMenu() {
    formularioMenu.reset();
    menuEditandoId = null;
    mostrarImagenActual(imagenActualMenu, vistaPreviaImagenMenu, null, "");
    mostrarEstado(estadoFormularioMenu, "");
    vistaFormularioMenu.hidden = true;
    vistaListaMenus.hidden = false;
    renderizarCatalogo();
}

async function archivarProducto(evento) {
    const boton = evento.target.closest("[data-eliminar-producto]");
    if (!boton || !listaProductos.contains(boton)) {
        return;
    }

    const producto = productosDisponibles.find((opcion) => opcion.id === boton.dataset.eliminarProducto);
    if (!producto || !window.confirm(`¿Quieres eliminar "${producto.nombre}" del catálogo?`)) {
        return;
    }

    boton.disabled = true;
    try {
        const { data, error } = await clienteSupabase
            .from("productos")
            .update({ activo: false })
            .eq("id", producto.id)
            .eq("activo", true)
            .select("id")
            .maybeSingle();
        if (error || !data) {
            if (error) {
                console.error("Error al eliminar el producto:", error);
            } else {
                console.error("No se encontró el producto activo para eliminar:", producto.id);
            }
            mostrarEstado(estadoProductos, "No se pudo eliminar el producto. Inténtalo de nuevo.", true);
            return;
        }

        await Promise.all([cargarOpcionesAsignacion(), cargarEventos()]);
        mostrarToastCatalogo("Producto eliminado", "El producto se quitó del catálogo.");
    } catch (error) {
        console.error("Error inesperado al eliminar el producto:", error);
        mostrarEstado(estadoProductos, "No se pudo eliminar el producto. Inténtalo de nuevo.", true);
    } finally {
        boton.disabled = false;
    }
}

async function archivarMenu(evento) {
    const boton = evento.target.closest("[data-eliminar-menu]");
    if (!boton || !listaMenus.contains(boton)) {
        return;
    }

    const menu = menusDisponibles.find((opcion) => opcion.id === boton.dataset.eliminarMenu);
    if (!menu || !window.confirm(`¿Quieres eliminar "${menu.nombre}" del catálogo?`)) {
        return;
    }

    boton.disabled = true;
    try {
        const { data, error } = await clienteSupabase
            .from("menus")
            .update({ activo: false })
            .eq("id", menu.id)
            .eq("activo", true)
            .select("id")
            .maybeSingle();
        if (error || !data) {
            if (error) {
                console.error("Error al eliminar el menú:", error);
            } else {
                console.error("No se encontró el menú activo para eliminar:", menu.id);
            }
            mostrarEstado(estadoMenus, "No se pudo eliminar el menú. Inténtalo de nuevo.", true);
            return;
        }

        await Promise.all([cargarOpcionesAsignacion(), cargarEventos()]);
        mostrarToastCatalogo("Menú eliminado", "El menú se quitó del catálogo.");
    } catch (error) {
        console.error("Error inesperado al eliminar el menú:", error);
        mostrarEstado(estadoMenus, "No se pudo eliminar el menú. Inténtalo de nuevo.", true);
    } finally {
        boton.disabled = false;
    }
}

function mostrarErrorCargaEventos(mensaje) {
    eventosActuales = [];
    actualizarContadores();
    mostrarEstado(estadoEventosActivos, mensaje, true);
    mostrarEstado(estadoProximosEventos, mensaje, true);
    listaEventosActivos.textContent = "";
    listaProximosEventos.textContent = "";
}

async function cargarEventos() {
    let respuesta;
    try {
        respuesta = await clienteSupabase.rpc("listar_eventos_panel_con_preparacion");
    } catch (error) {
        console.error("Error inesperado al cargar los eventos:", error);
        mostrarErrorCargaEventos("No se pudieron cargar los eventos. Recarga la página e inténtalo de nuevo.");
        return;
    }

    const { data, error } = respuesta;
    if (error) {
        console.error("Error al cargar los eventos:", error);
        mostrarErrorCargaEventos("No se pudieron cargar los eventos. Recarga la página e inténtalo de nuevo.");
        return;
    }

    if (!Array.isArray(data)) {
        const errorRespuesta = new Error("La respuesta de listar_eventos_panel no es una lista.");
        console.error("Respuesta inesperada al cargar los eventos:", errorRespuesta);
        mostrarErrorCargaEventos("No se pudo interpretar la lista de eventos.");
        return;
    }

    eventosActuales = data;
    actualizarContadores();
    renderizarEventos(
        eventosActuales.filter((evento) => evento.estado === "activo"),
        listaEventosActivos,
        estadoEventosActivos,
        "No hay eventos activos por el momento."
    );
    renderizarEventos(
        eventosActuales.filter((evento) => evento.estado === "programado"),
        listaProximosEventos,
        estadoProximosEventos,
        "No hay próximos eventos por el momento."
    );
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
    contenido.append(crearElemento("p", "descripcion-tarjeta-equipo", equipo.descripcion || "Sin descripción"));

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
    if (!equipo || vistaGestionIntegrantes.hidden) {
        return;
    }

    vistaGestionIntegrantes.textContent = "";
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
    const descripcion = crearElemento("p", "descripcion-gestion-equipo", equipo.descripcion || "Sin descripción");
    descripcion.append(document.createTextNode(` (${integrantes.length} integrantes actuales)`));

    const botonAgregar = crearElemento("button", "boton boton-primario boton-catalogo-anadir", "＋ Añadir integrante");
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

    vistaGestionIntegrantes.append(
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
    listaEquipos.textContent = "";
    if (!equipos.length) {
        mostrarEstado(estadoListaEquipos, "Todavía no hay equipos. Crea el primero para comenzar.");
    } else {
        mostrarEstado(estadoListaEquipos, "");
        equipos.forEach((equipo) => {
            listaEquipos.append(crearTarjetaEquipo(equipo));
        });
    }

    if (equipoGestionadoId && !vistaGestionIntegrantes.hidden) {
        const equipo = equiposActuales.find((opcion) => opcion.id === equipoGestionadoId);
        if (equipo) {
            renderizarGestionIntegrantes(equipo);
        } else {
            mostrarListaEquipos();
        }
    }
}

async function cargarEquipos() {
    let respuesta;
    try {
        respuesta = await clienteSupabase.rpc("listar_equipos_panel");
    } catch (error) {
        console.error("Error inesperado al cargar los equipos:", error);
        mostrarErrorCargaEquipos("No se pudieron cargar los equipos. Recarga la página.");
        return;
    }

    if (respuesta.error) {
        console.error("Error al consultar los equipos:", respuesta.error);
        mostrarErrorCargaEquipos("No se pudieron cargar los equipos. Recarga la página.");
        return;
    }

    if (!Array.isArray(respuesta.data)) {
        console.error("La respuesta de listar_equipos_panel no es una lista:", respuesta.data);
        mostrarErrorCargaEquipos("No se pudo interpretar la lista de equipos.");
        return;
    }

    renderizarEquipos(respuesta.data ?? []);
}

function mostrarErrorCargaEquipos(mensaje) {
    const estado = vistaGestionIntegrantes.hidden
        ? estadoListaEquipos
        : vistaGestionIntegrantes.querySelector(".estado-equipos");
    mostrarEstado(estado ?? estadoListaEquipos, mensaje, true);
}

function mostrarListaEquipos() {
    equipoGestionadoId = null;
    integranteEditando = null;
    vistaListaEquipos.hidden = false;
    vistaFormularioEquipo.hidden = true;
    vistaGestionIntegrantes.hidden = true;
    vistaFormularioIntegrante.hidden = true;
    formularioEquipo.reset();
    formularioIntegrante.reset();
    mostrarEstado(estadoEquipos, "");
}

function mostrarFormularioEquipo() {
    formularioEquipo.reset();
    mostrarEstado(estadoEquipos, "");
    vistaListaEquipos.hidden = true;
    vistaFormularioEquipo.hidden = false;
    vistaGestionIntegrantes.hidden = true;
    vistaFormularioIntegrante.hidden = true;
    equipoGestionadoId = null;
}

function mostrarGestionEquipo(equipoId) {
    const equipo = equiposActuales.find((opcion) => opcion.id === equipoId);
    if (!equipo) {
        mostrarEstado(estadoListaEquipos, "No se encontró el equipo seleccionado.", true);
        return;
    }

    equipoGestionadoId = equipoId;
    vistaListaEquipos.hidden = true;
    vistaFormularioEquipo.hidden = true;
    vistaGestionIntegrantes.hidden = false;
    vistaFormularioIntegrante.hidden = true;
    renderizarGestionIntegrantes(equipo);
}

function mostrarFormularioIntegrante(equipo, integrante = null) {
    integranteEditando = integrante;
    formularioIntegrante.reset();
    formularioIntegrante.dataset.equipoId = equipo.id;
    camposIntegranteNuevo.hidden = Boolean(integrante);
    datosIntegranteEdicion.hidden = !integrante;
    formularioIntegrante.elements.nombre.required = !integrante;
    formularioIntegrante.elements.correo.required = !integrante;
    tituloFormularioIntegrante.textContent = integrante ? "Editar rol del integrante" : "Añadir nuevo integrante";
    equipoFormularioIntegrante.textContent = equipo.nombre;
    descripcionEquipoFormulario.textContent = equipo.nombre;
    if (integrante) {
        nombreIntegranteEdicion.textContent = integrante.nombre_completo;
        correoIntegranteEdicion.textContent = integrante.correo || "Sin correo";
    }
    const rolesIntegrante = integrante ? obtenerRolesIntegrante(integrante) : [];
    const rolSeleccionado = rolesIntegrante.includes("cocina") && !rolesIntegrante.includes("mesero")
        ? "cocina"
        : "mesero";
    formularioIntegrante.querySelectorAll("input[name='rol']").forEach((opcion) => {
        opcion.checked = opcion.value === (integrante ? rolSeleccionado : "mesero");
    });
    textoBotonGuardarIntegrante.textContent = integrante ? "Guardar rol" : "Guardar integrante";
    mostrarEstado(estadoFormularioIntegrante, "");
    vistaListaEquipos.hidden = true;
    vistaFormularioEquipo.hidden = true;
    vistaGestionIntegrantes.hidden = true;
    vistaFormularioIntegrante.hidden = false;
}

function volverAGestionIntegrantes() {
    formularioIntegrante.reset();
    integranteEditando = null;
    mostrarEstado(estadoFormularioIntegrante, "");
    vistaFormularioIntegrante.hidden = true;
    vistaGestionIntegrantes.hidden = false;
    const equipo = equiposActuales.find((opcion) => opcion.id === equipoGestionadoId);
    if (equipo) {
        renderizarGestionIntegrantes(equipo);
    } else {
        mostrarListaEquipos();
    }
}

botonNuevoEquipo.addEventListener("click", mostrarFormularioEquipo);
botonVolverEquipos.addEventListener("click", mostrarListaEquipos);
botonCancelarEquipo.addEventListener("click", mostrarListaEquipos);
botonVolverGestionIntegrantes.addEventListener("click", volverAGestionIntegrantes);
botonCancelarIntegrante.addEventListener("click", volverAGestionIntegrantes);

formularioEquipo.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mostrarEstado(estadoEquipos, "");
    const descripcionIngresada = new FormData(formularioEquipo).get("descripcion");
    const descripcion = typeof descripcionIngresada === "string" ? descripcionIngresada.trim() : "";
    botonCrearEquipo.disabled = true;
    botonCrearEquipo.textContent = "Creando...";

    try {
        const { data: equipo, error } = await clienteSupabase.rpc("crear_equipo_numerado", {
            p_descripcion: descripcion || null
        });

        if (error) {
            console.error("Error al crear el equipo:", error);
            mostrarEstado(estadoEquipos, "No se pudo crear el equipo. Inténtalo de nuevo.", true);
            return;
        }

        if (!equipo || typeof equipo.nombre !== "string") {
            console.error("La creación del equipo no devolvió un nombre válido:", equipo);
            mostrarEstado(estadoEquipos, "No se pudo confirmar el nombre del equipo creado.", true);
            return;
        }

        mostrarListaEquipos();
        await Promise.all([cargarEquipos(), cargarOpcionesAsignacion()]);
        await cargarEventos();
        mostrarToastCatalogo("Equipo creado", `${equipo.nombre} se creó correctamente.`);
    } catch (error) {
        console.error("Error inesperado al crear el equipo:", error);
        mostrarEstado(estadoEquipos, "No se pudo crear el equipo. Inténtalo de nuevo.", true);
    } finally {
        botonCrearEquipo.disabled = false;
        botonCrearEquipo.textContent = "Guardar equipo";
    }
});

async function archivarEquipo(evento) {
    const boton = evento.target.closest("[data-eliminar-equipo]");
    if (!boton || !listaEquipos.contains(boton)) {
        return;
    }

    const equipo = equiposActuales.find((opcion) => opcion.id === boton.dataset.eliminarEquipo);
    if (!equipo || !window.confirm(`¿Quieres eliminar ${equipo.nombre}? Se conservará el historial existente.`)) {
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
            mostrarEstado(estadoListaEquipos, "No se pudo eliminar el equipo. Inténtalo de nuevo.", true);
            return;
        }

        await Promise.all([cargarEquipos(), cargarOpcionesAsignacion()]);
        await cargarEventos();
        mostrarToastCatalogo("Equipo eliminado", `${equipo.nombre} se marcó como inactivo.`);
    } catch (error) {
        console.error("Error inesperado al eliminar el equipo:", error);
        mostrarEstado(estadoListaEquipos, "No se pudo eliminar el equipo. Inténtalo de nuevo.", true);
    } finally {
        boton.disabled = false;
    }
}

function manejarAccionesListaEquipos(evento) {
    const botonGestionar = evento.target.closest("[data-gestionar-equipo]");
    if (botonGestionar && listaEquipos.contains(botonGestionar)) {
        mostrarGestionEquipo(botonGestionar.dataset.gestionarEquipo);
        return;
    }

    const botonEditar = evento.target.closest("[data-editar-equipo]");
    if (botonEditar && listaEquipos.contains(botonEditar)) {
        const formulario = botonEditar.closest(".tarjeta-equipo").querySelector("[data-formulario-equipo]");
        formulario.hidden = !formulario.hidden;
        if (!formulario.hidden) {
            formulario.querySelector("input[name='nombre']").focus();
        }
        return;
    }

    const botonCancelar = evento.target.closest("[data-cancelar-edicion-equipo]");
    if (botonCancelar && listaEquipos.contains(botonCancelar)) {
        const formulario = botonCancelar.closest("[data-formulario-equipo]");
        formulario.hidden = true;
        mostrarEstado(formulario.querySelector(".estado-equipos"), "");
        return;
    }

    archivarEquipo(evento);
}

async function guardarCambiosEquipo(evento) {
    const formulario = evento.target.closest("[data-formulario-equipo]");
    if (!formulario || !listaEquipos.contains(formulario)) {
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
    const descripcion = typeof descripcionIngresada === "string" ? descripcionIngresada.trim() : "";

    if (!nombre) {
        mostrarEstado(estado, "Escribe el nombre del equipo.", true);
        return;
    }

    boton.disabled = true;
    try {
        const { error } = await clienteSupabase
            .from("equipos")
            .update({
                nombre,
                descripcion: descripcion || null
            })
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

        await Promise.all([cargarEquipos(), cargarOpcionesAsignacion()]);
        await cargarEventos();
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
    const boton = botonGuardarIntegrante;
    const datos = new FormData(formularioIntegrante);
    const nombre = datos.get("nombre");
    const correo = datos.get("correo");
    const rol = datos.get("rol");
    const editandoRol = Boolean(integranteEditando);
    const nombreIntegrante = integranteEditando?.nombre_completo;
    boton.disabled = true;
    mostrarEstado(
        estadoFormularioIntegrante,
        editandoRol ? "Actualizando rol..." : "Asignando trabajador..."
    );

    try {
        let error;
        if (editandoRol) {
            ({ error } = await clienteSupabase.rpc("actualizar_rol_integrante_equipo", {
                p_equipo_id: formularioIntegrante.dataset.equipoId,
                p_trabajador_id: integranteEditando.id,
                p_rol: rol
            }));
        } else {
            if (typeof nombre !== "string" || typeof correo !== "string" || typeof rol !== "string") {
                mostrarEstado(estadoFormularioIntegrante, "Completa los datos del trabajador.", true);
                return;
            }
            ({ error } = await clienteSupabase.rpc("asignar_trabajador_a_equipo", {
                p_equipo_id: formularioIntegrante.dataset.equipoId,
                p_nombre: nombre.trim(),
                p_correo: correo.trim(),
                p_rol: rol
            }));
        }

        if (error) {
            console.error("Error al guardar el integrante del equipo:", error);
            mostrarEstado(
                estadoFormularioIntegrante,
                editandoRol
                    ? "No se pudo actualizar el rol. Inténtalo de nuevo."
                    : "No se pudo asignar al trabajador. Revisa sus datos e inténtalo de nuevo.",
                true
            );
            return;
        }

        const equipo = equiposActuales.find((opcion) => opcion.id === formularioIntegrante.dataset.equipoId);
        const nombreEquipo = equipo?.nombre ?? "el equipo";
        const mensajeToast = editandoRol
            ? `Se actualizó el rol de ${nombreIntegrante} en ${nombreEquipo}.`
            : `Se asignó a ${nombre.trim()} al equipo ${nombreEquipo}.`;
        volverAGestionIntegrantes();
        await Promise.all([cargarEquipos(), cargarEventos()]);
        mostrarToastCatalogo(
            editandoRol ? "Rol actualizado" : "Integrante añadido",
            mensajeToast
        );
    } catch (error) {
        console.error("Error inesperado al guardar el integrante:", error);
        mostrarEstado(estadoFormularioIntegrante, "No se pudo guardar. Inténtalo de nuevo.", true);
    } finally {
        boton.disabled = false;
    }
}

async function quitarTrabajadorEquipo(evento) {
    const boton = evento.target.closest("[data-quitar-integrante]");
    if (!boton || !vistaGestionIntegrantes.contains(boton)) {
        return;
    }

    const nombre = boton.dataset.nombreIntegrante || "este trabajador";
    if (!window.confirm(`¿Quieres quitar a ${nombre} del equipo?`)) {
        return;
    }

    boton.disabled = true;
    try {
        const { data: quitado, error } = await clienteSupabase.rpc("quitar_trabajador_de_equipo", {
            p_equipo_id: boton.dataset.equipoId,
            p_trabajador_id: boton.dataset.quitarIntegrante
        });

        if (error || quitado !== true) {
            if (error) {
                console.error("Error al quitar el trabajador del equipo:", error);
            } else {
                console.error("La operación no confirmó que se quitó al trabajador:", quitado);
            }
            mostrarEstado(vistaGestionIntegrantes.querySelector(".estado-equipos"), "No se pudo quitar al trabajador del equipo.", true);
            return;
        }

        await Promise.all([cargarEquipos(), cargarEventos()]);
        mostrarToastCatalogo("Integrante quitado", `${nombre} ya no pertenece a este equipo.`);
    } catch (error) {
        console.error("Error inesperado al quitar el trabajador:", error);
        mostrarEstado(vistaGestionIntegrantes.querySelector(".estado-equipos"), "No se pudo quitar al trabajador del equipo.", true);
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
    if (botonAgregar && vistaGestionIntegrantes.contains(botonAgregar)) {
        mostrarFormularioIntegrante(equipo);
        return;
    }

    const botonEditarRol = evento.target.closest("[data-editar-rol-integrante]");
    if (botonEditarRol && vistaGestionIntegrantes.contains(botonEditarRol)) {
        const integrante = equipo.integrantes.find((opcion) => opcion.id === botonEditarRol.dataset.editarRolIntegrante);
        if (integrante) {
            mostrarFormularioIntegrante(equipo, integrante);
        }
        return;
    }

    quitarTrabajadorEquipo(evento);
}

formularioIntegrante.addEventListener("submit", asignarTrabajadorEquipo);
listaEquipos.addEventListener("submit", guardarCambiosEquipo);
listaEquipos.addEventListener("click", manejarAccionesListaEquipos);
vistaGestionIntegrantes.addEventListener("click", (evento) => {
    const botonVolver = evento.target.closest("[data-volver-lista-equipos]");
    if (botonVolver) {
        mostrarListaEquipos();
        return;
    }
    manejarAccionesGestionIntegrantes(evento);
});

function obtenerFechaHoraIso(fecha, hora) {
    const valor = new Date(`${fecha}T${hora}:00`);
    return Number.isNaN(valor.getTime()) ? null : valor.toISOString();
}

function obtenerFechaSiguiente(fecha) {
    const valor = new Date(`${fecha}T12:00:00`);
    if (Number.isNaN(valor.getTime())) {
        return null;
    }
    valor.setDate(valor.getDate() + 1);
    return [
        valor.getFullYear(),
        String(valor.getMonth() + 1).padStart(2, "0"),
        String(valor.getDate()).padStart(2, "0")
    ].join("-");
}

function crearCampoJornada(nombre, etiqueta, tipo, requerido, valorInicial = "") {
    const campo = crearElemento("label", "campo-evento");
    const identificador = `${nombre}-${indiceJornadaFormulario}`;
    campo.htmlFor = identificador;
    campo.append(crearElemento("span", "", etiqueta));
    const entrada = crearElemento("input");
    entrada.id = identificador;
    entrada.name = nombre;
    entrada.type = tipo;
    entrada.required = requerido;
    if (valorInicial) {
        entrada.value = valorInicial;
    }
    campo.append(entrada);
    return campo;
}

function crearFilaEquipoJornada() {
    const fila = crearElemento("div", "fila-equipo-jornada");
    const campo = crearElemento("label", "campo-evento");
    campo.append(crearElemento("span", "", "Equipo"));
    const selector = crearElemento("select");
    selector.dataset.equipoJornada = "true";
    selector.append(new Option("Selecciona un equipo", ""));
    selector.addEventListener("change", () => {
        const jornada = selector.closest("[data-jornada-formulario]");
        actualizarSelectoresEquiposJornada(jornada);
    });
    campo.append(selector);

    const botonQuitar = crearElemento("button", "boton-quitar-equipo-jornada", "Quitar");
    botonQuitar.type = "button";
    botonQuitar.dataset.quitarEquipoJornada = "true";
    fila.append(campo, botonQuitar);
    return fila;
}

function crearFilaProductoJornada(producto) {
    const fila = crearElemento("li", "fila-producto-jornada");
    fila.dataset.productoJornada = producto.id;
    fila.append(crearElemento("strong", "nombre-producto-jornada", producto.nombre));

    const campoPreparacion = crearElemento("label", "campo-preparacion-producto-jornada");
    campoPreparacion.append(crearElemento("span", "", "Preparación"));
    const preparacion = crearElemento("select");
    preparacion.dataset.preparacionProducto = "true";
    preparacion.append(
        new Option("Se llevará al evento", "llevar"),
        new Option("Se preparará en el evento", "preparar_en_evento")
    );
    campoPreparacion.append(preparacion);

    const campoCantidad = crearElemento("label", "campo-cantidad-producto-jornada");
    campoCantidad.append(crearElemento("span", "", "Cantidad que se llevará por equipo"));
    const cantidad = crearElemento("input");
    cantidad.type = "number";
    cantidad.min = "1";
    cantidad.step = "1";
    cantidad.value = "1";
    cantidad.required = true;
    cantidad.dataset.cantidadProducto = producto.id;
    campoCantidad.append(cantidad);
    preparacion.addEventListener("change", () => actualizarPreparacionProductoJornada(fila));

    const botonQuitar = crearElemento("button", "boton-quitar-producto-jornada", "Quitar");
    botonQuitar.type = "button";
    botonQuitar.dataset.quitarProductoJornada = "true";
    fila.append(campoPreparacion, campoCantidad, botonQuitar);
    return fila;
}

function actualizarPreparacionProductoJornada(fila) {
    const cantidad = fila.querySelector("[data-cantidad-producto]");
    const seLleva = fila.querySelector("[data-preparacion-producto]").value === "llevar";
    cantidad.closest("label").hidden = !seLleva;
    cantidad.required = seLleva;
}

function actualizarSelectoresEquiposJornada(bloque) {
    if (!bloque) {
        return;
    }

    const selectores = Array.from(bloque.querySelectorAll("[data-equipo-jornada]"));
    selectores.forEach((selector) => {
        const seleccionado = selector.value;
        const ocupados = new Set(
            selectores
                .filter((otro) => otro !== selector && otro.value)
                .map((otro) => otro.value)
        );
        selector.textContent = "";
        selector.append(new Option("Selecciona un equipo", ""));
        if (!equiposDisponibles.length) {
            selector.append(new Option("No hay equipos activos", ""));
            selector.disabled = true;
        } else {
            selector.disabled = false;
            equiposDisponibles.forEach((equipo) => {
                const opcion = new Option(equipo.nombre, equipo.id);
                opcion.disabled = ocupados.has(equipo.id);
                selector.append(opcion);
            });
        }
        selector.value = seleccionado;
    });

    const filas = Array.from(bloque.querySelectorAll(".fila-equipo-jornada"));
    filas.forEach((fila) => {
        fila.querySelector("[data-quitar-equipo-jornada]").hidden = filas.length === 1;
    });
}

function actualizarSelectorProductosJornada(bloque) {
    if (!bloque) {
        return;
    }

    const selector = bloque.querySelector("[data-selector-producto-jornada]");
    if (!selector) {
        return;
    }

    const productosUsados = new Set(
        Array.from(bloque.querySelectorAll("[data-producto-jornada]"))
            .map((fila) => fila.dataset.productoJornada)
    );
    selector.textContent = "";
    selector.append(new Option("Selecciona un platillo o producto", ""));
    const productosDisponiblesJornada = productosDisponibles.filter(
        (producto) => !productosUsados.has(producto.id)
    );
    if (!productosDisponiblesJornada.length) {
        selector.append(new Option(
            productosDisponibles.length ? "Ya agregaste todos los productos" : "No hay productos activos",
            ""
        ));
        selector.disabled = true;
    } else {
        selector.disabled = false;
        productosDisponiblesJornada.forEach((producto) => {
            selector.append(new Option(producto.nombre, producto.id));
        });
    }
}

function actualizarSelectorMenuJornada(bloque) {
    const selector = bloque.querySelector("[data-selector-menu-jornada]");
    if (!selector) {
        return;
    }

    const menuSeleccionado = selector.value;
    selector.textContent = "";
    selector.append(new Option("Selecciona un menú", ""));
    menusDisponibles.forEach((menu) => {
        selector.append(new Option(menu.nombre, menu.id));
    });
    selector.value = menuSeleccionado;
    selector.disabled = menusDisponibles.length === 0;
    mostrarDetalleMenuJornada(bloque);
}

function mostrarDetalleMenuJornada(bloque) {
    const detalle = bloque.querySelector("[data-detalle-menu-jornada]");
    const menu = menusDisponibles.find(
        (opcion) => opcion.id === bloque.querySelector("[data-selector-menu-jornada]").value
    );
    detalle.hidden = !menu;
    if (!menu) {
        detalle.textContent = "";
        return;
    }

    const productos = menu.productos.map((producto) => producto.nombre);
    const resumenProductos = productos.length
        ? `Incluye: ${productos.join(", ")}.`
        : "Este menú todavía no tiene productos activos.";
    detalle.textContent = [menu.descripcion, resumenProductos].filter(Boolean).join(" ");
}

function actualizarModalidadAsignacionJornada(bloque) {
    const modalidad = bloque.querySelector("[data-modalidad-asignacion]:checked")?.value ?? "productos";
    const usaMenu = modalidad === "menu";
    bloque.querySelectorAll(".opcion-modalidad-asignacion").forEach((opcion) => {
        opcion.classList.toggle(
            "opcion-modalidad-asignacion-activa",
            opcion.querySelector("[data-modalidad-asignacion]").checked
        );
    });
    const panelProductos = bloque.querySelector("[data-panel-productos-jornada]");
    const panelMenu = bloque.querySelector("[data-panel-menu-jornada]");
    panelProductos.hidden = usaMenu;
    panelMenu.hidden = !usaMenu;

    const selectorMenu = bloque.querySelector("[data-selector-menu-jornada]");
    selectorMenu.required = usaMenu;
    const preparacionMenu = bloque.querySelector("[data-preparacion-menu-jornada]");
    const cantidadMenu = bloque.querySelector("[data-cantidad-menu-jornada]");
    const seLlevaMenu = preparacionMenu.value === "llevar";
    cantidadMenu.closest("label").hidden = !seLlevaMenu;
    cantidadMenu.required = usaMenu && seLlevaMenu;

    bloque.querySelectorAll("[data-cantidad-producto]").forEach((cantidad) => {
        const fila = cantidad.closest("[data-producto-jornada]");
        cantidad.required = !usaMenu
            && fila.querySelector("[data-preparacion-producto]").value === "llevar";
    });
}

function actualizarOpcionesFormularioJornadas() {
    if (!listaJornadasFormulario) {
        return;
    }

    listaJornadasFormulario.querySelectorAll("[data-jornada-formulario]").forEach((bloque) => {
        actualizarSelectoresEquiposJornada(bloque);
        actualizarSelectorProductosJornada(bloque);
        actualizarSelectorMenuJornada(bloque);
        actualizarModalidadAsignacionJornada(bloque);
    });
}

function actualizarIndicesJornadas() {
    Array.from(listaJornadasFormulario.children).forEach((jornada, indice) => {
        const numero = indice + 1;
        jornada.dataset.numeroJornada = String(numero);
        actualizarTituloJornada(jornada);
        jornada.querySelector("[data-quitar-jornada-formulario]").hidden = indice === 0;
    });
}

function actualizarTituloJornada(bloque) {
    const numero = Number(bloque.dataset.numeroJornada);
    const nombre = bloque.querySelector("[name='jornada_nombre']").value.trim();
    bloque.querySelector(".titulo-bloque-jornada").textContent =
        `Jornada ${numero}: ${nombre || `Jornada ${numero}`}`;
}

function agregarSelectorProductoJornada(bloque) {
    const selector = bloque.querySelector("[data-selector-producto-jornada]");
    const producto = productosDisponibles.find((opcion) => opcion.id === selector.value);
    if (!producto) {
        mostrarEstado(
            bloque.querySelector(".estado-productos-jornada"),
            "Selecciona un producto antes de agregarlo.",
            true
        );
        return;
    }

    bloque.querySelector("[data-lista-productos-jornada]").append(crearFilaProductoJornada(producto));
    selector.value = "";
    actualizarSelectorProductosJornada(bloque);
    mostrarEstado(bloque.querySelector(".estado-productos-jornada"), "");
    bloque.querySelector("[data-selector-anadir-producto]").hidden = true;
    bloque.querySelector("[data-mostrar-selector-producto]").focus();
    bloque.querySelector(".estado-vacio-productos-jornada").hidden = true;
}

function manejarAccionesBloqueJornada(evento) {
    const bloque = evento.currentTarget;
    const botonAgregarEquipo = evento.target.closest("[data-agregar-equipo-jornada]");
    if (botonAgregarEquipo) {
        bloque.querySelector("[data-lista-equipos-jornada]").append(crearFilaEquipoJornada());
        actualizarSelectoresEquiposJornada(bloque);
        return;
    }

    const botonQuitarEquipo = evento.target.closest("[data-quitar-equipo-jornada]");
    if (botonQuitarEquipo) {
        botonQuitarEquipo.closest(".fila-equipo-jornada").remove();
        actualizarSelectoresEquiposJornada(bloque);
        return;
    }

    const botonMostrarProductos = evento.target.closest("[data-mostrar-selector-producto]");
    if (botonMostrarProductos) {
        const selectorProductos = bloque.querySelector("[data-selector-anadir-producto]");
        selectorProductos.hidden = !selectorProductos.hidden;
        if (!selectorProductos.hidden) {
            actualizarSelectorProductosJornada(bloque);
            selectorProductos.querySelector("select").focus();
        }
        return;
    }

    const botonConfirmarProducto = evento.target.closest("[data-confirmar-producto-jornada]");
    if (botonConfirmarProducto) {
        agregarSelectorProductoJornada(bloque);
        return;
    }

    const botonQuitarProducto = evento.target.closest("[data-quitar-producto-jornada]");
    if (botonQuitarProducto) {
        botonQuitarProducto.closest("[data-producto-jornada]").remove();
        actualizarSelectorProductosJornada(bloque);
        bloque.querySelector(".estado-vacio-productos-jornada").hidden =
            bloque.querySelectorAll("[data-producto-jornada]").length > 0;
        return;
    }

    const botonQuitarJornada = evento.target.closest("[data-quitar-jornada-formulario]");
    if (botonQuitarJornada) {
        bloque.remove();
        actualizarIndicesJornadas();
    }
}

function crearBloqueJornadaFormulario() {
    indiceJornadaFormulario += 1;
    const numero = indiceJornadaFormulario;
    const bloque = crearElemento("fieldset", "bloque-jornada-formulario");
    bloque.dataset.jornadaFormulario = "true";
    bloque.dataset.numeroJornada = String(numero);
    const encabezado = crearElemento("div", "encabezado-bloque-jornada");
    encabezado.append(crearElemento("h3", "titulo-bloque-jornada", `Jornada ${numero}: Jornada ${numero}`));
    const botonQuitar = crearElemento("button", "boton-eliminar-jornada", "Eliminar jornada");
    botonQuitar.type = "button";
    botonQuitar.dataset.quitarJornadaFormulario = "true";
    botonQuitar.hidden = numero === 1;
    const campos = crearElemento("div", "fila-datos-jornada");
    campos.append(
        crearCampoJornada("jornada_nombre", "Nombre de la jornada", "text", true, `Jornada ${numero}`),
        crearCampoJornada("fecha", "Fecha", "date", true),
        crearCampoJornada("hora_inicio", "Hora inicio", "time", true),
        crearCampoJornada("hora_fin", "Hora fin", "time", true),
        botonQuitar
    );

    const seccionEquipos = crearElemento("section", "seccion-equipos-jornada");
    seccionEquipos.append(crearElemento("h4", "", "Equipos asignados (Personal)"));
    const listaEquipos = crearElemento("div", "lista-equipos-jornada");
    listaEquipos.dataset.listaEquiposJornada = "true";
    listaEquipos.append(crearFilaEquipoJornada());
    const botonAgregarEquipo = crearElemento("button", "boton-agregar-equipo-jornada", "＋ Asignar otro equipo");
    botonAgregarEquipo.type = "button";
    botonAgregarEquipo.dataset.agregarEquipoJornada = "true";
    seccionEquipos.append(listaEquipos, botonAgregarEquipo);

    const seccionProductos = crearElemento("section", "seccion-productos-jornada");
    seccionProductos.append(
        crearElemento("h4", "", "Platillos, productos o menú para esta jornada")
    );
    const selectorModalidad = crearElemento("div", "selector-modalidad-asignacion");
    selectorModalidad.setAttribute("role", "radiogroup");
    selectorModalidad.setAttribute("aria-label", "Forma de asignar alimentos");
    [
        ["productos", "Platillos o productos"],
        ["menu", "Usar un menú"]
    ].forEach(([valor, texto], indice) => {
        const opcion = crearElemento("label", "opcion-modalidad-asignacion");
        const radio = crearElemento("input");
        radio.type = "radio";
        radio.name = `modalidad_jornada_${numero}`;
        radio.value = valor;
        radio.checked = indice === 0;
        radio.dataset.modalidadAsignacion = valor;
        radio.addEventListener("change", () => actualizarModalidadAsignacionJornada(bloque));
        opcion.append(radio, crearElemento("span", "", texto));
        selectorModalidad.append(opcion);
    });

    const panelProductos = crearElemento("div", "panel-productos-jornada");
    panelProductos.dataset.panelProductosJornada = "true";
    const listaProductos = crearElemento("ul", "lista-productos-jornada");
    listaProductos.dataset.listaProductosJornada = "true";
    const estadoVacioProductos = crearElemento(
        "p",
        "estado-vacio-productos-jornada",
        "No se requieren alimentos para esta jornada."
    );
    const selectorProductos = crearElemento("div", "selector-anadir-producto-jornada");
    selectorProductos.dataset.selectorAnadirProducto = "true";
    selectorProductos.hidden = true;
    const selectorProducto = crearElemento("select");
    selectorProducto.dataset.selectorProductoJornada = "true";
    selectorProductos.append(selectorProducto);
    const botonConfirmarProducto = crearElemento("button", "boton boton-secundario", "Agregar");
    botonConfirmarProducto.type = "button";
    botonConfirmarProducto.dataset.confirmarProductoJornada = "true";
    selectorProductos.append(botonConfirmarProducto);
    const botonMostrarProductos = crearElemento(
        "button",
        "boton-agregar-producto-jornada",
        "＋ Agregar platillo/producto a esta jornada"
    );
    botonMostrarProductos.type = "button";
    botonMostrarProductos.dataset.mostrarSelectorProducto = "true";
    const estadoProductosJornada = crearElemento("p", "estado-productos-jornada", "");
    panelProductos.append(
        listaProductos,
        estadoVacioProductos,
        selectorProductos,
        botonMostrarProductos,
        estadoProductosJornada
    );

    const panelMenu = crearElemento("div", "panel-menu-jornada");
    panelMenu.dataset.panelMenuJornada = "true";
    panelMenu.hidden = true;
    const campoMenu = crearElemento("label", "campo-evento");
    campoMenu.append(crearElemento("span", "", "Menú"));
    const selectorMenu = crearElemento("select");
    selectorMenu.dataset.selectorMenuJornada = "true";
    selectorMenu.required = false;
    campoMenu.append(selectorMenu);
    const detalleMenu = crearElemento("p", "detalle-menu-jornada", "");
    detalleMenu.dataset.detalleMenuJornada = "true";
    detalleMenu.hidden = true;
    const campoPreparacionMenu = crearElemento("label", "campo-evento");
    campoPreparacionMenu.append(crearElemento("span", "", "¿Cómo se preparará?"));
    const preparacionMenu = crearElemento("select");
    preparacionMenu.dataset.preparacionMenuJornada = "true";
    preparacionMenu.append(
        new Option("Se llevará al evento", "llevar"),
        new Option("Se preparará en el evento", "preparar_en_evento")
    );
    preparacionMenu.addEventListener("change", () => actualizarModalidadAsignacionJornada(bloque));
    campoPreparacionMenu.append(preparacionMenu);
    const campoCantidadMenu = crearElemento("label", "campo-evento");
    campoCantidadMenu.append(crearElemento("span", "", "Porciones del menú por equipo"));
    const cantidadMenu = crearElemento("input");
    cantidadMenu.type = "number";
    cantidadMenu.min = "1";
    cantidadMenu.step = "1";
    cantidadMenu.value = "1";
    cantidadMenu.dataset.cantidadMenuJornada = "true";
    campoCantidadMenu.append(cantidadMenu);
    selectorMenu.addEventListener("change", () => mostrarDetalleMenuJornada(bloque));
    panelMenu.append(campoMenu, detalleMenu, campoPreparacionMenu, campoCantidadMenu);

    seccionProductos.append(selectorModalidad, panelProductos, panelMenu);
    bloque.append(encabezado, campos, seccionEquipos, seccionProductos);
    bloque.addEventListener("click", manejarAccionesBloqueJornada);
    bloque.querySelector("[name='jornada_nombre']").addEventListener("input", () => {
        actualizarTituloJornada(bloque);
    });
    actualizarSelectoresEquiposJornada(bloque);
    actualizarSelectorProductosJornada(bloque);
    actualizarSelectorMenuJornada(bloque);
    actualizarModalidadAsignacionJornada(bloque);
    return bloque;
}

function agregarBloqueJornada() {
    listaJornadasFormulario.append(crearBloqueJornadaFormulario());
    actualizarIndicesJornadas();
}

function quitarJornadasAdicionales() {
    while (listaJornadasFormulario.children.length > 1) {
        listaJornadasFormulario.lastElementChild.remove();
    }
    actualizarIndicesJornadas();
}

function actualizarControlDuracionJornada() {
    const seActivaPorDuracion = selectorDuracionEvento.value === "varias";
    const estabaAutoActivado = checkboxEventoPorJornadas.dataset.duracionAutomatica === "true";
    if (seActivaPorDuracion) {
        checkboxEventoPorJornadas.checked = true;
        checkboxEventoPorJornadas.disabled = true;
        checkboxEventoPorJornadas.dataset.duracionAutomatica = "true";
    } else {
        checkboxEventoPorJornadas.disabled = false;
        checkboxEventoPorJornadas.dataset.duracionAutomatica = "false";
        if (estabaAutoActivado) {
            checkboxEventoPorJornadas.checked = false;
        }
    }
    botonAgregarJornada.hidden = !checkboxEventoPorJornadas.checked;
    if (!checkboxEventoPorJornadas.checked) {
        quitarJornadasAdicionales();
    }
}

function sincronizarCampoTipoEventoOtro() {
    const esOtro = selectorTipoEvento.value === "Otro";
    campoTipoEventoOtro.hidden = !esOtro;
    campoTipoEventoOtro.required = esOtro;
    if (!esOtro) {
        campoTipoEventoOtro.value = "";
    }
}

checkboxEventoPorJornadas.addEventListener("change", () => {
    botonAgregarJornada.hidden = !checkboxEventoPorJornadas.checked;
    if (!checkboxEventoPorJornadas.checked) {
        quitarJornadasAdicionales();
    }
});
selectorDuracionEvento.addEventListener("change", actualizarControlDuracionJornada);
selectorTipoEvento.addEventListener("change", sincronizarCampoTipoEventoOtro);
botonAgregarJornada.addEventListener("click", agregarBloqueJornada);
agregarBloqueJornada();

function reiniciarFormularioEvento() {
    formularioEvento.reset();
    listaJornadasFormulario.textContent = "";
    indiceJornadaFormulario = 0;
    checkboxEventoPorJornadas.disabled = false;
    checkboxEventoPorJornadas.dataset.duracionAutomatica = "false";
    botonAgregarJornada.hidden = true;
    sincronizarCampoTipoEventoOtro();
    agregarBloqueJornada();
    mostrarEstado(estadoFormularioEvento, "");
}

botonCancelarEvento.addEventListener("click", () => {
    reiniciarFormularioEvento();
    window.location.hash = "#proximos-eventos";
});

formularioEvento.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mostrarEstado(estadoFormularioEvento, "");
    const datos = new FormData(formularioEvento);
    const jornadas = Array.from(
        listaJornadasFormulario.querySelectorAll("[data-jornada-formulario]")
    ).map((bloque) => {
        const obtener = (nombre) => bloque.querySelector(`[name="${nombre}"]`).value.trim();
        const fecha = obtener("fecha");
        const horaInicio = obtener("hora_inicio");
        const horaFin = obtener("hora_fin");
        const fechaFin = horaFin < horaInicio ? obtenerFechaSiguiente(fecha) : fecha;
        const modalidad = bloque.querySelector("[data-modalidad-asignacion]:checked").value;
        const equipos = Array.from(bloque.querySelectorAll("[data-equipo-jornada]"))
            .map((selector) => selector.value)
            .filter(Boolean);
        const preparacionMenu = bloque.querySelector("[data-preparacion-menu-jornada]").value;
        const cantidadMenu = bloque.querySelector("[data-cantidad-menu-jornada]");
        const menuId = bloque.querySelector("[data-selector-menu-jornada]").value;
        const productos = modalidad === "productos"
            ? Array.from(bloque.querySelectorAll("[data-producto-jornada]")).map((fila) => {
                const preparacion = fila.querySelector("[data-preparacion-producto]").value;
                const cantidad = fila.querySelector("[data-cantidad-producto]");
                return {
                    producto_id: fila.dataset.productoJornada,
                    cantidad: preparacion === "llevar" ? Number(cantidad.value) : null,
                    tipo_preparacion: preparacion
                };
            })
            : [];

        return {
            nombre: obtener("jornada_nombre"),
            fecha_inicio: fecha,
            fecha_fin: fechaFin,
            inicia_en: obtenerFechaHoraIso(fecha, horaInicio),
            termina_en: obtenerFechaHoraIso(fechaFin, horaFin),
            tipo_asignacion: modalidad,
            menu_id: modalidad === "menu" ? menuId : null,
            cantidad_menu: modalidad === "menu" && preparacionMenu === "llevar"
                ? Number(cantidadMenu.value)
                : null,
            tipo_preparacion_menu: modalidad === "menu" ? preparacionMenu : null,
            equipos,
            productos
        };
    });

    const nombresJornada = jornadas.map((jornada) => jornada.nombre.toLocaleLowerCase("es-MX"));
    if (new Set(nombresJornada).size !== nombresJornada.length) {
        mostrarEstado(estadoFormularioEvento, "Cada jornada debe tener un nombre diferente.", true);
        return;
    }

    const jornadaInvalida = jornadas.find((jornada) => (
        !jornada.nombre
        || !jornada.fecha_inicio
        || !jornada.fecha_fin
        || jornada.fecha_fin < jornada.fecha_inicio
        || !jornada.inicia_en
        || !jornada.termina_en
        || new Date(jornada.termina_en) <= new Date(jornada.inicia_en)
    ));
    if (jornadaInvalida) {
        mostrarEstado(
            estadoFormularioEvento,
            "Revisa las fechas y horas: cada jornada debe terminar después de comenzar.",
            true
        );
        return;
    }

    const jornadaConAlimentosSinEquipo = jornadas.find(
        (jornada) => (
            (jornada.tipo_asignacion === "menu" ? Boolean(jornada.menu_id) : jornada.productos.length > 0)
            && !jornada.equipos.length
        )
    );
    if (jornadaConAlimentosSinEquipo) {
        mostrarEstado(
            estadoFormularioEvento,
            "Asigna al menos un equipo a cada jornada con platillos, productos o menú.",
            true
        );
        return;
    }

    const cantidadesInvalidas = jornadas.some((jornada) => {
        if (jornada.tipo_asignacion === "menu") {
            const menuActivo = menusDisponibles.some((menu) => menu.id === jornada.menu_id);
            const cantidadMenuInvalida = jornada.tipo_preparacion_menu === "llevar"
                && (
                    !Number.isSafeInteger(jornada.cantidad_menu)
                    || jornada.cantidad_menu < 1
                    || jornada.cantidad_menu > 2147483647
                );
            return !menuActivo || cantidadMenuInvalida;
        }

        if (jornada.tipo_asignacion !== "productos") {
            return true;
        }

        return jornada.productos.some((producto) => (
            producto.tipo_preparacion === "llevar"
                ? !Number.isSafeInteger(producto.cantidad)
                    || producto.cantidad < 1
                    || producto.cantidad > 2147483647
                : producto.tipo_preparacion !== "preparar_en_evento"
                    || producto.cantidad !== null
        ));
    });
    if (cantidadesInvalidas) {
        mostrarEstado(
            estadoFormularioEvento,
            "Selecciona un menú válido y define una cantidad entera mayor que cero para lo que se llevará.",
            true
        );
        return;
    }

    const tipoIngresado = datos.get("tipo");
    const tipoOtro = datos.get("tipo_otro");
    const tipo = tipoIngresado === "Otro" && typeof tipoOtro === "string"
        ? tipoOtro.trim()
        : tipoIngresado;
    const duracionIngresada = datos.get("duracion_horas");
    const duracionHoras = duracionIngresada === "varias" ? null : Number(duracionIngresada);
    const invitadosIngresados = datos.get("invitados_aproximados");
    const invitados = typeof invitadosIngresados === "string" && invitadosIngresados !== ""
        ? Number(invitadosIngresados)
        : null;
    if (
        typeof tipo !== "string"
        || !tipo.trim()
        || (
            duracionHoras !== null
            && (!Number.isSafeInteger(duracionHoras) || duracionHoras < 1 || duracionHoras > 168)
        )
        || (duracionHoras === null && duracionIngresada !== "varias")
        || (invitados !== null && (!Number.isSafeInteger(invitados) || invitados < 0))
    ) {
        mostrarEstado(estadoFormularioEvento, "Revisa el tipo, la duración y la cantidad de invitados.", true);
        return;
    }

    botonGuardarEvento.disabled = true;
    botonGuardarEvento.textContent = "Guardando...";

    try {
        const { data: resultado, error } = await clienteSupabase.rpc(
            "crear_evento_completo",
            {
                p_nombre: datos.get("nombre").toString().trim(),
                p_tipo: tipo.trim(),
                p_descripcion: datos.get("descripcion").toString().trim() || null,
                p_ubicacion: datos.get("ubicacion").toString().trim(),
                p_duracion_horas: duracionHoras,
                p_invitados_aproximados: invitados,
                p_tiene_varias_jornadas: checkboxEventoPorJornadas.checked,
                p_jornadas: jornadas
            }
        );

        if (error) {
            console.error("Error al crear el evento:", error);
            mostrarEstado(
                estadoFormularioEvento,
                "No se pudo guardar el evento. Revisa los datos e inténtalo de nuevo.",
                true
            );
            return;
        }

        if (!resultado || typeof resultado.evento_id !== "string") {
            console.error("La creación del evento no devolvió un identificador válido:", resultado);
            mostrarEstado(
                estadoFormularioEvento,
                "El evento pudo guardarse, pero no se pudo confirmar. Revisa la lista antes de volver a enviarlo.",
                true
            );
            await cargarEventos();
            return;
        }

        reiniciarFormularioEvento();
        await cargarEventos();
        const eventoGuardado = eventosActuales.find((opcion) => opcion.id === resultado.evento_id);
        window.location.hash = eventoGuardado?.estado === "activo"
            ? "#eventos-activos"
            : "#proximos-eventos";
        mostrarToastCatalogo("Evento creado", "El evento y sus asignaciones se guardaron correctamente.");
    } catch (error) {
        console.error("Error inesperado al crear el evento:", error);
        mostrarEstado(estadoFormularioEvento, "No se pudo guardar el evento. Inténtalo de nuevo.", true);
    } finally {
        botonGuardarEvento.disabled = false;
        botonGuardarEvento.textContent = "Guardar y crear evento";
    }
});

async function copiarClave(clave, estado) {
    if (!navigator.clipboard?.writeText) {
        mostrarEstado(estado, "No se pudo copiar automáticamente. Selecciona la clave para copiarla.", true);
        return;
    }

    try {
        await navigator.clipboard.writeText(clave);
        mostrarEstado(estado, "Clave copiada.");
    } catch (error) {
        console.error("Error al copiar la clave del evento:", error);
        mostrarEstado(estado, "No se pudo copiar la clave. Selecciónala manualmente.", true);
    }
}

async function manejarAccionEvento(evento, lista) {
    const botonCopiar = evento.target.closest("[data-copiar-clave-equipo]");
    if (botonCopiar && lista.contains(botonCopiar)) {
        const filaClave = botonCopiar.closest("[data-clave-equipo]");
        copiarClave(
            filaClave.querySelector(".clave-evento").textContent,
            filaClave.querySelector(".estado-clave")
        );
        return;
    }

    const botonQuitar = evento.target.closest("[data-cancelar-evento]");
    if (botonQuitar && lista.contains(botonQuitar)) {
        if (!window.confirm("El evento se marcará como cancelado y dejará de aparecer en próximos eventos. ¿Continuar?")) {
            return;
        }

        botonQuitar.disabled = true;
        try {
            const { data: cancelado, error } = await clienteSupabase.rpc(
                "cancelar_evento_programado",
                { p_evento_id: botonQuitar.dataset.cancelarEvento }
            );

            if (error) {
                console.error("Error al quitar el evento:", error);
                mostrarEstado(
                    botonQuitar.closest(".tarjeta-evento").querySelector(".estado-acciones-evento"),
                    "No se pudo quitar el evento. Inténtalo de nuevo.",
                    true
                );
                return;
            }

            if (cancelado !== true) {
                console.error("La cancelación del evento no devolvió confirmación:", cancelado);
                mostrarEstado(
                    botonQuitar.closest(".tarjeta-evento").querySelector(".estado-acciones-evento"),
                    "No se confirmó la cancelación del evento.",
                    true
                );
                return;
            }

            await cargarEventos();
        } catch (error) {
            console.error("Error inesperado al quitar el evento:", error);
            mostrarEstado(
                botonQuitar.closest(".tarjeta-evento").querySelector(".estado-acciones-evento"),
                "No se pudo quitar el evento. Inténtalo de nuevo.",
                true
            );
        } finally {
            botonQuitar.disabled = false;
        }
        return;
    }

    const botonRotar = evento.target.closest("[data-rotar-clave-equipo]");
    if (!botonRotar || !lista.contains(botonRotar)) {
        return;
    }

    const filaClave = botonRotar.closest("[data-clave-equipo]");
    const nombreEquipo = filaClave.querySelector(".nombre-clave-equipo").textContent;
    if (!window.confirm(`La clave anterior de ${nombreEquipo} dejará de funcionar. ¿Quieres generar otra?`)) {
        return;
    }

    botonRotar.disabled = true;
    try {
        const { data: clave, error } = await clienteSupabase.rpc(
            "regenerar_clave_equipo_evento",
            {
                p_evento_id: botonRotar.dataset.rotarClaveEvento,
                p_equipo_id: botonRotar.dataset.rotarClaveEquipo
            }
        );

        if (error) {
            console.error("Error al regenerar la clave del equipo:", error);
            mostrarEstado(
                filaClave.querySelector(".estado-clave"),
                "No se pudo regenerar la clave. Inténtalo de nuevo.",
                true
            );
            return;
        }

        if (typeof clave !== "string" || !/^[A-Z]{2}[0-9]{2}$/.test(clave)) {
            console.error("La regeneración de la clave devolvió un valor no válido:", clave);
            mostrarEstado(
                filaClave.querySelector(".estado-clave"),
                "No se recibió la nueva clave. Inténtalo de nuevo.",
                true
            );
            return;
        }

        filaClave.querySelector(".clave-evento").textContent = clave;
        mostrarEstado(filaClave.querySelector(".estado-clave"), "Clave nueva generada.");
    } catch (error) {
        console.error("Error inesperado al regenerar la clave del equipo:", error);
        mostrarEstado(
            filaClave.querySelector(".estado-clave"),
            "No se pudo regenerar la clave. Inténtalo de nuevo.",
            true
        );
    } finally {
        botonRotar.disabled = false;
    }
}

async function guardarAsignacion(evento, lista) {
    const formulario = evento.target.closest("[data-formulario-asignacion]");
    if (!formulario || !lista.contains(formulario)) {
        return;
    }

    evento.preventDefault();
    const boton = formulario.querySelector("button[type='submit']");
    const estado = formulario.querySelector(".estado-asignacion");
    const datos = new FormData(formulario);
    const menuId = datos.get("menu_id").toString();
    const cantidades = Array.from(formulario.querySelectorAll("[data-cantidad-producto]"))
        .map((campo) => ({
            producto_id: campo.dataset.cantidadProducto,
            cantidad: Number(campo.value)
        }));
    const menu = menusDisponibles.find((opcion) => opcion.id === menuId);

    if (
        !menu
        || !menu.productos.length
        || cantidades.length !== menu.productos.length
        || cantidades.some((producto) => !Number.isSafeInteger(producto.cantidad) || producto.cantidad < 0)
    ) {
        mostrarEstado(
            estado,
            "Selecciona un menú y una cantidad entera válida para cada producto.",
            true
        );
        return;
    }

    boton.disabled = true;
    mostrarEstado(estado, "Guardando asignación...");

    try {
        const { error } = await clienteSupabase.rpc("asignar_menu_a_jornada_con_cantidades", {
            p_jornada_id: datos.get("jornada_id").toString(),
            p_equipo_id: datos.get("equipo_id").toString(),
            p_menu_id: menuId,
            p_cantidades: cantidades
        });

        if (error) {
            console.error("Error al asignar el menú a la jornada:", error);
            mostrarEstado(estado, "No se pudo asignar el menú. Inténtalo de nuevo.", true);
            return;
        }

        await cargarEventos();
    } catch (error) {
        console.error("Error inesperado al asignar el menú:", error);
        mostrarEstado(estado, "No se pudo asignar el menú. Inténtalo de nuevo.", true);
    } finally {
        boton.disabled = false;
    }
}

botonNuevoProducto.addEventListener("click", () => abrirFormularioProducto());
botonVolverProductos.addEventListener("click", cerrarFormularioProducto);
botonCancelarProducto.addEventListener("click", cerrarFormularioProducto);
botonNuevoMenu.addEventListener("click", () => abrirFormularioMenu());
botonVolverMenus.addEventListener("click", cerrarFormularioMenu);
botonCancelarMenu.addEventListener("click", cerrarFormularioMenu);
botonCerrarToastCatalogo.addEventListener("click", () => {
    window.clearTimeout(temporizadorToastCatalogo);
    toastCatalogo.hidden = true;
});

listaProductos.addEventListener("click", (evento) => {
    const botonEditar = evento.target.closest("[data-editar-producto]");
    if (botonEditar && listaProductos.contains(botonEditar)) {
        const producto = productosDisponibles.find((opcion) => opcion.id === botonEditar.dataset.editarProducto);
        if (producto) {
            abrirFormularioProducto(producto);
        }
        return;
    }
    archivarProducto(evento);
});

listaMenus.addEventListener("click", (evento) => {
    const botonEditar = evento.target.closest("[data-editar-menu]");
    if (botonEditar && listaMenus.contains(botonEditar)) {
        const menu = menusDisponibles.find((opcion) => opcion.id === botonEditar.dataset.editarMenu);
        if (menu) {
            abrirFormularioMenu(menu);
        }
        return;
    }
    archivarMenu(evento);
});

selectorTipoProducto.addEventListener("change", () => {
    campoComponentesCombo.hidden = selectorTipoProducto.value !== "combo";
});

formularioProducto.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mostrarEstado(estadoFormularioProducto, "");

    const datos = new FormData(formularioProducto);
    const archivo = datos.get("imagen");
    const tipoArchivo = archivo instanceof File ? archivo.type.toLowerCase() : "";
    const tieneArchivo = archivo instanceof File && archivo.name !== "";
    const extension = tieneArchivo ? extensionesProductos.get(tipoArchivo) : undefined;
    if (!productoEditandoId && !tieneArchivo) {
        mostrarEstado(estadoFormularioProducto, "Elige una imagen para el producto.", true);
        return;
    }
    if (tieneArchivo && !extension) {
        mostrarEstado(estadoFormularioProducto, "Elige una imagen JPEG, PNG, WebP o AVIF.", true);
        return;
    }
    if (tieneArchivo && (archivo.size === 0 || archivo.size > tamanoMaximoImagenProducto)) {
        mostrarEstado(estadoFormularioProducto, "La imagen debe pesar más de 0 y como máximo 5 MB.", true);
        return;
    }
    if (!idPerfilActual) {
        mostrarEstado(estadoFormularioProducto, "No se pudo identificar la cuenta. Vuelve a iniciar sesión.", true);
        return;
    }

    const precioTexto = datos.get("precio").toString().trim();
    const precio = precioTexto ? Number(precioTexto) : null;
    if (precio !== null && (!Number.isFinite(precio) || precio < 0)) {
        mostrarEstado(estadoFormularioProducto, "Escribe un precio válido o deja el campo vacío.", true);
        return;
    }

    const ingredientes = Array.from(new Map(
        datos.get("ingredientes")
            .toString()
            .split(",")
            .map((ingrediente) => ingrediente.trim())
            .filter(Boolean)
            .map((ingrediente) => [ingrediente.toLocaleLowerCase("es-MX"), ingrediente])
    ).values());
    const componentes = selectorTipoProducto.value === "combo"
        ? Array.from(opcionesComponentesCombo.querySelectorAll("input[type='checkbox']:checked"))
            .map((checkbox) => ({
                producto_id: checkbox.value,
                cantidad: Number(opcionesComponentesCombo.querySelector(
                    `[data-cantidad-componente="${checkbox.value}"]`
                ).value)
            }))
        : [];

    if (selectorTipoProducto.value === "combo" && !componentes.length) {
        mostrarEstado(estadoFormularioProducto, "Selecciona al menos un producto para formar el combo.", true);
        return;
    }

    if (componentes.some((componente) => !Number.isSafeInteger(componente.cantidad) || componente.cantidad < 1)) {
        mostrarEstado(estadoFormularioProducto, "Las cantidades de los componentes deben ser enteros mayores que cero.", true);
        return;
    }

    botonCrearProducto.disabled = true;
    botonCrearProducto.textContent = "Guardando...";
    let rutaImagen;
    let guardado = false;
    const productoAnterior = productoEditandoId
        ? productosDisponibles.find((producto) => producto.id === productoEditandoId)
        : null;
    const almacenamiento = clienteSupabase.storage.from(bucketImagenesProductos);
    try {
        if (extension && archivo instanceof File) {
            rutaImagen = `${idPerfilActual}/${crypto.randomUUID()}.${extension}`;
            const { error: errorCarga } = await almacenamiento.upload(rutaImagen, archivo, {
                cacheControl: "3600",
                contentType: tipoArchivo,
                upsert: false
            });
            if (errorCarga) {
                console.error("Error al subir la imagen del producto:", errorCarga);
                mostrarEstado(estadoFormularioProducto, "No se pudo subir la imagen. Inténtalo de nuevo.", true);
                return;
            }
        }

        const parametros = {
            p_nombre: datos.get("nombre").toString().trim(),
            p_descripcion: datos.get("descripcion").toString().trim() || null,
            p_tipo: datos.get("tipo").toString(),
            p_precio: precio,
            p_ruta_imagen: rutaImagen ?? null,
            p_ingredientes: ingredientes,
            p_componentes_combo: componentes
        };
        const respuesta = productoEditandoId
            ? await clienteSupabase.rpc("actualizar_producto_con_detalles", {
                p_producto_id: productoEditandoId,
                ...parametros
            })
            : await clienteSupabase.rpc("crear_producto_con_detalles", parametros);
        const { data: productoId, error } = respuesta;

        if (error) {
            console.error("Error al guardar los cambios del producto:", error);
            if (rutaImagen) {
                const { error: errorLimpieza } = await almacenamiento.remove([rutaImagen]);
                if (errorLimpieza) {
                    console.error("No se pudo eliminar la imagen del producto no guardado:", errorLimpieza);
                }
            }
            rutaImagen = null;
            mostrarEstado(
                estadoFormularioProducto,
                "No se pudo guardar el producto. Revisa sus datos e inténtalo de nuevo.",
                true
            );
            return;
        }

        if (typeof productoId !== "string" || !productoId) {
            console.error("El guardado del producto no devolvió un identificador válido:", productoId);
            mostrarEstado(
                estadoFormularioProducto,
                "El producto pudo guardarse, pero no se confirmó el resultado. Recarga el catálogo.",
                true
            );
            await cargarOpcionesAsignacion();
            return;
        }

        guardado = true;
        let advertenciaImagen = false;
        if (rutaImagen && productoAnterior?.ruta_imagen) {
            const { error: errorImagenAnterior } = await almacenamiento.remove([productoAnterior.ruta_imagen]);
            if (errorImagenAnterior) {
                console.error("No se pudo eliminar la imagen anterior del producto:", errorImagenAnterior);
                advertenciaImagen = true;
            }
        }
        await Promise.all([cargarOpcionesAsignacion(), cargarEventos()]);
        const editado = Boolean(productoAnterior);
        cerrarFormularioProducto();
        mostrarToastCatalogo(
            editado ? "Producto actualizado" : "Producto añadido",
            advertenciaImagen
                ? "Se guardaron los cambios, pero no se pudo limpiar la imagen anterior."
                : editado
                    ? "Los cambios del producto se guardaron correctamente."
                    : "El producto se ha registrado correctamente."
        );
    } catch (error) {
        console.error("Error inesperado al guardar el producto:", error);
        if (rutaImagen && !guardado) {
            const { error: errorLimpieza } = await almacenamiento.remove([rutaImagen]);
            if (errorLimpieza) {
                console.error("No se pudo limpiar la imagen del producto:", errorLimpieza);
            }
        }
        mostrarEstado(estadoFormularioProducto, "No se pudo guardar el producto. Inténtalo de nuevo.", true);
    } finally {
        botonCrearProducto.disabled = false;
        botonCrearProducto.textContent = "Guardar producto";
    }
});

formularioMenu.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mostrarEstado(estadoFormularioMenu, "");

    const datos = new FormData(formularioMenu);
    const productos = datos.getAll("productos").map((id) => id.toString());
    const archivo = datos.get("imagen");
    const tipoArchivo = archivo instanceof File ? archivo.type.toLowerCase() : "";
    const tieneArchivo = archivo instanceof File && archivo.name !== "";
    const extension = tieneArchivo
        ? extensionesProductos.get(tipoArchivo)
        : undefined;
    if (tieneArchivo && !extension) {
        mostrarEstado(estadoFormularioMenu, "Elige una imagen JPEG, PNG, WebP o AVIF.", true);
        return;
    }
    if (tieneArchivo && (archivo.size === 0 || archivo.size > tamanoMaximoImagenProducto)) {
        mostrarEstado(estadoFormularioMenu, "La imagen debe pesar más de 0 y como máximo 5 MB.", true);
        return;
    }
    if (!productos.length) {
        mostrarEstado(estadoFormularioMenu, "Selecciona al menos un producto para el menú.", true);
        return;
    }

    if (extension && !idPerfilActual) {
        mostrarEstado(estadoFormularioMenu, "No se pudo identificar la cuenta. Vuelve a iniciar sesión.", true);
        return;
    }

    botonCrearMenu.disabled = true;
    botonCrearMenu.textContent = "Guardando...";
    let rutaImagen;
    let guardado = false;
    const menuAnterior = menuEditandoId
        ? menusDisponibles.find((menu) => menu.id === menuEditandoId)
        : null;
    const almacenamiento = clienteSupabase.storage.from(bucketImagenesProductos);
    try {
        if (extension && archivo instanceof File) {
            rutaImagen = `${idPerfilActual}/${crypto.randomUUID()}.${extension}`;
            const { error: errorCarga } = await almacenamiento.upload(rutaImagen, archivo, {
                cacheControl: "3600",
                contentType: tipoArchivo,
                upsert: false
            });
            if (errorCarga) {
                console.error("Error al subir la imagen del menú:", errorCarga);
                mostrarEstado(
                    estadoFormularioMenu,
                    "No se pudo subir la imagen del menú. Inténtalo de nuevo.",
                    true
                );
                return;
            }
        }

        const parametros = {
            p_nombre: datos.get("nombre").toString().trim(),
            p_descripcion: datos.get("descripcion").toString().trim() || null,
            p_productos: productos,
            p_ruta_imagen: rutaImagen ?? null
        };
        const respuesta = menuEditandoId
            ? await clienteSupabase.rpc("actualizar_menu_con_productos", {
                p_menu_id: menuEditandoId,
                ...parametros
            })
            : await clienteSupabase.rpc("crear_menu_con_imagen", parametros);
        const { data: menuId, error } = respuesta;

        if (error) {
            console.error("Error al guardar los cambios del menú:", error);
            if (rutaImagen) {
                const { error: errorLimpieza } = await almacenamiento.remove([rutaImagen]);
                if (errorLimpieza) {
                    console.error("No se pudo eliminar la imagen del menú no guardado:", errorLimpieza);
                }
            }
            rutaImagen = null;
            mostrarEstado(
                estadoFormularioMenu,
                "No se pudo guardar el menú. Revisa sus datos e inténtalo de nuevo.",
                true
            );
            return;
        }

        if (typeof menuId !== "string" || !menuId) {
            console.error("El guardado del menú no devolvió un identificador válido:", menuId);
            mostrarEstado(
                estadoFormularioMenu,
                "El menú pudo guardarse, pero no se confirmó el resultado.",
                true
            );
            return;
        }

        guardado = true;
        let advertenciaImagen = false;
        if (rutaImagen && menuAnterior?.ruta_imagen) {
            const { error: errorImagenAnterior } = await almacenamiento.remove([menuAnterior.ruta_imagen]);
            if (errorImagenAnterior) {
                console.error("No se pudo eliminar la imagen anterior del menú:", errorImagenAnterior);
                advertenciaImagen = true;
            }
        }
        await Promise.all([cargarOpcionesAsignacion(), cargarEventos()]);
        const editado = Boolean(menuAnterior);
        cerrarFormularioMenu();
        mostrarToastCatalogo(
            editado ? "Menú actualizado" : "Menú cargado",
            advertenciaImagen
                ? "Se guardaron los cambios, pero no se pudo limpiar la imagen anterior."
                : editado
                    ? "Los cambios del menú se guardaron correctamente."
                    : "El menú se ha registrado correctamente."
        );
    } catch (error) {
        console.error("Error inesperado al guardar el menú:", error);
        if (rutaImagen && !guardado) {
            const { error: errorLimpieza } = await almacenamiento.remove([rutaImagen]);
            if (errorLimpieza) {
                console.error("No se pudo limpiar la imagen del menú:", errorLimpieza);
            }
        }
        mostrarEstado(estadoFormularioMenu, "No se pudo guardar el menú. Inténtalo de nuevo.", true);
    } finally {
        botonCrearMenu.disabled = false;
        botonCrearMenu.textContent = "Guardar menú";
    }
});

function mostrarEstadoPerfil(mensaje, esError = false) {
    estadoPerfil.textContent = mensaje;
    estadoPerfil.classList.toggle("error", esError);
}

function mostrarEstadoAvatar(mensaje, esError = false) {
    estadoAvatar.textContent = mensaje;
    estadoAvatar.classList.toggle("error", esError);
}

function restablecerAvatares() {
    imagenAvatarMenu.hidden = true;
    imagenAvatarMenu.removeAttribute("src");
    imagenAvatarPerfil.hidden = true;
    imagenAvatarPerfil.removeAttribute("src");
    inicialesAvatarMenu.hidden = false;
    inicialesAvatarPerfil.hidden = false;
}

async function mostrarAvatarGuardado(ruta) {
    restablecerAvatares();
    mostrarEstadoAvatar("");

    if (!ruta) {
        return true;
    }

    const { data, error } = await clienteSupabase.storage
        .from(bucketAvatares)
        .createSignedUrl(ruta, 60 * 60);

    if (error) {
        console.error("Error al generar el enlace temporal de la imagen:", error);
        mostrarEstadoAvatar("No se pudo cargar la imagen guardada.", true);
        return false;
    }

    const mostrarImagen = (imagen, iniciales) => {
        imagen.onload = () => {
            iniciales.hidden = true;
        };
        imagen.onerror = () => {
            imagen.hidden = true;
            iniciales.hidden = false;
            console.error("El navegador no pudo mostrar la imagen de perfil.");
            mostrarEstadoAvatar("El navegador no puede mostrar este formato de imagen.", true);
        };
        imagen.src = data.signedUrl;
        imagen.hidden = false;
    };

    mostrarImagen(imagenAvatarMenu, inicialesAvatarMenu);
    mostrarImagen(imagenAvatarPerfil, inicialesAvatarPerfil);
    return true;
}

async function cargarPerfilCoordinador(usuario) {
    const nombreMetadata = usuario.user_metadata?.nombre_completo;
    const nombreInicial = typeof nombreMetadata === "string" && nombreMetadata.trim()
        ? nombreMetadata.trim()
        : "Coordinador";

    actualizarNombreVisible(nombreInicial);
    campoNombrePerfil.value = nombreInicial;

    try {
        const { data: perfil, error } = await clienteSupabase
            .from("perfiles")
            .select("nombre_completo, avatar_path")
            .eq("id", usuario.id)
            .maybeSingle();

        if (error) {
            console.error("Error al consultar el perfil del coordinador:", error);
            mostrarEstadoPerfil("No se pudo cargar el nombre guardado.", true);
            return;
        }

        if (!perfil) {
            mostrarEstadoPerfil("No se encontró el perfil guardado. Contacta al administrador.", true);
            return;
        }

        actualizarNombreVisible(perfil.nombre_completo);
        campoNombrePerfil.value = perfil.nombre_completo;
        avatarPathActual = perfil.avatar_path;
        await mostrarAvatarGuardado(avatarPathActual);
    } catch (error) {
        console.error("Error inesperado al consultar el perfil del coordinador:", error);
        mostrarEstadoPerfil("No se pudo cargar el nombre guardado.", true);
    }
}

function mostrarErrorDeAcceso(mensaje) {
    mensajeCarga.textContent = mensaje;
    document.body.classList.remove("cargando-panel");
    document.querySelector(".aplicacion").hidden = true;
    mensajeCarga.classList.add("error-carga");
}

async function verificarAccesoAlPanel() {
    const { data: datosSesion, error: errorSesion } =
        await clienteSupabase.auth.getSession();

    if (errorSesion) {
        mostrarErrorDeAcceso(
            "No se pudo verificar la sesión. Vuelve al inicio e inténtalo otra vez."
        );
        console.error("Error al verificar la sesión:", errorSesion);
        return;
    }

    const sesion = datosSesion.session;
    if (!sesion) {
        window.location.replace("index.html");
        return;
    }

    const { data: roles, error: errorRoles } = await clienteSupabase
        .from("perfiles_roles")
        .select("rol")
        .eq("perfil_id", sesion.user.id);

    if (errorRoles) {
        mostrarErrorDeAcceso(
            "No se pudieron verificar tus permisos. Contacta al administrador."
        );
        console.error("Error al consultar los roles de la cuenta:", errorRoles);
        return;
    }

    const puedeVerPanel = roles.some(
        (registroRol) => registroRol.rol === "coordinador"
    );

    if (!puedeVerPanel) {
        const { error: errorCerrarSesion } =
            await clienteSupabase.auth.signOut();

        if (errorCerrarSesion) {
            mostrarErrorDeAcceso(
                "La cuenta no tiene permisos para este panel y no se pudo cerrar su sesión. Vuelve al inicio."
            );
            console.error("Error al cerrar la sesión sin permisos:", errorCerrarSesion);
            return;
        }

        window.location.replace("index.html?acceso=denegado");
        return;
    }

    idPerfilActual = sesion.user.id;
    const correo = sesion.user.email ?? "Cuenta autorizada";
    correoPerfil.textContent = correo;
    correoVistaPerfil.textContent = correo;
    await cargarPerfilCoordinador(sesion.user);
    document.body.classList.remove("cargando-panel");
    Promise.all([cargarOpcionesAsignacion(), cargarEquipos()])
        .then(() => cargarEventos())
        .catch((error) => {
            console.error("Error inesperado al preparar la vista de eventos:", error);
            mostrarErrorCargaEventos("No se pudieron cargar los eventos. Recarga la página e inténtalo de nuevo.");
        });
}

formularioPerfil.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    estadoPerfil.textContent = "";
    estadoPerfil.classList.remove("error");

    const nombre = campoNombrePerfil.value.trim();
    if (!nombre) {
        mostrarEstadoPerfil("Escribe un nombre antes de guardarlo.", true);
        campoNombrePerfil.focus();
        return;
    }

    if (!idPerfilActual) {
        mostrarEstadoPerfil("No se pudo identificar la cuenta. Vuelve a iniciar sesión.", true);
        return;
    }

    botonGuardarPerfil.disabled = true;
    botonGuardarPerfil.textContent = "Guardando...";

    try {
        const { data: perfil, error } = await clienteSupabase
            .from("perfiles")
            .update({ nombre_completo: nombre })
            .eq("id", idPerfilActual)
            .select("nombre_completo")
            .single();

        if (error) {
            console.error("Error al guardar el nombre del coordinador:", error);
            mostrarEstadoPerfil("No se pudo guardar el nombre. Inténtalo de nuevo.", true);
            return;
        }

        actualizarNombreVisible(perfil.nombre_completo);
        campoNombrePerfil.value = perfil.nombre_completo;
        await cargarEventos();
        mostrarEstadoPerfil("Nombre actualizado.");
    } catch (error) {
        console.error("Error inesperado al guardar el nombre del coordinador:", error);
        mostrarEstadoPerfil("No se pudo guardar el nombre. Inténtalo de nuevo.", true);
    } finally {
        botonGuardarPerfil.disabled = false;
        botonGuardarPerfil.textContent = "Guardar nombre";
    }
});

botonCambiarAvatar.addEventListener("click", () => {
    archivoAvatar.click();
});

archivoAvatar.addEventListener("change", async () => {
    const archivo = archivoAvatar.files?.[0];
    archivoAvatar.value = "";

    if (!archivo) {
        return;
    }

    mostrarEstadoAvatar("");

    const extensionOriginal = archivo.name.split(".").pop().toLowerCase();
    const tipoArchivo = archivo.type.toLowerCase()
        || Array.from(extensionesImagen.entries())
            .find(([, extension]) => extension === extensionOriginal)?.[0];
    const extension = extensionesImagen.get(tipoArchivo);

    if (!extension) {
        mostrarEstadoAvatar("Elige una imagen JPEG, PNG, WebP, AVIF, GIF, HEIC o HEIF.", true);
        return;
    }

    if (archivo.size === 0 || archivo.size > tamanoMaximoAvatar) {
        mostrarEstadoAvatar("La imagen debe pesar menos de 5 MB.", true);
        return;
    }

    if (!idPerfilActual) {
        mostrarEstadoAvatar("No se pudo identificar la cuenta. Vuelve a iniciar sesión.", true);
        return;
    }

    botonCambiarAvatar.disabled = true;
    botonCambiarAvatar.setAttribute("aria-busy", "true");
    mostrarEstadoAvatar("Subiendo imagen...");

    try {
        const ruta = `${idPerfilActual}/${crypto.randomUUID()}.${extension}`;
        const almacenamiento = clienteSupabase.storage.from(bucketAvatares);
        const { error: errorCarga } = await almacenamiento.upload(ruta, archivo, {
            cacheControl: "3600",
            contentType: tipoArchivo,
            upsert: false
        });

        if (errorCarga) {
            console.error("Error al subir la imagen de perfil:", errorCarga);
            mostrarEstadoAvatar("No se pudo subir la imagen. Inténtalo de nuevo.", true);
            return;
        }

        const { data: perfil, error: errorPerfil } = await clienteSupabase
            .from("perfiles")
            .update({ avatar_path: ruta })
            .eq("id", idPerfilActual)
            .select("avatar_path")
            .single();

        if (errorPerfil) {
            console.error("Error al guardar la ruta de la imagen de perfil:", errorPerfil);
            const { error: errorLimpieza } = await almacenamiento.remove([ruta]);
            if (errorLimpieza) {
                console.error("No se pudo eliminar la imagen que no quedó asociada:", errorLimpieza);
            }
            mostrarEstadoAvatar("La imagen se subió, pero no se pudo guardar en el perfil.", true);
            return;
        }

        const rutaAnterior = avatarPathActual;
        avatarPathActual = perfil.avatar_path;
        const imagenDisponible = await mostrarAvatarGuardado(avatarPathActual);

        if (rutaAnterior && rutaAnterior !== avatarPathActual) {
            const { error: errorEliminarAnterior } = await almacenamiento.remove([rutaAnterior]);
            if (errorEliminarAnterior) {
                console.error("No se pudo eliminar la imagen de perfil anterior:", errorEliminarAnterior);
                mostrarEstadoAvatar("La imagen cambió, pero no se pudo limpiar la anterior.", true);
                return;
            }
        }

        if (!imagenDisponible) {
            mostrarEstadoAvatar("La imagen se guardó, pero no se pudo mostrar. Recarga el panel.", true);
            return;
        }

        mostrarEstadoAvatar("Imagen de perfil actualizada.");
    } catch (error) {
        console.error("Error inesperado al cambiar la imagen de perfil:", error);
        mostrarEstadoAvatar("No se pudo cambiar la imagen. Inténtalo de nuevo.", true);
    } finally {
        botonCambiarAvatar.disabled = false;
        botonCambiarAvatar.removeAttribute("aria-busy");
    }
});

botonCerrarSesion.addEventListener("click", async () => {
    botonCerrarSesion.disabled = true;

    try {
        const { error } = await clienteSupabase.auth.signOut();
        if (error) {
            botonCerrarSesion.disabled = false;
            botonCerrarSesion.textContent = "Error al cerrar · Reintentar";
            console.error("Error al cerrar sesión:", error);
            return;
        }

        window.location.replace("index.html");
    } catch (error) {
        botonCerrarSesion.disabled = false;
        console.error("Error al cerrar sesión:", error);
        botonCerrarSesion.textContent = "Error al cerrar · Reintentar";
    }
});

listaEventosActivos.addEventListener("click", (evento) => {
    manejarAccionEvento(evento, listaEventosActivos);
});
listaProximosEventos.addEventListener("click", (evento) => {
    manejarAccionEvento(evento, listaProximosEventos);
});
listaEventosActivos.addEventListener("submit", (evento) => {
    guardarAsignacion(evento, listaEventosActivos);
});
listaProximosEventos.addEventListener("submit", (evento) => {
    guardarAsignacion(evento, listaProximosEventos);
});

verificarAccesoAlPanel().catch((error) => {
    console.error("Error inesperado al comprobar el acceso:", error);
    mostrarErrorDeAcceso(
        "Ocurrió un error al verificar tus permisos. Vuelve al inicio e inténtalo otra vez."
    );
});

window.addEventListener("hashchange", actualizarVista);
actualizarVista();
