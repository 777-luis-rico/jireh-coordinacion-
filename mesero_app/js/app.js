import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const urlSupabase = "https://hbvpxresxjbhilbrstue.supabase.co";
const clavePublicaSupabase = "sb_publishable_zzX8LoXcm8_wnWBBhhBsRg_rgskjC6d";

const clienteSupabase = createClient(urlSupabase, clavePublicaSupabase, {
    auth: {
        autoRefreshToken: true,
        persistSession: true
    }
});

// Cambia este nombre si tu bucket de Storage en el panel web tiene otro nombre
const BUCKETS_PRODUCTOS = ["menu-product-images"];

// ============================================================================
// Estado de la aplicación
// ============================================================================
const estado = {
    sesion: null,
    credenciales: null,
    asignacionId: null,
    productos: [],
    tipoOrden: "individual", // "individual" | "conjunta"
    // Ahora cada elemento en carrito es UNA unidad individual:
    // [{ uid, producto, personalizacion }]
    carrito: [],
    uidPersonalizando: null,
    entregas: [],
    entregaActual: null,
    timerEntregas: null
};

// ============================================================================
// Referencias del DOM
// ============================================================================
const vistas = {
    login: document.getElementById("vista-login"),
    panel: document.getElementById("vista-panel"),
    seleccion: document.getElementById("vista-seleccion"),
    preparar: document.getElementById("vista-preparar"),
    personalizar: document.getElementById("vista-personalizar")
};

// Login
const formLogin = document.getElementById("form-login");
const inputCorreo = document.getElementById("login-correo");
const inputClave = document.getElementById("login-clave");
const loginEstado = document.getElementById("login-estado");
const btnIngresar = document.getElementById("btn-ingresar");

// Panel
const infoEvento = document.getElementById("info-evento");
const infoUsuario = document.getElementById("info-usuario");
const btnSalir = document.getElementById("btn-salir");
const gridPlatillos = document.getElementById("grid-platillos");
const gridBebidas = document.getElementById("grid-bebidas");
const btnOrdenConjunta = document.getElementById("btn-orden-conjunta");
const btnOrdenIndividual = document.getElementById("btn-orden-individual");
const listaEntregas = document.getElementById("lista-entregas");
const contadorEntregas = document.getElementById("contador-entregas");

// Selección
const btnVolverPanel = document.getElementById("btn-volver-panel");
const etiquetaTipoOrden = document.getElementById("etiqueta-tipo-orden");
const resumenSeleccionados = document.getElementById("resumen-seleccionados");
const btnProcederSeleccion = document.getElementById("btn-proceder-seleccion");
const seleccionPlatillos = document.getElementById("seleccion-platillos");
const seleccionProductos = document.getElementById("seleccion-productos");

// Preparar orden
const btnVolverSeleccion = document.getElementById("btn-volver-seleccion");
const badgeTipoPreparar = document.getElementById("badge-tipo-preparar");
const labelDestino = document.getElementById("label-destino");
const inputDestino = document.getElementById("input-destino");
const inputNotasGenerales = document.getElementById("input-notas-generales");
const listaPreparar = document.getElementById("lista-preparar");
const estadoOrden = document.getElementById("estado-orden");
const btnConfirmarOrden = document.getElementById("btn-confirmar-orden");

// Personalizar
const btnVolverPreparar = document.getElementById("btn-volver-preparar");
const persMedia = document.getElementById("pers-media");
const persNombre = document.getElementById("pers-nombre");
const persDescripcion = document.getElementById("pers-descripcion");
const persNotas = document.getElementById("pers-notas");
const btnGuardarPersonalizacion = document.getElementById("btn-guardar-personalizacion");

// Modal de entrega
const modalEntrega = document.getElementById("modal-entrega");
const modalEntregaTitulo = document.getElementById("modal-entrega-titulo");
const modalEntregaItems = document.getElementById("modal-entrega-items");
const modalEntregaNotas = document.getElementById("modal-entrega-notas");
const btnCerrarModalEntrega = document.getElementById("btn-cerrar-modal-entrega");
const btnMarcarEntregada = document.getElementById("btn-marcar-entregada");

