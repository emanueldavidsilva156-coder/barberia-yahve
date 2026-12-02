// ======================================
// Comunicación con la planilla (Google Apps Script)
// ======================================
(function () {
  const url = () => window.YAHVE.API_URL;

  async function leerJSON(resp) {
    const texto = await resp.text();
    try { return JSON.parse(texto); } catch (_e) { return { ok: false, error: "Respuesta inválida del servidor" }; }
  }

  // GET con parámetros: apiGet({ accion: "config" })
  async function apiGet(params) {
    try {
      const qs = new URLSearchParams(params).toString();
      return await leerJSON(await fetch(`${url()}?${qs}`));
    } catch (_e) {
      return { ok: false, motivo: "red", error: "No hay conexión con el servidor" };
    }
  }

  // POST: apiPost({ accion: "reservar", ... })
  // text/plain evita el "preflight" de CORS que Apps Script no soporta.
  async function apiPost(cuerpo) {
    try {
      const resp = await fetch(url(), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(cuerpo)
      });
      return await leerJSON(resp);
    } catch (_e) {
      return { ok: false, motivo: "red", error: "No hay conexión con el servidor" };
    }
  }

  // Utilidades compartidas
  const esc = (v) => String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const plata = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
  const pesos = (n) => plata.format(Number(n) || 0).replace(/\s/g, " ");

  const fechaLarga = (iso) => new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(iso + "T12:00:00Z"));

  const iniciales = (nombre) => String(nombre || "?").trim().split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();

  function avatar(b, clase = "") {
    if (b && b.foto) return `<span class="avatar ${clase}"><img src="${esc(b.foto)}" alt="" loading="lazy"></span>`;
    return `<span class="avatar ${clase}" aria-hidden="true">${esc(iniciales(b && b.nombre))}</span>`;
  }

  window.YahveAPI = { apiGet, apiPost, esc, pesos, fechaLarga, iniciales, avatar };
})();
