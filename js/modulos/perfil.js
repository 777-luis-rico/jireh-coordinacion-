import { clienteSupabase } from "../configuracion/supabase.js";
import {
    BUCKET_AVATARES,
    EXTENSIONES_IMAGEN,
    TAMANO_MAXIMO_AVATAR
} from "../configuracion/constantes.js";
import { DOM } from "../ui/elementos.js";
import { mostrarEstado } from "../ui/utilidades.js";

let idPerfilActual = null;
let avatarPathActual = null;

export function obtenerIdPerfilActual() {
    return idPerfilActual;
}

function actualizarNombreVisible(nombre) {
    const palabras = nombre.trim().split(/\s+/).filter(Boolean);
    const iniciales = palabras
        .slice(0, 2)
        .map((palabra) => Array.from(palabra)[0].toLocaleUpperCase("es-MX"))
        .join("") || "CO";

    DOM.perfil.nombreCoordinador.textContent = nombre;
    DOM.perfil.inicialesAvatarMenu.textContent = iniciales;
    DOM.perfil.inicialesAvatar.textContent = iniciales;
    DOM.perfil.nombreCompleto.textContent = nombre;
    DOM.perfil.nombreVista.textContent = nombre;
    DOM.eventos.nombreCoordinador.textContent = nombre;
}

function mostrarEstadoPerfil(mensaje, esError = false) {
    mostrarEstado(DOM.perfil.estado, mensaje, esError);
}

function mostrarEstadoAvatar(mensaje, esError = false) {
    mostrarEstado(DOM.perfil.estadoAvatar, mensaje, esError);
}

function restablecerAvatares() {
    DOM.perfil.imagenAvatarMenu.hidden = true;
    DOM.perfil.imagenAvatarMenu.removeAttribute("src");
    DOM.perfil.imagenAvatar.hidden = true;
    DOM.perfil.imagenAvatar.removeAttribute("src");
    DOM.perfil.inicialesAvatarMenu.hidden = false;
    DOM.perfil.inicialesAvatar.hidden = false;
}

async function mostrarAvatarGuardado(ruta) {
    restablecerAvatares();
    mostrarEstadoAvatar("");

    if (!ruta) {
        return true;
    }

    const { data, error } = await clienteSupabase.storage
        .from(BUCKET_AVATARES)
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

    mostrarImagen(DOM.perfil.imagenAvatarMenu, DOM.perfil.inicialesAvatarMenu);
    mostrarImagen(DOM.perfil.imagenAvatar, DOM.perfil.inicialesAvatar);
    return true;
}

export async function cargarPerfilCoordinador(usuario) {
    idPerfilActual = usuario.id;
    const correo = usuario.email ?? "Cuenta autorizada";
    DOM.perfil.correo.textContent = correo;
    DOM.perfil.correoVista.textContent = correo;

    const nombreMetadata = usuario.user_metadata?.nombre_completo;
    const nombreInicial = typeof nombreMetadata === "string" && nombreMetadata.trim()
        ? nombreMetadata.trim()
        : "Coordinador";

    actualizarNombreVisible(nombreInicial);
    DOM.perfil.campoNombre.value = nombreInicial;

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
        DOM.perfil.campoNombre.value = perfil.nombre_completo;
        avatarPathActual = perfil.avatar_path;
        await mostrarAvatarGuardado(avatarPathActual);
    } catch (error) {
        console.error("Error inesperado al consultar el perfil del coordinador:", error);
        mostrarEstadoPerfil("No se pudo cargar el nombre guardado.", true);
    }
}

export function inicializarPerfil({ alActualizarNombre }) {
    if (typeof alActualizarNombre !== "function") {
        throw new TypeError("inicializarPerfil requiere la función alActualizarNombre.");
    }

    DOM.perfil.formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        DOM.perfil.estado.textContent = "";
        DOM.perfil.estado.classList.remove("error");

        const nombre = DOM.perfil.campoNombre.value.trim();
        if (!nombre) {
            mostrarEstadoPerfil("Escribe un nombre antes de guardarlo.", true);
            DOM.perfil.campoNombre.focus();
            return;
        }

        if (!idPerfilActual) {
            mostrarEstadoPerfil("No se pudo identificar la cuenta. Vuelve a iniciar sesión.", true);
            return;
        }

        DOM.perfil.botonGuardar.disabled = true;
        DOM.perfil.botonGuardar.textContent = "Guardando...";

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
            DOM.perfil.campoNombre.value = perfil.nombre_completo;
            await alActualizarNombre();
            mostrarEstadoPerfil("Nombre actualizado.");
        } catch (error) {
            console.error("Error inesperado al guardar el nombre del coordinador:", error);
            mostrarEstadoPerfil("No se pudo guardar el nombre. Inténtalo de nuevo.", true);
        } finally {
            DOM.perfil.botonGuardar.disabled = false;
            DOM.perfil.botonGuardar.textContent = "Guardar nombre";
        }
    });

    DOM.perfil.botonCambiarAvatar.addEventListener("click", () => {
        DOM.perfil.archivoAvatar.click();
    });

    DOM.perfil.archivoAvatar.addEventListener("change", async () => {
        const archivo = DOM.perfil.archivoAvatar.files?.[0];
        DOM.perfil.archivoAvatar.value = "";

        if (!archivo) {
            return;
        }

        mostrarEstadoAvatar("");

        const extensionOriginal = archivo.name.split(".").pop().toLowerCase();
        const tipoArchivo = archivo.type.toLowerCase()
            || Array.from(EXTENSIONES_IMAGEN.entries())
                .find(([, extension]) => extension === extensionOriginal)?.[0];
        const extension = EXTENSIONES_IMAGEN.get(tipoArchivo);

        if (!extension) {
            mostrarEstadoAvatar("Elige una imagen JPEG, PNG, WebP, AVIF, GIF, HEIC o HEIF.", true);
            return;
        }

        if (archivo.size === 0 || archivo.size > TAMANO_MAXIMO_AVATAR) {
            mostrarEstadoAvatar("La imagen debe pesar menos de 5 MB.", true);
            return;
        }

        if (!idPerfilActual) {
            mostrarEstadoAvatar("No se pudo identificar la cuenta. Vuelve a iniciar sesión.", true);
            return;
        }

        DOM.perfil.botonCambiarAvatar.disabled = true;
        DOM.perfil.botonCambiarAvatar.setAttribute("aria-busy", "true");
        mostrarEstadoAvatar("Subiendo imagen...");

        try {
            const ruta = `${idPerfilActual}/${crypto.randomUUID()}.${extension}`;
            const almacenamiento = clienteSupabase.storage.from(BUCKET_AVATARES);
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
            DOM.perfil.botonCambiarAvatar.disabled = false;
            DOM.perfil.botonCambiarAvatar.removeAttribute("aria-busy");
        }
    });
}
