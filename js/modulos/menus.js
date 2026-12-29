import { clienteSupabase } from "../configuracion/supabase.js";
import {
    BUCKET_IMAGENES_PRODUCTOS,
    EXTENSIONES_PRODUCTOS,
    TAMANO_MAXIMO_IMAGEN_PRODUCTO
} from "../configuracion/constantes.js";
import { DOM } from "../ui/elementos.js";
import {
    crearElemento,
    mostrarEstado,
    mostrarToastCatalogo
} from "../ui/utilidades.js";
import { obtenerIdPerfilActual } from "./perfil.js";
import {
    crearBotonAccionCatalogo,
    obtenerProductosDisponibles,
    obtenerUrlImagenCatalogo,
    mostrarImagenActual
} from "./productos.js";

let menusDisponibles = [];
let menuEditandoId = null;

export function obtenerMenusDisponibles() {
    return menusDisponibles;
}

function renderizarMenus() {
    DOM.catalogo.listaMenus.textContent = "";

    if (!menusDisponibles.length) {
        DOM.catalogo.listaMenus.append(crearElemento(
            "li",
            "estado-catalogo-vacio",
            "Todavía no hay menús creados."
        ));
        return;
    }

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
        DOM.catalogo.listaMenus.append(elemento);
    });
}

export async function cargarMenus() {
    let respuestas;
    try {
        respuestas = await Promise.all([
            clienteSupabase
                .from("menus")
                .select("id, nombre, descripcion, ruta_imagen")
                .eq("activo", true)
                .order("nombre"),
            clienteSupabase
                .from("productos_menu")
                .select("menu_id, producto_id")
                .eq("activo", true)
        ]);
    } catch (error) {
        console.error("Error inesperado al cargar los menús:", error);
        menusDisponibles = [];
        mostrarEstado(DOM.catalogo.estadoMenus, "No se pudieron cargar los menús.", true);
        renderizarMenus();
        return false;
    }

    const [respuestaMenus, respuestaProductosMenu] = respuestas;
    const errores = [];
    [
        [respuestaMenus, "los menús activos"],
        [respuestaProductosMenu, "los productos de los menús"]
    ].forEach(([respuesta, entidad]) => {
        if (respuesta.error) {
            console.error(`Error al cargar ${entidad}:`, respuesta.error);
            errores.push(`No se pudieron cargar ${entidad}.`);
        }
    });

    if (errores.length) {
        menusDisponibles = [];
        mostrarEstado(DOM.catalogo.estadoMenus, errores.join(" "), true);
        renderizarMenus();
        return false;
    }

    const productosPorId = new Map(
        obtenerProductosDisponibles().map((producto) => [producto.id, producto])
    );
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

    mostrarEstado(DOM.catalogo.estadoMenus, "");
    renderizarMenus();
    return true;
}

function abrirFormularioMenu(menu = null) {
    DOM.catalogo.formularioMenu.reset();
    mostrarEstado(DOM.catalogo.estadoFormularioMenu, "");
    menuEditandoId = menu?.id ?? null;
    DOM.catalogo.tituloFormularioMenu.textContent =
        menu ? "Editar menú" : "Añadir nuevo menú";
    DOM.catalogo.vistaListaMenus.hidden = true;
    DOM.catalogo.vistaFormularioMenu.hidden = false;
    mostrarImagenActual(
        DOM.catalogo.imagenActualMenu,
        DOM.catalogo.vistaPreviaImagenMenu,
        menu?.ruta_imagen,
        menu?.nombre ?? "menú"
    );

    if (menu) {
        DOM.catalogo.formularioMenu.elements.namedItem("nombre").value = menu.nombre;
        DOM.catalogo.formularioMenu.elements.namedItem("descripcion").value =
            menu.descripcion ?? "";
        const productosSeleccionados = new Set(menu.productos.map((producto) => producto.id));
        Array.from(DOM.catalogo.opcionesProductosMenu.children).forEach((opcion) => {
            const casilla = Array.from(opcion.children)
                .find((elemento) => elemento.name === "productos");
            if (casilla) {
                casilla.checked = productosSeleccionados.has(casilla.value);
            }
        });
    }
}

function cerrarFormularioMenu() {
    DOM.catalogo.formularioMenu.reset();
    menuEditandoId = null;
    mostrarImagenActual(DOM.catalogo.imagenActualMenu, DOM.catalogo.vistaPreviaImagenMenu, null, "");
    mostrarEstado(DOM.catalogo.estadoFormularioMenu, "");
    DOM.catalogo.vistaFormularioMenu.hidden = true;
    DOM.catalogo.vistaListaMenus.hidden = false;
    renderizarMenus();
}

