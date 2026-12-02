/**
 * ============================================================
 *  YAHVÉ BARBERÍA - Lógica de turnos (sin dependencias de Google)
 * ============================================================
 *  Funciones "puras": reciben la configuración y los turnos y
 *  calculan disponibilidad. Las usa Codigo.gs, y la vista previa
 *  de la web usa una copia idéntica en el navegador.
 */

// Estados que OCUPAN el horario del barbero.
var ESTADOS_QUE_OCUPAN = ["reservado", "llego", "terminado"];

// Configuración inicial (se guarda en la hoja "Config" la primera vez
// y después se edita desde el panel del dueño).
function configPorDefecto() {
  return {
    negocio: {
      nombre: "Yahvé Barbería",
      direccion: "Av. 24 de Septiembre 1814, Córdoba",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Av.+24+de+Septiembre+1814,+C%C3%B3rdoba",
      instagram: "yahve.barberia",
      whatsapp: "543516009938"
    },
    servicios: [
      { id: "corte", nombre: "Corte", descripcion: "Corte a tu estilo, terminado con detalle.", precio: 10000, duracion: 45, activo: true },
      { id: "corte-barba", nombre: "Corte + barba", descripcion: "Corte completo y perfilado de barba.", precio: 20000, duracion: 60, activo: true }
    ],
    // Horario de cada barbero por semana (A/B) y día (0=dom ... 6=sáb):
    // [entrada, salida]. Día ausente = no trabaja.
    barberos: [
      {
        id: "hugo", nombre: "Hugo", foto: "", activo: true,
        horario: {
          A: { "1": ["11:00", "21:00"], "3": ["11:00", "21:00"], "4": ["14:00", "21:00"], "5": ["11:00", "18:00"], "6": ["14:00", "22:00"] },
          B: { "2": ["11:00", "21:00"], "4": ["11:00", "21:00"], "5": ["11:00", "18:00"], "6": ["10:00", "22:00"] }
        }
      },
      {
        id: "dylan", nombre: "Dylan", foto: "", activo: true,
        horario: {
          A: { "2": ["11:00", "21:00"], "4": ["11:00", "21:00"], "5": ["14:00", "21:00"], "6": ["10:00", "22:00"] },
          B: { "1": ["11:00", "21:00"], "3": ["11:00", "21:00"], "4": ["14:00", "21:00"], "5": ["14:00", "21:00"], "6": ["14:00", "22:00"] }
        }
      },
      { id: "barbero-3", nombre: "Barbero 3", foto: "", activo: false, horario: { A: {}, B: {} } },
      { id: "barbero-4", nombre: "Barbero 4", foto: "", activo: false, horario: { A: {}, B: {} } }
    ],
    semanaAInicio: "2026-11-30",  // un lunes que sea "semana A"
    bloqueMin: 15,                // la agenda avanza de a 15 minutos
    margenMin: 15,                // primer turno 15' después de entrar, libre 15' antes de salir
    toleranciaMin: 5,             // minutos de tolerancia de llegada
    diasAdelante: 21,             // cuántos días hacia adelante se puede reservar
    anticipacionMin: 30,          // no se puede reservar con menos de 30' de anticipación
    bloqueos: [],                 // ["2026-12-25", ...] días con el local cerrado
    excepciones: []               // [{ fecha, barbero, entrada, salida }] (entrada vacía = no trabaja ese día)
  };
}

function minutos(hhmm) {
  var p = String(hhmm).split(":");
  return Number(p[0]) * 60 + Number(p[1]);
}

function hhmm(min) {
  var h = Math.floor(min / 60), m = min % 60;
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}

// Día de la semana de "YYYY-MM-DD" (0=domingo) sin problemas de zona horaria.
function diaDeSemana(fechaISO) {
  return new Date(fechaISO + "T12:00:00Z").getUTCDay();
}

