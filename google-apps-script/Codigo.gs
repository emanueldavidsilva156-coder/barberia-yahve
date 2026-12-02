/**
 * ============================================================
 *  YAHVÉ BARBERÍA - Backend de turnos (Google Apps Script)
 * ============================================================
 *  Va junto con Logica.gs (las dos pestañas en el mismo proyecto).
 *
 *  Hojas que crea solo en la planilla:
 *   - Turnos:   un turno por fila
 *   - Config:   servicios, barberos, horarios, rotación, feriados...
 *   - Usuarios: dueño y barberos (contraseñas guardadas con hash, nunca en texto)
 *   - Registro: quién cambió qué y cuándo
 *
 *  👉 Pasos de instalación en INSTRUCCIONES.md
 */

// ====== 1) PRIMER USUARIO DUEÑO ======
// Cambiá la clave, ejecutá "crearPrimerUsuario" UNA vez desde el editor
// y después borrá la clave de acá (dejá las comillas vacías).
const PRIMER_DUENIO = { usuario: "ema", nombre: "Emanuel", clave: "" };

const HOJA_TURNOS = "Turnos";
const HOJA_CONFIG = "Config";
const HOJA_USUARIOS = "Usuarios";
const HOJA_REGISTRO = "Registro";

// Las primeras 11 columnas son las de la versión anterior (compatibilidad).
const ENC_TURNOS = [
  "creado", "servicio", "servicioNombre", "fecha", "hora",
  "telefono", "email", "precio", "recordatorioEnviado", "nombre", "cancelado",
  "id", "estado", "barbero", "barberoNombre", "duracion", "apellido", "notas", "origen", "modificado"
];
const ENC_USUARIOS = ["usuario", "nombre", "rol", "barbero", "sal", "hash", "activo", "version"];
const ENC_REGISTRO = ["fecha", "usuario", "accion", "detalle"];
const ESTADOS = ["reservado", "llego", "terminado", "novino", "cancelado"];
const DURACION_SESION_SEG = 6 * 60 * 60; // 6 horas (máximo de la caché de Google)

/* ============================================================
 *  ENTRADAS WEB
 * ============================================================ */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const accion = p.accion || (p.fecha ? "disponibilidad" : "config");
    const config = leerConfig();

    if (accion === "config") {
      return json({ ok: true, config: configPublica(config), hoy: ahora().fecha });
    }

    if (accion === "dias") {
      const turnos = leerTurnos();
      const ya = ahora();
      const dias = [];
      for (let i = 0; i <= (Number(config.diasAdelante) || 21); i++) {
        const f = sumarDias(ya.fecha, i);
        const libres = disponibilidad(config, turnos, f, p.servicio, p.barbero || "cualquiera", ya.fecha, ya.min).length;
        dias.push({ fecha: f, libres: libres });
      }
      return json({ ok: true, dias: dias });
    }

    if (accion === "disponibilidad") {
      if (!esFecha(p.fecha)) return json({ ok: false, error: "fecha inválida" });
      const ya = ahora();
      const slots = disponibilidad(config, leerTurnos(), p.fecha, p.servicio || (config.servicios[0] || {}).id,
        p.barbero || "cualquiera", ya.fecha, ya.min);
      return json({ ok: true, fecha: p.fecha, slots: slots });
    }

    return json({ ok: false, error: "acción desconocida" });
  } catch (error) {
    return json({ ok: false, error: String(error) });
  }
}

