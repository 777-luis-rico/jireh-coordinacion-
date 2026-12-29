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

let productosDisponibles = [];
let ingredientesPorProducto = new Map();
let componentesPorProducto = new Map();
let productoEditandoId = null;

export function obtenerProductosDisponibles() {
    return productosDisponibles;
}

export function obtenerNombreTipoProducto(tipo) {
    return {
        platillo: "Platillo",
        bebida: "Bebida o producto",
        combo: "Combo"
    }[tipo] ?? "Producto";
}

export function crearBotonAccionCatalogo(texto, clase, atributo, identificador) {
    const boton = crearElemento("button", `boton ${clase} boton-accion-catalogo`, texto);
    boton.type = "button";
    boton.dataset[atributo] = identificador;
    return boton;
}

export function obtenerUrlImagenCatalogo(ruta) {
    return clienteSupabase.storage
        .from(BUCKET_IMAGENES_PRODUCTOS)
        .getPublicUrl(ruta).data.publicUrl;
}

export function mostrarImagenActual(contenedor, imagen, ruta, nombre) {
    if (!ruta) {
        contenedor.hidden = true;
        imagen.removeAttribute("src");
        return;
    }

    imagen.alt = `Imagen actual de ${nombre}`;
    imagen.src = obtenerUrlImagenCatalogo(ruta);
    contenedor.hidden = false;
}

export function renderizarCatalogo() {
    DOM.catalogo.listaProductos.textContent = "";
    DOM.catalogo.opcionesComponentesCombo.textContent = "";
    DOM.catalogo.opcionesProductosMenu.textContent = "";

    if (!productosDisponibles.length) {
        DOM.catalogo.listaProductos.append(crearElemento(
            "li",
            "estado-catalogo-vacio",
            "Todavía no hay productos añadidos."
        ));
        DOM.catalogo.opcionesProductosMenu.append(crearElemento(
            "p",
            "estado-catalogo-vacio",
            "Agrega productos antes de crear un menú."
        ));
    }

    productosDisponibles.forEach((producto) => {
        const elemento = crearElemento("li", "elemento-catalogo");
        const tarjeta = crearElemento("article", "tarjeta-catalogo");
        const encabezado = crearElemento("div", "encabezado-tarjeta-producto");
        const imagen = crearElemento("img", "imagen-producto");
        imagen.alt = `Imagen de ${producto.nombre}`;
        imagen.loading = "lazy";
        if (producto.ruta_imagen) {
            imagen.src = obtenerUrlImagenCatalogo(producto.ruta_imagen);
            imagen.onerror = () => {
                imagen.hidden = true;
                console.error(`No se pudo mostrar la imagen del producto ${producto.id}.`);
            };
        } else {
            imagen.hidden = true;
        }

        const informacion = crearElemento("div", "informacion-catalogo");
        const tituloYTipo = crearElemento("div", "titulo-tipo-producto");
        tituloYTipo.append(
            crearElemento("h3", "", producto.nombre),
            crearElemento("span", "etiqueta-tipo-producto", obtenerNombreTipoProducto(producto.tipo))
        );
        informacion.append(
            tituloYTipo,
            crearElemento("p", "", producto.descripcion || "Sin descripción")
        );
        const ingredientes = ingredientesPorProducto.get(producto.id) ?? [];
        informacion.append(crearElemento(
            "p",
            "detalle-catalogo",
            `Ingredientes: ${ingredientes.length ? ingredientes.join(", ") : "No especificados"}`
        ));
        const componentes = componentesPorProducto.get(producto.id) ?? [];
        if (componentes.length) {
            informacion.append(crearElemento(
                "p",
                "detalle-catalogo",
                `Incluye: ${componentes.map((componente) => `${componente.cantidad} × ${componente.nombre}`).join(", ")}`
            ));
        }
        encabezado.append(imagen, informacion);

        const pie = crearElemento("div", "pie-tarjeta-catalogo");
        const precio = producto.precio !== null && producto.precio !== undefined
            ? `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })
                .format(Number(producto.precio))} MXN`
            : "Precio no definido";
        const acciones = crearElemento("div", "acciones-tarjeta-catalogo");
        acciones.append(
            crearBotonAccionCatalogo("Editar", "boton-secundario", "editarProducto", producto.id),
            crearBotonAccionCatalogo("Eliminar", "boton-peligro", "eliminarProducto", producto.id)
        );
        pie.append(crearElemento("strong", "precio-catalogo", precio), acciones);
        tarjeta.append(encabezado, pie);
        elemento.append(tarjeta);
        DOM.catalogo.listaProductos.append(elemento);
    });

    productosDisponibles
        .filter((producto) => producto.tipo !== "combo" && producto.id !== productoEditandoId)
        .forEach((producto) => {
            const opcion = crearElemento("label", "opcion-componente-combo");
            const checkbox = crearElemento("input");
            checkbox.type = "checkbox";
            checkbox.value = producto.id;
            checkbox.dataset.productoComponente = producto.id;
            const nombre = crearElemento("span", "", producto.nombre);
            const cantidad = crearElemento("input");
            cantidad.type = "number";
            cantidad.min = "1";
            cantidad.step = "1";
            cantidad.value = "1";
            cantidad.required = true;
            cantidad.dataset.cantidadComponente = producto.id;
            cantidad.setAttribute("aria-label", `Cantidad de ${producto.nombre} en el combo`);
            opcion.append(checkbox, nombre, cantidad);
            DOM.catalogo.opcionesComponentesCombo.append(opcion);
        });

    if (!productosDisponibles.some((producto) => producto.tipo !== "combo")) {
        DOM.catalogo.opcionesComponentesCombo.append(crearElemento(
            "p",
            "estado-catalogo-vacio",
            "Registra al menos un platillo o bebida antes de crear un combo."
        ));
    }

    productosDisponibles.forEach((producto) => {
        const opcion = crearElemento("label", "opcion-producto-menu");
        const checkbox = crearElemento("input");
        checkbox.type = "checkbox";
        checkbox.name = "productos";
        checkbox.value = producto.id;
        opcion.append(
            checkbox,
            crearElemento("span", "", `${producto.nombre} · ${obtenerNombreTipoProducto(producto.tipo)}`)
        );
        DOM.catalogo.opcionesProductosMenu.append(opcion);
    });

    DOM.catalogo.campoComponentesCombo.hidden =
        DOM.catalogo.selectorTipoProducto.value !== "combo";
}