function sumarDias(fechaISO, dias) {
  var d = new Date(fechaISO + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// "A" o "B" según cuántas semanas pasaron desde semanaAInicio.
function semanaDe(fechaISO, semanaAInicio) {
  var lunes = sumarDias(fechaISO, -((diaDeSemana(fechaISO) + 6) % 7));
  var base = sumarDias(semanaAInicio, -((diaDeSemana(semanaAInicio) + 6) % 7));
  var semanas = Math.round((new Date(lunes + "T12:00:00Z") - new Date(base + "T12:00:00Z")) / (7 * 86400000));
  return ((semanas % 2) + 2) % 2 === 0 ? "A" : "B";
}

// Jornada del barbero ese día: { entrada, salida } en minutos, o null si no trabaja.
function jornadaDe(config, barbero, fechaISO) {
  if (!barbero.activo) return null;
  if (diaDeSemana(fechaISO) === 0) return null;                       // domingo cerrado
  if ((config.bloqueos || []).indexOf(fechaISO) !== -1) return null;  // feriado / cierre

  var exc = (config.excepciones || []).filter(function (e) {
    return e.fecha === fechaISO && e.barbero === barbero.id;
  })[0];
  if (exc) {
    if (!exc.entrada || !exc.salida) return null;
    return { entrada: minutos(exc.entrada), salida: minutos(exc.salida) };
  }

  var semana = semanaDe(fechaISO, config.semanaAInicio);
  var dia = (barbero.horario && barbero.horario[semana] || {})[String(diaDeSemana(fechaISO))];
  if (!dia || !dia[0] || !dia[1]) return null;
  return { entrada: minutos(dia[0]), salida: minutos(dia[1]) };
}

function servicioPorId(config, id) {
  return (config.servicios || []).filter(function (s) { return s.id === id; })[0] || null;
}

function barberoPorId(config, id) {
  return (config.barberos || []).filter(function (b) { return b.id === id; })[0] || null;
}

function ocupaHorario(turno) {
  return ESTADOS_QUE_OCUPAN.indexOf(turno.estado || "reservado") !== -1;
}

/**
 * Horarios libres para un servicio en una fecha.
 *  barberoId: id del barbero o "cualquiera"
 *  ahoraFecha / ahoraMin: fecha y minuto actuales (para no ofrecer horarios pasados)
 *  ignorarTurnoId: al mover un turno, que no choque consigo mismo
 * Devuelve [{ hora: "11:15", barberos: ["hugo", "dylan"] }, ...]
 */
function disponibilidad(config, turnos, fechaISO, servicioId, barberoId, ahoraFecha, ahoraMin, ignorarTurnoId) {
  var servicio = servicioPorId(config, servicioId);
  if (!servicio) return [];
  var dur = Number(servicio.duracion) || 45;
  var paso = Number(config.bloqueMin) || 15;
  var margen = Number(config.margenMin) || 0;
  var minimo = -1;
  if (ahoraFecha === fechaISO) minimo = ahoraMin + (Number(config.anticipacionMin) || 0);
  if (ahoraFecha && fechaISO < ahoraFecha) return [];

  var porHora = {};
  (config.barberos || []).forEach(function (b) {
    if (barberoId && barberoId !== "cualquiera" && b.id !== barberoId) return;
    var j = jornadaDe(config, b, fechaISO);
    if (!j) return;

    var ocupados = turnos.filter(function (t) {
      return t.fecha === fechaISO && t.barbero === b.id && ocupaHorario(t) && t.id !== ignorarTurnoId;
    }).map(function (t) {
      var ini = minutos(t.hora);
      return [ini, ini + (Number(t.duracion) || 45)];
    });

    for (var t = j.entrada + margen; t + dur <= j.salida - margen; t += paso) {
      if (t < minimo) continue;
      var choca = ocupados.some(function (o) { return t < o[1] && t + dur > o[0]; });
      if (choca) continue;
      var h = hhmm(t);
      (porHora[h] = porHora[h] || []).push(b.id);
    }
  });

  return Object.keys(porHora).sort().map(function (h) {
    return { hora: h, barberos: porHora[h] };
  });
}

// Para "cualquiera disponible": el barbero con menos turnos ese día.
function elegirBarbero(candidatos, turnos, fechaISO) {
  var cuenta = function (id) {
    return turnos.filter(function (t) { return t.fecha === fechaISO && t.barbero === id && ocupaHorario(t); }).length;
  };
  return candidatos.slice().sort(function (a, b) { return cuenta(a) - cuenta(b); })[0];
}

// Teléfono argentino -> "549" + área + número (10 dígitos), o "" si no es válido.
function normalizarTelefono(valor) {
  var d = String(valor || "").replace(/\D/g, "");
  if (d.indexOf("549") === 0) d = d.slice(3);
  else if (d.indexOf("54") === 0) d = d.slice(2);
  if (d.indexOf("0") === 0) d = d.slice(1);
  return d.length === 10 ? "549" + d : "";
}

// Config pública (lo que ve el cliente, sin horarios internos).
function configPublica(config) {
  return {
    negocio: config.negocio,
    servicios: (config.servicios || []).filter(function (s) { return s.activo; }),
    barberos: (config.barberos || []).filter(function (b) { return b.activo; })
      .map(function (b) { return { id: b.id, nombre: b.nombre, foto: b.foto || "" }; }),
    toleranciaMin: config.toleranciaMin,
    diasAdelante: config.diasAdelante
  };
}