function doPost(e) {
  let datos;
  try {
    datos = JSON.parse(e.postData.contents);
  } catch (_e) {
    return json({ ok: false, error: "JSON inválido" });
  }

  const accion = datos.accion || "reservar";
  const publicas = { reservar: reservar, login: login };
  const privadas = {
    "yo": function (d, u) { return { ok: true, usuario: u }; },
    "turnos": listarTurnos,
    "turno-guardar": guardarTurno,
    "turno-estado": cambiarEstado,
    "config-get": function (d, u) { soloDuenio(u); return { ok: true, config: leerConfig() }; },
    "config-guardar": guardarConfigAccion,
    "usuarios": listarUsuarios,
    "usuario-guardar": guardarUsuario,
    "usuario-eliminar": eliminarUsuario,
    "usuario-cerrar-sesiones": cerrarSesionesUsuario,
    "clave-cambiar": cambiarClave
  };

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    if (publicas[accion]) return json(publicas[accion](datos));
    if (privadas[accion]) {
      const usuario = sesion(datos.token);
      if (!usuario) return json({ ok: false, motivo: "sesion" });
      return json(privadas[accion](datos, usuario));
    }
    return json({ ok: false, error: "acción desconocida" });
  } catch (error) {
    if (error && error.motivo) return json({ ok: false, motivo: error.motivo, error: error.mensaje || "" });
    return json({ ok: false, error: String(error) });
  } finally {
    try { lock.releaseLock(); } catch (_e) {}
  }
}

/* ============================================================
 *  RESERVA PÚBLICA (cliente, sin cuenta)
 * ============================================================ */

function reservar(d) {
  const config = leerConfig();
  const servicio = servicioPorId(config, d.servicio);
  if (!servicio || !servicio.activo) return { ok: false, motivo: "datos", error: "Servicio inválido" };
  if (!esFecha(d.fecha) || !/^\d{2}:\d{2}$/.test(String(d.hora))) return { ok: false, motivo: "datos", error: "Fecha u hora inválida" };

  const nombre = limpiarTexto(d.nombre, 40);
  const apellido = limpiarTexto(d.apellido, 40);
  const telefono = normalizarTelefono(d.telefono);
  if (nombre.length < 2 || apellido.length < 2) return { ok: false, motivo: "datos", error: "Falta nombre o apellido" };
  if (!telefono) return { ok: false, motivo: "datos", error: "Teléfono inválido" };
  if (d.aceptaTolerancia !== true) return { ok: false, motivo: "datos", error: "Falta aceptar la tolerancia" };

  const ya = ahora();
  if (d.fecha > sumarDias(ya.fecha, Number(config.diasAdelante) || 21)) return { ok: false, motivo: "datos", error: "Fecha fuera de rango" };

  const turnos = leerTurnos();
  const slot = disponibilidad(config, turnos, d.fecha, servicio.id, d.barbero || "cualquiera", ya.fecha, ya.min)
    .filter(function (s) { return s.hora === d.hora; })[0];
  if (!slot) return { ok: false, motivo: "ocupado" };

  const barberoId = (d.barbero && d.barbero !== "cualquiera") ? d.barbero : elegirBarbero(slot.barberos, turnos, d.fecha);
  const barbero = barberoPorId(config, barberoId);

  const turno = {
    id: Utilities.getUuid().slice(0, 8),
    creado: new Date().toISOString(),
    servicio: servicio.id, servicioNombre: servicio.nombre,
    fecha: d.fecha, hora: d.hora, duracion: Number(servicio.duracion) || 45,
    barbero: barbero.id, barberoNombre: barbero.nombre,
    nombre: nombre, apellido: apellido, telefono: telefono,
    email: limpiarTexto(d.email, 80),
    precio: Number(servicio.precio) || 0,
    estado: "reservado", origen: "web", recordatorioEnviado: "NO", notas: "", modificado: ""
  };
  agregarTurno(turno);
  registrar("cliente", "reserva", { id: turno.id, fecha: turno.fecha, hora: turno.hora, barbero: turno.barbero });

  return {
    ok: true,
    turno: {
      id: turno.id, fecha: turno.fecha, hora: turno.hora,
      servicioNombre: turno.servicioNombre, precio: turno.precio,
      barbero: { id: barbero.id, nombre: barbero.nombre, foto: barbero.foto || "" },
      toleranciaMin: config.toleranciaMin
    }
  };
}