const toastEl = document.getElementById("toast");

// ============================================================================
// Utilidades
// ============================================================================
function mostrarVista(nombre) {
    Object.values(vistas).forEach((v) => v.classList.remove("vista-activa"));
    if (vistas[nombre]) vistas[nombre].classList.add("vista-activa");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

let toastTimer;
function mostrarToast(mensaje) {
    toastEl.textContent = mensaje;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.hidden = true;
    }, 2800);
}

function formatearPrecio(precio) {
    const num = Number(precio || 0);
    return num > 0 ? `$${num.toFixed(0)}` : "Incluido";
}

function generarUid() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function obtenerUrlsImagenProducto(rutaImagen) {
    if (!rutaImagen) return [];
    if (rutaImagen.startsWith("http://") || rutaImagen.startsWith("https://")) {
        return [rutaImagen];
    }
    const rutaLimpia = rutaImagen.replace(/^\/+/, "");
    return BUCKETS_PRODUCTOS.map((bucket) => {
        const { data } = clienteSupabase.storage.from(bucket).getPublicUrl(rutaLimpia);
        return data?.publicUrl || null;
    }).filter(Boolean);
}

function rellenarMediaProducto(contenedor, producto) {
    contenedor.innerHTML = "";
    const urls = obtenerUrlsImagenProducto(producto.ruta_imagen);

    if (!urls.length) {
        contenedor.textContent = producto.tipo === "bebida" ? "🥤" : "🍽️";
        return;
    }

    const img = document.createElement("img");
    img.alt = producto.nombre;
    let intento = 0;

    img.onerror = () => {
        intento += 1;
        if (intento < urls.length) {
            img.src = urls[intento];
        } else {
            contenedor.innerHTML = "";
            contenedor.textContent = producto.tipo === "bebida" ? "🥤" : "🍽️";
        }
    };

    img.src = urls[0];
    contenedor.appendChild(img);
}

function crearMediaProducto(producto, extraClase = "") {
    const media = document.createElement("div");
    media.className = `producto-media ${extraClase}`.trim();
    rellenarMediaProducto(media, producto);
    return media;
}

// ============================================================================
// Inicio de sesión con Supabase RPC
// ============================================================================
formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginEstado.textContent = "";
    const correo = inputCorreo.value.trim();
    const clave = inputClave.value.trim().toUpperCase();

    if (!correo || !clave) {
        loginEstado.textContent = "Ingresa tu correo y la clave de equipo.";
        return;
    }

    btnIngresar.disabled = true;
    btnIngresar.textContent = "Validando...";

    try {
        const { data, error } = await clienteSupabase.rpc("iniciar_sesion_equipo", {
            p_correo: correo,
            p_clave: clave
        });

        if (error) {
            console.error("Error al validar el acceso del mesero:", error);
            loginEstado.textContent = "Error al conectar con Supabase. Revisa tu conexión.";
            return;
        }

        if (!data?.ok) {
            loginEstado.textContent = data?.mensaje || "No se pudo validar tu acceso.";
            return;
        }

        estado.sesion = data;
        estado.credenciales = { correo, clave };
        estado.productos = Array.isArray(data.productos) ? data.productos : [];
        estado.asignacionId = data.jornadas?.[0]?.asignacion_id || null;

        if (!estado.asignacionId || !data.evento?.nombre || !data.equipo?.nombre) {
            estado.sesion = null;
            estado.credenciales = null;
            loginEstado.textContent = "Tu equipo no tiene una jornada disponible para recibir órdenes.";
            return;
        }

        infoEvento.textContent = `${data.evento.nombre} · ${data.equipo.nombre}`;
        infoUsuario.textContent = data.trabajador.nombre_completo;

        renderizarCatalogoPanel();
        cargarEntregas();
        iniciarPollingEntregas();
        mostrarVista("panel");
    } catch (error) {
        console.error("Error inesperado al validar el acceso del mesero:", error);
        loginEstado.textContent = "No se pudo conectar con el servicio. Inténtalo de nuevo.";
    } finally {
        btnIngresar.disabled = false;
        btnIngresar.textContent = "Ingresar al servicio";
    }
});