async function archivarMenu(evento, alActualizarEventos) {
    const boton = evento.target.closest("[data-eliminar-menu]");
    if (!boton || !DOM.catalogo.listaMenus.contains(boton)) {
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
            mostrarEstado(
                DOM.catalogo.estadoMenus,
                "No se pudo eliminar el menú. Inténtalo de nuevo.",
                true
            );
            return;
        }

        await cargarMenus();
        await alActualizarEventos();
        mostrarToastCatalogo("Menú eliminado", "El menú se quitó del catálogo.");
    } catch (error) {
        console.error("Error inesperado al eliminar el menú:", error);
        mostrarEstado(
            DOM.catalogo.estadoMenus,
            "No se pudo eliminar el menú. Inténtalo de nuevo.",
            true
        );
    } finally {
        boton.disabled = false;
    }
}

export function inicializarMenus({ alActualizarEventos }) {
    if (typeof alActualizarEventos !== "function") {
        throw new TypeError("inicializarMenus requiere la función alActualizarEventos.");
    }

    DOM.catalogo.botonNuevoMenu.addEventListener("click", () => abrirFormularioMenu());
    DOM.catalogo.botonVolverMenus.addEventListener("click", cerrarFormularioMenu);
    DOM.catalogo.botonCancelarMenu.addEventListener("click", cerrarFormularioMenu);

    DOM.catalogo.listaMenus.addEventListener("click", (evento) => {
        const botonEditar = evento.target.closest("[data-editar-menu]");
        if (botonEditar && DOM.catalogo.listaMenus.contains(botonEditar)) {
            const menu = menusDisponibles.find(
                (opcion) => opcion.id === botonEditar.dataset.editarMenu
            );
            if (menu) {
                abrirFormularioMenu(menu);
            }
            return;
        }
        archivarMenu(evento, alActualizarEventos);
    });

    DOM.catalogo.formularioMenu.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarEstado(DOM.catalogo.estadoFormularioMenu, "");

        const datos = new FormData(DOM.catalogo.formularioMenu);
        const productos = datos.getAll("productos").map((id) => id.toString());
        const archivo = datos.get("imagen");
        const tipoArchivo = archivo instanceof File ? archivo.type.toLowerCase() : "";
        const tieneArchivo = archivo instanceof File && archivo.name !== "";
        const extension = tieneArchivo ? EXTENSIONES_PRODUCTOS.get(tipoArchivo) : undefined;

        if (tieneArchivo && !extension) {
            mostrarEstado(
                DOM.catalogo.estadoFormularioMenu,
                "Elige una imagen JPEG, PNG, WebP o AVIF.",
                true
            );
            return;
        }
        if (tieneArchivo && (archivo.size === 0 || archivo.size > TAMANO_MAXIMO_IMAGEN_PRODUCTO)) {
            mostrarEstado(
                DOM.catalogo.estadoFormularioMenu,
                "La imagen debe pesar más de 0 y como máximo 5 MB.",
                true
            );
            return;
        }
        if (!productos.length) {
            mostrarEstado(
                DOM.catalogo.estadoFormularioMenu,
                "Selecciona al menos un producto para el menú.",
                true
            );
            return;
        }

        const idPerfilActual = obtenerIdPerfilActual();
        if (extension && !idPerfilActual) {
            mostrarEstado(
                DOM.catalogo.estadoFormularioMenu,
                "No se pudo identificar la cuenta. Vuelve a iniciar sesión.",
                true
            );
            return;
        }

        DOM.catalogo.botonCrearMenu.disabled = true;
        DOM.catalogo.botonCrearMenu.textContent = "Guardando...";
        let rutaImagen;
        let guardado = false;
        const menuAnterior = menuEditandoId
            ? menusDisponibles.find((menu) => menu.id === menuEditandoId)
            : null;
        const almacenamiento = clienteSupabase.storage.from(BUCKET_IMAGENES_PRODUCTOS);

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
                        DOM.catalogo.estadoFormularioMenu,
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
                    DOM.catalogo.estadoFormularioMenu,
                    "No se pudo guardar el menú. Revisa sus datos e inténtalo de nuevo.",
                    true
                );
                return;
            }

            if (typeof menuId !== "string" || !menuId) {
                console.error("El guardado del menú no devolvió un identificador válido:", menuId);
                mostrarEstado(
                    DOM.catalogo.estadoFormularioMenu,
                    "El menú pudo guardarse, pero no se confirmó el resultado.",
                    true
                );
                return;
            }

            guardado = true;
            let advertenciaImagen = false;
            if (rutaImagen && menuAnterior?.ruta_imagen) {
                const { error: errorImagenAnterior } = await almacenamiento.remove([
                    menuAnterior.ruta_imagen
                ]);
                if (errorImagenAnterior) {
                    console.error("No se pudo eliminar la imagen anterior del menú:", errorImagenAnterior);
                    advertenciaImagen = true;
                }
            }

            await cargarMenus();
            await alActualizarEventos();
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
            mostrarEstado(
                DOM.catalogo.estadoFormularioMenu,
                "No se pudo guardar el menú. Inténtalo de nuevo.",
                true
            );
        } finally {
            DOM.catalogo.botonCrearMenu.disabled = false;
            DOM.catalogo.botonCrearMenu.textContent = "Guardar menú";
        }
    });
}