/* ============================================================
 *  USUARIOS Y SESIONES
 * ============================================================ */

function crearPrimerUsuario() {
  if (!PRIMER_DUENIO.clave || PRIMER_DUENIO.clave.length < 6) {
    throw new Error("Poné una clave de al menos 6 caracteres en PRIMER_DUENIO antes de ejecutar.");
  }
  const hoja = obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS);
  const existe = leerFilas(hoja).some(function (u) { return u.usuario === PRIMER_DUENIO.usuario; });
  if (existe) throw new Error("Ese usuario ya existe. Si olvidaste la clave, borrá su fila y volvé a ejecutar.");
  const sal = Utilities.getUuid();
  agregarFila(hoja, {
    usuario: PRIMER_DUENIO.usuario, nombre: PRIMER_DUENIO.nombre, rol: "dueno", barbero: "",
    sal: sal, hash: hashClave(sal, PRIMER_DUENIO.clave), activo: "SI", version: 1
  });
  Logger.log("Usuario dueño creado: " + PRIMER_DUENIO.usuario + ". Ahora borrá la clave del código.");
}

function login(d) {
  const usuario = String(d.usuario || "").trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const claveIntentos = "intentos_" + usuario;
  const intentos = Number(cache.get(claveIntentos) || 0);
  if (intentos >= 5) return { ok: false, motivo: "bloqueado", error: "Demasiados intentos. Probá en 10 minutos." };

  const fila = leerFilas(obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS)).filter(function (u) {
    return String(u.usuario).toLowerCase() === usuario;
  })[0];

  const valido = fila && esSi(fila.activo) && hashClave(fila.sal, String(d.clave || "")) === fila.hash &&
    usuarioHabilitado(fila, leerConfig());
  if (!valido) {
    cache.put(claveIntentos, String(intentos + 1), 600);
    return { ok: false, motivo: "credenciales", error: "Usuario o contraseña incorrectos" };
  }
  cache.remove(claveIntentos);

  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put("t_" + token, JSON.stringify({ usuario: fila.usuario, version: Number(fila.version) || 1 }), DURACION_SESION_SEG);
  return { ok: true, token: token, usuario: usuarioPublico(fila) };
}

// Devuelve el usuario de la sesión o null si venció o fue cerrada.
function sesion(token) {
  if (!token) return null;
  const guardado = CacheService.getScriptCache().get("t_" + token);
  if (!guardado) return null;
  const s = JSON.parse(guardado);
  const fila = leerFilas(obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS)).filter(function (u) { return u.usuario === s.usuario; })[0];
  if (!fila || !esSi(fila.activo) || (Number(fila.version) || 1) !== s.version) return null;
  if (!usuarioHabilitado(fila, leerConfig())) return null;
  return usuarioPublico(fila);
}

// Un barbero inactivo en la configuración no puede entrar.
function usuarioHabilitado(fila, config) {
  if (fila.rol !== "barbero") return true;
  const b = barberoPorId(config, fila.barbero);
  return !!(b && b.activo);
}

function usuarioPublico(fila) {
  return { usuario: fila.usuario, nombre: fila.nombre, rol: fila.rol, barbero: fila.barbero || "" };
}

function hashClave(sal, clave) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + "|" + clave, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

function soloDuenio(u) {
  if (u.rol !== "dueno") throw { motivo: "permiso", mensaje: "Solo el dueño puede hacer esto" };
}

function listarUsuarios(d, u) {
  soloDuenio(u);
  const lista = leerFilas(obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS)).map(function (f) {
    return { usuario: f.usuario, nombre: f.nombre, rol: f.rol, barbero: f.barbero || "", activo: esSi(f.activo) };
  });
  return { ok: true, usuarios: lista };
}