btnSalir.addEventListener("click", () => {
    detenerPollingEntregas();
    estado.sesion = null;
    estado.credenciales = null;
    estado.carrito = [];
    estado.entregas = [];
    formLogin.reset();
    loginEstado.textContent = "";
    mostrarVista("login");
});

// ============================================================================
// Panel principal: Catálogo y Entregas
// ============================================================================
function crearTarjetaProducto(producto, alHacerClic = null, cantidadSeleccionada = 0) {
    const card = document.createElement("div");
    card.className = alHacerClic ? "producto-card seleccionable" : "producto-card";
    card.dataset.productoId = producto.id;

    const media = crearMediaProducto(producto);

    if (alHacerClic && cantidadSeleccionada > 0) {
        const badge = document.createElement("span");
        badge.className = "badge-cantidad-card";
        badge.textContent = `x${cantidadSeleccionada}`;
        media.appendChild(badge);
    }

    card.appendChild(media);

    const info = document.createElement("div");
    info.className = "producto-info";

    const nombre = document.createElement("div");
    nombre.className = "producto-nombre";
    nombre.textContent = producto.nombre;

    const precio = document.createElement("div");
    precio.className = "producto-precio";
    precio.textContent = formatearPrecio(producto.precio);

    info.append(nombre, precio);
    card.appendChild(info);

    if (alHacerClic) {
        card.addEventListener("click", () => alHacerClic(producto));
    }
    return card;
}

function renderizarCatalogoPanel() {
    const platillos = estado.productos.filter((p) => p.tipo !== "bebida");
    const bebidas = estado.productos.filter((p) => p.tipo === "bebida");

    gridPlatillos.innerHTML = "";
    if (!platillos.length) {
        gridPlatillos.innerHTML = `<p class="vacio-texto">No hay platillos asignados a esta jornada.</p>`;
    } else {
        platillos.forEach((p) => gridPlatillos.appendChild(crearTarjetaProducto(p)));
    }

    gridBebidas.innerHTML = "";
    if (!bebidas.length) {
        gridBebidas.innerHTML = `<p class="vacio-texto">No hay bebidas asignadas.</p>`;
    } else {
        bebidas.forEach((p) => gridBebidas.appendChild(crearTarjetaProducto(p)));
    }
}

async function cargarEntregas() {
    if (!estado.asignacionId || !estado.credenciales) return;

    try {
        const { data, error } = await clienteSupabase.rpc("listar_entregas_listas", {
            p_asignacion_id: estado.asignacionId,
            p_correo: estado.credenciales.correo,
            p_clave: estado.credenciales.clave
        });
        if (error) {
            console.error("Error cargando entregas:", error);
            mostrarToast("No se pudieron actualizar las entregas.");
            return;
        }
        if (!data?.ok || !Array.isArray(data.entregas)) {
            console.error("Respuesta inválida al cargar entregas:", data);
            mostrarToast(data?.mensaje || "No se pudieron actualizar las entregas.");
            return;
        }
        estado.entregas = data.entregas;
        renderizarEntregas();
    } catch (error) {
        console.error("Error inesperado al cargar entregas:", error);
        mostrarToast("No se pudieron actualizar las entregas.");
    }
}

function renderizarEntregas() {
    contadorEntregas.textContent = String(estado.entregas.length);
    listaEntregas.innerHTML = "";

    if (!estado.entregas.length) {
        listaEntregas.innerHTML = `<p class="vacio-texto">No hay órdenes listas por entregar.</p>`;
        return;
    }

    estado.entregas.forEach((orden) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "entrega-item";

        const izq = document.createElement("div");
        const titulo = document.createElement("strong");
        titulo.textContent = orden.ubicacion_entrega;
        const resumen = document.createElement("span");
        const totalItems = (orden.items || []).reduce((acc, it) => acc + (it.cantidad || 1), 0);
        resumen.textContent = `${totalItems} ${totalItems === 1 ? "artículo" : "artículos"}`;
        izq.append(titulo, resumen);

        const tag = document.createElement("span");
        tag.className = "tag-lista";
        tag.textContent = "Orden lista";

        btn.append(izq, tag);
        btn.addEventListener("click", () => abrirModalEntrega(orden));
        listaEntregas.appendChild(btn);
    });
}

