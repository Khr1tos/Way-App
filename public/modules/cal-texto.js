// Lectura de horas en lenguaje natural (español e inglés) para el Calendario.
import { parseTarea, norm } from "../ux.js?v=11";
const MER = "a\\.?\\s?m\\b\\.?|p\\.?\\s?m\\b\\.?|de la (?:ma[ñn]ana|tarde|noche)";
const HORA = `(\\d{1,2})(?::(\\d{2}))?(?!\\d|[/:])\\s*(${MER})?`;
const esPm = m => /^p|tarde|noche/i.test(m), valida = (h, m) => h <= 23 && m <= 59;
function aMin(h, m, mer) { h = Number(h); m = Number(m || 0); if (!valida(h, m) || (mer && (h < 1 || h > 12))) return null; if (mer) h = h % 12 + (esPm(mer) ? 12 : 0); return h * 60 + m; }
// Minutos [inicio, fin] de un rango. "6-8 pm" → 18:00–20:00, "11-1 pm" → 11:00–13:00, "2-4" → 14:00–16:00.
function rangoMin([, h1, m1, mer1, h2, m2, mer2]) {
  let a, b = aMin(h2, m2, mer2);
  if (mer1) { a = aMin(h1, m1, mer1); if (!mer2 && b !== null && b <= a && b < 720) b += 720; }
  else if (mer2) { a = aMin(h1, m1, mer2); if (a === null) a = aMin(h1, m1); else if (a >= b) a -= 720; }
  else { a = aMin(h1, m1); if (a !== null && b !== null && a >= 60 && a < 360 && b < 720) { a += 720; b += 720; } if (b !== null && b <= a && b < 720) b += 720; }
  return a === null || b === null || a < 0 || b <= a || b > 1440 ? null : [a, b];
}

const DIAS = [["domingo", "dom", "sunday", "sun", "d"], ["lunes", "lun", "monday", "mon", "l"], ["martes", "mar", "tuesday", "tues", "tue", "m"], ["miercoles", "mier", "mie", "wednesday", "wed", "x"],
  ["jueves", "jue", "thursday", "thurs", "thu", "j"], ["viernes", "vie", "friday", "fri", "v"], ["sabado", "sab", "saturday", "sat", "s"]];
const DIA = {}; DIAS.forEach((ns, i) => ns.forEach(n => { DIA[n] = i; }));
// "Lun y Mié 6–8 pm, Vie 7-9 am" → [{ wd, a, b }] con a y b en minutos. [] si no se entiende.
export function leerHorario(texto) {
  const t = norm(texto || "").replace(/[–—]/g, "-"), out = [];
  const nombres = Object.keys(DIA).sort((x, y) => y.length - x.length).join("|");
  const re = new RegExp(`\\b(${nombres})s?\\b\\.?(?:\\s*(?:-|a|to)\\s*(${nombres})s?\\b\\.?)?|${HORA}\\s*(?:-|a|to|hasta)\\s*(?:las\\s+)?${HORA}`, "g");
  let dias = [], usado = false, m;
  while ((m = re.exec(t))) {
    if (m[1]) { if (usado) { dias = []; usado = false; } const a = DIA[m[1]], b = m[2] ? DIA[m[2]] : a; for (let d = a, i = 0; i < 7; d = (d + 1) % 7, i++) { if (!dias.includes(d)) dias.push(d); if (d === b) break; } }
    else { const r = rangoMin([0, ...m.slice(3)]); if (r) { dias.forEach(wd => out.push({ wd, a: r[0], b: r[1] })); usado = true; } }
  }
  return out;
}

// "Reunión con Ana mañana 3 pm por 2 horas" → { titulo, fecha, a, b }. null si no hay una hora clara.
export function parseEvento(texto, { hoy, ahora, sumar }) {
  let t = " " + String(texto).replace(/[–—]/g, "-") + " ", r = null, m;
  const quitar = x => { t = t.slice(0, x.index) + " " + t.slice(x.index + x[0].length); };
  m = t.match(new RegExp(`\\s(?:de\\s+|from\\s+)?(?:las\\s+)?${HORA}\\s*(?:-|a|to|hasta)\\s*(?:las\\s+)?${HORA}(?=[\\s,.])`, "i"));
  if (m && (m[3] || m[6] || m[2] || m[5])) { r = rangoMin(m); if (r) quitar(m); }
  if (!r) {
    for (const re of [new RegExp(`\\s(a\\s+las?\\s+|at\\s+|@\\s*)${HORA}(?=[\\s,.])`, "i"), new RegExp(`\\s()(\\d{1,2})(?::(\\d{2}))?\\s*(${MER})(?=[\\s,.])`, "i"), /\s()(\d{1,2}):(\d{2})()(?=[\s,.])/]) {
      m = t.match(re); if (!m) continue;
      let a = aMin(m[2], m[3], m[4]); if (a === null) continue;
      if (!m[4] && a >= 60 && a < 420) a += 720; // "a las 3" se entiende como 3 pm
      quitar(m); let dur = 60; const d = t.match(/\s(?:por|durante|for)\s+(\d{1,3}(?:[.,]5)?|una?|an?|media)\s*(h|hrs?|horas?|hours?|min|mins|minutos?|minutes?)(?=[\s,.])/i);
      if (d) { const n = /^media$/i.test(d[1]) ? .5 : /^\D/.test(d[1]) ? 1 : Number(d[1].replace(",", ".")); dur = Math.round(n * (/^h/i.test(d[2]) ? 60 : 1)); quitar(d); }
      r = [a, a + Math.max(5, dur)]; break;
    }
  }
  if (!r) return null;
  const q = parseTarea(t.replace(/\s+/g, " ").trim(), { fecha: null }), titulo = q.titulo.replace(/^[\s,.-]+|[\s,-]+$/g, "");
  if (!titulo) return null;
  return { titulo, fecha: q.fecha || (r[0] <= ahora ? sumar(hoy, 1) : hoy), a: r[0], b: r[1] };
}