function guardarUsuario(d, u) {
  soloDuenio(u);
  const x = d.usuarioDatos || {};
  const usuario = String(x.usuario || "").trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) return { ok: false, motivo: "datos", error: "Usuario: 3 a 30 letras o números, sin espacios" };
  if (["dueno", "barbero"].indexOf(x.rol) === -1) return { ok: false, motivo: "datos", error: "Rol inválido" };
  if (x.rol === "barbero" && !barberoPorId(leerConfig(), x.barbero)) return { ok: false, motivo: "datos", error: "Elegí a qué barbero corresponde" };
  if (x.clave && String(x.clave).length < 6) return { ok: false, motivo: "datos", error: "La contraseña debe tener al menos 6 caracteres" };

  const hoja = obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS);
  const filas = leerFilas(hoja);
  const actual = filas.filter(function (f) { return f.usuario === usuario; })[0];

  if (!actual && !x.clave) return { ok: false, motivo: "datos", error: "Un usuario nuevo necesita contraseña" };
  if (actual && usuario === u.usuario && (x.rol !== "dueno" || x.activo === false)) {
    return { ok: false, motivo: "datos", error: "No podés quitarte el rol de dueño ni desactivarte a vos mismo" };
  }

  const nuevo = {
    usuario: usuario,
    nombre: limpiarTexto(x.nombre, 40) || usuario,
    rol: x.rol,
    barbero: x.rol === "barbero" ? x.barbero : "",
    activo: x.activo === false ? "NO" : "SI",
    sal: actual ? actual.sal : "",
    hash: actual ? actual.hash : "",
    version: actual ? (Number(actual.version) || 1) : 1
  };
  if (x.clave) {
    nuevo.sal = Utilities.getUuid();
    nuevo.hash = hashClave(nuevo.sal, String(x.clave));
    if (actual) nuevo.version += 1; // al cambiar la clave se cierran sus sesiones
  }
  if (actual && nuevo.activo === "NO") nuevo.version += 1;

  if (actual) escribirFila(hoja, actual._fila, nuevo);
  else agregarFila(hoja, nuevo);
  registrar(u.usuario, actual ? "usuario-editar" : "usuario-crear", { usuario: usuario, rol: nuevo.rol, activo: nuevo.activo, claveCambiada: !!x.clave });
  return { ok: true };
}

function eliminarUsuario(d, u) {
  soloDuenio(u);
  if (d.usuario === u.usuario) return { ok: false, motivo: "datos", error: "No podés eliminarte a vos mismo" };
  const hoja = obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS);
  const fila = leerFilas(hoja).filter(function (f) { return f.usuario === d.usuario; })[0];
  if (!fila) return { ok: false, motivo: "datos", error: "No existe ese usuario" };
  hoja.deleteRow(fila._fila);
  registrar(u.usuario, "usuario-eliminar", { usuario: d.usuario });
  return { ok: true };
}

function cerrarSesionesUsuario(d, u) {
  soloDuenio(u);
  const hoja = obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS);
  const fila = leerFilas(hoja).filter(function (f) { return f.usuario === d.usuario; })[0];
  if (!fila) return { ok: false, motivo: "datos", error: "No existe ese usuario" };
  escribirFila(hoja, fila._fila, { version: (Number(fila.version) || 1) + 1 });
  registrar(u.usuario, "usuario-cerrar-sesiones", { usuario: d.usuario });
  return { ok: true };
}

function cambiarClave(d, u) {
  if (!d.nueva || String(d.nueva).length < 6) return { ok: false, motivo: "datos", error: "La nueva contraseña debe tener al menos 6 caracteres" };
  const hoja = obtenerHoja(HOJA_USUARIOS, ENC_USUARIOS);
  const fila = leerFilas(hoja).filter(function (f) { return f.usuario === u.usuario; })[0];
  if (hashClave(fila.sal, String(d.actual || "")) !== fila.hash) return { ok: false, motivo: "datos", error: "La contraseña actual no es correcta" };
  const sal = Utilities.getUuid();
  escribirFila(hoja, fila._fila, { sal: sal, hash: hashClave(sal, String(d.nueva)) });
  registrar(u.usuario, "clave-cambiar", {});
  return { ok: true };
}