function iniciarPollingEntregas() {
    detenerPollingEntregas();
    estado.timerEntregas = setInterval(cargarEntregas, 5000);
}

function detenerPollingEntregas() {
    if (estado.timerEntregas) {
        clearInterval(estado.timerEntregas);
        estado.timerEntregas = null;
    }
}

// Modal de entrega
function abrirModalEntrega(orden) {
    estado.entregaActual = orden;
    modalEntregaTitulo.textContent = orden.ubicacion_entrega;
    modalEntregaItems.innerHTML = "";

    (orden.items || []).forEach((it) => {
        const li = document.createElement("li");
        let texto = `${it.cantidad}x ${it.nombre}`;
        if (it.personalizaciones?.length) {
            texto += ` (${it.personalizaciones.join(", ")})`;
        }
        li.textContent = texto;
        modalEntregaItems.appendChild(li);
    });

    modalEntregaNotas.textContent = orden.notas ? `Notas: ${orden.notas}` : "";
    modalEntrega.hidden = false;
}

btnCerrarModalEntrega.addEventListener("click", () => {
    modalEntrega.hidden = true;
    estado.entregaActual = null;
});

btnMarcarEntregada.addEventListener("click", async () => {
    if (!estado.entregaActual || !estado.credenciales) return;
    btnMarcarEntregada.disabled = true;

    try {
        const { data, error } = await clienteSupabase.rpc("marcar_orden_entregada", {
            p_orden_id: estado.entregaActual.id,
            p_correo: estado.credenciales.correo,
            p_clave: estado.credenciales.clave
        });

        if (error || !data?.ok) {
            if (error) console.error("Error al marcar la orden como entregada:", error);
            mostrarToast(data?.mensaje || "No se pudo marcar como entregada.");
            return;
        }

        estado.entregas = estado.entregas.filter((o) => o.id !== estado.entregaActual.id);
        renderizarEntregas();
        modalEntrega.hidden = true;
        estado.entregaActual = null;
        mostrarToast("Orden marcada como entregada");
    } catch (error) {
        console.error("Error inesperado al marcar la orden como entregada:", error);
        mostrarToast("No se pudo marcar como entregada.");
    } finally {
        btnMarcarEntregada.disabled = false;
    }
});

// ============================================================================
// Flujo de nueva orden: Selección (Estilo PvZ1 deslizable)
// ============================================================================
function iniciarNuevaOrden(tipo) {
    estado.tipoOrden = tipo;
    estado.carrito = [];
    const textoTipo = tipo === "conjunta" ? "Orden conjunta" : "Orden individual";
    etiquetaTipoOrden.textContent = textoTipo;
    badgeTipoPreparar.textContent = tipo === "conjunta" ? "Conjunta" : "Individual";
    labelDestino.textContent = tipo === "conjunta"
        ? "Mesa / grupo y nombre de la persona"
        : "Nombre de la persona / Camarote";
    inputDestino.placeholder = tipo === "conjunta"
        ? "Ej. Mesa 3 — Carlos Ramírez"
        : "Ej. José Antonio — Camarote 4";

    renderizarSeleccion();
    mostrarVista("seleccion");
}

btnOrdenConjunta.addEventListener("click", () => iniciarNuevaOrden("conjunta"));
btnOrdenIndividual.addEventListener("click", () => iniciarNuevaOrden("individual"));
btnVolverPanel.addEventListener("click", () => mostrarVista("panel"));

function contarEnCarrito(productoId) {
    return estado.carrito.filter((item) => item.producto.id === productoId).length;
}

function agregarAlCarrito(producto) {
    estado.carrito.push({
        uid: generarUid(),
        producto,
        personalizacion: ""
    });
    renderizarSeleccion();
}

function quitarUnoDelCarrito(productoId) {
    for (let i = estado.carrito.length - 1; i >= 0; i -= 1) {
        if (estado.carrito[i].producto.id === productoId) {
            estado.carrito.splice(i, 1);
            break;
        }
    }
    renderizarSeleccion();
}

