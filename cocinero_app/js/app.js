let todasLasOrdenes = [];
let ordenSeleccionada = null;
let idOrdenAEntregar = null;
let timerActualizacionCocina = null;

const inputBuscador = document.getElementById("input-buscador");
const mensajeSinOrdenes = document.getElementById("mensaje-sin-ordenes");
const estadoOrdenes = document.getElementById("estado-ordenes");
const listaPorPreparar = document.getElementById("lista-por-preparar");
const listaEnPreparacion = document.getElementById("lista-en-preparacion");

const vistaDetalle = document.getElementById("vista-detalle");
const detalleTitulo = document.getElementById("detalle-titulo");
const detalleNotaGeneral = document.getElementById("detalle-personalizacion-general");
const listaPlatillosDetalle = document.getElementById("lista-platillos-detalle");
const estadoDetalleOrden = document.getElementById("estado-detalle-orden");
const btnAccionOrden = document.getElementById("btn-accion-orden");
const btnVolver = document.getElementById("btn-volver");

const modalConfirmar = document.getElementById("modal-confirmar");
const modalTexto = document.getElementById("modal-texto");
const modalError = document.getElementById("modal-error");
const btnConfirmarNo = document.getElementById("btn-confirmar-no");
const btnConfirmarSi = document.getElementById("btn-confirmar-si");