/* ============================================================
 *  TURNOS (panel)
 * ============================================================ */

function listarTurnos(d, u) {
  if (!esFecha(d.desde)) return { ok: false, motivo: "datos", error: "Fecha inválida" };
  const hasta = esFecha(d.hasta) ? d.hasta : d.desde;
  let lista = leerTurnos().filter(function (t) { return t.fecha >= d.desde && t.fecha <= hasta; });

  if (u.rol === "barbero") {
    // El barbero ve solo sus turnos y nunca el teléfono ni el email del cliente.
    lista = lista.filter(function (t) { return t.barbero === u.barbero; }).map(function (t) {
      const copia = Object.assign({}, t);
      delete copia.telefono; delete copia.email;
      return copia;
    });
  } else if (d.barbero) {
    lista = lista.filter(function (t) { return t.barbero === d.barbero; });
  }

  lista.sort(function (a, b) { return (a.fecha + a.hora).localeCompare(b.fecha + b.hora); });
  lista.forEach(function (t) { delete t._fila; });
  return { ok: true, turnos: lista };
}

function guardarTurno(d, u) {
  const config = leerConfig();
  const x = d.turno || {};
  const turnos = leerTurnos();
  const actual = x.id ? turnos.filter(function (t) { return t.id === x.id; })[0] : null;
  if (x.id && !actual) return { ok: false, motivo: "datos", error: "Ese turno ya no existe" };

  if (u.rol === "barbero") {
    if (actual && actual.barbero !== u.barbero) return { ok: false, motivo: "permiso", error: "Ese turno no es tuyo" };
    if (actual) return { ok: false, motivo: "permiso", error: "Para mover un turno hablá con el dueño" };
    x.barbero = u.barbero; // el barbero solo carga clientes sin turno para sí mismo
  }

  const servicio = servicioPorId(config, x.servicio);
  const barbero = barberoPorId(config, x.barbero);
  if (!servicio) return { ok: false, motivo: "datos", error: "Elegí un servicio" };
  if (!barbero) return { ok: false, motivo: "datos", error: "Elegí un barbero" };
  if (!esFecha(x.fecha) || !/^\d{2}:\d{2}$/.test(String(x.hora))) return { ok: false, motivo: "datos", error: "Fecha u hora inválida" };
  const nombre = limpiarTexto(x.nombre, 40);
  if (nombre.length < 2) return { ok: false, motivo: "datos", error: "Falta el nombre del cliente" };

  let telefono = actual ? actual.telefono : "";
  if (u.rol === "dueno" && x.telefono !== undefined) {
    telefono = x.telefono ? normalizarTelefono(x.telefono) : "";
    if (x.telefono && !telefono) return { ok: false, motivo: "datos", error: "Teléfono inválido (con código de área, sin 0 ni 15)" };
  }

  const duracion = Number(x.duracion) || Number(servicio.duracion) || 45;
  const ini = minutos(x.hora);
  const choque = turnos.filter(function (t) {
    if (t.id === x.id || t.barbero !== barbero.id || t.fecha !== x.fecha || !ocupaHorario(t)) return false;
    const tIni = minutos(t.hora);
    return ini < tIni + (Number(t.duracion) || 45) && ini + duracion > tIni;
  })[0];
  if (choque) {
    return { ok: false, motivo: "superpuesto", error: barbero.nombre + " ya tiene un turno a las " + choque.hora + " (" + choque.nombre + ")" };
  }

  const cambioHorario = actual && (actual.fecha !== x.fecha || actual.hora !== x.hora);
  const turno = Object.assign({}, actual || {}, {
    servicio: servicio.id, servicioNombre: servicio.nombre,
    fecha: x.fecha, hora: x.hora, duracion: duracion,
    barbero: barbero.id, barberoNombre: barbero.nombre,
    nombre: nombre, apellido: limpiarTexto(x.apellido, 40),
    telefono: telefono,
    notas: limpiarTexto(x.notas, 200),
    precio: x.precio !== undefined && x.precio !== "" ? Number(x.precio) : (actual ? actual.precio : Number(servicio.precio) || 0),
    modificado: new Date().toISOString() + " " + u.usuario
  });
  if (u.rol === "dueno" && x.email !== undefined) turno.email = limpiarTexto(x.email, 80);
  if (cambioHorario) turno.recordatorioEnviado = "NO";

  if (actual) {
    escribirTurno(actual._fila, turno);
    registrar(u.usuario, "turno-editar", { id: actual.id, antes: resumenTurno(actual), despues: resumenTurno(turno) });
  } else {
    turno.id = Utilities.getUuid().slice(0, 8);
    turno.creado = new Date().toISOString();
    turno.estado = x.origen === "sin-turno" ? "llego" : "reservado";
    turno.origen = x.origen === "sin-turno" ? "sin-turno" : "panel";
    turno.recordatorioEnviado = "NO";
    agregarTurno(turno);
    registrar(u.usuario, "turno-crear", resumenTurno(turno));
  }
  return { ok: true, id: turno.id };
}