export async function cargarCatalogo() {
    let respuestas;
    try {
        respuestas = await Promise.all([
            clienteSupabase
                .from("productos")
                .select("id, nombre, descripcion, tipo, precio, ruta_imagen")
                .eq("activo", true)
                .order("nombre"),
            clienteSupabase
                .from("ingredientes")
                .select("id, nombre")
                .eq("activo", true),
            clienteSupabase
                .from("producto_ingredientes")
                .select("producto_id, ingrediente_id"),
            clienteSupabase
                .from("componentes_combo")
                .select("combo_id, producto_id, cantidad")
        ]);
    } catch (error) {
        console.error("Error inesperado al cargar los productos:", error);
        productosDisponibles = [];
        ingredientesPorProducto = new Map();
        componentesPorProducto = new Map();
        mostrarEstado(DOM.catalogo.estadoProductos, "No se pudieron cargar los productos.", true);
        mostrarEstado(DOM.catalogo.estadoMenus, "No se pudieron cargar los productos.", true);
        renderizarCatalogo();
        return false;
    }

    const [
        respuestaProductos,
        respuestaIngredientes,
        respuestaProductoIngredientes,
        respuestaComponentesCombo
    ] = respuestas;
    const errores = [];

    [
        [respuestaProductos, "los productos activos"],
        [respuestaIngredientes, "los ingredientes"],
        [respuestaProductoIngredientes, "los ingredientes de productos"],
        [respuestaComponentesCombo, "los componentes de los combos"]
    ].forEach(([respuesta, entidad]) => {
        if (respuesta.error) {
            console.error(`Error al cargar ${entidad}:`, respuesta.error);
            errores.push(`No se pudieron cargar ${entidad}.`);
        }
    });

    if (errores.length) {
        productosDisponibles = [];
        ingredientesPorProducto = new Map();
        componentesPorProducto = new Map();
        const mensaje = errores.join(" ");
        mostrarEstado(DOM.catalogo.estadoProductos, mensaje, true);
        mostrarEstado(DOM.catalogo.estadoMenus, mensaje, true);
        renderizarCatalogo();
        return false;
    }

    productosDisponibles = respuestaProductos.data ?? [];
    const productosPorId = new Map(productosDisponibles.map((producto) => [producto.id, producto]));
    const nombresIngredientes = new Map(
        (respuestaIngredientes.data ?? []).map((ingrediente) => [ingrediente.id, ingrediente.nombre])
    );
    ingredientesPorProducto = new Map();
    (respuestaProductoIngredientes.data ?? []).forEach((relacion) => {
        const nombre = nombresIngredientes.get(relacion.ingrediente_id);
        if (!nombre) {
            return;
        }
        const ingredientes = ingredientesPorProducto.get(relacion.producto_id) ?? [];
        ingredientes.push(nombre);
        ingredientesPorProducto.set(relacion.producto_id, ingredientes);
    });

    componentesPorProducto = new Map();
    (respuestaComponentesCombo.data ?? []).forEach((relacion) => {
        const producto = productosPorId.get(relacion.producto_id);
        if (!producto) {
            return;
        }
        const componentes = componentesPorProducto.get(relacion.combo_id) ?? [];
        componentes.push({ ...producto, cantidad: relacion.cantidad });
        componentesPorProducto.set(relacion.combo_id, componentes);
    });

    mostrarEstado(DOM.catalogo.estadoProductos, "");
    mostrarEstado(DOM.catalogo.estadoMenus, "");
    renderizarCatalogo();
    return true;
}

