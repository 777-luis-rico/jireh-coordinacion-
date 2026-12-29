import { DOM } from "./elementos.js";

let temporizadorToastCatalogo;

export function mostrarEstado(elemento, mensaje, esError = false) {
    elemento.textContent = mensaje;
    elemento.classList.toggle("error", esError);
}

export function mostrarToastCatalogo(titulo, mensaje) {
    window.clearTimeout(temporizadorToastCatalogo);
    DOM.catalogo.tituloToast.textContent = titulo;
    DOM.catalogo.mensajeToast.textContent = mensaje;
    DOM.catalogo.toast.hidden = false;
    temporizadorToastCatalogo = window.setTimeout(() => {
        DOM.catalogo.toast.hidden = true;
    }, 5000);
}

export function crearElemento(tag, className, texto) {
    const elemento = document.createElement(tag);
    if (className) {
        elemento.className = className;
    }
    if (texto !== undefined) {
        elemento.textContent = texto;
    }
    return elemento;
}

export function formatearFecha(fecha) {
    if (!fecha) {
        return "Sin fecha de finalización";
    }

    return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

export function formatearFechaHora(fechaHora) {
    if (!fechaHora) {
        return "Horario no disponible";
    }

    return new Date(fechaHora).toLocaleString("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

export function agregarDetalleEvento(lista, titulo, valor) {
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
