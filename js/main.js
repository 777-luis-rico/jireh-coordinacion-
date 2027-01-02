import { DOM } from "./ui/elementos.js?v=3";
import { mostrarEstado } from "./ui/utilidades.js";
import { inicializarNavegacion } from "./modulos/navegacion.js?v=3";
import { inicializarAutenticacion } from "./modulos/autenticacion.js";
import { cargarPerfilCoordinador, inicializarPerfil } from "./modulos/perfil.js";
import { inicializarProductos } from "./modulos/productos.js";
import { cargarMenus, inicializarMenus } from "./modulos/menus.js";
import { cargarEquipos, inicializarEquipos } from "./modulos/equipos.js";
import { inicializarRegistros } from "./modulos/registros.js?v=4";
import {
    cargarEventos,
    cargarOpcionesAsignacion,
    inicializarEventos
} from "./modulos/eventos.js?v=2";

async function cargarDatosIniciales() {
    try {
        await cargarOpcionesAsignacion();
        await cargarEventos();
    } catch (error) {
        console.error("Error inesperado al preparar los datos del panel:", error);
        const mensaje = "No se pudieron cargar los datos. Recarga la página e inténtalo de nuevo.";
        mostrarEstado(DOM.eventos.estadoActivos, mensaje, true);
        mostrarEstado(DOM.eventos.estadoProximos, mensaje, true);
    }
}

async function prepararPanel(usuario) {
    if (!DOM.general.aplicacion) {
        throw new Error("No se encontró el contenedor principal del panel.");
    }

    inicializarNavegacion();
    inicializarPerfil({ alActualizarNombre: cargarEventos });
    inicializarProductos({
        alActualizarMenus: cargarMenus,
        alActualizarEventos: cargarEventos
    });
    inicializarMenus({ alActualizarEventos: cargarEventos });
    inicializarEquipos({
        alActualizarOpciones: cargarOpcionesAsignacion,
        alActualizarEventos: cargarEventos
    });
    inicializarEventos();
    inicializarRegistros();

    await cargarPerfilCoordinador(usuario);
    cargarDatosIniciales();
}

inicializarAutenticacion({ alAutenticar: prepararPanel });
