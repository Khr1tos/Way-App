// Conexión permanente: script que Jhon publica en su propia cuenta de Google (Apps Script). Corre como él, así que no vence.
// Way App le envía { k, ruta, metodo, params, cuerpo } y recibe { status, cuerpo }. Solo deja pasar listas de calendarios y eventos.
export const PUENTE_URL = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
export const nuevaClave = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");
export const guion = clave => `// Puente de Way App con tu Google Calendar. No compartas este código: la clave da acceso a tu calendario.
var CLAVE = "${clave}";
var API = "https://www.googleapis.com/calendar/v3";

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.k !== CLAVE) return salida(401, null);
    var ruta = String(p.ruta || ""), metodo = String(p.metodo || "GET");
    var lista = ruta === "/users/me/calendarList" && metodo === "GET";
    var eventos = /^\\/calendars\\/[^\\/?#.][^\\/?#]*\\/events(\\/[\\w%-]+)?$/.test(ruta) && /^(GET|POST|PATCH|DELETE)$/.test(metodo);
    if (!lista && !eventos) return salida(400, null);
    var q = Object.keys(p.params || {}).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(p.params[k]); }).join("&");
    var opciones = { method: metodo.toLowerCase(), headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
    if (p.cuerpo) { opciones.contentType = "application/json"; opciones.payload = JSON.stringify(p.cuerpo); }
    var r = UrlFetchApp.fetch(API + ruta + (q ? "?" + q : ""), opciones), texto = r.getContentText();
    return salida(r.getResponseCode(), texto ? JSON.parse(texto) : null);
  } catch (err) {
    return salida(500, { error: { message: String(err && err.message || err) } });
  }
}

function doGet() { return ContentService.createTextOutput("Way App: puente activo"); }

function salida(status, cuerpo) {
  return ContentService.createTextOutput(JSON.stringify({ status: status, cuerpo: cuerpo })).setMimeType(ContentService.MimeType.JSON);
}

// Hace que Google pida el permiso de Calendar al publicar.
function permisos() { return Calendar.CalendarList.list({ maxResults: 1 }); }
`;