function mostrarErrorGuardadoProducto(mensaje) {
    mostrarEstado(DOM.catalogo.estadoFormularioProducto, mensaje, true);
}

function obtenerControlesComponentes() {
    return Array.from(DOM.catalogo.opcionesComponentesCombo.children)
        .map((opcion) => {
            const controles = Array.from(opcion.children);
            return {
                checkbox: controles.find((control) => control.dataset.productoComponente !== undefined),
                cantidad: controles.find((control) => control.dataset.cantidadComponente !== undefined)
            };
        })
        .filter(({ checkbox, cantidad }) => checkbox && cantidad);
}

function abrirFormularioProducto(producto = null) {
    DOM.catalogo.formularioProducto.reset();
    mostrarEstado(DOM.catalogo.estadoFormularioProducto, "");
    productoEditandoId = producto?.id ?? null;
    DOM.catalogo.tituloFormularioProducto.textContent =
        producto ? "Editar producto" : "Añadir nuevo producto";
    DOM.catalogo.campoImagenProducto.required = !producto;
    DOM.catalogo.vistaListaProductos.hidden = true;
    DOM.catalogo.vistaFormularioProducto.hidden = false;
    DOM.catalogo.campoComponentesCombo.hidden =
        DOM.catalogo.selectorTipoProducto.value !== "combo";
    mostrarImagenActual(
        DOM.catalogo.imagenActualProducto,
        DOM.catalogo.vistaPreviaImagenProducto,
        producto?.ruta_imagen,
        producto?.nombre ?? "producto"
    );

    if (producto) {
        DOM.catalogo.formularioProducto.elements.namedItem("nombre").value = producto.nombre;
        DOM.catalogo.selectorTipoProducto.value = producto.tipo;
        DOM.catalogo.formularioProducto.elements.namedItem("descripcion").value =
            producto.descripcion ?? "";
        DOM.catalogo.formularioProducto.elements.namedItem("ingredientes").value =
            (ingredientesPorProducto.get(producto.id) ?? []).join(", ");
        DOM.catalogo.formularioProducto.elements.namedItem("precio").value = producto.precio ?? "";
        DOM.catalogo.campoComponentesCombo.hidden = producto.tipo !== "combo";
        obtenerControlesComponentes().forEach(({ checkbox, cantidad }) => {
            if (checkbox.dataset.productoComponente === producto.id) {
                checkbox.disabled = true;
            }
            const componente = (componentesPorProducto.get(producto.id) ?? [])
                .find((opcion) => opcion.id === checkbox.dataset.productoComponente);
            if (componente) {
                checkbox.checked = true;
                cantidad.value = String(componente.cantidad);
            }
        });
    } else {
        renderizarCatalogo();
    }
}

function cerrarFormularioProducto() {
    DOM.catalogo.formularioProducto.reset();
    productoEditandoId = null;
    DOM.catalogo.campoImagenProducto.required = true;
    DOM.catalogo.campoComponentesCombo.hidden = true;
    mostrarImagenActual(DOM.catalogo.imagenActualProducto, DOM.catalogo.vistaPreviaImagenProducto, null, "");
    mostrarEstado(DOM.catalogo.estadoFormularioProducto, "");
    DOM.catalogo.vistaFormularioProducto.hidden = true;
    DOM.catalogo.vistaListaProductos.hidden = false;
    renderizarCatalogo();
}