function quitarTodosDelCarrito(productoId, nombreProducto) {
    estado.carrito = estado.carrito.filter((item) => item.producto.id !== productoId);
    renderizarSeleccion();
    mostrarToast(`Se quitaron todos: ${nombreProducto}`);
}

function renderizarResumenSeleccion() {
    resumenSeleccionados.innerHTML = "";
    if (!estado.carrito.length) {
        resumenSeleccionados.innerHTML = `<span class="vacio-mini">Aún no seleccionas platillos</span>`;
        btnProcederSeleccion.disabled = true;
        return;
    }

    const agrupado = new Map();
    estado.carrito.forEach((item) => {
        const key = item.producto.id;
        if (!agrupado.has(key)) {
            agrupado.set(key, { producto: item.producto, cantidad: 0 });
        }
        agrupado.get(key).cantidad += 1;
    });

    agrupado.forEach(({ producto, cantidad }) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "slot-pvz";
        card.title = "Toque: quitar 1 · Mantener presionado: quitar todos";

        const media = crearMediaProducto(producto, "slot-pvz-media");

        const badge = document.createElement("span");
        badge.className = "badge-cantidad-card slot-pvz-badge";
        badge.textContent = `x${cantidad}`;
        media.appendChild(badge);

        const info = document.createElement("div");
        info.className = "slot-pvz-info";

        const nombre = document.createElement("div");
        nombre.className = "slot-pvz-nombre";
        nombre.textContent = producto.nombre;

        info.appendChild(nombre);
        card.append(media, info);

        // Toque corto (quita 1) vs pulsación larga (quita todos)
        let timerLongPress = null;
        let hizoLongPress = false;

        const iniciarPresion = () => {
            hizoLongPress = false;
            card.classList.add("presionando");
            timerLongPress = setTimeout(() => {
                hizoLongPress = true;
                card.classList.remove("presionando");
                if (navigator.vibrate) navigator.vibrate(40);
                quitarTodosDelCarrito(producto.id, producto.nombre);
            }, 500);
        };

        const cancelarPresion = () => {
            clearTimeout(timerLongPress);
            card.classList.remove("presionando");
        };

        card.addEventListener("pointerdown", iniciarPresion);
        card.addEventListener("pointerup", cancelarPresion);
        card.addEventListener("pointerleave", cancelarPresion);
        card.addEventListener("pointercancel", cancelarPresion);
        card.addEventListener("contextmenu", (e) => e.preventDefault());

        card.addEventListener("click", (e) => {
            e.preventDefault();
            if (hizoLongPress) return;
            quitarUnoDelCarrito(producto.id);
        });

        resumenSeleccionados.appendChild(card);
    });

    btnProcederSeleccion.disabled = false;
}

function renderizarSeleccion() {
    const platillos = estado.productos.filter((p) => p.tipo !== "bebida");
    const bebidas = estado.productos.filter((p) => p.tipo === "bebida");

    seleccionPlatillos.innerHTML = "";
    platillos.forEach((p) => {
        seleccionPlatillos.appendChild(crearTarjetaProducto(p, agregarAlCarrito, contarEnCarrito(p.id)));
    });

    seleccionProductos.innerHTML = "";
    bebidas.forEach((p) => {
        seleccionProductos.appendChild(crearTarjetaProducto(p, agregarAlCarrito, contarEnCarrito(p.id)));
    });

    renderizarResumenSeleccion();
}

btnProcederSeleccion.addEventListener("click", () => {
    estadoOrden.textContent = "";
    renderizarPreparar();
    mostrarVista("preparar");
});

// ============================================================================
// Flujo de nueva orden: Orden a preparar (1 por 1) y personalización
// ============================================================================
btnVolverSeleccion.addEventListener("click", () => mostrarVista("seleccion"));

