import { clienteSupabase } from "../configuracion/supabase.js";
import { DOM } from "../ui/elementos.js";
import {
    agregarDetalleEvento,
    crearElemento,
    formatearFecha,
    formatearFechaHora,
    mostrarEstado,
    mostrarToastCatalogo
} from "../ui/utilidades.js";
import { cargarEquipos, obtenerEquiposDisponibles } from "./equipos.js";
import { cargarCatalogo, obtenerProductosDisponibles } from "./productos.js";
import { cargarMenus, obtenerMenusDisponibles } from "./menus.js";

let eventosActuales = [];
let indiceJornadaFormulario = 0;
let errorOpcionesAsignacion = null;

function actualizarCamposCantidad(formulario) {
    const contenedor = formulario.querySelector(".cantidades-asignacion");
    const menuId = formulario.querySelector("select[name='menu_id']").value;
    const menu = obtenerMenusDisponibles().find((opcion) => opcion.id === menuId);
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
    const equiposDisponibles = obtenerEquiposDisponibles();
    const menusDisponibles = obtenerMenusDisponibles();

    if (errorOpcionesAsignacion) {
        detalles.append(crearElemento("p", "estado-asignacion error", errorOpcionesAsignacion));
        return detalles;
    }
    if (!jornadas.length) {
        detalles.append(crearElemento(
            "p",
            "estado-asignacion",
            "Este evento no tiene jornadas disponibles."
        ));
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
        opciones.forEach(([valor, texto]) => selector.append(new Option(texto, valor)));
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
    formulario.append(boton, crearElemento("p", "estado-asignacion", ""));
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

function imprimirEvento(tarjeta) {
    document.querySelectorAll(".tarjeta-evento-impresion").forEach((el) => {
        el.classList.remove("tarjeta-evento-impresion");
    });

    tarjeta.classList.add("tarjeta-evento-impresion");
    document.body.classList.add("imprimiendo-evento");

    const fechaImpresion = tarjeta.querySelector(".fecha-emision-impresion");
    if (fechaImpresion) {
        fechaImpresion.textContent = `Impreso el: ${formatearFechaHora(new Date().toISOString())}`;
    }

    const limpiar = () => {
        tarjeta.classList.remove("tarjeta-evento-impresion");
        document.body.classList.remove("imprimiendo-evento");
        window.removeEventListener("afterprint", limpiar);
    };
    window.addEventListener("afterprint", limpiar);

    window.print();
}

async function descargarEventoPDF(tarjeta, nombreEvento) {
    if (typeof window.html2pdf === "undefined") {
        mostrarToastCatalogo("Aviso", "No se pudo cargar el generador de PDF. Usa 'Imprimir / PDF'.");
        imprimirEvento(tarjeta);
        return;
    }

    const nombreLimpio = (nombreEvento || "evento")
        .toLowerCase()
        .replace(/[^a-z0-9áéíóúñ]+/gi, "-")
        .replace(/^-+|-+$/g, "");

    tarjeta.classList.add("tarjeta-evento-impresion", "exportando-pdf");
    document.body.classList.add("imprimiendo-evento");

    const fechaImpresion = tarjeta.querySelector(".fecha-emision-impresion");
    if (fechaImpresion) {
        fechaImpresion.textContent = `Generado el: ${formatearFechaHora(new Date().toISOString())}`;
    }

    const opciones = {
        margin: 12,
        filename: `JIREH-${nombreLimpio}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
        jsPDF: { unit: "mm", format: "letter", orientation: "portrait" }
    };

    try {
        await window.html2pdf().set(opciones).from(tarjeta).save();
    } catch (error) {
        console.error("Error al generar el PDF:", error);
        mostrarToastCatalogo("Error", "No se pudo descargar el PDF. Intenta con 'Imprimir / PDF'.");
    } finally {
        tarjeta.classList.remove("tarjeta-evento-impresion", "exportando-pdf");
        document.body.classList.remove("imprimiendo-evento");
    }
}

function crearTarjetaEvento(evento) {
    const item = crearElemento("li", "elemento-evento");
    const tarjeta = crearElemento("article", "tarjeta-evento");

    const encabezadoImpresion = crearElemento("div", "solo-impresion encabezado-impresion-evento");
    encabezadoImpresion.append(
        crearElemento("strong", "marca-impresion", "JIREH · Coordinación de Servicios"),
        crearElemento("span", "fecha-emision-impresion", "")
    );
    tarjeta.append(encabezadoImpresion);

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
            asignaciones.forEach((asignacion) => listaAsignaciones.append(crearElemento(
                "li",
                "",
                describirAsignacionEvento(asignacion)
            )));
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
    const botonImprimir = crearElemento("button", "boton boton-secundario btn-imprimir-evento", "Imprimir / PDF");
    botonImprimir.type = "button";
    botonImprimir.addEventListener("click", () => imprimirEvento(tarjeta));
    controles.append(botonImprimir);

    const botonDescargar = crearElemento("button", "boton boton-secundario btn-descargar-pdf", "Descargar PDF");
    botonDescargar.type = "button";
    botonDescargar.addEventListener("click", () => descargarEventoPDF(tarjeta, evento.nombre));
    controles.append(botonDescargar);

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
    if (!clavesEquipos.length) {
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
        const botonQuitar = crearElemento("button", "boton boton-peligro", "Cancelar evento");
        botonQuitar.type = "button";
        botonQuitar.dataset.cancelarEvento = evento.id;
        controles.append(botonQuitar);
    }
    controles.append(crearElemento("p", "estado-acciones-evento", ""));
    tarjeta.append(controles, crearFormularioAsignacion(evento));

    const pieImpresion = crearElemento("div", "solo-impresion pie-impresion-evento");
    pieImpresion.append(
        crearElemento("div", "linea-firma", "Firma Coordinador"),
        crearElemento("div", "linea-firma", "Firma Cliente / Responsable")
    );
    tarjeta.append(pieImpresion);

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
    eventos.forEach((evento) => lista.append(crearTarjetaEvento(evento)));
}

function actualizarContadores() {
    const activos = eventosActuales.filter((evento) => evento.estado === "activo").length;
    const programados = eventosActuales.filter((evento) => evento.estado === "programado").length;
    DOM.eventos.contadorActivos.textContent = String(activos);
    DOM.eventos.contadorProximos.textContent = String(programados);
    DOM.eventos.estadoResumenActivos.textContent = activos ? "En curso" : "Sin eventos";
    DOM.eventos.estadoResumenProximos.textContent = programados ? "Programados" : "Sin eventos";
    DOM.eventos.ayudaResumenActivos.textContent = activos === 1
        ? "1 servicio en curso"
        : activos
            ? `${activos} servicios en curso`
            : "No hay servicios en curso";
    DOM.eventos.ayudaResumenProximos.textContent = programados === 1
        ? "1 evento programado"
        : programados
            ? `${programados} eventos programados`
            : "No hay eventos programados";
}

function actualizarSelectoresEquiposJornada(bloque) {
    if (!bloque) {
        return;
    }
    const equiposDisponibles = obtenerEquiposDisponibles();
    const selectores = Array.from(bloque.querySelectorAll("[data-equipo-jornada]"));
    selectores.forEach((selector) => {
        const seleccionado = selector.value;
        const ocupados = new Set(
            selectores.filter((otro) => otro !== selector && otro.value).map((otro) => otro.value)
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

function actualizarPreparacionProductoJornada(fila) {
    const cantidad = fila.querySelector("[data-cantidad-producto]");
    const seLleva = fila.querySelector("[data-preparacion-producto]").value === "llevar";
    cantidad.closest("label").hidden = !seLleva;
    cantidad.required = seLleva;
}

function crearFilaEquipoJornada() {
    const fila = crearElemento("div", "fila-equipo-jornada");
    const campo = crearElemento("label", "campo-evento");
    campo.append(crearElemento("span", "", "Equipo"));
    const selector = crearElemento("select");
    selector.dataset.equipoJornada = "true";
    selector.append(new Option("Selecciona un equipo", ""));
    selector.addEventListener("change", () => {
        actualizarSelectoresEquiposJornada(selector.closest("[data-jornada-formulario]"));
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

function actualizarSelectorProductosJornada(bloque) {
    if (!bloque) {
        return;
    }
    const selector = bloque.querySelector("[data-selector-producto-jornada]");
    if (!selector) {
        return;
    }
    const productos = obtenerProductosDisponibles();
    const productosUsados = new Set(
        Array.from(bloque.querySelectorAll("[data-producto-jornada]"))
            .map((fila) => fila.dataset.productoJornada)
    );
    selector.textContent = "";
    selector.append(new Option("Selecciona un platillo o producto", ""));
    const disponibles = productos.filter((producto) => !productosUsados.has(producto.id));
    if (!disponibles.length) {
        selector.append(new Option(
            productos.length ? "Ya agregaste todos los productos" : "No hay productos activos",
            ""
        ));
        selector.disabled = true;
    } else {
        selector.disabled = false;
        disponibles.forEach((producto) => selector.append(new Option(producto.nombre, producto.id)));
    }
}

function actualizarSelectorMenuJornada(bloque) {
    const selector = bloque.querySelector("[data-selector-menu-jornada]");
    if (!selector) {
        return;
    }
    const menus = obtenerMenusDisponibles();
    const menuSeleccionado = selector.value;
    selector.textContent = "";
    selector.append(new Option("Selecciona un menú", ""));
    menus.forEach((menu) => selector.append(new Option(menu.nombre, menu.id)));
    selector.value = menuSeleccionado;
    selector.disabled = menus.length === 0;
    mostrarDetalleMenuJornada(bloque);
}

function mostrarDetalleMenuJornada(bloque) {
    const detalle = bloque.querySelector("[data-detalle-menu-jornada]");
    const selectorMenu = bloque.querySelector("[data-selector-menu-jornada]");
    const menu = obtenerMenusDisponibles().find((opcion) => opcion.id === selectorMenu.value);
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
    DOM.eventos.listaJornadas.querySelectorAll("[data-jornada-formulario]").forEach((bloque) => {
        actualizarSelectoresEquiposJornada(bloque);
        actualizarSelectorProductosJornada(bloque);
        actualizarSelectorMenuJornada(bloque);
        actualizarModalidadAsignacionJornada(bloque);
    });
}

function actualizarTituloJornada(bloque) {
    const numero = Number(bloque.dataset.numeroJornada);
    const nombre = bloque.querySelector("[name='jornada_nombre']").value.trim();
    bloque.querySelector(".titulo-bloque-jornada").textContent =
        `Jornada ${numero}: ${nombre || `Jornada ${numero}`}`;
}

function actualizarIndicesJornadas() {
    Array.from(DOM.eventos.listaJornadas.children).forEach((jornada, indice) => {
        jornada.dataset.numeroJornada = String(indice + 1);
        actualizarTituloJornada(jornada);
        jornada.querySelector("[data-quitar-jornada-formulario]").hidden = indice === 0;
    });
}

function agregarSelectorProductoJornada(bloque) {
    const selector = bloque.querySelector("[data-selector-producto-jornada]");
    const producto = obtenerProductosDisponibles().find((opcion) => opcion.id === selector.value);
    if (!producto) {
        mostrarEstado(
            bloque.querySelector(".estado-productos-jornada"),
            "Selecciona un producto antes de agregarlo.",
            true
        );
        return;
    }
    bloque.querySelector("[data-lista-productos-jornada]")
        .append(crearFilaProductoJornada(producto));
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
    if (evento.target.closest("[data-confirmar-producto-jornada]")) {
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

function crearBloqueJornadaFormulario() {
    indiceJornadaFormulario += 1;
    const numero = indiceJornadaFormulario;
    const bloque = crearElemento("fieldset", "bloque-jornada-formulario");
    bloque.dataset.jornadaFormulario = "true";
    bloque.dataset.numeroJornada = String(numero);
    const encabezado = crearElemento("div", "encabezado-bloque-jornada");
    encabezado.append(crearElemento(
        "h3",
        "titulo-bloque-jornada",
        `Jornada ${numero}: Jornada ${numero}`
    ));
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
    const botonAgregarEquipo = crearElemento(
        "button",
        "boton-agregar-equipo-jornada",
        "＋ Asignar otro equipo"
    );
    botonAgregarEquipo.type = "button";
    botonAgregarEquipo.dataset.agregarEquipoJornada = "true";
    seccionEquipos.append(listaEquipos, botonAgregarEquipo);

    const seccionProductos = crearElemento("section", "seccion-productos-jornada");
    seccionProductos.append(crearElemento(
        "h4",
        "",
        "Platillos, productos o menú para esta jornada"
    ));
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
    DOM.eventos.listaJornadas.append(crearBloqueJornadaFormulario());
    actualizarIndicesJornadas();
}

function quitarJornadasAdicionales() {
    while (DOM.eventos.listaJornadas.children.length > 1) {
        DOM.eventos.listaJornadas.lastElementChild.remove();
    }
    actualizarIndicesJornadas();
}

function actualizarControlDuracionJornada() {
    const checkbox = DOM.eventos.checkboxPorJornadas;
    const seActivaPorDuracion = DOM.eventos.selectorDuracion.value === "varias";
    const estabaAutoActivado = checkbox.dataset.duracionAutomatica === "true";
    if (seActivaPorDuracion) {
        checkbox.checked = true;
        checkbox.disabled = true;
        checkbox.dataset.duracionAutomatica = "true";
    } else {
        checkbox.disabled = false;
        checkbox.dataset.duracionAutomatica = "false";
        if (estabaAutoActivado) {
            checkbox.checked = false;
        }
    }
    DOM.eventos.botonAgregarJornada.hidden = !checkbox.checked;
    if (!checkbox.checked) {
        quitarJornadasAdicionales();
    }
}

function sincronizarCampoTipoEventoOtro() {
    const esOtro = DOM.eventos.selectorTipo.value === "Otro";
    DOM.eventos.campoTipoOtro.hidden = !esOtro;
    DOM.eventos.campoTipoOtro.required = esOtro;
    if (!esOtro) {
        DOM.eventos.campoTipoOtro.value = "";
    }
}

function reiniciarFormularioEvento() {
    DOM.eventos.formulario.reset();
    DOM.eventos.listaJornadas.textContent = "";
    indiceJornadaFormulario = 0;
    DOM.eventos.checkboxPorJornadas.disabled = false;
    DOM.eventos.checkboxPorJornadas.dataset.duracionAutomatica = "false";
    DOM.eventos.botonAgregarJornada.hidden = true;
    sincronizarCampoTipoEventoOtro();
    agregarBloqueJornada();
    mostrarEstado(DOM.eventos.estadoFormulario, "");
}

export async function cargarOpcionesAsignacion() {
    let equiposCorrectos = false;
    let productosCorrectos = false;
    let menusCorrectos = false;
    try {
        equiposCorrectos = await cargarEquipos();
        productosCorrectos = await cargarCatalogo();
        menusCorrectos = await cargarMenus();
    } catch (error) {
        console.error("Error inesperado al cargar las opciones de asignación:", error);
    }

    errorOpcionesAsignacion = equiposCorrectos && productosCorrectos && menusCorrectos
        ? null
        : "No se pudieron cargar los equipos, productos o menús para las asignaciones.";
    actualizarOpcionesFormularioJornadas();
    return !errorOpcionesAsignacion;
}

function mostrarErrorCargaEventos(mensaje) {
    eventosActuales = [];
    actualizarContadores();
    mostrarEstado(DOM.eventos.estadoActivos, mensaje, true);
    mostrarEstado(DOM.eventos.estadoProximos, mensaje, true);
    DOM.eventos.listaActivos.textContent = "";
    DOM.eventos.listaProximos.textContent = "";
}

export async function cargarEventos() {
    let respuesta;
    try {
        respuesta = await clienteSupabase.rpc("listar_eventos_panel_con_preparacion");
    } catch (error) {
        console.error("Error inesperado al cargar los eventos:", error);
        mostrarErrorCargaEventos(
            "No se pudieron cargar los eventos. Recarga la página e inténtalo de nuevo."
        );
        return false;
    }

    const { data, error } = respuesta;
    if (error) {
        console.error("Error al cargar los eventos:", error);
        mostrarErrorCargaEventos(
            "No se pudieron cargar los eventos. Recarga la página e inténtalo de nuevo."
        );
        return false;
    }
    if (!Array.isArray(data)) {
        const errorRespuesta = new Error("La respuesta de listar_eventos_panel no es una lista.");
        console.error("Respuesta inesperada al cargar los eventos:", errorRespuesta);
        mostrarErrorCargaEventos("No se pudo interpretar la lista de eventos.");
        return false;
    }

    eventosActuales = data;
    actualizarContadores();
    renderizarEventos(
        eventosActuales.filter((evento) => evento.estado === "activo"),
        DOM.eventos.listaActivos,
        DOM.eventos.estadoActivos,
        "No hay eventos activos por el momento."
    );
    renderizarEventos(
        eventosActuales.filter((evento) => evento.estado === "programado"),
        DOM.eventos.listaProximos,
        DOM.eventos.estadoProximos,
        "No hay próximos eventos por el momento."
    );
    return true;
}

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

function copiarClave(clave, estado) {
    if (!navigator.clipboard?.writeText) {
        mostrarEstado(
            estado,
            "No se pudo copiar automáticamente. Selecciona la clave para copiarla.",
            true
        );
        return;
    }
    navigator.clipboard.writeText(clave)
        .then(() => mostrarEstado(estado, "Clave copiada."))
        .catch((error) => {
            console.error("Error al copiar la clave del evento:", error);
            mostrarEstado(estado, "No se pudo copiar la clave. Selecciónala manualmente.", true);
        });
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
        if (!window.confirm(
            "Se cancelará el evento antes de su inicio. No se puede cancelar si ya tiene órdenes. ¿Continuar?"
        )) {
            return;
        }
        botonQuitar.disabled = true;
        try {
            const { data: cancelado, error } = await clienteSupabase.rpc(
                "cancelar_evento_programado",
                { p_evento_id: botonQuitar.dataset.cancelarEvento }
            );
            const estado = botonQuitar.closest(".tarjeta-evento")
                .querySelector(".estado-acciones-evento");
            if (error) {
                console.error("Error al quitar el evento:", error);
                mostrarEstado(
                    estado,
                    error.code === "22023"
                        ? "Solo puedes cancelar un evento antes de que inicie y si aún no tiene órdenes."
                        : "No se pudo cancelar el evento. Inténtalo de nuevo.",
                    true
                );
                return;
            }
            if (cancelado !== true) {
                console.error("La cancelación del evento no devolvió confirmación:", cancelado);
                mostrarEstado(estado, "No se confirmó la cancelación del evento.", true);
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
    const menu = obtenerMenusDisponibles().find((opcion) => opcion.id === menuId);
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

export function inicializarEventos() {
    DOM.eventos.checkboxPorJornadas.addEventListener("change", () => {
        DOM.eventos.botonAgregarJornada.hidden = !DOM.eventos.checkboxPorJornadas.checked;
        if (!DOM.eventos.checkboxPorJornadas.checked) {
            quitarJornadasAdicionales();
        }
    });

    DOM.eventos.selectorDuracion.addEventListener("change", actualizarControlDuracionJornada);
    DOM.eventos.selectorTipo.addEventListener("change", sincronizarCampoTipoEventoOtro);
    DOM.eventos.botonAgregarJornada.addEventListener("click", agregarBloqueJornada);
    agregarBloqueJornada();

    DOM.eventos.botonCancelar.addEventListener("click", () => {
        reiniciarFormularioEvento();
        window.location.hash = "#proximos-eventos";
    });

    DOM.eventos.formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarEstado(DOM.eventos.estadoFormulario, "");
        const datos = new FormData(DOM.eventos.formulario);
        const jornadas = Array.from(
            DOM.eventos.listaJornadas.querySelectorAll("[data-jornada-formulario]")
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
            mostrarEstado(DOM.eventos.estadoFormulario, "Cada jornada debe tener un nombre diferente.", true);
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
                DOM.eventos.estadoFormulario,
                "Revisa las fechas y horas: cada jornada debe terminar después de comenzar.",
                true
            );
            return;
        }

        const jornadaConAlimentosSinEquipo = jornadas.find((jornada) => (
            (jornada.tipo_asignacion === "menu"
                ? Boolean(jornada.menu_id)
                : jornada.productos.length > 0)
            && !jornada.equipos.length
        ));
        if (jornadaConAlimentosSinEquipo) {
            mostrarEstado(
                DOM.eventos.estadoFormulario,
                "Asigna al menos un equipo a cada jornada con platillos, productos o menú.",
                true
            );
            return;
        }

        const menus = obtenerMenusDisponibles();
        const cantidadesInvalidas = jornadas.some((jornada) => {
            if (jornada.tipo_asignacion === "menu") {
                const menuActivo = menus.some((menu) => menu.id === jornada.menu_id);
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
                DOM.eventos.estadoFormulario,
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
            mostrarEstado(
                DOM.eventos.estadoFormulario,
                "Revisa el tipo, la duración y la cantidad de invitados.",
                true
            );
            return;
        }

        DOM.eventos.botonGuardar.disabled = true;
        DOM.eventos.botonGuardar.textContent = "Guardando...";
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
                    p_tiene_varias_jornadas: DOM.eventos.checkboxPorJornadas.checked,
                    p_jornadas: jornadas
                }
            );
            if (error) {
                console.error("Error al crear el evento:", error);
                mostrarEstado(
                    DOM.eventos.estadoFormulario,
                    "No se pudo guardar el evento. Revisa los datos e inténtalo de nuevo.",
                    true
                );
                return;
            }
            if (!resultado || typeof resultado.evento_id !== "string") {
                console.error("La creación del evento no devolvió un identificador válido:", resultado);
                mostrarEstado(
                    DOM.eventos.estadoFormulario,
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
            mostrarEstado(DOM.eventos.estadoFormulario, "No se pudo guardar el evento. Inténtalo de nuevo.", true);
        } finally {
            DOM.eventos.botonGuardar.disabled = false;
            DOM.eventos.botonGuardar.textContent = "Guardar y crear evento";
        }
    });

    DOM.eventos.listaActivos.addEventListener("click", (evento) => {
        manejarAccionEvento(evento, DOM.eventos.listaActivos);
    });
    DOM.eventos.listaProximos.addEventListener("click", (evento) => {
        manejarAccionEvento(evento, DOM.eventos.listaProximos);
    });
    DOM.eventos.listaActivos.addEventListener("submit", (evento) => {
        guardarAsignacion(evento, DOM.eventos.listaActivos);
    });
    DOM.eventos.listaProximos.addEventListener("submit", (evento) => {
        guardarAsignacion(evento, DOM.eventos.listaProximos);
    });
}