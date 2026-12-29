import { clienteSupabase } from "../configuracion/supabase.js";
import { DOM } from "../ui/elementos.js";

function mostrarErrorDeAcceso(mensaje) {
    DOM.general.mensajeCarga.textContent = mensaje;
    DOM.general.body.classList.remove("cargando-panel");
    DOM.general.aplicacion.hidden = true;
    DOM.general.mensajeCarga.classList.add("error-carga");
}

async function verificarAccesoAlPanel(alAutenticar) {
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

    await alAutenticar(sesion.user);
    DOM.general.body.classList.remove("cargando-panel");
}

export function inicializarAutenticacion({ alAutenticar }) {
    if (typeof alAutenticar !== "function") {
        throw new TypeError("inicializarAutenticacion requiere la función alAutenticar.");
    }

    DOM.general.botonCerrarSesion.addEventListener("click", async () => {
        DOM.general.botonCerrarSesion.disabled = true;

        try {
            const { error } = await clienteSupabase.auth.signOut();
            if (error) {
                DOM.general.botonCerrarSesion.disabled = false;
                DOM.general.botonCerrarSesion.textContent = "Error al cerrar · Reintentar";
                console.error("Error al cerrar sesión:", error);
                return;
            }

            window.location.replace("index.html");
        } catch (error) {
            DOM.general.botonCerrarSesion.disabled = false;
            console.error("Error al cerrar sesión:", error);
            DOM.general.botonCerrarSesion.textContent = "Error al cerrar · Reintentar";
        }
    });

    verificarAccesoAlPanel(alAutenticar).catch((error) => {
        console.error("Error inesperado al comprobar el acceso:", error);
        mostrarErrorDeAcceso(
            "Ocurrió un error al verificar tus permisos. Vuelve al inicio e inténtalo otra vez."
        );
    });
}
