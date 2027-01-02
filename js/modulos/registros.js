import { clienteSupabase } from "../configuracion/supabase.js";
import { DOM } from "../ui/elementos.js?v=3";

let eventoSeleccionado = null;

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

function formatearFechaEvento(fechaInicio, fechaFin) {
    const formatearDia = (fecha) => {
        if (!fecha) return null;
        const [anio, mes, dia] = fecha.split("-").map(Number);
        if (!anio || !mes || !dia) return fecha;
        return new Intl.DateTimeFormat("es-MX", {
            dateStyle: "medium"
        }).format(new Date(anio, mes - 1, dia));
    };

    const inicio = formatearDia(fechaInicio);
    const fin = formatearDia(fechaFin);
    if (inicio && fin && fechaInicio !== fechaFin) return `${inicio} – ${fin}`;
    return inicio || "Fecha no disponible";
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
        crearElemento("h3", "", registro.pagador),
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
                ? "Por verificar"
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

function agruparRegistrosPorEvento(registros) {
    const eventos = new Map();

    registros.forEach((registro) => {
        const nombre = registro.evento || "Evento sin nombre";
        const fechaInicio = registro.evento_fecha_inicio || null;
        const clave = String(
            registro.evento_id || `${nombre}:${fechaInicio || "sin-fecha"}`
        );
        if (!eventos.has(clave)) {
            eventos.set(clave, {
                id: clave,
                nombre,
                fechaInicio,
                fechaFin: registro.evento_fecha_fin || null,
                registros: []
            });
        }
        eventos.get(clave).registros.push(registro);
    });

    return Array.from(eventos.values())
        .map((evento) => ({
            ...evento,
            resumen: resumirEvento(evento.registros)
        }))
        .sort((a, b) => (
            String(b.fechaInicio || "").localeCompare(String(a.fechaInicio || ""))
            || a.nombre.localeCompare(b.nombre, "es-MX")
        ));
}

function obtenerPeriodoEvento(fecha) {
    const coincidencia = /^(\d{4})-(\d{2})-\d{2}$/.exec(fecha || "");
    if (!coincidencia) {
        return {
            anio: "sin-fecha",
            etiquetaAnio: "Sin fecha",
            mes: "00",
            etiquetaMes: "Sin mes"
        };
    }

    const [, anio, mes] = coincidencia;
    const nombreMes = new Intl.DateTimeFormat("es-MX", {
        month: "long"
    }).format(new Date(Number(anio), Number(mes) - 1, 1));

    return {
        anio,
        etiquetaAnio: anio,
        mes,
        etiquetaMes: `${nombreMes[0].toLocaleUpperCase("es-MX")}${nombreMes.slice(1)}`
    };
}

function crearResumenPeriodo(etiqueta, cantidad) {
    const resumen = document.createElement("summary");
    resumen.append(
        crearElemento("span", "titulo-grupo-periodo", etiqueta),
        crearElemento(
            "span",
            "contador-grupo-periodo",
            `${cantidad} ${cantidad === 1 ? "evento" : "eventos"}`
        )
    );
    return resumen;
}

function crearTarjetaEvento(evento) {
    const tarjeta = crearElemento("article", "tarjeta-evento-registros");
    const encabezado = crearElemento("div", "encabezado-evento-registros");
    const informacion = document.createElement("div");
    informacion.append(
        crearElemento("h2", "", evento.nombre),
        crearElemento(
            "p",
            "",
            `${formatearFechaEvento(evento.fechaInicio, evento.fechaFin)} · ${evento.registros.length} ${
                evento.registros.length === 1 ? "cuenta" : "cuentas"
            }`
        )
    );
    encabezado.append(
        informacion,
        crearElemento("strong", "total-vendido-evento", formatearMonto(evento.resumen.vendido))
    );

    const resumen = crearElemento("div", "resumen-evento-registros");
    [
        ["Total vendido", evento.resumen.vendido],
        ["Cobrado", evento.resumen.cobrado],
        ["Pendiente", evento.resumen.pendiente]
    ].forEach(([etiqueta, importe]) => {
        const tarjetaResumen = crearElemento("article", "tarjeta-resumen-evento");
        tarjetaResumen.append(
            crearElemento("span", "", etiqueta),
            crearElemento("strong", "", formatearMonto(importe))
        );
        resumen.appendChild(tarjetaResumen);
    });

    const botonVer = crearElemento("button", "boton boton-secundario", "Ver");
    botonVer.type = "button";
    botonVer.addEventListener("click", () => abrirDetalleEvento(evento));
    tarjeta.append(encabezado, resumen, botonVer);
    return tarjeta;
}

function renderizarListaEventos(eventos) {
    DOM.registros.listaEventos.textContent = "";

    const anios = new Map();
    eventos.forEach((evento) => {
        const periodo = obtenerPeriodoEvento(evento.fechaInicio);
        if (!anios.has(periodo.anio)) {
            anios.set(periodo.anio, {
                etiqueta: periodo.etiquetaAnio,
                meses: new Map()
            });
        }
        const grupoAnio = anios.get(periodo.anio);
        if (!grupoAnio.meses.has(periodo.mes)) {
            grupoAnio.meses.set(periodo.mes, {
                etiqueta: periodo.etiquetaMes,
                eventos: []
            });
        }
        grupoAnio.meses.get(periodo.mes).eventos.push(evento);
    });

    const listaAnios = Array.from(anios.entries()).sort(([anioA], [anioB]) => (
        anioA === "sin-fecha" ? 1
            : anioB === "sin-fecha" ? -1
                : Number(anioB) - Number(anioA)
    ));

    listaAnios.forEach(([anio, grupoAnio], indiceAnio) => {
        const grupo = crearElemento("details", "grupo-registros-anio");
        grupo.open = indiceAnio === 0;
        const cantidadAnual = Array.from(grupoAnio.meses.values())
            .reduce((total, grupoMes) => total + grupoMes.eventos.length, 0);
        grupo.appendChild(crearResumenPeriodo(grupoAnio.etiqueta, cantidadAnual));

        const listaMeses = Array.from(grupoAnio.meses.entries()).sort(
            ([mesA], [mesB]) => Number(mesB) - Number(mesA)
        );
        listaMeses.forEach(([, grupoMes], indiceMes) => {
            const detalleMes = crearElemento("details", "grupo-registros-mes");
            detalleMes.open = indiceAnio === 0 && indiceMes === 0;
            detalleMes.appendChild(
                crearResumenPeriodo(grupoMes.etiqueta, grupoMes.eventos.length)
            );
            const lista = crearElemento("div", "lista-eventos-registros");
            grupoMes.eventos.forEach((evento) => {
                lista.appendChild(crearTarjetaEvento(evento));
            });
            detalleMes.appendChild(lista);
            grupo.appendChild(detalleMes);
        });

        DOM.registros.listaEventos.appendChild(grupo);
    });
}

function renderizarDetalleEvento(evento) {
    DOM.registros.tituloEvento.textContent = evento.nombre;
    DOM.registros.fechaEvento.textContent = formatearFechaEvento(
        evento.fechaInicio,
        evento.fechaFin
    );
    DOM.registros.resumenEvento.textContent = "";
    [
        ["Total vendido", evento.resumen.vendido],
        ["Total cobrado", evento.resumen.cobrado],
        ["Pendiente de cobro", evento.resumen.pendiente],
        ["Por verificar", evento.resumen.porVerificar]
    ].forEach(([etiqueta, importe]) => {
        const tarjeta = crearElemento("article", "tarjeta-resumen-registros");
        tarjeta.append(
            crearElemento("span", "", etiqueta),
            crearElemento("strong", "", formatearMonto(importe))
        );
        DOM.registros.resumenEvento.appendChild(tarjeta);
    });

    DOM.registros.lista.textContent = "";
    evento.registros.forEach((registro) => {
        DOM.registros.lista.appendChild(crearTarjetaRegistro(registro));
    });
}

function abrirDetalleEvento(evento) {
    eventoSeleccionado = evento;
    renderizarDetalleEvento(evento);
    DOM.registros.encabezadoLista.hidden = true;
    DOM.registros.botonActualizar.hidden = true;
    DOM.registros.listaEventos.hidden = true;
    DOM.registros.estado.hidden = true;
    DOM.registros.detalleEvento.hidden = false;
}

function mostrarListaEventos() {
    eventoSeleccionado = null;
    DOM.registros.encabezadoLista.hidden = false;
    DOM.registros.botonActualizar.hidden = false;
    DOM.registros.listaEventos.hidden = false;
    DOM.registros.estado.hidden = false;
    DOM.registros.detalleEvento.hidden = true;
}

async function cargarRegistros() {
    DOM.registros.botonActualizar.disabled = true;
    DOM.registros.estado.hidden = false;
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

        const eventos = agruparRegistrosPorEvento(data.registros);
        renderizarListaEventos(eventos);
        DOM.registros.estado.textContent = eventos.length
            ? ""
            : "Todavía no hay ventas registradas.";

        if (eventoSeleccionado) {
            const eventoActualizado = eventos.find(
                (evento) => evento.id === eventoSeleccionado.id
            );
            if (eventoActualizado) {
                abrirDetalleEvento(eventoActualizado);
            } else {
                mostrarListaEventos();
            }
        }
    } catch (error) {
        console.error("Error inesperado al cargar registros de cobros:", error);
        DOM.registros.estado.textContent = "No se pudieron cargar los registros. Inténtalo de nuevo.";
    } finally {
        DOM.registros.botonActualizar.disabled = false;
    }
}

export function inicializarRegistros() {
    DOM.registros.botonActualizar.addEventListener("click", cargarRegistros);
    DOM.registros.botonVolverEventos.addEventListener("click", mostrarListaEventos);
    DOM.registros.botonImprimir.addEventListener("click", () => window.print());
    window.addEventListener("hashchange", () => {
        if (window.location.hash === "#registros") cargarRegistros();
    });
    if (window.location.hash === "#registros") cargarRegistros();
}
