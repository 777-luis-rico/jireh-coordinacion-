import { clienteSupabase } from "./configuracion/supabase.js";

const formularioInicioSesion = document.getElementById("formulario-inicio-sesion");
const campoCorreo = document.getElementById("correo");
const campoContrasena = document.getElementById("contrasena");
const tituloAcceso = document.getElementById("titulo-acceso");
const descripcionAcceso = document.getElementById("descripcion-acceso");
const botonIniciarSesion = document.getElementById("boton-iniciar-sesion");
const mensajeAcceso = document.getElementById("mensaje-acceso");

// Elementos de recuperación de contraseña
const formularioRecuperar = document.getElementById("formulario-recuperar");
const campoCorreoRecuperar = document.getElementById("correo-recuperar");
const botonOlvideContrasena = document.getElementById("boton-olvide-contrasena");
const botonEnviarRecuperacion = document.getElementById("boton-enviar-recuperacion");
const botonVolverLogin = document.getElementById("boton-volver-login");
const mensajeRecuperar = document.getElementById("mensaje-recuperar");

// Elementos de nueva contraseña
const formularioNuevaContrasena = document.getElementById("formulario-nueva-contrasena");
const campoNuevaContrasena = document.getElementById("nueva-contrasena");
const campoConfirmarContrasena = document.getElementById("confirmar-contrasena");
const botonGuardarContrasena = document.getElementById("boton-guardar-contrasena");
const mensajeNuevaContrasena = document.getElementById("mensaje-nueva-contrasena");

function mostrarMensaje(elemento, texto, tipo = "error") {
    if (!elemento) return;
    elemento.textContent = texto;
    elemento.classList.toggle("exito", tipo === "exito");
    elemento.hidden = false;
}

function cambiarEstadoBoton(boton, formulario, estaCargando) {
    if (!boton || !formulario) return;
    boton.disabled = estaCargando;
    boton.classList.toggle("cargando", estaCargando);
    boton.setAttribute("aria-busy", String(estaCargando));
    formulario.setAttribute("aria-busy", String(estaCargando));
}

function mostrarVistaAcceso(vista) {
    formularioInicioSesion.hidden = vista !== "login";
    if (formularioRecuperar) formularioRecuperar.hidden = vista !== "recuperar";
    if (formularioNuevaContrasena) formularioNuevaContrasena.hidden = vista !== "nueva";

    const textos = {
        login: {
            titulo: "Iniciar sesión",
            descripcion: "Ingresa con el correo de coordinador autorizado por tu empresa."
        },
        recuperar: {
            titulo: "Recuperar contraseña",
            descripcion: "Te enviaremos un enlace seguro al correo de tu cuenta."
        },
        nueva: {
            titulo: "Crear nueva contraseña",
            descripcion: "Elige una contraseña nueva y confírmala para recuperar tu acceso."
        }
    };
    tituloAcceso.textContent = textos[vista].titulo;
    descripcionAcceso.textContent = textos[vista].descripcion;
}

const parametrosBusqueda = new URLSearchParams(window.location.search);
const parametrosFragmento = new URLSearchParams(window.location.hash.slice(1));
const enlaceRecuperacionInvalido = [parametrosBusqueda, parametrosFragmento].some(
    (parametros) => parametros.has("error") || parametros.has("error_description")
);

if (enlaceRecuperacionInvalido) {
    mostrarVistaAcceso("recuperar");
    mostrarMensaje(
        mensajeRecuperar,
        "El enlace de recuperación expiró o ya no es válido. Solicita uno nuevo."
    );
    window.history.replaceState(null, "", window.location.pathname);
}

const motivoAcceso = new URLSearchParams(window.location.search).get("acceso");
if (motivoAcceso === "denegado") {
    mostrarMensaje(
        mensajeAcceso,
        "Esta cuenta no tiene permiso para entrar al panel. Contacta al administrador."
    );
}

// 1. Inicio de sesión normal
formularioInicioSesion.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensajeAcceso.hidden = true;

    if (!formularioInicioSesion.reportValidity()) {
        return;
    }

    cambiarEstadoBoton(botonIniciarSesion, formularioInicioSesion, true);

    try {
        const { error } = await clienteSupabase.auth.signInWithPassword({
            email: campoCorreo.value.trim(),
            password: campoContrasena.value
        });

        if (error) {
            mostrarMensaje(
                mensajeAcceso,
                "No se pudo iniciar sesión. Revisa el correo y la contraseña, o contacta al administrador."
            );
            return;
        }

        mostrarMensaje(mensajeAcceso, "Acceso correcto. Abriendo el panel...", "exito");
        window.location.replace("panel.html");
    } catch (error) {
        console.error("Error al conectar con Supabase Auth:", error);
        mostrarMensaje(
            mensajeAcceso,
            "No se pudo conectar con el servicio de acceso. Revisa tu conexión e inténtalo de nuevo."
        );
    } finally {
        cambiarEstadoBoton(botonIniciarSesion, formularioInicioSesion, false);
    }
});

