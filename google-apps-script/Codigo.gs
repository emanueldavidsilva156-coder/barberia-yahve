/**
 * ============================================================
 *  BARBERIA YAHVE - Backend de turnos con Google Apps Script
 * ============================================================
 *
 *  Este script hace DOS cosas:
 *   1) doPost(e): recibe los turnos que envía la web y los anota en la planilla.
 *   2) enviarRecordatorios(): se ejecuta solo cada día y envía un email a
 *      quien tenga turno AL DÍA SIGUIENTE.
 *
 *  👉 Seguí los pasos del archivo INSTRUCCIONES.md para ponerlo en marcha.
 */

// Nombre de la pestaña (hoja) donde se guardan los turnos.
const NOMBRE_HOJA = "Turnos";

// Encabezados de las columnas (orden en que se guardan los datos).
const ENCABEZADOS = [
  "creado", "servicio", "servicioNombre", "fecha", "hora",
  "telefono", "email", "precio", "recordatorioEnviado"
];

/**
 * Recibe el turno desde la web (fetch POST) y lo agrega como una fila.
 */
function doPost(e) {
  try {
    const datos = JSON.parse(e.postData.contents);
    const hoja = obtenerHoja();

    hoja.appendRow([
      datos.creado || new Date().toISOString(),
      datos.servicio || "",
      datos.servicioNombre || "",
      datos.fecha || "",
      datos.hora || "",
      datos.telefono || "",
      datos.email || "",
      datos.precio || "",
      "NO" // recordatorio todavía no enviado
    ]);

    return respuestaJSON({ ok: true });
  } catch (error) {
    return respuestaJSON({ ok: false, error: String(error) });
  }
}

/**
 * Se ejecuta automáticamente una vez por día (disparador por tiempo).
 * Busca los turnos de MAÑANA y envía el recordatorio por email.
 */
function enviarRecordatorios() {
  const hoja = obtenerHoja();
  const filas = hoja.getDataRange().getValues();
  if (filas.length < 2) return; // solo encabezados, no hay turnos

  const zona = Session.getScriptTimeZone();
  const maniana = new Date();
  maniana.setDate(maniana.getDate() + 1);
  const fechaManiana = Utilities.formatDate(maniana, zona, "yyyy-MM-dd");

  // Índices de columnas según ENCABEZADOS
  const col = {};
  ENCABEZADOS.forEach((nombre, i) => (col[nombre] = i));

  // Recorremos desde la fila 1 (la 0 son los encabezados)
  for (let i = 1; i < filas.length; i++) {
    const fila = filas[i];
    const fechaTurno = formatearFechaCelda(fila[col.fecha], zona);
    const yaEnviado = String(fila[col.recordatorioEnviado]).toUpperCase() === "SI";

    if (fechaTurno === fechaManiana && !yaEnviado) {
      const email = fila[col.email];
      if (!email) continue;

      const horaTurno = formatearHoraCelda(fila[col.hora], zona);

      const asunto = "💈 Recordatorio de tu turno en Barbería YAHVE";
      const cuerpo =
        "¡Hola!\n\n" +
        "Te recordamos que mañana tenés tu turno en Barbería YAHVE:\n\n" +
        "• Servicio: " + fila[col.servicioNombre] + "\n" +
        "• Fecha: " + fechaTurno + "\n" +
        "• Hora: " + horaTurno + "\n\n" +
        "Si no podés asistir, avisanos por WhatsApp: https://wa.me/543516009938\n\n" +
        "¡Te esperamos! ✂️\n" +
        "Barbería YAHVE";

      MailApp.sendEmail(email, asunto, cuerpo);

      // Marcamos como enviado (columna en base 1, por eso +1)
      hoja.getRange(i + 1, col.recordatorioEnviado + 1).setValue("SI");
    }
  }
}

/* ---------------------- Funciones auxiliares ---------------------- */

// Devuelve la hoja "Turnos"; si no existe o está vacía, crea los encabezados.
function obtenerHoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(NOMBRE_HOJA);
  if (!hoja) hoja = libro.insertSheet(NOMBRE_HOJA);
  if (hoja.getLastRow() === 0) hoja.appendRow(ENCABEZADOS);
  return hoja;
}

// La columna "fecha" puede venir como texto "YYYY-MM-DD" o como Date de la planilla.
function formatearFechaCelda(valor, zona) {
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, zona, "yyyy-MM-dd");
  }
  return String(valor).trim();
}

// La columna "hora" puede venir como texto "10:00" o como Date (hora del reloj) de la planilla.
function formatearHoraCelda(valor, zona) {
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, zona, "HH:mm");
  }
  return String(valor).trim();
}

// Respuesta JSON estándar para doPost.
function respuestaJSON(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}
