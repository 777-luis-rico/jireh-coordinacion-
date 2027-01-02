import { clienteSupabase } from "../configuracion/supabase.js";
import { DOM } from "../ui/elementos.js";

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

function renderizarRegistros(registros) {
    DOM.registros.lista.textContent = "";

    registros.forEach((registro) => {
        const tarjeta = crearElemento("article", "tarjeta-registro");
        const cabecera = crearElemento("div", "cabecera-registro");
        const titulo = document.createElement("div");
        titulo.append(
            crearElemento("h2", "", registro.pagador),
            crearElemento(
                "p",
                "",
                `${registro.evento} · ${registro.tipo_orden === "conjunta" ? "Orden conjunta" : "Orden individual"}`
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
        DOM.registros.lista.appendChild(tarjeta);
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
