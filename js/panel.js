import { clienteSupabase } from "./configuracion/supabase.js";

const mensajeCarga = document.getElementById("mensaje-carga");
const botonCerrarSesion = document.getElementById("boton-cerrar-sesion");
const vistaPanel = document.getElementById("vista-panel");
const vistaEventosActivos = document.getElementById("eventos-activos");
const vistaProximosEventos = document.getElementById("proximos-eventos");
const vistaPerfil = document.getElementById("perfil");
const enlacePerfil = document.getElementById("enlace-perfil");
const enlacesNavegacion = document.querySelectorAll(".enlace-nav");
const vistasNavegacion = new Map([
    ["#inicio", vistaPanel],
    ["#eventos-activos", vistaEventosActivos],
    ["#proximos-eventos", vistaProximosEventos],
    ["#perfil", vistaPerfil]
]);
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
const tamanoMaximoAvatar = 5 * 1024 * 1024;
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
}

function actualizarVista() {
    const hashActual = window.location.hash || "#inicio";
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

verificarAccesoAlPanel().catch((error) => {
    console.error("Error inesperado al comprobar el acceso:", error);
    mostrarErrorDeAcceso(
        "Ocurrió un error al verificar tus permisos. Vuelve al inicio e inténtalo otra vez."
    );
});

window.addEventListener("hashchange", actualizarVista);
actualizarVista();
