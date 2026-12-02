// ======================================
// YAHVÉ BARBERÍA - reserva de turnos (cliente)
// ======================================
{
  const { apiGet, apiPost, esc, pesos, fechaLarga, avatar } = window.YahveAPI;
  const $ = (id) => document.getElementById(id);

  const estado = {
    config: null,
    servicio: null,
    barbero: "cualquiera",
    fecha: null,
    hora: null,
    dias: [],
    slots: []
  };
  let consulta = 0; // evita pisar respuestas viejas

  const form = $("form-reserva");
  const btn = $("btn-confirmar");

  const iconoTodos = `<span class="avatar todos" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M15.5 14.6c2.6-.3 4.9 1.3 5.8 4.4"/></svg></span>`;

  // ---------- Datos del local ----------
  function pintarNegocio(n) {
    $("txt-direccion").textContent = n.direccion.replace(/, Córdoba$/, "");
    $("info-direccion").textContent = n.direccion;
    $("link-mapa").href = n.mapsUrl;
    $("info-mapa").href = n.mapsUrl;
    $("txt-instagram").textContent = "@" + n.instagram;
    $("link-instagram").href = "https://www.instagram.com/" + n.instagram;
    $("info-whatsapp").href = "https://wa.me/" + n.whatsapp;
  }

  function errorGeneral() {
    const n = window.YAHVE.NEGOCIO;
    form.innerHTML = `
      <div class="vacio">
        <p><strong>No pudimos cargar la agenda en este momento.</strong></p>
        <p>Pedinos tu turno por WhatsApp y te lo reservamos.</p>
        <p><a class="btn" href="https://wa.me/${esc(n.whatsapp)}?text=${encodeURIComponent("¡Hola! Quiero sacar un turno.")}" target="_blank" rel="noopener">Pedir turno por WhatsApp</a></p>
      </div>`;
    $("resumen-barra").classList.add("oculto");
  }

  // ---------- 1. Servicios ----------
  function pintarServicios() {
    const lista = estado.config.servicios;
    $("lista-servicios").innerHTML = lista.map(s => `
      <button type="button" class="opcion" role="radio" aria-checked="${s.id === estado.servicio}" data-id="${esc(s.id)}">
        <span class="opcion-nombre">${esc(s.nombre)}</span>
        <span class="opcion-desc">${esc(s.descripcion || "")}</span>
        <span class="opcion-pie"><span class="opcion-precio">${pesos(s.precio)}</span><span class="opcion-dur">${esc(s.duracion)} min</span></span>
      </button>`).join("");
  }

  $("lista-servicios").addEventListener("click", (e) => {
    const b = e.target.closest(".opcion");
    if (!b) return;
    estado.servicio = b.dataset.id;
    pintarServicios();
    cambiarFiltro();
  });

  // ---------- 2. Barberos ----------
  function pintarBarberos() {
    const items = [{ id: "cualquiera", nombre: "Cualquiera", nota: "El primero libre" }]
      .concat(estado.config.barberos.map(b => Object.assign({ nota: "" }, b)));
    $("lista-barberos").innerHTML = items.map(b => `
      <button type="button" class="barbero" role="radio" aria-checked="${b.id === estado.barbero}" data-id="${esc(b.id)}">
        ${b.id === "cualquiera" ? iconoTodos : avatar(b)}
        <b>${esc(b.nombre)}</b>
        ${b.nota ? `<small>${esc(b.nota)}</small>` : ""}
      </button>`).join("");
  }

  $("lista-barberos").addEventListener("click", (e) => {
    const b = e.target.closest(".barbero");
    if (!b) return;
    estado.barbero = b.dataset.id;
    pintarBarberos();
    cambiarFiltro();
  });

  // Cuando cambia servicio o barbero, se recalculan días y horarios.
  async function cambiarFiltro() {
    estado.hora = null;
    actualizarResumen();
    if (!estado.servicio) return;
    const id = ++consulta;
    $("lista-dias").innerHTML = `<div class="cargando"><span class="ruedita"></span>Buscando días con lugar…</div>`;
    $("lista-horas").innerHTML = "";
    const r = await apiGet({ accion: "dias", servicio: estado.servicio, barbero: estado.barbero });
    if (id !== consulta) return;
    if (!r.ok) {
      $("lista-dias").innerHTML = `<div class="vacio">No pudimos ver la disponibilidad. Probá de nuevo en un momento.</div>`;
      return;
    }
    estado.dias = r.dias;
    // Mantener el día elegido si sigue teniendo lugar; si no, el primero con lugar.
    const sigue = r.dias.find(d => d.fecha === estado.fecha && d.libres > 0);
    const primero = r.dias.find(d => d.libres > 0);
    estado.fecha = sigue ? sigue.fecha : (primero ? primero.fecha : null);
    pintarDias();
    if (estado.fecha) cargarHoras();
    else $("lista-horas").innerHTML = `<div class="vacio">No quedan horarios libres en los próximos días. Probá con otro barbero o escribinos por WhatsApp.</div>`;
  }

  // ---------- 3. Días y horarios ----------
  const fmtDia = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });
  const fmtMes = new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" });

  function pintarDias() {
    $("lista-dias").innerHTML = estado.dias.map((d, i) => {
      const f = new Date(d.fecha + "T12:00:00Z");
      const nombre = i === 0 ? "Hoy" : i === 1 ? "Mañana" : fmtDia.format(f).replace(".", "");
      const domingo = f.getUTCDay() === 0;
      const nota = d.libres > 0 ? fmtMes.format(f).replace(".", "") : (domingo ? "Cerrado" : "Sin lugar");
      return `
        <button type="button" class="dia" role="radio" data-fecha="${d.fecha}" aria-checked="${d.fecha === estado.fecha}"
          ${d.libres > 0 ? "" : "disabled"} aria-label="${esc(fechaLarga(d.fecha))}${d.libres > 0 ? "" : ", " + nota}">
          <span>${esc(nombre)}</span><b>${f.getUTCDate()}</b><small>${esc(nota)}</small>
        </button>`;
    }).join("");
    // Mover solo la tira de días (no la página) para que se vea el día elegido
    const tira = $("lista-dias");
    const elegido = tira.querySelector('[aria-checked="true"]');
    if (elegido && (elegido.offsetLeft < tira.scrollLeft || elegido.offsetLeft + elegido.offsetWidth > tira.scrollLeft + tira.clientWidth)) {
      tira.scrollLeft = elegido.offsetLeft - tira.offsetLeft - 8;
    }
  }

  $("lista-dias").addEventListener("click", (e) => {
    const b = e.target.closest(".dia");
    if (!b || b.disabled) return;
    estado.fecha = b.dataset.fecha;
    estado.hora = null;
    pintarDias();
    cargarHoras();
    actualizarResumen();
  });

  async function cargarHoras() {
    const id = ++consulta;
    $("lista-horas").innerHTML = `<div class="cargando"><span class="ruedita"></span>Buscando horarios…</div>`;
    const r = await apiGet({ accion: "disponibilidad", fecha: estado.fecha, servicio: estado.servicio, barbero: estado.barbero });
    if (id !== consulta) return;
    if (!r.ok) {
      $("lista-horas").innerHTML = `<div class="vacio">No pudimos cargar los horarios. Probá de nuevo.</div>`;
      return;
    }
    estado.slots = r.slots;
    pintarHoras();
  }

  function pintarHoras() {
    if (estado.slots.length === 0) {
      $("lista-horas").innerHTML = `<div class="vacio">Ese día ya no quedan horarios. Elegí otro día.</div>`;
      return;
    }
    const franjas = [
      ["Mañana", s => s.hora < "13:00"],
      ["Siesta", s => s.hora >= "13:00" && s.hora < "17:00"],
      ["Tarde y noche", s => s.hora >= "17:00"]
    ];
    $("lista-horas").innerHTML = franjas.map(([titulo, filtro]) => {
      const grupo = estado.slots.filter(filtro);
      if (!grupo.length) return "";
      return `<p class="franja">${titulo}</p><div class="horas" role="radiogroup" aria-label="${titulo}">` +
        grupo.map(s => `<button type="button" class="hora" role="radio" aria-checked="${s.hora === estado.hora}" data-hora="${s.hora}">${s.hora}</button>`).join("") +
        `</div>`;
    }).join("");
  }

  $("lista-horas").addEventListener("click", (e) => {
    const b = e.target.closest(".hora");
    if (!b) return;
    estado.hora = b.dataset.hora;
    pintarHoras();
    actualizarResumen();
    limpiarMensaje();
  });

  // ---------- Resumen y validación ----------
  function servicioActual() {
    return estado.config && estado.config.servicios.find(s => s.id === estado.servicio);
  }
  function barberoActual() {
    return estado.config && estado.config.barberos.find(b => b.id === estado.barbero);
  }

  function actualizarResumen() {
    const s = servicioActual();
    if (!s) {
      $("resumen-texto").textContent = "Elegí un servicio para empezar.";
      $("resumen-total").textContent = "";
      btn.disabled = true;
      return;
    }
    const b = barberoActual();
    const partes = [`<b>${esc(s.nombre)}</b>`, b ? `con ${esc(b.nombre)}` : "con el primero libre"];
    if (estado.fecha) partes.push(esc(fechaLarga(estado.fecha)));
    partes.push(estado.hora ? `<b>${estado.hora} h</b>` : "elegí un horario");
    $("resumen-texto").innerHTML = partes.join(" · ");
    $("resumen-total").textContent = pesos(s.precio);
    btn.disabled = !(estado.servicio && estado.fecha && estado.hora);
  }

  function telefonoValido(v) {
    let d = String(v).replace(/\D/g, "");
    if (d.startsWith("549")) d = d.slice(3);
    else if (d.startsWith("54")) d = d.slice(2);
    if (d.startsWith("0")) d = d.slice(1);
    return d.length === 10;
  }

  function mostrarMensaje(html, tipo = "error") {
    $("mensaje-form").innerHTML = `<p class="mensaje ${tipo}">${html}</p>`;
  }
  function limpiarMensaje() { $("mensaje-form").innerHTML = ""; }

  function marcarError(id, mal) {
    $(id).closest(".campo").classList.toggle("error", mal);
    if (mal) $(id).setAttribute("aria-invalid", "true"); else $(id).removeAttribute("aria-invalid");
  }

  function validar() {
    const nombre = $("nombre").value.trim();
    const apellido = $("apellido").value.trim();
    const tel = $("telefono").value.trim();
    const email = $("email").value.trim();
    marcarError("nombre", nombre.length < 2);
    marcarError("apellido", apellido.length < 2);
    marcarError("telefono", !telefonoValido(tel));
    marcarError("email", !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

    if (nombre.length < 2) return ["nombre", "Escribí tu nombre."];
    if (apellido.length < 2) return ["apellido", "Escribí tu apellido."];
    if (!telefonoValido(tel)) return ["telefono", "Revisá el WhatsApp: código de área y número, sin 0 ni 15 (ej. 351 600 9938)."];
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ["email", "El email parece tener un error."];
    if (!$("tolerancia").checked) return ["tolerancia", "Para reservar, aceptá la tolerancia de llegada."];
    return null;
  }

  ["nombre", "apellido", "telefono", "email"].forEach(id => $(id).addEventListener("input", () => {
    if ($(id).closest(".campo").classList.contains("error")) validar();
  }));

  // ---------- Envío ----------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!(estado.servicio && estado.fecha && estado.hora)) return;
    const error = validar();
    if (error) {
      mostrarMensaje(esc(error[1]));
      $(error[0]).focus();
      $(error[0]).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    btn.disabled = true;
    btn.textContent = "Reservando…";
    const r = await apiPost({
      accion: "reservar",
      servicio: estado.servicio,
      barbero: estado.barbero,
      fecha: estado.fecha,
      hora: estado.hora,
      nombre: $("nombre").value.trim(),
      apellido: $("apellido").value.trim(),
      telefono: $("telefono").value.trim(),
      email: $("email").value.trim(),
      aceptaTolerancia: $("tolerancia").checked
    });
    btn.textContent = "Confirmar turno";
    actualizarResumen();

    if (r.ok) return mostrarConfirmacion(r.turno);

    if (r.motivo === "ocupado") {
      mostrarMensaje(`Justo alguien reservó las <strong>${esc(estado.hora)}</strong>. Elegí otro horario.`);
      estado.hora = null;
      actualizarResumen();
      await cargarHoras();
      $("lista-horas").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const n = estado.config.negocio;
    mostrarMensaje(`${esc(r.error || "No pudimos reservar.")} Si sigue fallando, <a href="https://wa.me/${esc(n.whatsapp)}" target="_blank" rel="noopener">pedí el turno por WhatsApp</a>.`);
  });

  // ---------- Confirmación ----------
  function enlaceCalendario(t, n) {
    const [h, m] = t.hora.split(":").map(Number);
    const ini = t.fecha.replace(/-/g, "") + "T" + String(h).padStart(2, "0") + String(m).padStart(2, "0") + "00";
    const fin = new Date(Date.UTC(2000, 0, 1, h, m + (servicioActual() ? Number(servicioActual().duracion) : 45)));
    const finTxt = t.fecha.replace(/-/g, "") + "T" + String(fin.getUTCHours()).padStart(2, "0") + String(fin.getUTCMinutes()).padStart(2, "0") + "00";
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: `${t.servicioNombre} en ${n.nombre}`,
      dates: `${ini}/${finTxt}`,
      ctz: "America/Argentina/Cordoba",
      location: n.direccion,
      details: `Con ${t.barbero.nombre}. Tolerancia de ${t.toleranciaMin} minutos.`
    });
    return "https://calendar.google.com/calendar/render?" + p.toString();
  }

  function mostrarConfirmacion(t) {
    const n = estado.config.negocio;
    const nombre = $("nombre").value.trim();
    const mensajeWA = `¡Hola! Soy ${nombre} ${$("apellido").value.trim()}. Reservé un turno en ${n.nombre}:
• ${t.servicioNombre} con ${t.barbero.nombre}
• ${fechaLarga(t.fecha)} a las ${t.hora}
Sé que tengo ${t.toleranciaMin} minutos de tolerancia.`;

    $("confirmacion").innerHTML = `
      <div class="ticket">
        <div class="ticket-cab">
          <div class="tilde"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg></div>
          <h2>¡Listo, ${esc(nombre)}!</h2>
          <p>Tu turno quedó reservado.</p>
        </div>
        <div class="ticket-cuerpo">
          <div class="ticket-barbero">
            ${avatar(t.barbero)}
            <div><small>Te atiende</small><b>${esc(t.barbero.nombre)}</b></div>
          </div>
          <dl>
            <dt>Servicio</dt><dd>${esc(t.servicioNombre)}</dd>
            <dt>Día</dt><dd>${esc(fechaLarga(t.fecha))}</dd>
            <dt>Hora</dt><dd>${esc(t.hora)} h</dd>
            <dt>Dirección</dt><dd>${esc(n.direccion)}</dd>
          </dl>
          <dl class="total"><dt>A pagar en el local</dt><dd>${pesos(t.precio)}</dd></dl>
          <p class="aviso"><span><strong>Tenés ${esc(t.toleranciaMin)} minutos de tolerancia.</strong> Pasado ese tiempo, el turno se cae y queda libre para otro cliente.</span></p>
        </div>
        <div class="ticket-corte"></div>
        <div class="ticket-cuerpo" style="padding-bottom:8px">
          <p style="margin:0;text-align:center;font-weight:700">Te invitamos a ver nuestro catálogo de productos.</p>
        </div>
        <div class="ticket-acciones">
          <a class="btn verde" href="https://wa.me/${esc(n.whatsapp)}?text=${encodeURIComponent(mensajeWA)}" target="_blank" rel="noopener">Avisar por WhatsApp</a>
          <a class="btn borde" href="https://www.instagram.com/${esc(n.instagram)}" target="_blank" rel="noopener">Ver productos en Instagram</a>
          <a class="btn borde" href="${esc(enlaceCalendario(t, n))}" target="_blank" rel="noopener">Agregar a Google Calendar</a>
          <button type="button" class="btn borde" id="btn-otro">Reservar otro turno</button>
        </div>
      </div>`;
    form.classList.add("oculto");
    $("resumen-barra").classList.add("oculto");
    $("confirmacion").classList.remove("oculto");
    $("confirmacion").scrollIntoView({ behavior: "smooth", block: "start" });

    $("btn-otro").addEventListener("click", () => {
      $("confirmacion").classList.add("oculto");
      form.classList.remove("oculto");
      $("resumen-barra").classList.remove("oculto");
      $("tolerancia").checked = false;
      limpiarMensaje();
      cambiarFiltro();
      $("reservar").scrollIntoView({ behavior: "smooth" });
    });
  }

  // ---------- Inicio ----------
  async function iniciar() {
    pintarNegocio(window.YAHVE.NEGOCIO);
    const r = await apiGet({ accion: "config" });
    if (!r.ok || !r.config || !r.config.servicios.length) return errorGeneral();
    estado.config = r.config;
    pintarNegocio(r.config.negocio);
    document.querySelectorAll(".txt-tolerancia").forEach(el => { el.textContent = r.config.toleranciaMin; });

    // Link directo a un servicio o barbero: agenda.html?servicio=corte&barbero=hugo
    const p = new URLSearchParams(location.search);
    estado.servicio = r.config.servicios.some(s => s.id === p.get("servicio")) ? p.get("servicio") : r.config.servicios[0].id;
    if (r.config.barberos.some(b => b.id === p.get("barbero"))) estado.barbero = p.get("barbero");

    pintarServicios();
    pintarBarberos();
    cambiarFiltro();
  }

  iniciar();
}
