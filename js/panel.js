// ======================================
// YAHVÉ BARBERÍA - panel del equipo (dueño y barberos)
// ======================================
{
  const { apiGet, apiPost, esc, pesos, fechaLarga, avatar } = window.YahveAPI;
  const $ = (id) => document.getElementById(id);

  const ESTADOS = {
    reservado: "Reservado", llego: "Llegó", terminado: "Terminado",
    novino: "No vino", cancelado: "Cancelado", vencido: "Venció tolerancia"
  };
  const DIAS = [["1", "Lun"], ["2", "Mar"], ["3", "Mié"], ["4", "Jue"], ["5", "Vie"], ["6", "Sáb"]];

  const app = {
    token: null,
    usuario: null,
    publica: null,   // config pública (servicios y barberos activos)
    config: null,    // config completa (solo dueño)
    vista: "agenda",
    fecha: hoyISO(),
    filtroBarbero: ""
  };

  // ---------- Utilidades ----------
  function hoyISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function sumarDias(iso, n) {
    const d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function minutosAhora() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  const aMin = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + b; };
  const esDuenio = () => app.usuario && app.usuario.rol === "dueno";

  function semanaDe(fechaISO, inicioA) {
    const lunes = (iso) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d; };
    const semanas = Math.round((lunes(fechaISO) - lunes(inicioA)) / (7 * 86400000));
    return ((semanas % 2) + 2) % 2 === 0 ? "A" : "B";
  }

  const guardarToken = (t) => { try { t ? sessionStorage.setItem("yahve_token", t) : sessionStorage.removeItem("yahve_token"); } catch (_e) {} };
  const leerToken = () => { try { return sessionStorage.getItem("yahve_token"); } catch (_e) { return null; } };

  let toastTimer;
  function toast(texto, error = false) {
    let el = document.querySelector(".toast");
    if (!el) { el = document.createElement("div"); el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.className = "toast" + (error ? " error" : "");
    el.textContent = texto;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 3200);
  }

  async function api(accion, datos = {}) {
    const r = await apiPost(Object.assign({ accion, token: app.token }, datos));
    if (!r.ok && r.motivo === "sesion") {
      cerrarSesion("Tu sesión venció. Volvé a ingresar.");
    }
    return r;
  }

  // ---------- Modal ----------
  function abrirModal({ titulo, cuerpo, pie }) {
    $("modal-raiz").innerHTML = `
      <div class="modal-fondo" id="modal-fondo">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
          <div class="modal-cab"><h3 id="modal-titulo">${esc(titulo)}</h3><button type="button" aria-label="Cerrar" data-cerrar>×</button></div>
          <div class="modal-cuerpo">${cuerpo}</div>
          <div class="modal-pie">${pie || ""}</div>
        </div>
      </div>`;
    const fondo = $("modal-fondo");
    fondo.addEventListener("click", (e) => { if (e.target === fondo || e.target.closest("[data-cerrar]")) cerrarModal(); });
    document.addEventListener("keydown", escCierra);
    const primero = fondo.querySelector("input, select, textarea, button:not([data-cerrar])");
    if (primero) primero.focus();
    return fondo;
  }
  function escCierra(e) { if (e.key === "Escape") cerrarModal(); }
  function cerrarModal() { $("modal-raiz").innerHTML = ""; document.removeEventListener("keydown", escCierra); }

  function confirmar(texto, boton = "Sí, confirmar", peligro = false) {
    return new Promise((resolver) => {
      const m = abrirModal({
        titulo: "Confirmar",
        cuerpo: `<p style="margin:0">${texto}</p>`,
        pie: `<button class="btn borde" data-cerrar>Volver</button><button class="btn ${peligro ? "rojo" : ""}" id="btn-si">${esc(boton)}</button>`
      });
      m.querySelector("#btn-si").addEventListener("click", () => { cerrarModal(); resolver(true); });
      m.querySelectorAll("[data-cerrar]").forEach(b => b.addEventListener("click", () => resolver(false)));
    });
  }

  // ---------- Sesión ----------
  $("form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const usuario = $("login-usuario").value.trim();
    const clave = $("login-clave").value;
    if (!usuario || !clave) { $("login-mensaje").innerHTML = `<p class="mensaje error">Completá usuario y contraseña.</p>`; return; }
    $("btn-login").disabled = true;
    $("btn-login").textContent = "Entrando…";
    const r = await apiPost({ accion: "login", usuario, clave });
    $("btn-login").disabled = false;
    $("btn-login").textContent = "Entrar";
    if (!r.ok) {
      $("login-mensaje").innerHTML = `<p class="mensaje error">${esc(r.error || "No se pudo ingresar")}</p>`;
      return;
    }
    $("login-clave").value = "";
    $("login-mensaje").innerHTML = "";
    app.token = r.token;
    guardarToken(r.token);
    entrar(r.usuario);
  });

  function cerrarSesion(mensaje) {
    app.token = null; app.usuario = null; app.config = null;
    guardarToken(null);
    cerrarModal();
    $("vista-app").classList.add("oculto");
    $("vista-login").classList.remove("oculto");
    $("login-mensaje").innerHTML = mensaje ? `<p class="mensaje error">${esc(mensaje)}</p>` : "";
  }
  $("btn-salir").addEventListener("click", () => cerrarSesion());

  async function entrar(usuario) {
    app.usuario = usuario;
    $("vista-login").classList.add("oculto");
    $("vista-app").classList.remove("oculto");
    $("contenido").innerHTML = `<div class="cargando"><span class="ruedita"></span>Cargando…</div>`;

    const pub = await apiGet({ accion: "config" });
    app.publica = pub.ok ? pub.config : { servicios: [], barberos: [], toleranciaMin: 5, negocio: window.YAHVE.NEGOCIO };
    if (esDuenio()) {
      const c = await api("config-get");
      if (c.ok) app.config = c.config;
    }
    const barb = app.publica.barberos.find(b => b.id === usuario.barbero);
    $("usuario-chip").innerHTML = `${avatar(barb || { nombre: usuario.nombre }, "chico")}<span><b>${esc(usuario.nombre)}</b><small>${esDuenio() ? "Dueño" : "Barbero"}</small></span>`;
    pintarPestanias();
    irA("agenda");
  }

  // ---------- Pestañas ----------
  function pestanias() {
    if (!esDuenio()) return [["agenda", "Mi agenda"], ["cuenta", "Mi cuenta"]];
    return [["agenda", "Agenda"], ["confirmar", "Confirmar mañana"], ["servicios", "Servicios"],
      ["horarios", "Barberos y horarios"], ["usuarios", "Usuarios"], ["cuenta", "Mi cuenta"]];
  }
  function pintarPestanias() {
    $("pestanias").innerHTML = pestanias().map(([id, txt]) =>
      `<button type="button" role="tab" data-vista="${id}" aria-selected="${id === app.vista}">${txt}</button>`).join("");
  }
  $("pestanias").addEventListener("click", (e) => {
    const b = e.target.closest("[data-vista]");
    if (b) irA(b.dataset.vista);
  });
  function irA(vista) {
    app.vista = vista;
    pintarPestanias();
    const vistas = { agenda: vistaAgenda, confirmar: vistaConfirmar, servicios: vistaServicios, horarios: vistaHorarios, usuarios: vistaUsuarios, cuenta: vistaCuenta };
    (vistas[vista] || vistaAgenda)();
    window.scrollTo(0, 0);
  }

  // ======================================================
  //  AGENDA
  // ======================================================
  async function vistaAgenda() {
    const c = $("contenido");
    const barberos = app.publica.barberos;
    c.innerHTML = `
      <div class="encabezado-seccion">
        <div><h2>${esDuenio() ? "Agenda" : "Mi agenda"}</h2></div>
        <div class="fila">
          ${esDuenio() ? `<button class="btn chico" id="btn-nuevo">+ Turno</button>` : ""}
          <button class="btn chico borde" id="btn-sin-turno">+ Cliente sin turno</button>
        </div>
      </div>
      <div class="navfecha">
        <button class="btn-flecha" id="dia-ant" aria-label="Día anterior">‹</button>
        <input type="date" id="dia-sel" value="${app.fecha}" aria-label="Elegir día">
        <button class="btn-flecha" id="dia-sig" aria-label="Día siguiente">›</button>
        <button class="btn chico borde" id="dia-hoy">Hoy</button>
        ${esDuenio() ? `<select id="filtro-barbero" aria-label="Filtrar por barbero">
          <option value="">Todos los barberos</option>
          ${barberos.map(b => `<option value="${esc(b.id)}" ${b.id === app.filtroBarbero ? "selected" : ""}>${esc(b.nombre)}</option>`).join("")}
        </select>` : ""}
      </div>
      <p class="fecha-grande">${esc(fechaLarga(app.fecha))}</p>
      <div id="agenda-cuerpo"><div class="cargando"><span class="ruedita"></span>Cargando turnos…</div></div>`;

    const cambiarDia = (iso) => { app.fecha = iso; vistaAgenda(); };
    $("dia-ant").onclick = () => cambiarDia(sumarDias(app.fecha, -1));
    $("dia-sig").onclick = () => cambiarDia(sumarDias(app.fecha, 1));
    $("dia-hoy").onclick = () => cambiarDia(hoyISO());
    $("dia-sel").onchange = (e) => { if (e.target.value) cambiarDia(e.target.value); };
    if ($("filtro-barbero")) $("filtro-barbero").onchange = (e) => { app.filtroBarbero = e.target.value; vistaAgenda(); };
    if ($("btn-nuevo")) $("btn-nuevo").onclick = () => modalTurno(null, "panel");
    $("btn-sin-turno").onclick = () => modalTurno(null, "sin-turno");

    const r = await api("turnos", { desde: app.fecha, barbero: app.filtroBarbero });
    if (!$("agenda-cuerpo")) return; // se cambió de pestaña mientras cargaba
    if (!r.ok) { $("agenda-cuerpo").innerHTML = `<div class="vacio">${esc(r.error || "No se pudieron cargar los turnos")}</div>`; return; }
    pintarTurnos(r.turnos);
  }

  function estadoVisible(t) {
    if (t.estado === "reservado" && t.fecha === hoyISO() && minutosAhora() > aMin(t.hora) + Number(app.publica.toleranciaMin || 5)) return "vencido";
    return t.estado;
  }

  function pintarTurnos(turnos) {
    const activos = turnos.filter(t => t.estado !== "cancelado");
    const atendidos = turnos.filter(t => t.estado === "terminado");
    const facturado = atendidos.reduce((a, t) => a + Number(t.precio || 0), 0);
    const pendiente = turnos.filter(t => t.estado === "reservado" || t.estado === "llego").reduce((a, t) => a + Number(t.precio || 0), 0);

    const metricas = `
      <div class="metricas">
        <div class="metrica"><span>Turnos</span><b>${activos.length}</b></div>
        <div class="metrica"><span>Atendidos</span><b>${atendidos.length}</b></div>
        <div class="metrica"><span>Facturado</span><b>${pesos(facturado)}</b></div>
        <div class="metrica"><span>Por atender</span><b>${pesos(pendiente)}</b></div>
      </div>`;

    if (!turnos.length) {
      $("agenda-cuerpo").innerHTML = metricas + `<div class="vacio">No hay turnos este día.</div>`;
      return;
    }

    $("agenda-cuerpo").innerHTML = metricas + `<div class="turnos">${turnos.map(t => {
      const ev = estadoVisible(t);
      const acciones = [];
      if (t.estado === "reservado") {
        acciones.push(`<button class="btn chico" data-accion="llego">Llegó</button>`);
        acciones.push(`<button class="btn chico borde" data-accion="novino">No vino</button>`);
      }
      if (t.estado === "llego") acciones.push(`<button class="btn chico verde" data-accion="terminado">Terminado</button>`);
      if (t.estado === "terminado") acciones.push(`<button class="btn chico borde" data-accion="llego">Deshacer</button>`);
      if (t.estado === "novino") acciones.push(`<button class="btn chico borde" data-accion="llego">Llegó igual</button>`);
      if (esDuenio()) {
        if (t.estado === "cancelado") acciones.push(`<button class="btn chico borde" data-accion="reservado">Reactivar</button>`);
        else acciones.push(`<button class="btn chico borde" data-accion="editar">Editar</button>`);
        if (t.estado === "reservado") acciones.push(`<button class="btn chico borde" data-accion="cancelado">Cancelar</button>`);
        if (t.telefono) acciones.push(`<a class="btn chico borde" href="${esc(enlaceWhatsApp(t))}" target="_blank" rel="noopener">WhatsApp</a>`);
      }
      return `
        <article class="turno ${esc(t.estado)}" data-id="${esc(t.id)}">
          <div class="turno-hora">${esc(t.hora)}<small>${esc(t.duracion)} min</small></div>
          <div>
            <div class="turno-cliente">${esc(t.nombre)} ${esc(t.apellido || "")}</div>
            <div class="turno-detalle">${esc(t.servicioNombre)} · ${pesos(t.precio)}${esDuenio() ? ` · ${esc(t.barberoNombre)}` : ""}${t.origen === "sin-turno" ? " · sin turno" : ""}</div>
            ${t.notas ? `<div class="turno-notas">${esc(t.notas)}</div>` : ""}
          </div>
          <span class="estado ${esc(ev)}">${esc(ESTADOS[ev] || ev)}</span>
          <div class="turno-acciones">${acciones.join("")}</div>
        </article>`;
    }).join("")}</div>`;

    $("agenda-cuerpo").querySelectorAll("[data-accion]").forEach(b => b.addEventListener("click", async () => {
      const id = b.closest(".turno").dataset.id;
      const t = turnos.find(x => x.id === id);
      const accion = b.dataset.accion;
      if (accion === "editar") return modalTurno(t);
      if (accion === "cancelado" && !(await confirmar(`¿Cancelar el turno de <strong>${esc(t.nombre)}</strong> a las ${esc(t.hora)}? El horario queda libre.`, "Cancelar turno", true))) return;
      b.disabled = true;
      const r = await api("turno-estado", { id, estado: accion });
      if (!r.ok) { toast(r.error || "No se pudo actualizar", true); b.disabled = false; return; }
      toast(accion === "cancelado" ? "Turno cancelado" : "Listo");
      vistaAgenda();
    }));
  }

  function enlaceWhatsApp(t) {
    const n = app.publica.negocio;
    const texto = `¡Hola ${t.nombre}! Te escribimos de ${n.nombre} para confirmar tu turno:
• ${t.servicioNombre} con ${t.barberoNombre}
• ${fechaLarga(t.fecha)} a las ${t.hora}
• ${n.direccion}
Tenés ${app.publica.toleranciaMin} minutos de tolerancia. Pasado ese tiempo, el turno se cae y queda libre para otro cliente.
¿Nos confirmás que venís?`;
    return `https://wa.me/${t.telefono}?text=${encodeURIComponent(texto)}`;
  }

  // ---------- Modal de turno (nuevo, sin turno o editar) ----------
  function modalTurno(t, origen) {
    const nuevo = !t;
    const sinTurno = origen === "sin-turno";
    const servicios = app.publica.servicios;
    const barberos = app.publica.barberos;
    const ahora = new Date();
    const horaAhora = String(ahora.getHours()).padStart(2, "0") + ":" + String(Math.floor(ahora.getMinutes() / 5) * 5).padStart(2, "0");
    const v = t || {
      servicio: servicios[0] && servicios[0].id,
      barbero: esDuenio() ? (app.filtroBarbero || (barberos[0] && barberos[0].id)) : app.usuario.barbero,
      fecha: sinTurno ? hoyISO() : app.fecha,
      hora: sinTurno ? horaAhora : "",
      nombre: "", apellido: "", telefono: "", notas: "", precio: ""
    };
    const tituloModal = nuevo ? (sinTurno ? "Cliente sin turno" : "Nuevo turno") : "Editar turno";

    const m = abrirModal({
      titulo: tituloModal,
      cuerpo: `
        <div class="grilla-form">
          <div class="campo"><label for="mt-servicio">Servicio</label>
            <select id="mt-servicio">${servicios.map(s => `<option value="${esc(s.id)}" ${s.id === v.servicio ? "selected" : ""}>${esc(s.nombre)} · ${pesos(s.precio)}</option>`).join("")}</select></div>
          ${esDuenio() ? `<div class="campo"><label for="mt-barbero">Barbero</label>
            <select id="mt-barbero">${barberos.map(b => `<option value="${esc(b.id)}" ${b.id === v.barbero ? "selected" : ""}>${esc(b.nombre)}</option>`).join("")}</select></div>` : ""}
          <div class="campo"><label for="mt-fecha">Día</label><input type="date" id="mt-fecha" value="${esc(v.fecha)}" ${esDuenio() ? "" : "disabled"}></div>
          <div class="campo"><label for="mt-hora">Hora</label><input type="time" id="mt-hora" step="300" value="${esc(v.hora)}"></div>
        </div>
        ${!sinTurno ? `<div><p class="franja" style="margin-top:0">Horarios libres</p><div id="mt-libres" class="horas"></div></div>` : ""}
        <div class="grilla-form">
          <div class="campo"><label for="mt-nombre">Nombre</label><input id="mt-nombre" value="${esc(v.nombre)}" maxlength="40"></div>
          <div class="campo"><label for="mt-apellido">Apellido <small>${sinTurno ? "(opcional)" : ""}</small></label><input id="mt-apellido" value="${esc(v.apellido || "")}" maxlength="40"></div>
          ${esDuenio() ? `<div class="campo"><label for="mt-telefono">WhatsApp <small>(opcional)</small></label><input id="mt-telefono" type="tel" value="${esc(v.telefono || "")}" placeholder="351 600 9938"></div>
          <div class="campo"><label for="mt-precio">Precio <small>(vacío = el del servicio)</small></label><input id="mt-precio" type="number" min="0" step="100" value="${t ? esc(t.precio) : ""}"></div>` : ""}
        </div>
        <div class="campo"><label for="mt-notas">Notas <small>(opcional)</small></label><textarea id="mt-notas" rows="2" maxlength="200">${esc(v.notas || "")}</textarea></div>
        <div id="mt-mensaje" role="alert"></div>`,
      pie: `<button class="btn borde" data-cerrar>Cancelar</button><button class="btn" id="mt-guardar">${nuevo ? "Guardar turno" : "Guardar cambios"}</button>`
    });

    // Sugerencias de horarios libres según servicio, barbero y día
    async function cargarLibres() {
      const cont = m.querySelector("#mt-libres");
      if (!cont) return;
      cont.innerHTML = `<span class="cargando"><span class="ruedita"></span></span>`;
      const barbero = m.querySelector("#mt-barbero") ? m.querySelector("#mt-barbero").value : app.usuario.barbero;
      const r = await apiGet({ accion: "disponibilidad", fecha: m.querySelector("#mt-fecha").value, servicio: m.querySelector("#mt-servicio").value, barbero });
      if (!r.ok) { cont.innerHTML = ""; return; }
      cont.innerHTML = r.slots.length
        ? r.slots.map(s => `<button type="button" class="hora" data-hora="${s.hora}" aria-checked="${s.hora === m.querySelector("#mt-hora").value}">${s.hora}</button>`).join("")
        : `<span style="color:var(--gris);font-size:14px;grid-column:1/-1">Sin horarios libres en su jornada. Igual podés cargar una hora a mano.</span>`;
    }
    m.addEventListener("click", (e) => {
      const b = e.target.closest("#mt-libres .hora");
      if (!b) return;
      m.querySelector("#mt-hora").value = b.dataset.hora;
      m.querySelectorAll("#mt-libres .hora").forEach(x => x.setAttribute("aria-checked", String(x === b)));
    });
    ["mt-servicio", "mt-barbero", "mt-fecha"].forEach(id => { const el = m.querySelector("#" + id); if (el) el.addEventListener("change", cargarLibres); });
    cargarLibres();

    m.querySelector("#mt-guardar").addEventListener("click", async (e) => {
      const turno = {
        id: t ? t.id : undefined,
        servicio: m.querySelector("#mt-servicio").value,
        barbero: m.querySelector("#mt-barbero") ? m.querySelector("#mt-barbero").value : app.usuario.barbero,
        fecha: m.querySelector("#mt-fecha").value,
        hora: m.querySelector("#mt-hora").value,
        nombre: m.querySelector("#mt-nombre").value.trim(),
        apellido: m.querySelector("#mt-apellido").value.trim(),
        notas: m.querySelector("#mt-notas").value.trim(),
        origen: sinTurno ? "sin-turno" : "panel"
      };
      if (esDuenio()) {
        turno.telefono = m.querySelector("#mt-telefono").value.trim();
        turno.precio = m.querySelector("#mt-precio").value;
      }
      if (!turno.hora) { m.querySelector("#mt-mensaje").innerHTML = `<p class="mensaje error">Elegí una hora.</p>`; return; }
      if (turno.nombre.length < 2) { m.querySelector("#mt-mensaje").innerHTML = `<p class="mensaje error">Escribí el nombre del cliente.</p>`; return; }
      e.target.disabled = true;
      const r = await api("turno-guardar", { turno });
      e.target.disabled = false;
      if (!r.ok) { m.querySelector("#mt-mensaje").innerHTML = `<p class="mensaje error">${esc(r.error || "No se pudo guardar")}</p>`; return; }
      cerrarModal();
      toast(nuevo ? "Turno cargado" : "Turno actualizado");
      app.fecha = turno.fecha;
      vistaAgenda();
    });
  }

  // ======================================================
  //  CONFIRMAR TURNOS DE MAÑANA (WhatsApp, dueño)
  // ======================================================
  async function vistaConfirmar() {
    const maniana = sumarDias(hoyISO(), 1);
    const c = $("contenido");
    c.innerHTML = `
      <div class="encabezado-seccion"><div><h2>Confirmar mañana</h2>
        <p>${esc(fechaLarga(maniana))}. Cada botón abre WhatsApp con el mensaje ya escrito: solo tenés que enviarlo.</p></div></div>
      <div id="conf-cuerpo"><div class="cargando"><span class="ruedita"></span>Cargando…</div></div>`;
    const r = await api("turnos", { desde: maniana });
    if (!$("conf-cuerpo")) return;
    if (!r.ok) { $("conf-cuerpo").innerHTML = `<div class="vacio">${esc(r.error || "Error")}</div>`; return; }
    const lista = r.turnos.filter(t => t.estado === "reservado");
    let enviados = {};
    try { enviados = JSON.parse(localStorage.getItem("yahve_confirmados") || "{}"); } catch (_e) {}
    if (!lista.length) { $("conf-cuerpo").innerHTML = `<div class="vacio">No hay turnos reservados para mañana.</div>`; return; }
    $("conf-cuerpo").innerHTML = `<div class="turnos">${lista.map(t => `
      <article class="turno" data-id="${esc(t.id)}">
        <div class="turno-hora">${esc(t.hora)}</div>
        <div>
          <div class="turno-cliente">${esc(t.nombre)} ${esc(t.apellido || "")}</div>
          <div class="turno-detalle">${esc(t.servicioNombre)} · ${esc(t.barberoNombre)}</div>
        </div>
        <span class="estado ${enviados[t.id] ? "terminado" : "reservado"}">${enviados[t.id] ? "Enviado" : "Pendiente"}</span>
        <div class="turno-acciones">
          ${t.telefono ? `<a class="btn chico verde" data-enviar href="${esc(enlaceWhatsApp(t))}" target="_blank" rel="noopener">Enviar confirmación</a>` : `<span class="turno-detalle">Sin teléfono cargado</span>`}
        </div>
      </article>`).join("")}</div>
      <p class="turno-detalle" style="margin-top:12px">"Enviado" se guarda solo en este dispositivo.</p>`;
    $("conf-cuerpo").querySelectorAll("[data-enviar]").forEach(a => a.addEventListener("click", () => {
      const id = a.closest(".turno").dataset.id;
      enviados[id] = new Date().toISOString();
      try { localStorage.setItem("yahve_confirmados", JSON.stringify(enviados)); } catch (_e) {}
      const est = a.closest(".turno").querySelector(".estado");
      est.className = "estado terminado"; est.textContent = "Enviado";
    }));
  }

  // ======================================================
  //  SERVICIOS (dueño)
  // ======================================================
  function vistaServicios() {
    const servicios = JSON.parse(JSON.stringify(app.config.servicios));
    const c = $("contenido");
    const duraciones = [15, 30, 45, 60, 75, 90, 105, 120];

    function pintar() {
      c.innerHTML = `
        <div class="encabezado-seccion"><div><h2>Servicios</h2><p>Precio y duración que ve el cliente al reservar. La duración define cuánto lugar ocupa en la agenda.</p></div>
          <div class="fila"><button class="btn chico borde" id="sv-agregar">+ Servicio</button><button class="btn chico" id="sv-guardar">Guardar cambios</button></div></div>
        <div class="tarjeta">${servicios.map((s, i) => `
          <div class="servicio-editor" data-i="${i}">
            <div class="campo"><label for="sv-n-${i}">Nombre</label><input id="sv-n-${i}" data-campo="nombre" value="${esc(s.nombre)}" maxlength="40"></div>
            <div class="campo"><label for="sv-d-${i}">Descripción</label><input id="sv-d-${i}" data-campo="descripcion" value="${esc(s.descripcion || "")}" maxlength="120"></div>
            <div class="campo"><label for="sv-t-${i}">Duración</label><select id="sv-t-${i}" data-campo="duracion">${duraciones.map(d => `<option value="${d}" ${Number(s.duracion) === d ? "selected" : ""}>${d} min</option>`).join("")}</select></div>
            <div class="campo"><label for="sv-p-${i}">Precio</label><input id="sv-p-${i}" data-campo="precio" type="number" min="0" step="100" value="${esc(s.precio)}"></div>
            <label class="switch"><input type="checkbox" data-campo="activo" ${s.activo ? "checked" : ""}> Activo</label>
            <button class="btn chico borde" data-borrar aria-label="Borrar ${esc(s.nombre)}">Borrar</button>
          </div>`).join("") || `<div class="vacio">No hay servicios.</div>`}</div>`;

      c.querySelectorAll(".servicio-editor").forEach(fila => {
        const s = servicios[Number(fila.dataset.i)];
        fila.querySelectorAll("[data-campo]").forEach(el => el.addEventListener("input", () => {
          const k = el.dataset.campo;
          s[k] = el.type === "checkbox" ? el.checked : (k === "precio" || k === "duracion") ? Number(el.value) : el.value;
        }));
        fila.querySelector("[data-borrar]").addEventListener("click", async () => {
          if (!(await confirmar(`¿Borrar <strong>${esc(s.nombre)}</strong>? Los turnos ya reservados no se tocan. Si solo querés ocultarlo, desactivalo.`, "Borrar", true))) return;
          servicios.splice(Number(fila.dataset.i), 1);
          pintar();
        });
      });
      $("sv-agregar").onclick = () => { servicios.push({ id: "", nombre: "Nuevo servicio", descripcion: "", duracion: 45, precio: 0, activo: true }); pintar(); };
      $("sv-guardar").onclick = guardar;
    }

    async function guardar() {
      const usados = new Set(servicios.filter(s => s.id).map(s => s.id));
      servicios.forEach(s => {
        s.nombre = String(s.nombre || "").trim();
        if (!s.id) {
          let base = s.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "servicio";
          let id = base, n = 2;
          while (usados.has(id)) id = base + "-" + n++;
          s.id = id; usados.add(id);
        }
      });
      const r = await api("config-guardar", { config: { servicios } });
      if (!r.ok) return toast(r.error || "No se pudo guardar", true);
      app.config.servicios = servicios;
      await refrescarPublica();
      toast("Servicios guardados");
      pintar();
    }
    pintar();
  }

  async function refrescarPublica() {
    const pub = await apiGet({ accion: "config" });
    if (pub.ok) app.publica = pub.config;
  }

  // ======================================================
  //  BARBEROS Y HORARIOS (dueño)
  // ======================================================
  function vistaHorarios() {
    const cfg = JSON.parse(JSON.stringify(app.config));
    const c = $("contenido");

    function filaDia(b, dia, nombreDia) {
      const celda = (sem) => {
        const r = (b.horario[sem] || {})[dia];
        return `<td data-l="Semana ${sem}"><div class="rango ${r ? "" : "libre"}" data-sem="${sem}" data-dia="${dia}">
          <label><input type="checkbox" data-trabaja ${r ? "checked" : ""}> Trabaja</label>
          <input type="time" step="900" data-ent value="${r ? r[0] : "11:00"}" aria-label="Entrada ${nombreDia} semana ${sem}" ${r ? "" : "disabled"}>
          <span>a</span>
          <input type="time" step="900" data-sal value="${r ? r[1] : "21:00"}" aria-label="Salida ${nombreDia} semana ${sem}" ${r ? "" : "disabled"}>
        </div></td>`;
      };
      return `<tr><td>${nombreDia}</td>${celda("A")}${celda("B")}</tr>`;
    }

    function pintar() {
      const hoy = hoyISO();
      c.innerHTML = `
        <div class="encabezado-seccion"><div><h2>Barberos y horarios</h2>
          <p>Esta semana es la <strong>semana ${semanaDe(hoy, cfg.semanaAInicio)}</strong>. Domingo siempre cerrado.</p></div>
          <button class="btn chico" id="hr-guardar">Guardar cambios</button></div>

        <div class="tarjeta">
          <h3>Reglas generales</h3>
          <div class="grilla-form">
            <div class="campo"><label for="g-semana">Un lunes de semana A</label><input type="date" id="g-semana" value="${esc(cfg.semanaAInicio)}"></div>
            <div class="campo"><label for="g-margen">Margen al entrar y salir</label><input type="number" id="g-margen" min="0" max="60" step="5" value="${esc(cfg.margenMin)}"><span class="ayuda">minutos</span></div>
            <div class="campo"><label for="g-tol">Tolerancia de llegada</label><input type="number" id="g-tol" min="0" max="30" value="${esc(cfg.toleranciaMin)}"><span class="ayuda">minutos</span></div>
            <div class="campo"><label for="g-dias">Reservas hasta</label><input type="number" id="g-dias" min="1" max="90" value="${esc(cfg.diasAdelante)}"><span class="ayuda">días hacia adelante</span></div>
            <div class="campo"><label for="g-ant">Anticipación mínima</label><input type="number" id="g-ant" min="0" max="1440" step="15" value="${esc(cfg.anticipacionMin)}"><span class="ayuda">minutos antes del turno</span></div>
          </div>
        </div>

        ${cfg.barberos.map((b, i) => `
          <div class="tarjeta" data-b="${i}">
            <div class="fila" style="justify-content:space-between;margin-bottom:12px">
              <div class="fila">${avatar(b)}<h3 style="margin:0">${esc(b.nombre)}</h3>${b.activo ? "" : `<span class="etiqueta inactivo">Inactivo</span>`}</div>
              <label class="switch"><input type="checkbox" data-activo ${b.activo ? "checked" : ""}> Activo (recibe turnos)</label>
            </div>
            <div class="grilla-form" style="margin-bottom:12px">
              <div class="campo"><label>Nombre</label><input data-nombre value="${esc(b.nombre)}" maxlength="30"></div>
              <div class="campo"><label>Foto <small>(ruta o link a la imagen)</small></label><input data-foto value="${esc(b.foto || "")}" placeholder="../assets/barberos/${esc(b.id)}.jpg"></div>
            </div>
            <table class="tabla-horario">
              <thead><tr><th>Día</th><th>Semana A</th><th>Semana B</th></tr></thead>
              <tbody>${DIAS.map(([d, n]) => filaDia(b, d, n)).join("")}</tbody>
            </table>
          </div>`).join("")}

        <div class="tarjeta">
          <h3>Feriados y días cerrados</h3>
          <div class="fila"><input type="date" id="bl-fecha" aria-label="Día cerrado" style="min-height:42px;border-radius:10px;border:2px solid var(--linea);padding:6px 10px"><button class="btn chico" id="bl-agregar">Agregar</button></div>
          <ul class="lista-simple">${(cfg.bloqueos || []).slice().sort().map(f => `<li><span>${esc(fechaLarga(f))}</span><button class="btn chico borde" data-quitar-bloqueo="${esc(f)}">Quitar</button></li>`).join("") || `<li><span>No hay días cerrados cargados.</span></li>`}</ul>
        </div>

        <div class="tarjeta">
          <h3>Cambios puntuales</h3>
          <p class="turno-detalle" style="margin-top:-6px">Si un barbero se enferma o cambian el día entre ellos. Los turnos que ya estaban reservados no se mueven solos: revisalos en la agenda.</p>
          <div class="grilla-form">
            <div class="campo"><label for="ex-fecha">Día</label><input type="date" id="ex-fecha"></div>
            <div class="campo"><label for="ex-barbero">Barbero</label><select id="ex-barbero">${cfg.barberos.map(b => `<option value="${esc(b.id)}">${esc(b.nombre)}</option>`).join("")}</select></div>
            <div class="campo"><label for="ex-tipo">Ese día</label><select id="ex-tipo"><option value="no">No trabaja</option><option value="si">Trabaja en este horario</option></select></div>
            <div class="campo"><label>Horario</label><div class="rango"><input type="time" step="900" id="ex-ent" value="11:00" aria-label="Entrada"><span>a</span><input type="time" step="900" id="ex-sal" value="21:00" aria-label="Salida"></div></div>
          </div>
          <p><button class="btn chico" id="ex-agregar">Agregar cambio</button></p>
          <ul class="lista-simple">${(cfg.excepciones || []).slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).map((e) => {
            const b = cfg.barberos.find(x => x.id === e.barbero);
            return `<li><span><strong>${esc(fechaLarga(e.fecha))}</strong> · ${esc(b ? b.nombre : e.barbero)}: ${e.entrada ? `de ${esc(e.entrada)} a ${esc(e.salida)}` : "no trabaja"}</span>
              <button class="btn chico borde" data-quitar-exc="${esc(e.fecha + "|" + e.barbero)}">Quitar</button></li>`;
          }).join("") || `<li><span>Sin cambios cargados.</span></li>`}</ul>
        </div>`;

      // Generales
      $("g-semana").onchange = (e) => { cfg.semanaAInicio = e.target.value; pintarSinPerder(); };
      $("g-margen").oninput = (e) => { cfg.margenMin = Number(e.target.value); };
      $("g-tol").oninput = (e) => { cfg.toleranciaMin = Number(e.target.value); };
      $("g-dias").oninput = (e) => { cfg.diasAdelante = Number(e.target.value); };
      $("g-ant").oninput = (e) => { cfg.anticipacionMin = Number(e.target.value); };

      // Barberos
      c.querySelectorAll("[data-b]").forEach(card => {
        const b = cfg.barberos[Number(card.dataset.b)];
        card.querySelector("[data-activo]").onchange = (e) => { b.activo = e.target.checked; };
        card.querySelector("[data-nombre]").oninput = (e) => { b.nombre = e.target.value; };
        card.querySelector("[data-foto]").oninput = (e) => { b.foto = e.target.value.trim(); };
        card.querySelectorAll(".rango[data-sem]").forEach(r => {
          const sem = r.dataset.sem, dia = r.dataset.dia;
          const ent = r.querySelector("[data-ent]"), sal = r.querySelector("[data-sal]"), chk = r.querySelector("[data-trabaja]");
          const actualizar = () => {
            b.horario[sem] = b.horario[sem] || {};
            if (chk.checked) b.horario[sem][dia] = [ent.value, sal.value];
            else delete b.horario[sem][dia];
            ent.disabled = sal.disabled = !chk.checked;
            r.classList.toggle("libre", !chk.checked);
          };
          chk.onchange = actualizar; ent.onchange = actualizar; sal.onchange = actualizar;
        });
      });

      // Feriados
      $("bl-agregar").onclick = () => {
        const f = $("bl-fecha").value;
        if (!f) return toast("Elegí un día", true);
        cfg.bloqueos = Array.from(new Set((cfg.bloqueos || []).concat(f)));
        pintarSinPerder();
      };
      c.querySelectorAll("[data-quitar-bloqueo]").forEach(b => b.onclick = () => {
        cfg.bloqueos = cfg.bloqueos.filter(f => f !== b.dataset.quitarBloqueo); pintarSinPerder();
      });

      // Cambios puntuales
      $("ex-agregar").onclick = () => {
        const fecha = $("ex-fecha").value, barbero = $("ex-barbero").value;
        if (!fecha) return toast("Elegí el día", true);
        const trabaja = $("ex-tipo").value === "si";
        if (trabaja && $("ex-ent").value >= $("ex-sal").value) return toast("La salida tiene que ser después de la entrada", true);
        cfg.excepciones = (cfg.excepciones || []).filter(e => !(e.fecha === fecha && e.barbero === barbero));
        cfg.excepciones.push({ fecha, barbero, entrada: trabaja ? $("ex-ent").value : "", salida: trabaja ? $("ex-sal").value : "" });
        pintarSinPerder();
      };
      c.querySelectorAll("[data-quitar-exc]").forEach(b => b.onclick = () => {
        const [f, id] = b.dataset.quitarExc.split("|");
        cfg.excepciones = cfg.excepciones.filter(e => !(e.fecha === f && e.barbero === id)); pintarSinPerder();
      });

      $("hr-guardar").onclick = guardar;
    }

    function pintarSinPerder() { const y = window.scrollY; pintar(); window.scrollTo(0, y); }

    async function guardar() {
      for (const b of cfg.barberos) {
        if (!String(b.nombre).trim()) return toast("Cada barbero necesita nombre", true);
        for (const sem of ["A", "B"]) for (const d in (b.horario[sem] || {})) {
          const [e, s] = b.horario[sem][d];
          if (!e || !s || e >= s) return toast(`Revisá el horario de ${b.nombre} (semana ${sem})`, true);
        }
      }
      const datos = {
        barberos: cfg.barberos, semanaAInicio: cfg.semanaAInicio, margenMin: cfg.margenMin,
        toleranciaMin: cfg.toleranciaMin, diasAdelante: cfg.diasAdelante, anticipacionMin: cfg.anticipacionMin,
        bloqueos: cfg.bloqueos || [], excepciones: cfg.excepciones || []
      };
      const r = await api("config-guardar", { config: datos });
      if (!r.ok) return toast(r.error || "No se pudo guardar", true);
      Object.assign(app.config, datos);
      await refrescarPublica();
      toast("Horarios guardados");
      pintarSinPerder();
    }
    pintar();
  }

  // ======================================================
  //  USUARIOS (dueño)
  // ======================================================
  async function vistaUsuarios() {
    const c = $("contenido");
    c.innerHTML = `
      <div class="encabezado-seccion"><div><h2>Usuarios</h2><p>Cada barbero entra con su usuario y ve solo sus turnos, sin los teléfonos de los clientes.</p></div>
        <button class="btn chico" id="us-nuevo">+ Usuario</button></div>
      <div class="tarjeta" id="us-lista"><div class="cargando"><span class="ruedita"></span>Cargando…</div></div>`;
    $("us-nuevo").onclick = () => modalUsuario(null);
    const r = await api("usuarios");
    if (!$("us-lista")) return;
    if (!r.ok) { $("us-lista").innerHTML = `<div class="vacio">${esc(r.error || "Error")}</div>`; return; }
    const barberos = app.config.barberos;
    $("us-lista").innerHTML = r.usuarios.map(u => {
      const b = barberos.find(x => x.id === u.barbero);
      return `
        <div class="usuario-fila" data-u="${esc(u.usuario)}">
          ${avatar(b || { nombre: u.nombre }, "chico")}
          <div class="info-u"><b>${esc(u.nombre)}</b><small>@${esc(u.usuario)} · ${u.rol === "dueno" ? "Dueño" : "Barbero" + (b ? " (" + esc(b.nombre) + ")" : "")}</small></div>
          ${u.activo ? "" : `<span class="etiqueta inactivo">Inactivo</span>`}
          <div class="fila">
            <button class="btn chico borde" data-editar>Editar</button>
            ${u.usuario !== app.usuario.usuario ? `<button class="btn chico borde" data-sesiones>Cerrar sesiones</button><button class="btn chico borde" data-eliminar>Eliminar</button>` : `<span class="etiqueta">Vos</span>`}
          </div>
        </div>`;
    }).join("") || `<div class="vacio">No hay usuarios.</div>`;

    $("us-lista").querySelectorAll(".usuario-fila").forEach(f => {
      const u = r.usuarios.find(x => x.usuario === f.dataset.u);
      f.querySelector("[data-editar]").onclick = () => modalUsuario(u);
      const ses = f.querySelector("[data-sesiones]");
      if (ses) ses.onclick = async () => {
        if (!(await confirmar(`¿Cerrar la sesión de <strong>${esc(u.nombre)}</strong> en todos sus dispositivos?`, "Cerrar sesiones"))) return;
        const x = await api("usuario-cerrar-sesiones", { usuario: u.usuario });
        toast(x.ok ? "Sesiones cerradas" : (x.error || "Error"), !x.ok);
      };
      const del = f.querySelector("[data-eliminar]");
      if (del) del.onclick = async () => {
        if (!(await confirmar(`¿Eliminar el usuario <strong>${esc(u.usuario)}</strong>? Sus turnos e historial se conservan. Si es temporal, mejor desactivalo.`, "Eliminar", true))) return;
        const x = await api("usuario-eliminar", { usuario: u.usuario });
        toast(x.ok ? "Usuario eliminado" : (x.error || "Error"), !x.ok);
        if (x.ok) vistaUsuarios();
      };
    });
  }

  function modalUsuario(u) {
    const nuevo = !u;
    const barberos = app.config.barberos;
    const v = u || { usuario: "", nombre: "", rol: "barbero", barbero: barberos[0] && barberos[0].id, activo: true };
    const m = abrirModal({
      titulo: nuevo ? "Nuevo usuario" : "Editar usuario",
      cuerpo: `
        <div class="grilla-form">
          <div class="campo"><label for="mu-usuario">Usuario</label><input id="mu-usuario" value="${esc(v.usuario)}" ${nuevo ? "" : "disabled"} autocapitalize="none" spellcheck="false" placeholder="hugo"></div>
          <div class="campo"><label for="mu-nombre">Nombre</label><input id="mu-nombre" value="${esc(v.nombre)}" maxlength="40"></div>
          <div class="campo"><label for="mu-rol">Rol</label><select id="mu-rol"><option value="barbero" ${v.rol === "barbero" ? "selected" : ""}>Barbero</option><option value="dueno" ${v.rol === "dueno" ? "selected" : ""}>Dueño</option></select></div>
          <div class="campo" id="mu-barbero-campo"><label for="mu-barbero">Barbero</label><select id="mu-barbero">${barberos.map(b => `<option value="${esc(b.id)}" ${b.id === v.barbero ? "selected" : ""}>${esc(b.nombre)}${b.activo ? "" : " (inactivo)"}</option>`).join("")}</select></div>
        </div>
        <div class="campo"><label for="mu-clave">${nuevo ? "Contraseña" : "Nueva contraseña"} <small>${nuevo ? "(mínimo 6 caracteres)" : "(dejala vacía para no cambiarla)"}</small></label><input id="mu-clave" type="text" autocomplete="new-password" spellcheck="false"></div>
        <label class="switch"><input type="checkbox" id="mu-activo" ${v.activo ? "checked" : ""}> Usuario activo (puede entrar)</label>
        <div id="mu-mensaje" role="alert"></div>`,
      pie: `<button class="btn borde" data-cerrar>Cancelar</button><button class="btn" id="mu-guardar">Guardar</button>`
    });
    const toggleBarbero = () => { m.querySelector("#mu-barbero-campo").classList.toggle("oculto", m.querySelector("#mu-rol").value !== "barbero"); };
    m.querySelector("#mu-rol").onchange = toggleBarbero;
    toggleBarbero();

    m.querySelector("#mu-guardar").onclick = async (e) => {
      const datos = {
        usuario: m.querySelector("#mu-usuario").value.trim().toLowerCase(),
        nombre: m.querySelector("#mu-nombre").value.trim(),
        rol: m.querySelector("#mu-rol").value,
        barbero: m.querySelector("#mu-barbero").value,
        activo: m.querySelector("#mu-activo").checked,
        clave: m.querySelector("#mu-clave").value
      };
      e.target.disabled = true;
      const r = await api("usuario-guardar", { usuarioDatos: datos });
      e.target.disabled = false;
      if (!r.ok) { m.querySelector("#mu-mensaje").innerHTML = `<p class="mensaje error">${esc(r.error || "No se pudo guardar")}</p>`; return; }
      cerrarModal();
      toast(nuevo ? "Usuario creado" : "Usuario actualizado");
      vistaUsuarios();
    };
  }

  // ======================================================
  //  MI CUENTA
  // ======================================================
  function vistaCuenta() {
    $("contenido").innerHTML = `
      <div class="encabezado-seccion"><div><h2>Mi cuenta</h2><p>@${esc(app.usuario.usuario)} · ${esDuenio() ? "Dueño" : "Barbero"}</p></div></div>
      <form class="tarjeta" id="form-clave" novalidate style="max-width:460px">
        <h3>Cambiar contraseña</h3>
        <div style="display:grid;gap:12px">
          <div class="campo"><label for="cl-actual">Contraseña actual</label><input id="cl-actual" type="password" autocomplete="current-password"></div>
          <div class="campo"><label for="cl-nueva">Nueva contraseña</label><input id="cl-nueva" type="password" autocomplete="new-password"><span class="ayuda">Mínimo 6 caracteres.</span></div>
          <div class="campo"><label for="cl-repetir">Repetir nueva</label><input id="cl-repetir" type="password" autocomplete="new-password"></div>
          <div id="cl-mensaje" role="alert"></div>
          <button class="btn" type="submit">Cambiar contraseña</button>
        </div>
      </form>`;
    $("form-clave").onsubmit = async (e) => {
      e.preventDefault();
      const actual = $("cl-actual").value, nueva = $("cl-nueva").value;
      if (nueva.length < 6) { $("cl-mensaje").innerHTML = `<p class="mensaje error">La nueva contraseña debe tener al menos 6 caracteres.</p>`; return; }
      if (nueva !== $("cl-repetir").value) { $("cl-mensaje").innerHTML = `<p class="mensaje error">Las contraseñas nuevas no coinciden.</p>`; return; }
      const r = await api("clave-cambiar", { actual, nueva });
      $("cl-mensaje").innerHTML = r.ok ? `<p class="mensaje ok">Contraseña cambiada.</p>` : `<p class="mensaje error">${esc(r.error || "Error")}</p>`;
      if (r.ok) e.target.reset();
    };
  }

  // ---------- Inicio: retomar la sesión si sigue vigente ----------
  (async function iniciar() {
    const t = leerToken();
    if (!t) return;
    app.token = t;
    const r = await apiPost({ accion: "yo", token: t });
    if (r.ok) entrar(r.usuario);
    else { app.token = null; guardarToken(null); }
  })();
}
