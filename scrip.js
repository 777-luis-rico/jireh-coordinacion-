"use strict";

const fechaActual = document.getElementById("fecha-actual");
const botonMenu = document.getElementById("boton-menu");
const barraLateral = document.getElementById("barra-lateral");
const fondoMovil = document.getElementById("fondo-movil");
const enlacePerfil = document.getElementById("enlace-perfil");
const enlacesNavegacion = document.querySelectorAll("a.enlace-nav");

function mostrarFechaActual() {
    const opcionesFecha = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    };

    fechaActual.textContent = new Intl.DateTimeFormat(
        "es-MX",
        opcionesFecha
    ).format(new Date());
}

function cerrarMenuMovil() {
    barraLateral.classList.remove("abierto");
    fondoMovil.classList.remove("visible");
    botonMenu.setAttribute("aria-expanded", "false");
}

function alternarMenuMovil() {
    const menuAbierto = barraLateral.classList.toggle("abierto");

    fondoMovil.classList.toggle("visible", menuAbierto);
    botonMenu.setAttribute("aria-expanded", String(menuAbierto));
}

function activarEnlaceNavegacion(enlaceSeleccionado) {
    enlacesNavegacion.forEach((enlace) => {
        enlace.classList.remove("activo");
        enlace.removeAttribute("aria-current");
    });

    enlaceSeleccionado.classList.add("activo");
    enlaceSeleccionado.setAttribute("aria-current", "page");
}

mostrarFechaActual();

botonMenu.addEventListener("click", alternarMenuMovil);
fondoMovil.addEventListener("click", cerrarMenuMovil);
enlacePerfil.addEventListener("click", cerrarMenuMovil);

enlacesNavegacion.forEach((enlace) => {
    enlace.addEventListener("click", () => {
        activarEnlaceNavegacion(enlace);
        cerrarMenuMovil();
    });
});

document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
        cerrarMenuMovil();
    }
});
