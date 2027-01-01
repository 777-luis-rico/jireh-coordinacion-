const vistaLogin = document.getElementById("vista-login");
const vistaPrincipal = document.getElementById("vista-principal");
const formLogin = document.getElementById("form-login");
const loginError = document.getElementById("login-error");
const usuarioCocina = document.getElementById("usuario-cocina");
const btnSalir = document.getElementById("btn-salir");

window.jirehCocinaSesion = null;

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";

  const correo = document.getElementById("login-email").value.trim().toLowerCase();
  const clave = document.getElementById("login-clave").value.trim().toUpperCase();
  const btnEntrar = formLogin.querySelector("button[type='submit']");
  btnEntrar.disabled = true;

  try {
    const { data, error } = await db.rpc("iniciar_sesion_cocina", {
      p_correo: correo,
      p_clave: clave,
    });

    if (error) {
      console.error("Error validando el acceso de cocina:", error);
      loginError.textContent = "No se pudo validar el acceso. Revisa tu conexión e inténtalo de nuevo.";
      return;
    }

    if (!data?.ok) {
      loginError.textContent = data?.mensaje || "Correo o clave incorrectos.";
      return;
    }

    if (
      data.trabajador?.rol !== "cocina"
      || !data.evento?.id
      || !data.equipo?.id
      || !Array.isArray(data.jornadas)
    ) {
      console.error("La respuesta de inicio de sesión de cocina no es válida:", data);
      loginError.textContent = "No se pudo confirmar la asignación de cocina.";
      return;
    }

    const sesion = {
      id: data.trabajador.id,
      nombre: data.trabajador.nombre_completo,
      correo,
      equipo_id: data.equipo.id,
      equipo_nombre: data.equipo.nombre,
      evento_id: data.evento.id,
      evento_nombre: data.evento.nombre,
    };
    window.jirehCocinaSesion = { correo, clave, usuario: sesion };
    mostrarApp(sesion);
  } catch (error) {
    console.error("Error inesperado al validar el acceso de cocina:", error);
    loginError.textContent = "No se pudo conectar con el servicio. Inténtalo de nuevo.";
  } finally {
    btnEntrar.disabled = false;
  }
});

btnSalir.addEventListener("click", () => {
  window.jirehCocinaSesion = null;
  window.detenerActualizacionCocina?.();
  document.getElementById("modal-confirmar").classList.add("oculto");
  vistaPrincipal.classList.add("oculto");
  vistaLogin.classList.remove("oculto");
});

function mostrarApp(user) {
  const nombreEquipo = user.equipo_nombre ? ` · ${user.equipo_nombre}` : "";
  usuarioCocina.textContent = `${user.nombre || "Cocinero"}${nombreEquipo}`;
  vistaLogin.classList.add("oculto");
  vistaPrincipal.classList.remove("oculto");
  cargarOrdenes();
  iniciarActualizacionCocina();
}