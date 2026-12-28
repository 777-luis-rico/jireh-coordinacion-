import { clienteSupabase } from "./configuracion/supabase.js";

const formularioInicioSesion = document.getElementById("formulario-inicio-sesion");
const campoCorreo = document.getElementById("correo");
const campoContrasena = document.getElementById("contrasena");
const botonIniciarSesion = document.getElementById("boton-iniciar-sesion");
const mensajeAcceso = document.getElementById("mensaje-acceso");

function mostrarMensajeAcceso(texto, tipo = "error") {
    mensajeAcceso.textContent = texto;
    mensajeAcceso.classList.toggle("exito", tipo === "exito");
    mensajeAcceso.hidden = false;
}

function cambiarEstadoCarga(estaCargando) {
    botonIniciarSesion.disabled = estaCargando;
    botonIniciarSesion.classList.toggle("cargando", estaCargando);
    botonIniciarSesion.setAttribute("aria-busy", String(estaCargando));
    formularioInicioSesion.setAttribute("aria-busy", String(estaCargando));
}

const motivoAcceso = new URLSearchParams(window.location.search).get("acceso");
if (motivoAcceso === "denegado") {
    mostrarMensajeAcceso(
        "Esta cuenta no tiene permiso para entrar al panel. Contacta al administrador."
    );
}

formularioInicioSesion.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensajeAcceso.hidden = true;

    if (!formularioInicioSesion.reportValidity()) {
        return;
    }

    cambiarEstadoCarga(true);

    try {
        const { error } = await clienteSupabase.auth.signInWithPassword({
            email: campoCorreo.value.trim(),
            password: campoContrasena.value
        });

        if (error) {
            mostrarMensajeAcceso(
                "No se pudo iniciar sesión. Revisa el correo y la contraseña, o contacta al administrador."
            );
            return;
        }

        mostrarMensajeAcceso("Acceso correcto. Abriendo el panel...", "exito");
        window.location.replace("panel.html");
    } catch (error) {
        console.error("Error al conectar con Supabase Auth:", error);
        mostrarMensajeAcceso(
            "No se pudo conectar con el servicio de acceso. Revisa tu conexión e inténtalo de nuevo."
        );
    } finally {
        cambiarEstadoCarga(false);
    }
});

campoCorreo.addEventListener("input", () => {
    mensajeAcceso.hidden = true;
});

campoContrasena.addEventListener("input", () => {
    mensajeAcceso.hidden = true;
});
