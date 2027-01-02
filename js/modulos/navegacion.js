import { DOM } from "../ui/elementos.js?v=2";

const vistasNavegacion = new Map([
    ["#inicio", DOM.vistas.panel],
    ["#eventos-activos", DOM.vistas.eventosActivos],
    ["#proximos-eventos", DOM.vistas.proximosEventos],
    ["#agregar-evento", DOM.vistas.agregarEvento],
    ["#equipos", DOM.vistas.equipos],
    ["#platillos", DOM.vistas.productos],
    ["#menus", DOM.vistas.menus],
    ["#registros", DOM.vistas.registros],
    ["#perfil", DOM.vistas.perfil]
]);

function mostrarFechaActual() {
    const opcionesFecha = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    };

    DOM.general.fechaActual.textContent = new Intl.DateTimeFormat(
        "es-MX",
        opcionesFecha
    ).format(new Date());
}

function cerrarMenuMovil() {
    DOM.general.barraLateral.classList.remove("abierto");
    DOM.general.fondoMovil.classList.remove("visible");
    DOM.general.botonMenu.setAttribute("aria-expanded", "false");
}

function alternarMenuMovil() {
    const menuAbierto = DOM.general.barraLateral.classList.toggle("abierto");

    DOM.general.fondoMovil.classList.toggle("visible", menuAbierto);
    DOM.general.botonMenu.setAttribute("aria-expanded", String(menuAbierto));
}

function actualizarVista() {
    const hashActual = window.location.hash === "#menus-productos"
        ? "#menus"
        : window.location.hash || "#inicio";
    const vistaActual = vistasNavegacion.has(hashActual) ? hashActual : "#inicio";

    vistasNavegacion.forEach((vista, hash) => {
        vista.hidden = hash !== vistaActual;
    });

    DOM.general.enlacesNavegacion.forEach((enlace) => {
        const enlaceActivo = enlace.getAttribute("href") === vistaActual;
        enlace.classList.toggle("activo", enlaceActivo);
        if (enlaceActivo) {
            enlace.setAttribute("aria-current", "page");
        } else {
            enlace.removeAttribute("aria-current");
        }
    });

    if (vistaActual === "#perfil") {
        DOM.general.enlacePerfil.setAttribute("aria-current", "page");
    } else {
        DOM.general.enlacePerfil.removeAttribute("aria-current");
    }
}

export function inicializarNavegacion() {
    mostrarFechaActual();

    DOM.general.botonMenu.addEventListener("click", alternarMenuMovil);
    DOM.general.fondoMovil.addEventListener("click", cerrarMenuMovil);
    DOM.general.enlacePerfil.addEventListener("click", cerrarMenuMovil);

    DOM.general.enlacesNavegacion.forEach((enlace) => {
        enlace.addEventListener("click", cerrarMenuMovil);
    });

    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape") {
            cerrarMenuMovil();
        }
    });

    window.addEventListener("hashchange", actualizarVista);
    actualizarVista();
}