campoCorreo.addEventListener("input", () => {
    mensajeAcceso.hidden = true;
});

campoContrasena.addEventListener("input", () => {
    mensajeAcceso.hidden = true;
});

// 2. Navegación entre formularios
botonOlvideContrasena?.addEventListener("click", () => {
    if (mensajeRecuperar) mensajeRecuperar.hidden = true;
    if (campoCorreoRecuperar && campoCorreo.value.trim()) {
        campoCorreoRecuperar.value = campoCorreo.value.trim();
    }
    mostrarVistaAcceso("recuperar");
});

botonVolverLogin?.addEventListener("click", () => {
    mensajeAcceso.hidden = true;
    mostrarVistaAcceso("login");
});

// 3. Solicitar correo de recuperación
formularioRecuperar?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (mensajeRecuperar) mensajeRecuperar.hidden = true;

    if (!formularioRecuperar.reportValidity()) {
        return;
    }

    cambiarEstadoBoton(botonEnviarRecuperacion, formularioRecuperar, true);

    try {
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
        const { error } = await clienteSupabase.auth.resetPasswordForEmail(
            campoCorreoRecuperar.value.trim(),
            { redirectTo }
        );

        if (error) {
            mostrarMensaje(
                mensajeRecuperar,
                "No se pudo enviar el enlace. Revisa el correo e inténtalo de nuevo."
            );
            return;
        }

        mostrarMensaje(
            mensajeRecuperar,
            "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.",
            "exito"
        );
    } catch (error) {
        console.error("Error al solicitar recuperación en Supabase Auth:", error);
        mostrarMensaje(
            mensajeRecuperar,
            "No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo."
        );
    } finally {
        cambiarEstadoBoton(botonEnviarRecuperacion, formularioRecuperar, false);
    }
});

campoCorreoRecuperar?.addEventListener("input", () => {
    if (mensajeRecuperar) mensajeRecuperar.hidden = true;
});

// 4. Detectar cuando el usuario entra desde el enlace del correo
clienteSupabase.auth.onAuthStateChange((evento) => {
    if (evento === "PASSWORD_RECOVERY") {
        window.history.replaceState(null, "", window.location.pathname);
        mostrarVistaAcceso("nueva");
    }
});

// 5. Guardar la nueva contraseña
formularioNuevaContrasena?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (mensajeNuevaContrasena) mensajeNuevaContrasena.hidden = true;

    if (!formularioNuevaContrasena.reportValidity()) {
        return;
    }

    const nueva = campoNuevaContrasena.value;
    const confirmar = campoConfirmarContrasena.value;

    if (nueva !== confirmar) {
        mostrarMensaje(mensajeNuevaContrasena, "Las contraseñas no coinciden.");
        return;
    }

    cambiarEstadoBoton(botonGuardarContrasena, formularioNuevaContrasena, true);

    try {
        const { error } = await clienteSupabase.auth.updateUser({
            password: nueva
        });

        if (error) {
            mostrarMensaje(
                mensajeNuevaContrasena,
                "No se pudo actualizar la contraseña. El enlace puede haber expirado; solicita uno nuevo."
            );
            return;
        }

        mostrarMensaje(
            mensajeNuevaContrasena,
            "Contraseña actualizada correctamente. Ya puedes iniciar sesión.",
            "exito"
        );
        formularioNuevaContrasena.reset();
        setTimeout(() => mostrarVistaAcceso("login"), 1800);
    } catch (error) {
        console.error("Error al actualizar contraseña en Supabase Auth:", error);
        mostrarMensaje(
            mensajeNuevaContrasena,
            "No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo."
        );
    } finally {
        cambiarEstadoBoton(botonGuardarContrasena, formularioNuevaContrasena, false);
    }
});

campoNuevaContrasena?.addEventListener("input", () => {
    if (mensajeNuevaContrasena) mensajeNuevaContrasena.hidden = true;
});

campoConfirmarContrasena?.addEventListener("input", () => {
    if (mensajeNuevaContrasena) mensajeNuevaContrasena.hidden = true;
});

// 6. Mostrar / ocultar contraseñas
document.querySelectorAll(".btn-ver-password").forEach((boton) => {
    boton.addEventListener("click", () => {
        const contenedor = boton.closest(".campo-password");
        const input = contenedor?.querySelector("input");
        if (!input) return;

        const mostrando = input.type === "text";
        input.type = mostrando ? "password" : "text";

        boton.setAttribute("aria-pressed", String(!mostrando));
        boton.setAttribute(
            "aria-label",
            mostrando ? "Mostrar contraseña" : "Ocultar contraseña"
        );

        const ojoAbierto = boton.querySelector(".icono-ojo-abierto");
        const ojoCerrado = boton.querySelector(".icono-ojo-cerrado");
        if (ojoAbierto && ojoCerrado) {
            ojoAbierto.toggleAttribute("hidden", mostrando);
            ojoCerrado.toggleAttribute("hidden", !mostrando);
        }
    });
});