function renderizarPreparar() {
    listaPreparar.innerHTML = "";
    const contadorPorProducto = new Map();

    estado.carrito.forEach((item) => {
        const prodId = item.producto.id;
        const numero = (contadorPorProducto.get(prodId) || 0) + 1;
        contadorPorProducto.set(prodId, numero);
        const totalDeEste = contarEnCarrito(prodId);

        const row = document.createElement("div");
        row.className = "item-preparar";

        const izquierda = document.createElement("div");
        izquierda.className = "item-preparar-izq";

        const miniatura = crearMediaProducto(item.producto, "miniatura");

        const info = document.createElement("div");
        info.className = "item-preparar-info";

        const titulo = document.createElement("strong");
        titulo.textContent = totalDeEste > 1
            ? `${item.producto.nombre} #${numero}`
            : item.producto.nombre;
        info.appendChild(titulo);

        if (item.personalizacion) {
            const nota = document.createElement("p");
            nota.className = "item-preparar-nota";
            nota.textContent = `Personalización: ${item.personalizacion}`;
            info.appendChild(nota);
        } else {
            const sub = document.createElement("p");
            sub.className = "vacio-mini";
            sub.style.margin = "2px 0 0";
            sub.textContent = "Sin personalización";
            info.appendChild(sub);
        }

        izquierda.append(miniatura, info);

        const btnPers = document.createElement("button");
        btnPers.type = "button";
        btnPers.className = "btn btn-secundario btn-sm";
        btnPers.textContent = item.personalizacion ? "Editar personalización" : "Añadir personalización";
        btnPers.addEventListener("click", () => abrirPersonalizacion(item.uid));

        row.append(izquierda, btnPers);
        listaPreparar.appendChild(row);
    });
}

function abrirPersonalizacion(uid) {
    estado.uidPersonalizando = uid;
    const item = estado.carrito.find((it) => it.uid === uid);
    if (!item) return;

    rellenarMediaProducto(persMedia, item.producto);
    persNombre.textContent = item.producto.nombre;
    persDescripcion.textContent = item.producto.descripcion || "Sin descripción disponible.";
    persNotas.value = item.personalizacion || "";
    mostrarVista("personalizar");
}

btnVolverPreparar.addEventListener("click", () => mostrarVista("preparar"));

btnGuardarPersonalizacion.addEventListener("click", () => {
    const item = estado.carrito.find((it) => it.uid === estado.uidPersonalizando);
    if (item) {
        item.personalizacion = persNotas.value.trim();
    }
    renderizarPreparar();
    mostrarVista("preparar");
});

// Enviar orden a Supabase (cada unidad separada con su personalización)
btnConfirmarOrden.addEventListener("click", async () => {
    estadoOrden.textContent = "";
    const destino = inputDestino.value.trim();

    if (!destino) {
        estadoOrden.textContent = estado.tipoOrden === "conjunta"
            ? "Escribe la mesa o grupo y el nombre de la persona."
            : "Escribe el nombre de la persona o camarote.";
        inputDestino.focus();
        return;
    }

    if (!estado.asignacionId) {
        estadoOrden.textContent = "Este equipo aún no tiene una asignación de jornada activa.";
        return;
    }

    btnConfirmarOrden.disabled = true;
    btnConfirmarOrden.textContent = "Enviando a cocina...";

    const itemsPayload = estado.carrito.map((item) => ({
        producto_id: item.producto.id,
        cantidad: 1,
        personalizacion: item.personalizacion || null
    }));

    try {
        const { data, error } = await clienteSupabase.rpc("crear_orden_mesero", {
            p_asignacion_id: estado.asignacionId,
            p_ubicacion_entrega: destino,
            p_notas: inputNotasGenerales.value.trim() || null,
            p_items: itemsPayload,
            p_correo: estado.credenciales?.correo,
            p_clave: estado.credenciales?.clave
        });

        if (error || !data?.ok) {
            if (error) console.error("Error al enviar la orden a cocina:", error);
            estadoOrden.textContent = data?.mensaje || "No se pudo enviar la orden. Intenta de nuevo.";
            return;
        }

        estado.carrito = [];
        inputDestino.value = "";
        inputNotasGenerales.value = "";
        mostrarToast("Orden enviada a cocina");
        mostrarVista("panel");
    } catch (error) {
        console.error("Error inesperado al enviar la orden a cocina:", error);
        estadoOrden.textContent = "No se pudo conectar con el servicio. Intenta de nuevo.";
    } finally {
        btnConfirmarOrden.disabled = false;
        btnConfirmarOrden.textContent = "Proceder y enviar a cocina";
    }
});