function cambiarEstado(d, u) {
  if (ESTADOS.indexOf(d.estado) === -1) return { ok: false, motivo: "datos", error: "Estado inválido" };
  const actual = leerTurnos().filter(function (t) { return t.id === d.id; })[0];
  if (!actual) return { ok: false, motivo: "datos", error: "Ese turno ya no existe" };
  if (u.rol === "barbero") {
    if (actual.barbero !== u.barbero) return { ok: false, motivo: "permiso", error: "Ese turno no es tuyo" };
    if (d.estado === "cancelado") return { ok: false, motivo: "permiso", error: "Solo el dueño cancela turnos" };
  }
  if (d.estado !== "cancelado" && actual.estado === "cancelado") {
    // Al reactivar, comprobar que el horario siga libre
    const ini = minutos(actual.hora);
    const choque = leerTurnos().some(function (t) {
      if (t.id === actual.id || t.barbero !== actual.barbero || t.fecha !== actual.fecha || !ocupaHorario(t)) return false;
      const tIni = minutos(t.hora);
      return ini < tIni + (Number(t.duracion) || 45) && ini + (Number(actual.duracion) || 45) > tIni;
    });
    if (choque) return { ok: false, motivo: "superpuesto", error: "Ese horario ya lo tomó otro turno" };
  }
  escribirTurno(actual._fila, {
    estado: d.estado,
    cancelado: d.estado === "cancelado" ? "SI" : "",
    modificado: new Date().toISOString() + " " + u.usuario
  });
  registrar(u.usuario, "turno-estado", { id: actual.id, antes: actual.estado, despues: d.estado });
  return { ok: true };
}

function resumenTurno(t) {
  return { id: t.id, fecha: t.fecha, hora: t.hora, barbero: t.barbero, servicio: t.servicio, nombre: t.nombre, precio: t.precio, estado: t.estado };
}

/* ============================================================
 *  CONFIGURACIÓN
 * ============================================================ */

function leerConfig() {
  const hoja = obtenerHoja(HOJA_CONFIG, ["clave", "valor"]);
  const filas = leerFilas(hoja);
  const config = configPorDefecto();
  if (filas.length === 0) {
    Object.keys(config).forEach(function (k) { agregarFila(hoja, { clave: k, valor: JSON.stringify(config[k]) }); });
    return config;
  }
  filas.forEach(function (f) {
    try { config[f.clave] = JSON.parse(f.valor); } catch (_e) {}
  });
  return config;
}