async function archivarProducto(evento, alActualizarMenus, alActualizarEventos) {
    const boton = evento.target.closest("[data-eliminar-producto]");
    if (!boton || !DOM.catalogo.listaProductos.contains(boton)) {
        return;
    }

    const producto = productosDisponibles.find(
        (opcion) => opcion.id === boton.dataset.eliminarProducto
    );
    if (!producto || !window.confirm(`¿Quieres eliminar "${producto.nombre}" del catálogo?`)) {
        return;
    }

    boton.disabled = true;
    try {
        const { data, error } = await clienteSupabase
            .from("productos")
            .update({ activo: false })
            .eq("id", producto.id)
            .eq("activo", true)
            .select("id")
            .maybeSingle();

        if (error || !data) {
            if (error) {
                console.error("Error al eliminar el producto:", error);
            } else {
                console.error("No se encontró el producto activo para eliminar:", producto.id);
            }
            mostrarEstado(
                DOM.catalogo.estadoProductos,
                "No se pudo eliminar el producto. Inténtalo de nuevo.",
                true
            );
            return;
        }

        await cargarCatalogo();
        await alActualizarMenus();
        await alActualizarEventos();
        mostrarToastCatalogo("Producto eliminado", "El producto se quitó del catálogo.");
    } catch (error) {
        console.error("Error inesperado al eliminar el producto:", error);
        mostrarEstado(
            DOM.catalogo.estadoProductos,
            "No se pudo eliminar el producto. Inténtalo de nuevo.",
            true
        );
    } finally {
        boton.disabled = false;
    }
}

function validarCallbacks({ alActualizarMenus, alActualizarEventos }) {
    if (typeof alActualizarMenus !== "function" || typeof alActualizarEventos !== "function") {
        throw new TypeError(
            "inicializarProductos requiere las funciones alActualizarMenus y alActualizarEventos."
        );
    }
}

