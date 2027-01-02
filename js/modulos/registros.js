import { clienteSupabase } from "../configuracion/supabase.js";
import { DOM } from "../ui/elementos.js?v=2";

function formatearMonto(importe) {
    return `$${Number(importe || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatearFecha(fecha) {
    return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(fecha));
}

function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

function crearTarjetaRegistro(registro) {
    const tarjeta = crearElemento("article", "tarjeta-registro");
    const cabecera = crearElemento("div", "cabecera-registro");
    const titulo = document.createElement("div");
    titulo.append(
        crearElemento("h2", "", registro.pagador),
        crearElemento(
            "p",
            "",
            `${registro.tipo_orden === "conjunta" ? "Orden conjunta" : "Orden individual"}${registro.cuentas_separadas ? " · Cuenta separada" : ""}`
        )
    );
    const estado = crearElemento(
        "span",
        `estado-registro ${registro.estado}`,
        registro.estado === "pagada"
            ? "Pagada"
            : registro.estado === "por_verificar"
                ? "Sin registro previo"
                : "Pendiente"
    );
    cabecera.append(titulo, estado);

    const detalles = crearElemento(
        "p",
        "detalle-registro",
        `Ubicación: ${registro.ubicacion_entrega} · Atendió: ${registro.mesero}`
    );
    const lista = crearElemento("ul", "articulos-registro");
    (registro.items || []).forEach((item) => {
        const li = document.createElement("li");
        const personalizaciones = item.personalizaciones?.length
            ? ` · ${item.personalizaciones.join(", ")}`
            : "";
        li.textContent = `${item.cantidad} × ${item.nombre}${personalizaciones} · ${formatearMonto(
            Number(item.precio_unitario) * Number(item.cantidad)
        )}`;
        lista.appendChild(li);
    });

    const pie = crearElemento("div", "pie-registro");
    const fechas = document.createElement("div");
    fechas.appendChild(crearElemento("span", "", `Venta: ${formatearFecha(registro.creado_en)}`));
    fechas.appendChild(crearElemento(
        "span",
        "",
        registro.estado === "pagada"
            ? `Cobro: ${formatearFecha(registro.cobrado_en)} · ${registro.metodo_pago}`
            : registro.estado === "por_verificar"
                ? "Sin registro de cobro previo"
                : "Cobro pendiente"
    ));
    pie.append(
        fechas,
        crearElemento("strong", "total-registro", formatearMonto(registro.total))
    );
    tarjeta.append(cabecera, detalles, lista, pie);
    return tarjeta;
}

function resumirEvento(registros) {
    const resumen = {
        vendido: 0,
        cobrado: 0,
        pendiente: 0,
        porVerificar: 0
    };

    registros.forEach((registro) => {
        const total = Number(registro.total) || 0;
        resumen.vendido += total;
        if (registro.estado === "pagada") resumen.cobrado += total;
        if (registro.estado === "pendiente") resumen.pendiente += total;
        if (registro.estado === "por_verificar") resumen.porVerificar += total;
    });

    return resumen;
}

function renderizarRegistros(registros) {
    DOM.registros.lista.textContent = "";
    const eventos = new Map();

    registros.forEach((registro) => {
        const nombreEvento = registro.evento || "Evento sin nombre";
        const claveEvento = String(registro.evento_id || nombreEvento);
        if (!eventos.has(claveEvento)) {
            eventos.set(claveEvento, {
                nombre: nombreEvento,
                registros: []
            });
        }
        eventos.get(claveEvento).registros.push(registro);
    });

    eventos.forEach((evento) => {
        const grupo = crearElemento("section", "grupo-registros-evento");
        const cabecera = crearElemento("header", "cabecera-evento-registros");
        const titulo = document.createElement("div");
        const cantidadCuentas = evento.registros.length;
        titulo.append(
            crearElemento("h2", "", evento.nombre),
            crearElemento(
                "p",
                "",
                `${cantidadCuentas} ${cantidadCuentas === 1 ? "cuenta registrada" : "cuentas registradas"}`
            )
        );
        cabecera.append(titulo);

        const totales = resumirEvento(evento.registros);
        const resumen = crearElemento("div", "resumen-evento-registros");
        [
            ["Vendido", totales.vendido],
            ["Cobrado", totales.cobrado],
            ["Pendiente", totales.pendiente],
            ["Por verificar", totales.porVerificar]
        ].forEach(([etiqueta, importe]) => {
            const tarjeta = crearElemento("article", "tarjeta-resumen-evento");
            tarjeta.append(
                crearElemento("span", "", etiqueta),
                crearElemento("strong", "", formatearMonto(importe))
            );
            resumen.appendChild(tarjeta);
        });

        const lista = crearElemento("div", "lista-registros-evento");
        evento.registros.forEach((registro) => {
            lista.appendChild(crearTarjetaRegistro(registro));
        });
        grupo.append(cabecera, resumen, lista);
        DOM.registros.lista.appendChild(grupo);
    });
}

async function cargarRegistros() {
    DOM.registros.botonActualizar.disabled = true;
    DOM.registros.estado.textContent = "Cargando registros...";

    try {
        const { data, error } = await clienteSupabase.rpc(
            "listar_registros_cobros_coordinador"
        );
        if (error) {
            console.error("Error al cargar registros de cobros:", error);
            DOM.registros.estado.textContent = "No se pudieron cargar los registros.";
            return;
        }
        if (!data?.ok || !Array.isArray(data.registros)) {
            DOM.registros.estado.textContent = data?.mensaje
                || "La respuesta de registros no es válida.";
            return;
        }

        DOM.registros.totalVendido.textContent = formatearMonto(data.total_vendido);
        DOM.registros.totalCobrado.textContent = formatearMonto(data.total_cobrado);
        DOM.registros.totalPendiente.textContent = formatearMonto(data.total_pendiente);
        DOM.registros.totalVerificar.textContent = formatearMonto(data.total_por_verificar);
        renderizarRegistros(data.registros);
        DOM.registros.estado.textContent = data.registros.length
            ? ""
            : "Todavía no hay ventas registradas.";
    } catch (error) {
        console.error("Error inesperado al cargar registros de cobros:", error);
        DOM.registros.estado.textContent = "No se pudieron cargar los registros. Inténtalo de nuevo.";
    } finally {
        DOM.registros.botonActualizar.disabled = false;
    }
}

export function inicializarRegistros() {
    DOM.registros.botonActualizar.addEventListener("click", cargarRegistros);
    window.addEventListener("hashchange", () => {
        if (window.location.hash === "#registros") cargarRegistros();
    });
    if (window.location.hash === "#registros") cargarRegistros();
}