function guardarConfigAccion(d, u) {
  soloDuenio(u);
  const nueva = d.config || {};
  const permitidas = Object.keys(configPorDefecto());
  const error = validarConfig(nueva);
  if (error) return { ok: false, motivo: "datos", error: error };

  const hoja = obtenerHoja(HOJA_CONFIG, ["clave", "valor"]);
  const filas = leerFilas(hoja);
  const antes = leerConfig();
  Object.keys(nueva).forEach(function (k) {
    if (permitidas.indexOf(k) === -1) return;
    const valor = JSON.stringify(nueva[k]);
    const fila = filas.filter(function (f) { return f.clave === k; })[0];
    if (fila) escribirFila(hoja, fila._fila, { valor: valor });
    else agregarFila(hoja, { clave: k, valor: valor });
    if (JSON.stringify(antes[k]) !== valor) registrar(u.usuario, "config-" + k, { antes: antes[k], despues: nueva[k] });
  });
  return { ok: true };
}

function validarConfig(c) {
  if (c.servicios) {
    const ids = {};
    for (let i = 0; i < c.servicios.length; i++) {
      const s = c.servicios[i];
      if (!s.id || !s.nombre) return "Cada servicio necesita nombre";
      if (ids[s.id]) return "Hay dos servicios con el mismo id";
      ids[s.id] = true;
      if (!(Number(s.duracion) >= 15)) return "La duración de " + s.nombre + " debe ser de al menos 15 minutos";
      if (!(Number(s.precio) >= 0)) return "Precio inválido en " + s.nombre;
    }
  }
  if (c.barberos) {
    for (let i = 0; i < c.barberos.length; i++) {
      const b = c.barberos[i];
      if (!b.id || !b.nombre) return "Cada barbero necesita nombre";
      const semanas = ["A", "B"];
      for (let s = 0; s < semanas.length; s++) {
        const dias = (b.horario || {})[semanas[s]] || {};
        for (const dia in dias) {
          const r = dias[dia];
          if (!/^\d{2}:\d{2}$/.test(r[0]) || !/^\d{2}:\d{2}$/.test(r[1]) || r[0] >= r[1]) {
            return "Horario inválido de " + b.nombre + " (semana " + semanas[s] + ")";
          }
        }
      }
    }
  }
  if (c.semanaAInicio !== undefined && !esFecha(c.semanaAInicio)) return "Fecha de inicio de semana A inválida";
  return "";
}

/* ============================================================
 *  RECORDATORIO POR EMAIL (activador diario, opcional)
 * ============================================================ */

function enviarRecordatorios() {
  const config = leerConfig();
  const maniana = sumarDias(ahora().fecha, 1);
  leerTurnos().forEach(function (t) {
    if (t.fecha !== maniana || t.estado !== "reservado" || !t.email || esSi(t.recordatorioEnviado)) return;
    MailApp.sendEmail(t.email, "💈 Tu turno de mañana en " + config.negocio.nombre,
      "¡Hola " + t.nombre + "!\n\n" +
      "Te esperamos mañana a las " + t.hora + " con " + t.barberoNombre + " (" + t.servicioNombre + ").\n" +
      "Dirección: " + config.negocio.direccion + "\n\n" +
      "Tenés " + config.toleranciaMin + " minutos de tolerancia. Pasado ese tiempo, el turno se cae y queda libre para otro cliente.\n\n" +
      "Si no podés venir, avisanos por WhatsApp: https://wa.me/" + config.negocio.whatsapp + "\n\n" +
      config.negocio.nombre);
    escribirTurno(t._fila, { recordatorioEnviado: "SI" });
  });
}

/* ============================================================
 *  PLANILLA: lectura y escritura
 * ============================================================ */

function obtenerHoja(nombre, encabezados) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(nombre);
  if (!hoja) hoja = libro.insertSheet(nombre);
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(encabezados);
    hoja.setFrozenRows(1);
    return hoja;
  }
  const actuales = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(function (v) { return String(v).trim(); });
  encabezados.forEach(function (enc) {
    if (actuales.indexOf(enc) === -1) {
      hoja.getRange(1, actuales.length + 1).setValue(enc);
      actuales.push(enc);
    }
  });
  return hoja;
}

