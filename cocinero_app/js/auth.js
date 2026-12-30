const vistaLogin = document.getElementById("vista-login");
const vistaPrincipal = document.getElementById("vista-principal");
const formLogin = document.getElementById("form-login");
const loginError = document.getElementById("login-error");
const usuarioCocina = document.getElementById("usuario-cocina");
const btnSalir = document.getElementById("btn-salir");

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";

  const correo = document.getElementById("login-email").value.trim().toLowerCase();
  const clave = document.getElementById("login-clave").value.trim();

  // 1. Buscar trabajador por correo y activo
  const { data: trabajador, error: errTrab } = await db
    .from("trabajadores")
    .select("id, nombre_completo, correo, activo")
    .eq("correo", correo)
    .eq("activo", true)
    .single();

  if (errTrab || !trabajador) {
    loginError.textContent = "Correo no encontrado o trabajador inactivo.";
    return;
  }

  // 2. Validar que tenga el rol "cocinero" en trabajadores_roles
  const { data: roles, error: errRol } = await db
    .from("trabajadores_roles")
    .select("rol")
    .eq("trabajador_id", trabajador.id);

  if (errRol || !roles || roles.length === 0) {
    loginError.textContent = "Este usuario no tiene roles asignados.";
    return;
  }

  const esCocinero = roles.some(
    (r) => (r.rol || "").toLowerCase() === "cocinero"
  );

  if (!esCocinero) {
    loginError.textContent = "Solo el personal con rol de cocinero puede entrar.";
    return;
  }

  // 3. Validar la clave del equipo en la tabla equipos
  const { data: equipoValido, error: errEq } = await db
    .from("equipos")
    .select("id, nombre")
    .eq("clave", clave)
    .eq("activo", true)
    .maybeSingle();

  if (errEq || !equipoValido) {
    loginError.textContent = "Clave del equipo incorrecta.";
    return;
  }

  // 4. Guardar sesión y entrar a la app
  const sesion = {
    id: trabajador.id,
    nombre: trabajador.nombre_completo,
    correo: trabajador.correo,
    equipo_id: equipoValido.id,
    equipo_nombre: equipoValido.nombre,
  };

  localStorage.setItem("jireh_dinner_user", JSON.stringify(sesion));
  mostrarApp(sesion);
});

btnSalir.addEventListener("click", () => {
  localStorage.removeItem("jireh_dinner_user");
  vistaPrincipal.classList.add("oculto");
  vistaLogin.classList.remove("oculto");
});

function mostrarApp(user) {
  const nombreEquipo = user.equipo_nombre ? ` · ${user.equipo_nombre}` : "";
  usuarioCocina.textContent = `${user.nombre || "Cocinero"}${nombreEquipo}`;
  vistaLogin.classList.add("oculto");
  vistaPrincipal.classList.remove("oculto");
  cargarOrdenes();
}

// Al cargar la página revisa si ya había sesión guardada
const guardado = localStorage.getItem("jireh_dinner_user");
if (guardado) {
  mostrarApp(JSON.parse(guardado));
}