export function inicializarProductos({ alActualizarMenus, alActualizarEventos }) {
    validarCallbacks({ alActualizarMenus, alActualizarEventos });

    DOM.catalogo.botonNuevoProducto.addEventListener("click", () => abrirFormularioProducto());
    DOM.catalogo.botonVolverProductos.addEventListener("click", cerrarFormularioProducto);
    DOM.catalogo.botonCancelarProducto.addEventListener("click", cerrarFormularioProducto);
    DOM.catalogo.botonCerrarToast.addEventListener("click", () => {
        DOM.catalogo.toast.hidden = true;
    });

    DOM.catalogo.listaProductos.addEventListener("click", (evento) => {
        const botonEditar = evento.target.closest("[data-editar-producto]");
        if (botonEditar && DOM.catalogo.listaProductos.contains(botonEditar)) {
            const producto = productosDisponibles.find(
                (opcion) => opcion.id === botonEditar.dataset.editarProducto
            );
            if (producto) {
                abrirFormularioProducto(producto);
            }
            return;
        }
        archivarProducto(evento, alActualizarMenus, alActualizarEventos);
    });

    DOM.catalogo.selectorTipoProducto.addEventListener("change", () => {
        DOM.catalogo.campoComponentesCombo.hidden =
            DOM.catalogo.selectorTipoProducto.value !== "combo";
    });

    DOM.catalogo.formularioProducto.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        mostrarEstado(DOM.catalogo.estadoFormularioProducto, "");

        const datos = new FormData(DOM.catalogo.formularioProducto);
        const archivo = datos.get("imagen");
        const tipoArchivo = archivo instanceof File ? archivo.type.toLowerCase() : "";
        const tieneArchivo = archivo instanceof File && archivo.name !== "";
        const extension = tieneArchivo ? EXTENSIONES_PRODUCTOS.get(tipoArchivo) : undefined;

        if (!productoEditandoId && !tieneArchivo) {
            mostrarErrorGuardadoProducto("Elige una imagen para el producto.");
            return;
        }
        if (tieneArchivo && !extension) {
            mostrarErrorGuardadoProducto("Elige una imagen JPEG, PNG, WebP o AVIF.");
            return;
        }
        if (tieneArchivo && (archivo.size === 0 || archivo.size > TAMANO_MAXIMO_IMAGEN_PRODUCTO)) {
            mostrarErrorGuardadoProducto("La imagen debe pesar más de 0 y como máximo 5 MB.");
            return;
        }

        const idPerfilActual = obtenerIdPerfilActual();
        if (!idPerfilActual) {
            mostrarErrorGuardadoProducto("No se pudo identificar la cuenta. Vuelve a iniciar sesión.");
            return;
        }

        const precioTexto = datos.get("precio").toString().trim();
        const precio = precioTexto ? Number(precioTexto) : null;
        if (precio !== null && (!Number.isFinite(precio) || precio < 0)) {
            mostrarErrorGuardadoProducto("Escribe un precio válido o deja el campo vacío.");
            return;
        }

        const ingredientes = Array.from(new Map(
            datos.get("ingredientes")
                .toString()
                .split(",")
                .map((ingrediente) => ingrediente.trim())
                .filter(Boolean)
                .map((ingrediente) => [ingrediente.toLocaleLowerCase("es-MX"), ingrediente])
        ).values());
        const componentes = DOM.catalogo.selectorTipoProducto.value === "combo"
            ? obtenerControlesComponentes()
                .filter(({ checkbox }) => checkbox.checked)
                .map(({ checkbox, cantidad }) => ({
                    producto_id: checkbox.value,
                    cantidad: Number(cantidad.value)
                }))
            : [];

        if (DOM.catalogo.selectorTipoProducto.value === "combo" && !componentes.length) {
            mostrarErrorGuardadoProducto("Selecciona al menos un producto para formar el combo.");
            return;
        }

        if (componentes.some((componente) => (
            !Number.isSafeInteger(componente.cantidad) || componente.cantidad < 1
        ))) {
            mostrarErrorGuardadoProducto(
                "Las cantidades de los componentes deben ser enteros mayores que cero."
            );
            return;
        }

        DOM.catalogo.botonCrearProducto.disabled = true;
        DOM.catalogo.botonCrearProducto.textContent = "Guardando...";
        let rutaImagen;
        let guardado = false;
        const productoAnterior = productoEditandoId
            ? productosDisponibles.find((producto) => producto.id === productoEditandoId)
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
                    console.error("Error al subir la imagen del producto:", errorCarga);
                    mostrarErrorGuardadoProducto("No se pudo subir la imagen. Inténtalo de nuevo.");
                    return;
                }
            }

            const parametros = {
                p_nombre: datos.get("nombre").toString().trim(),
                p_descripcion: datos.get("descripcion").toString().trim() || null,
                p_tipo: datos.get("tipo").toString(),
                p_precio: precio,
                p_ruta_imagen: rutaImagen ?? null,
                p_ingredientes: ingredientes,
                p_componentes_combo: componentes
            };
            const respuesta = productoEditandoId
                ? await clienteSupabase.rpc("actualizar_producto_con_detalles", {
                    p_producto_id: productoEditandoId,
                    ...parametros
                })
                : await clienteSupabase.rpc("crear_producto_con_detalles", parametros);
            const { data: productoId, error } = respuesta;

            if (error) {
                console.error("Error al guardar los cambios del producto:", error);
                if (rutaImagen) {
                    const { error: errorLimpieza } = await almacenamiento.remove([rutaImagen]);
                    if (errorLimpieza) {
                        console.error("No se pudo eliminar la imagen del producto no guardado:", errorLimpieza);
                    }
                }
                rutaImagen = null;
                mostrarErrorGuardadoProducto(
                    "No se pudo guardar el producto. Revisa sus datos e inténtalo de nuevo."
                );
                return;
            }

            if (typeof productoId !== "string" || !productoId) {
                console.error("El guardado del producto no devolvió un identificador válido:", productoId);
                mostrarEstado(
                    DOM.catalogo.estadoFormularioProducto,
                    "El producto pudo guardarse, pero no se confirmó el resultado. Recarga el catálogo.",
                    true
                );
                await cargarCatalogo();
                await alActualizarMenus();
                return;
            }

            guardado = true;
            let advertenciaImagen = false;
            if (rutaImagen && productoAnterior?.ruta_imagen) {
                const { error: errorImagenAnterior } = await almacenamiento.remove([
                    productoAnterior.ruta_imagen
                ]);
                if (errorImagenAnterior) {
                    console.error("No se pudo eliminar la imagen anterior del producto:", errorImagenAnterior);
                    advertenciaImagen = true;
                }
            }

            await cargarCatalogo();
            await alActualizarMenus();
            await alActualizarEventos();
            const editado = Boolean(productoAnterior);
            cerrarFormularioProducto();
            mostrarToastCatalogo(
                editado ? "Producto actualizado" : "Producto añadido",
                advertenciaImagen
                    ? "Se guardaron los cambios, pero no se pudo limpiar la imagen anterior."
                    : editado
                        ? "Los cambios del producto se guardaron correctamente."
                        : "El producto se ha registrado correctamente."
            );
        } catch (error) {
            console.error("Error inesperado al guardar el producto:", error);
            if (rutaImagen && !guardado) {
                const { error: errorLimpieza } = await almacenamiento.remove([rutaImagen]);
                if (errorLimpieza) {
                    console.error("No se pudo limpiar la imagen del producto:", errorLimpieza);
                }
            }
            mostrarErrorGuardadoProducto("No se pudo guardar el producto. Inténtalo de nuevo.");
        } finally {
            DOM.catalogo.botonCrearProducto.disabled = false;
            DOM.catalogo.botonCrearProducto.textContent = "Guardar producto";
        }
    });
}