function encabezadosDe(hoja) {
  return hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(function (v) { return String(v).trim(); });
}

function leerFilas(hoja) {
  if (hoja.getLastRow() < 2) return [];
  const enc = encabezadosDe(hoja);
  const valores = hoja.getRange(2, 1, hoja.getLastRow() - 1, enc.length).getValues();
  return valores.map(function (fila, i) {
    const obj = { _fila: i + 2 };
    enc.forEach(function (k, j) { if (k) obj[k] = fila[j]; });
    return obj;
  });
}

// Escribe solo las columnas que vienen en "datos".
function escribirFila(hoja, numFila, datos) {
  const enc = encabezadosDe(hoja);
  Object.keys(datos).forEach(function (k) {
    const col = enc.indexOf(k);
    if (col === -1 || k === "_fila") return;
    hoja.getRange(numFila, col + 1).setValue(comoTexto(k, datos[k]));
  });
}

function agregarFila(hoja, datos) {
  const enc = encabezadosDe(hoja);
  hoja.appendRow(enc.map(function (k) { return datos[k] === undefined ? "" : comoTexto(k, datos[k]); }));
}

// Fecha, hora y teléfono van como texto para que Sheets no los transforme.
function comoTexto(clave, valor) {
  if (["fecha", "hora", "telefono", "usuario", "semanaAInicio"].indexOf(clave) !== -1 && valor !== "") return "'" + valor;
  return valor;
}

function leerTurnos() {
  const hoja = obtenerHoja(HOJA_TURNOS, ENC_TURNOS);
  const zona = Session.getScriptTimeZone();
  return leerFilas(hoja).map(function (f) {
    const t = Object.assign({}, f);
    t.fecha = f.fecha instanceof Date ? Utilities.formatDate(f.fecha, zona, "yyyy-MM-dd") : String(f.fecha).trim();
    let hora = f.hora instanceof Date ? Utilities.formatDate(f.hora, zona, "HH:mm") : String(f.hora).trim();
    if (/^\d:\d{2}$/.test(hora)) hora = "0" + hora;
    t.hora = hora;
    t.telefono = String(f.telefono || "");
    t.duracion = Number(f.duracion) || 45;
    t.precio = Number(f.precio) || 0;
    if (!t.estado) t.estado = esSi(f.cancelado) ? "cancelado" : "reservado";
    if (!t.id) {
      // Turnos de la versión anterior: se les asigna un id una sola vez
      t.id = Utilities.getUuid().slice(0, 8);
      escribirFila(hoja, f._fila, { id: t.id, estado: t.estado });
    }
    return t;
  });
}

function agregarTurno(t) {
  agregarFila(obtenerHoja(HOJA_TURNOS, ENC_TURNOS), t);
}

function escribirTurno(numFila, datos) {
  escribirFila(obtenerHoja(HOJA_TURNOS, ENC_TURNOS), numFila, datos);
}

function registrar(usuario, accion, detalle) {
  agregarFila(obtenerHoja(HOJA_REGISTRO, ENC_REGISTRO), {
    fecha: new Date().toISOString(), usuario: usuario, accion: accion, detalle: JSON.stringify(detalle)
  });
}

/* ============================================================
 *  UTILIDADES
 * ============================================================ */

function ahora() {
  const zona = Session.getScriptTimeZone();
  const d = new Date();
  return { fecha: Utilities.formatDate(d, zona, "yyyy-MM-dd"), min: minutos(Utilities.formatDate(d, zona, "HH:mm")) };
}

function esFecha(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")); }
function esSi(v) { return String(v || "").trim().toUpperCase() === "SI"; }
function limpiarTexto(v, max) { return String(v || "").replace(/[<>]/g, "").trim().slice(0, max); }

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