function obtenerUrlImagen(ruta) {
  if (!ruta) return "";
  if (/^https?:\/\//i.test(ruta)) return ruta;
  return db.storage.from("menu-product-images").getPublicUrl(ruta).data.publicUrl;
}

function crearElemento(tag, className, texto) {
  const elemento = document.createElement(tag);
  if (className) elemento.className = className;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function mostrarErrorOrdenes(mensaje) {
  estadoOrdenes.textContent = mensaje;
  estadoOrdenes.classList.remove("oculto");
}

async function cargarOrdenes() {
  const sesion = window.jirehCocinaSesion;
  if (!sesion) return;

  try {
    const { data, error } = await db.rpc("listar_ordenes_cocina", {
      p_correo: sesion.correo,
      p_clave: sesion.clave
    });

    if (window.jirehCocinaSesion !== sesion) return;
    if (error) {
      console.error("Error cargando órdenes de cocina:", error);
      mostrarErrorOrdenes("No se pudieron cargar las órdenes. Revisa tu conexión.");
      return;
    }
    if (!data?.ok || !Array.isArray(data.ordenes)) {
      console.error("Respuesta inválida al cargar órdenes de cocina:", data);
      mostrarErrorOrdenes(data?.mensaje || "No se pudo validar la sesión de cocina.");
      return;
    }

    estadoOrdenes.textContent = "";
    estadoOrdenes.classList.add("oculto");
    todasLasOrdenes = data.ordenes;
    renderizarListas();
  } catch (error) {
    console.error("Error inesperado cargando órdenes de cocina:", error);
    mostrarErrorOrdenes("No se pudieron cargar las órdenes. Revisa tu conexión.");
  }
}

function crearBotonOrden(texto, clase, accion) {
  const boton = crearElemento("button", clase, texto);
  boton.type = "button";
  boton.addEventListener("click", accion);
  return boton;
}

function renderizarListas() {
  const texto = inputBuscador.value.trim().toLocaleLowerCase("es-MX");
  const filtradas = todasLasOrdenes.filter((orden) => {
    const referencia = `${orden.nombre || ""} ${orden.mesa || ""} ${orden.mesero || ""}`
      .toLocaleLowerCase("es-MX");
    return referencia.includes(texto);
  });

  const pendientes = filtradas.filter((orden) => orden.estado === "pendiente");
  const enProceso = filtradas.filter((orden) => (
    orden.estado === "recibida_por_cocina" || orden.estado === "en_preparacion"
  ));

  mensajeSinOrdenes.classList.toggle("oculto", pendientes.length > 0);
  listaPorPreparar.textContent = "";
  pendientes.forEach((orden) => {
    const tarjeta = crearElemento("div", "tarjeta-orden");
    const informacion = crearElemento("div", "tarjeta-orden-info");
    informacion.append(
      crearElemento("span", "tarjeta-orden-nombre", orden.nombre || "Orden"),
      crearElemento("span", "tarjeta-orden-mesero", `Mesero: ${orden.mesero || "—"}`)
    );
    tarjeta.append(
      informacion,
      crearBotonOrden("Ver orden", "btn-primario", () => abrirDetalle(orden.id))
    );
    listaPorPreparar.append(tarjeta);
  });

  listaEnPreparacion.textContent = "";
  enProceso.forEach((orden) => {
    const tarjeta = crearElemento("div", "tarjeta-preparacion");
    const primerPlatillo = orden.platillos?.[0];
    const imagen = crearElemento("img");
    imagen.alt = primerPlatillo?.nombre || orden.nombre || "Orden";
    imagen.hidden = true;
    if (primerPlatillo?.imagen) {
      imagen.src = obtenerUrlImagen(primerPlatillo.imagen);
      imagen.hidden = false;
      imagen.onerror = () => {
        imagen.hidden = true;
      };
    }

    const informacion = crearElemento("div");
    const resumen = Array.isArray(orden.platillos)
      ? orden.platillos.map((platillo) => platillo.nombre).filter(Boolean).join(", ")
      : "";
    informacion.append(
      crearElemento("strong", "", orden.nombre || "Orden"),
      crearElemento("p", "tarjeta-orden-mesero", resumen || "Platillos en preparación")
    );

    const acciones = crearElemento("div", "prep-acciones");
    acciones.append(
      crearBotonOrden("Ver detalle", "btn-secundario", () => abrirDetalle(orden.id))
    );
    if (orden.estado === "recibida_por_cocina") {
      acciones.append(crearBotonOrden(
        "Iniciar preparación",
        "btn-primario",
        () => actualizarEstadoOrden(orden.id, "en_preparacion")
      ));
    } else {
      acciones.append(crearBotonOrden(
        "Marcar lista",
        "btn-primario",
        () => pedirConfirmacionEntrega(orden.id)
      ));
    }

    tarjeta.append(imagen, informacion, acciones);
    listaEnPreparacion.append(tarjeta);
  });
}

function abrirDetalle(id) {
  ordenSeleccionada = todasLasOrdenes.find((orden) => String(orden.id) === String(id));
  if (!ordenSeleccionada) return;

  detalleTitulo.textContent = ordenSeleccionada.nombre || "Orden";
  detalleNotaGeneral.textContent = ordenSeleccionada.personalizacion_general
    ? `Nota general: ${ordenSeleccionada.personalizacion_general}`
    : "";
  detalleNotaGeneral.classList.toggle("oculto", !ordenSeleccionada.personalizacion_general);
  listaPlatillosDetalle.textContent = "";
  (ordenSeleccionada.platillos || []).forEach((platillo) => {
    const tarjeta = crearElemento("div", "tarjeta-platillo");
    const imagen = crearElemento("img");
    imagen.alt = platillo.nombre || "Platillo";
    imagen.hidden = true;
    if (platillo.imagen) {
      imagen.src = obtenerUrlImagen(platillo.imagen);
      imagen.hidden = false;
      imagen.onerror = () => {
        imagen.hidden = true;
      };
    }

    const informacion = crearElemento("div", "platillo-info");
    informacion.append(
      crearElemento(
        "strong",
        "",
        `${platillo.nombre || "Platillo"}${platillo.cantidad ? ` x${platillo.cantidad}` : ""}`
      )
    );
    if (platillo.descripcion) {
      informacion.append(crearElemento("p", "", `Descripción: ${platillo.descripcion}`));
    }
    (platillo.personalizaciones || []).forEach((personalizacion) => {
      informacion.append(crearElemento("p", "", `Personalización: ${personalizacion}`));
    });
    tarjeta.append(imagen, informacion);
    listaPlatillosDetalle.append(tarjeta);
  });

  estadoDetalleOrden.textContent = "";
  btnAccionOrden.hidden = false;
  if (ordenSeleccionada.estado === "pendiente") {
    btnAccionOrden.textContent = "Recibir orden";
    btnAccionOrden.onclick = () => actualizarEstadoOrden(
      ordenSeleccionada.id,
      "recibida_por_cocina"
    );
  } else if (ordenSeleccionada.estado === "recibida_por_cocina") {
    btnAccionOrden.textContent = "Iniciar preparación";
    btnAccionOrden.onclick = () => actualizarEstadoOrden(
      ordenSeleccionada.id,
      "en_preparacion"
    );
  } else if (ordenSeleccionada.estado === "en_preparacion") {
    btnAccionOrden.textContent = "Marcar lista para entregar";
    btnAccionOrden.onclick = () => pedirConfirmacionEntrega(ordenSeleccionada.id);
  } else {
    btnAccionOrden.hidden = true;
  }

  vistaPrincipal.classList.add("oculto");
  vistaDetalle.classList.remove("oculto");
}

async function actualizarEstadoOrden(id, nuevoEstado) {
  const sesion = window.jirehCocinaSesion;
  if (!sesion) return false;
  const estadoError = !modalConfirmar.classList.contains("oculto")
    ? modalError
    : vistaDetalle.classList.contains("oculto")
      ? estadoOrdenes
      : estadoDetalleOrden;
  estadoError.textContent = "";
  estadoError.classList.add("oculto");
  btnAccionOrden.disabled = true;

  try {
    const { data, error } = await db.rpc("actualizar_estado_orden_cocina", {
      p_orden_id: id,
      p_correo: sesion.correo,
      p_clave: sesion.clave,
      p_estado: nuevoEstado
    });

    if (error || !data?.ok) {
      if (error) console.error("Error al actualizar el estado de cocina:", error);
      estadoError.textContent = data?.mensaje || "No se pudo actualizar la orden.";
      estadoError.classList.remove("oculto");
      return false;
    }

    vistaDetalle.classList.add("oculto");
    vistaPrincipal.classList.remove("oculto");
    await cargarOrdenes();
    return true;
  } catch (error) {
    console.error("Error inesperado al actualizar el estado de cocina:", error);
    estadoError.textContent = "No se pudo conectar con el servicio. Inténtalo de nuevo.";
    estadoError.classList.remove("oculto");
    return false;
  } finally {
    btnAccionOrden.disabled = false;
  }
}

function pedirConfirmacionEntrega(id) {
  idOrdenAEntregar = id;
  modalError.textContent = "";
  modalTexto.textContent = "¿Confirmas que esta orden está lista para entregar?";
  btnConfirmarSi.textContent = "Sí, marcar lista";
  modalConfirmar.classList.remove("oculto");
}

btnConfirmarNo.addEventListener("click", () => {
  idOrdenAEntregar = null;
  modalConfirmar.classList.add("oculto");
});

btnConfirmarSi.addEventListener("click", async () => {
  if (!idOrdenAEntregar) return;
  const id = idOrdenAEntregar;
  btnConfirmarSi.disabled = true;

  try {
    const resultado = await actualizarEstadoOrden(id, "lista_para_entregar");
    if (resultado) {
      modalConfirmar.classList.add("oculto");
      idOrdenAEntregar = null;
    }
  } finally {
    btnConfirmarSi.disabled = false;
  }
});

function iniciarActualizacionCocina() {
  detenerActualizacionCocina();
  timerActualizacionCocina = window.setInterval(cargarOrdenes, 5000);
}

function detenerActualizacionCocina() {
  if (timerActualizacionCocina !== null) {
    window.clearInterval(timerActualizacionCocina);
    timerActualizacionCocina = null;
  }
}

window.detenerActualizacionCocina = detenerActualizacionCocina;

inputBuscador.addEventListener("input", renderizarListas);
btnVolver.addEventListener("click", () => {
  vistaDetalle.classList.add("oculto");
  vistaPrincipal.classList.remove("oculto");
});
