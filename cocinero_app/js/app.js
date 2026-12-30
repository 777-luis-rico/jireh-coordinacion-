let todasLasOrdenes = [];
let ordenSeleccionada = null;
let idOrdenAEntregar = null;

// Referencias del DOM
const inputBuscador = document.getElementById("input-buscador");
const mensajeSinOrdenes = document.getElementById("mensaje-sin-ordenes");
const listaPorPreparar = document.getElementById("lista-por-preparar");
const listaEnPreparacion = document.getElementById("lista-en-preparacion");

const vistaDetalle = document.getElementById("vista-detalle");
const detalleTitulo = document.getElementById("detalle-titulo");
const detalleNotaGeneral = document.getElementById("detalle-personalizacion-general");
const listaPlatillosDetalle = document.getElementById("lista-platillos-detalle");
const btnVolver = document.getElementById("btn-volver");

const modalConfirmar = document.getElementById("modal-confirmar");
const btnConfirmarNo = document.getElementById("btn-confirmar-no");
const btnConfirmarSi = document.getElementById("btn-confirmar-si");

// 1. Cargar órdenes desde Supabase
async function cargarOrdenes() {
  const { data, error } = await db
    .from("ordenes")
    .select("*")
    .in("estado", ["pendiente", "en_preparacion"])
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error cargando órdenes:", error);
    return;
  }

  todasLasOrdenes = data || [];
  renderizarListas();
}

// 2. Renderizar las dos listas (a preparar y en preparación)
function renderizarListas() {
  const texto = inputBuscador.value.trim().toLowerCase();

  const filtradas = todasLasOrdenes.filter((o) => {
    const referencia = `${o.nombre || ""} ${o.mesa || ""} ${o.mesero || ""}`.toLowerCase();
    return referencia.includes(texto);
  });

  const pendientes = filtradas.filter((o) => o.estado === "pendiente");
  const enPrep = filtradas.filter((o) => o.estado === "en_preparacion");

  // Mensaje si aún no hay órdenes
  mensajeSinOrdenes.classList.toggle("oculto", pendientes.length > 0);

  // Lista: Órdenes a preparar
  listaPorPreparar.innerHTML = pendientes.map((o) => `
    <div class="tarjeta-orden">
      <div class="tarjeta-orden-info">
        <span class="tarjeta-orden-nombre">${o.nombre || o.mesa || "Orden"}</span>
        <span class="tarjeta-orden-mesero">Mesero: ${o.mesero || "—"}</span>
      </div>
      <button class="btn-primario" onclick="abrirDetalle('${o.id}')">Ver órdenes</button>
    </div>
  `).join("");

  // Lista: Órdenes en preparación
  listaEnPreparacion.innerHTML = enPrep.map((o) => {
    const resumen = (o.platillos || []).map((p) => p.nombre).join(", ");
    const foto = o.platillos?.[0]?.imagen || "";
    return `
      <div class="tarjeta-preparacion">
        <img src="${foto}" alt="${o.nombre || "Orden"}" />
        <div>
          <strong>${o.nombre || o.mesa || "Orden"}</strong>
          <p class="tarjeta-orden-mesero">${resumen || "Platillos en preparación"}</p>
        </div>
        <div class="prep-acciones">
          <button class="btn-primario" onclick="pedirConfirmacionEntrega('${o.id}')">Entregar</button>
        </div>
      </div>
    `;
  }).join("");
}

// 3. Abrir detalle de la orden
function abrirDetalle(id) {
  ordenSeleccionada = todasLasOrdenes.find((o) => String(o.id) === String(id));
  if (!ordenSeleccionada) return;

  detalleTitulo.textContent = ordenSeleccionada.nombre || ordenSeleccionada.mesa || "Orden";

  // Personalización general
  if (ordenSeleccionada.personalizacion_general) {
    detalleNotaGeneral.textContent = `Nota general: ${ordenSeleccionada.personalizacion_general}`;
    detalleNotaGeneral.classList.remove("oculto");
  } else {
    detalleNotaGeneral.classList.add("oculto");
  }

  // Platillos con indicador de descripción (Sí / No)
  listaPlatillosDetalle.innerHTML = (ordenSeleccionada.platillos || []).map((p) => {
    const tieneDesc = Boolean(p.descripcion && p.descripcion.trim() !== "");
    return `
      <div class="tarjeta-platillo">
        <img src="${p.imagen || ""}" alt="${p.nombre || "Platillo"}" />
        <div class="platillo-info">
          <strong>${p.nombre} ${p.cantidad ? `x${p.cantidad}` : ""}</strong>
          <p>Descripción: <strong>${tieneDesc ? "Sí" : "No"}</strong></p>
          ${tieneDesc ? `<p>${p.descripcion}</p>` : ""}
          <div class="platillo-botones">
            <button class="btn-secundario" onclick="verPlatillo('${(p.descripcion || "Sin descripción").replace(/'/g, "")}')">Ver</button>
            <button class="btn-primario" onclick="moverAEnPreparacion('${ordenSeleccionada.id}')">Preparar</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  vistaPrincipal.classList.add("oculto");
  vistaDetalle.classList.remove("oculto");
}

function verPlatillo(texto) {
  alert(texto);
}

// 4. Cambiar estado a "en_preparacion"
async function moverAEnPreparacion(id) {
  const { error } = await db
    .from("ordenes")
    .update({ estado: "en_preparacion" })
    .eq("id", id);

  if (error) {
    alert("No se pudo actualizar la orden.");
    return;
  }

  vistaDetalle.classList.add("oculto");
  vistaPrincipal.classList.remove("oculto");
  cargarOrdenes();
}

// 5. Confirmar entrega (Sí / No)
function pedirConfirmacionEntrega(id) {
  idOrdenAEntregar = id;
  modalConfirmar.classList.remove("oculto");
}

btnConfirmarNo.addEventListener("click", () => {
  idOrdenAEntregar = null;
  modalConfirmar.classList.add("oculto");
});

btnConfirmarSi.addEventListener("click", async () => {
  if (!idOrdenAEntregar) return;

  const { error } = await db
    .from("ordenes")
    .update({ estado: "entregada" })
    .eq("id", idOrdenAEntregar);

  modalConfirmar.classList.add("oculto");
  idOrdenAEntregar = null;

  if (!error) cargarOrdenes();
});

// Eventos
inputBuscador.addEventListener("input", renderizarListas);
btnVolver.addEventListener("click", () => {
  vistaDetalle.classList.add("oculto");
  vistaPrincipal.classList.remove("oculto");
});