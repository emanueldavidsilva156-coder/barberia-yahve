// ======================================
// SISTEMA DE TURNOS - BARBERIA YAHVE
// ======================================

// 🔗 URL de tu Google Apps Script (Parte B de la guía).
// Pegá acá la URL que termina en /exec cuando despliegues el script.
// Mientras quede en "" el sitio funciona igual, pero NO se guarda en la planilla
// y por lo tanto NO se envía el recordatorio por email.
const URL_RESERVAS = "https://script.google.com/macros/s/AKfycbzjVLCXNCEaB5DcRzLMPw4PIkdLTCRHzhxqZj5BJFRdUHbrHB_NPH62ATwNOVO2KEmy/exec";
const RUTA_SERVICIOS_JSON = window.location.pathname.includes('/secciones-de-la-pagina/')
  ? '../data/servicios.json'
  : './data/servicios.json';

document.addEventListener("DOMContentLoaded", function () {

  const form = document.querySelector("form");

  // Si esta página no tiene el formulario de agenda, no hacemos nada.
  // (app.js se carga en varias páginas, así evitamos errores.)
  if (!form || !document.getElementById("servicio")) return;

  const servicio = document.getElementById("servicio");
  const fecha = document.getElementById("fecha");
  const hora = document.getElementById("hora");
  const telefono = document.getElementById("telefono");
  const email = document.getElementById("email");
  const resumen = document.getElementById("resumen-turno");
  const precioServicio = document.getElementById("precio-servicio");
  const avisoFecha = document.getElementById("aviso-fecha");
  const serviciosDisponibles = document.getElementById("servicios-disponibles");
  const toastEl = document.getElementById("toast-confirmacion");

  // =========================
  // PRECIOS
  // =========================
  const precios = {
    corte: 10000,
    barba: 7500,
    color: 7500,
    combo: 20000
  };

  // Formato de moneda argentino: 10000 -> "$10.000"
  const formatoMoneda = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  });

  // Formato de fecha legible: "lunes, 1 de junio de 2026"
  const formatoFecha = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  // Devuelve el texto que ve el cliente en un <select> (no el "value" interno)
  function textoSeleccionado(select) {
    return select.options[select.selectedIndex].text;
  }

  // Convierte "YYYY-MM-DD" en un objeto Date en horario LOCAL (sin corrimiento por zona horaria)
  function fechaDesdeInput(valor) {
    const [anio, mes, diaDelMes] = valor.split("-").map(Number);
    return new Date(anio, mes - 1, diaDelMes);
  }

  // Fecha de hoy en formato "YYYY-MM-DD" (para no permitir reservar en el pasado)
  function hoyISO() {
    const ahora = new Date();
    ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
    return ahora.toISOString().slice(0, 10);
  }

  // No permitir elegir días pasados: la fecha mínima es hoy
  fecha.min = hoyISO();

  // =========================
  // MOSTRAR PRECIO AL ELEGIR SERVICIO
  // =========================
  servicio.addEventListener("change", function () {
    const precio = precios[this.value];
    precioServicio.textContent = precio
      ? `Precio del servicio: ${formatoMoneda.format(precio)}`
      : "";
  });

  // =========================
  // HORARIOS DINÁMICOS SEGÚN LA FECHA ELEGIDA
  // Domingo: cerrado. Sábado: solo turno mañana (hasta las 12:00).
  // =========================
  fecha.addEventListener("change", function () {
    avisoFecha.textContent = "";
    avisoFecha.classList.remove("text-danger");

    if (!this.value) return;

    const diaSemana = fechaDesdeInput(this.value).getDay(); // 0=domingo ... 6=sábado

    // Domingo cerrado
    if (diaSemana === 0) {
      avisoFecha.textContent = "🚫 Los domingos no atendemos. Elegí otro día.";
      avisoFecha.classList.add("text-danger");
      hora.value = "";
      return;
    }

    const esSabado = diaSemana === 6;
    if (esSabado) {
      avisoFecha.textContent = "ℹ️ Los sábados atendemos solo por la mañana (hasta las 12:00).";
    }

    // Habilitar/deshabilitar horarios según el día
    for (const option of hora.options) {
      if (!option.value) continue; // saltea el "-- Selecciona --"
      option.disabled = esSabado && option.value >= "15:00";
    }

    // Si el horario elegido quedó deshabilitado, lo limpiamos
    if (hora.selectedOptions[0] && hora.selectedOptions[0].disabled) {
      hora.value = "";
    }
  });

  // =========================
  // VALIDACIONES
  // =========================
  function telefonoValido(valor) {
    const limpio = valor.replace(/[\s\-()]/g, "");
    return /^\+?\d{8,15}$/.test(limpio); // 8 a 15 dígitos, opcional + al inicio
  }

  function emailValido(valor) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
  }

  // Muestra un mensaje (error o éxito) dentro de la página, sin alert
  function mostrarMensaje(texto, tipo = "danger") {
    resumen.innerHTML = `<div class="alert alert-${tipo} mt-3" role="alert">${texto}</div>`;
  }

  // =========================
  // EVITAR TURNOS DUPLICADOS (mismo día y hora)
  // =========================
  function turnoYaReservado(turnos, fechaValor, horaValor) {
    return turnos.some(t => t.fecha === fechaValor && t.hora === horaValor);
  }

  // =========================
  // ENVIAR EL TURNO A GOOGLE SHEETS (para el recordatorio por email)
  // No bloquea la confirmación: si falla o no está configurado, el turno
  // igual se confirma y se abre WhatsApp.
  // =========================
  function mostrarToastConfirmacion() {
    if (!toastEl) return;
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
  }

  async function cargarServiciosDesdeJSON() {
    if (!serviciosDisponibles) return;
    serviciosDisponibles.innerHTML = `<div class="alert alert-info">Cargando servicios disponibles desde JSON...</div>`;

    try {
      const response = await fetch(RUTA_SERVICIOS_JSON);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const datos = await response.json();
      if (!Array.isArray(datos)) throw new Error("Formato JSON inválido");

      servicio.innerHTML = `<option value="">-- Selecciona un servicio --</option>`;
      serviciosDisponibles.innerHTML = datos.map(s => {
        precios[s.id] = s.price;
        return `
          <div class="col">
            <div class="card h-100 shadow-sm">
              <div class="card-body">
                <h5 class="card-title">${s.name}</h5>
                <p class="card-text">${s.description}</p>
                <p class="fw-bold mb-0">${formatoMoneda.format(s.price)}</p>
              </div>
            </div>
          </div>`;
      }).join("");

      datos.forEach(item => {
        servicio.innerHTML += `<option value="${item.id}">${item.name}</option>`;
      });
    } catch (_error) {
      serviciosDisponibles.innerHTML = `
        <div class="alert alert-warning">
          No se pudieron cargar los servicios desde JSON. El formulario continuará funcionando con los datos disponibles.
        </div>`;
      servicio.innerHTML = `
        <option value="">-- Selecciona un servicio --</option>
        <option value="corte">Corte de cabello</option>
        <option value="barba">Perfilado de barba</option>
        <option value="color">Coloración / Decoloración</option>
        <option value="combo">Corte + Barba</option>`;
    }
  }

  cargarServiciosDesdeJSON();

  async function guardarEnPlanilla(turno) {
    if (!URL_RESERVAS) return; // todavía no configuraste la URL
    try {
      await fetch(URL_RESERVAS, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(turno)
      });
    } catch (_error) {
      // Se ignoran los errores para no usar la consola en el entregable.
    }
  }

  // =========================
  // ENVÍO DEL FORMULARIO
  // =========================
  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    // 1) Campos obligatorios
    if (!servicio.value || !fecha.value || !hora.value || !telefono.value || !email.value) {
      mostrarMensaje("⚠️ Por favor completá todos los campos para reservar tu turno.");
      return;
    }

    // 2) No permitir domingos
    if (fechaDesdeInput(fecha.value).getDay() === 0) {
      mostrarMensaje("🚫 Los domingos no atendemos. Elegí otro día.");
      fecha.focus();
      return;
    }

    // 3) Validar teléfono y email
    if (!telefonoValido(telefono.value)) {
      mostrarMensaje("📱 Ingresá un número de teléfono válido (ej: +54 9 351 6009938).");
      telefono.focus();
      return;
    }
    if (!emailValido(email.value)) {
      mostrarMensaje("📧 Ingresá un email válido para enviarte el recordatorio.");
      email.focus();
      return;
    }

    // 4) Evitar turnos duplicados
    const turnosGuardados = JSON.parse(localStorage.getItem("turnos")) || [];
    if (turnoYaReservado(turnosGuardados, fecha.value, hora.value)) {
      mostrarMensaje(
        `❌ El turno del <strong>${formatoFecha.format(fechaDesdeInput(fecha.value))}</strong> a las <strong>${hora.value}</strong> ya está ocupado. Elegí otro horario.`
      );
      return;
    }

    // 5) Armar el turno
    const turno = {
      servicio: servicio.value,
      servicioNombre: textoSeleccionado(servicio),
      fecha: fecha.value,                                       // "YYYY-MM-DD" (lo usa el recordatorio)
      fechaNombre: formatoFecha.format(fechaDesdeInput(fecha.value)),
      hora: hora.value,
      telefono: telefono.value,
      email: email.value,
      precio: precios[servicio.value],
      creado: new Date().toISOString()
    };

    // 6) Guardar localmente y enviar a la planilla de Google
    turnosGuardados.push(turno);
    localStorage.setItem("turnos", JSON.stringify(turnosGuardados));
    await guardarEnPlanilla(turno);

    // 7) Resumen visual
    resumen.innerHTML = `
      <div class="card p-3 shadow mt-3">
        <h5>💈 ¡Turno Confirmado!</h5>
        <p><strong>Servicio:</strong> ${turno.servicioNombre}</p>
        <p><strong>Día:</strong> ${turno.fechaNombre}</p>
        <p><strong>Hora:</strong> ${turno.hora}</p>
        <p><strong>Teléfono:</strong> ${turno.telefono}</p>
        <p><strong>Email:</strong> ${turno.email}</p>
        <p><strong>Total:</strong> ${formatoMoneda.format(turno.precio)}</p>
        <p class="mb-0 text-muted">Te enviaremos un recordatorio por email el día anterior 📧</p>
      </div>
    `;
    resumen.scrollIntoView({ behavior: "smooth", block: "center" });
    mostrarToastConfirmacion();

    // 8) Mensaje automático de WhatsApp
    const mensaje = `¡Hola! Quiero confirmar mi turno en Barbería YAHVE:
• Servicio: ${turno.servicioNombre}
• Día: ${turno.fechaNombre}
• Hora: ${turno.hora}
• Teléfono: ${turno.telefono}
• Total: ${formatoMoneda.format(turno.precio)}`;

    window.open(
      `https://wa.me/543516009938?text=${encodeURIComponent(mensaje)}`,
      "_blank"
    );

    // 9) Limpiar el formulario
    form.reset();
    precioServicio.textContent = "";
    avisoFecha.textContent = "";
  });

});
