// Piezas de interacción de Way App: lenguaje natural, confeti, contadores animados, gestos y temporizador de descanso.

const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return isoOf(d); };

const DIAS = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
const AREAS = { trabajo: "trabajo", work: "trabajo", t: "trabajo", uni: "universidad", universidad: "universidad", university: "universidad", u: "universidad", personal: "personal", p: "personal" };
const PRIOS = { alta: "alta", high: "alta", "1": "alta", "!": "alta", baja: "baja", low: "baja", "3": "baja", media: "media", medium: "media", "2": "media" };

// Lee una tarea escrita en lenguaje natural:
// "Entregar taller el viernes #uni !alta" → { titulo, fecha, area, materia, prioridad }
export function parseTarea(texto, { materias = [], area = "personal", fecha = null } = {}) {
  let t = " " + texto + " ", f = fecha, a = area, materia = "", prioridad = "media";
  const quita = re => { const m = t.match(re); if (m) t = t.replace(re, " "); return m; };
  // Fechas
  let m;
  if (quita(/\s(pasado\s+mañana|pasado\s+manana|day after tomorrow)(?=\s)/i)) f = plus(2);
  else if (quita(/\s(mañana|manana|tomorrow|tmr)(?=\s)/i)) f = plus(1);
  else if (quita(/\s(hoy|today)(?=\s)/i)) f = plus(0);
  else if ((m = quita(/\s(?:en|in)\s+(\d{1,3})\s+(?:d[ií]as?|days?)(?=\s)/i))) f = plus(Number(m[1]));
  else if ((m = quita(/\s(?:el\s+|next\s+|on\s+|este\s+|this\s+)?(domingo|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i))) {
    const target = DIAS[norm(m[1])], hoy = new Date().getDay(); let n = (target - hoy + 7) % 7; if (n === 0) n = 7; f = plus(n);
  } else if ((m = quita(/\s(\d{1,2})[/-](\d{1,2})(?=\s)/))) {
    const d = new Date(); const y = d.getFullYear(); let cand = new Date(y, Number(m[2]) - 1, Number(m[1]), 12);
    if (cand < new Date(d.getFullYear(), d.getMonth(), d.getDate())) cand = new Date(y + 1, Number(m[2]) - 1, Number(m[1]), 12);
    if (!isNaN(cand)) f = isoOf(cand);
  }
  // Área o materia: #trabajo, #uni, #personal o #nombre-de-materia
  t = t.replace(/\s#([\p{L}\d_-]+)(?=\s)/gu, (all, tag) => {
    const k = norm(tag);
    if (AREAS[k]) { a = AREAS[k]; return " "; }
    const mat = materias.find(x => norm(x.nombre).replace(/\s+/g, "").startsWith(k.replace(/[-_]/g, "")));
    if (mat) { a = "universidad"; materia = mat._id; return " "; }
    return all;
  });
  // Prioridad: !alta, !high, !1 o !!
  t = t.replace(/\s!(!|[\p{L}\d]+)(?=\s)/gu, (all, p) => { const k = norm(p); if (PRIOS[k]) { prioridad = PRIOS[k]; return " "; } return all; });
  return { titulo: t.replace(/\s+/g, " ").trim(), fecha: f, area: a, materia, prioridad };
}

// "$25.000 mercado d1" → { monto: 25000, categoria, nota }
export function parseGasto(texto, { categorias = [], lang = "es" } = {}) {
  const m = String(texto).trim().match(/^\$\s*([\d.,]+)\s*(.*)$/);
  if (!m) return null;
  let raw = m[1];
  // Decimales solo si terminan en separador + 1 o 2 dígitos y no es un separador de miles típico.
  const dec = lang === "en" ? /\.(\d{1,2})$/ : /,(\d{1,2})$/;
  let monto;
  if (dec.test(raw)) { const [ent, d] = raw.split(dec); monto = Number(ent.replace(/[.,]/g, "") + "." + d); }
  else monto = Number(raw.replace(/[.,]/g, ""));
  if (!isFinite(monto) || monto <= 0) return null;
  let resto = m[2].trim(), categoria = "";
  const palabras = norm(resto).split(/\s+/).filter(Boolean);
  const cat = categorias.find(c => { const n = norm(c.nombre); return palabras.some(w => w.length > 2 && (n.startsWith(w) || n.split(/\s+/).some(x => x.startsWith(w)))); });
  if (cat) categoria = cat._id;
  return { monto, categoria, nota: resto };
}

// Confeti ligero, sin librerías.
export function confetti(x = innerWidth / 2, y = innerHeight / 3) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#7E5BD6", "#D0BCFF", "#F0A8CD", "#7FD3C4", "#F5B67A", "#9DC1F0"];
  const box = document.createElement("div"); box.className = "confetti"; box.style.left = x + "px"; box.style.top = y + "px";
  for (let i = 0; i < 36; i++) {
    const s = document.createElement("i"), ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 160;
    s.style.setProperty("--x", Math.cos(ang) * dist + "px"); s.style.setProperty("--y", Math.sin(ang) * dist - 60 + "px");
    s.style.setProperty("--r", (Math.random() * 720 - 360) + "deg"); s.style.background = colors[i % colors.length];
    s.style.animationDelay = Math.random() * 80 + "ms"; if (i % 3 === 0) s.style.borderRadius = "50%";
    box.appendChild(s);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 1400);
}

// Números que suben hasta su valor (data-count). fmt opcional por tipo (data-fmt).
export function countUp(root, fmts = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.querySelectorAll("[data-count]").forEach(el => {
    const to = Number(el.dataset.count); if (!isFinite(to) || to === 0) return;
    const f = fmts[el.dataset.fmt] || (n => String(Math.round(n))), suf = el.dataset.suf || "", t0 = performance.now(), dur = 700;
    const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = f(to * e) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

// Efecto de onda (ripple) de Material al tocar botones.
export function ripples(sel) {
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest(sel); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement("span");
    s.className = "ripple"; s.style.width = s.style.height = d + "px"; s.style.left = e.clientX - r.left - d / 2 + "px"; s.style.top = e.clientY - r.top - d / 2 + "px";
    b.appendChild(s); setTimeout(() => s.remove(), 600);
  });
}

// Deslizar filas en el celular: derecha = hecha, izquierda = pasar a mañana.
export function swipe(root, { right, left }) {
  let st = null;
  root.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    const row = e.target.closest(".row[data-swipe]"); if (!row || e.target.closest("button,a,input,[contenteditable=true]")) return;
    st = { row, x: e.clientX, y: e.clientY, dx: 0, on: false };
  });
  root.addEventListener("pointermove", e => {
    if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.on) { if (Math.abs(dy) > 12) { st = null; return; } if (Math.abs(dx) < 12) return; st.on = true; st.row.classList.add("swiping"); }
    st.dx = dx; st.row.style.setProperty("--dx", dx + "px"); st.row.dataset.dir = dx > 0 ? "r" : "l";
    st.row.classList.toggle("armed", Math.abs(dx) > 90);
  });
  const end = () => {
    if (!st) return; const { row, dx, on } = st; st = null; if (!on) return;
    row.classList.remove("swiping", "armed");
    if (Math.abs(dx) > 90) { row.style.setProperty("--dx", (dx > 0 ? 1 : -1) * row.offsetWidth + "px"); row.classList.add("gone"); setTimeout(() => (dx > 0 ? right : left)(row.dataset.swipe), 200); }
    else row.style.setProperty("--dx", "0px");
  };
  root.addEventListener("pointerup", end); root.addEventListener("pointercancel", end);
}

// Temporizador de descanso entre ejercicios (como Strong o Hevy).
export function restTimer({ labels, onDone }) {
  const el = document.createElement("div"); el.className = "rest hidden"; el.setAttribute("role", "timer");
  document.body.appendChild(el);
  let fin = 0, total = 90, iv = null;
  const R = 18, C = 2 * Math.PI * R;
  const draw = () => {
    const left = Math.max(0, Math.round((fin - Date.now()) / 1000)), L = labels();
    el.innerHTML = `<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="${R}" class="trk"/><circle cx="22" cy="22" r="${R}" class="val" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - left / total)}"/></svg>
      <div><div class="small muted">${L.descanso}</div><b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b></div>
      <button class="ghost sm" data-rest="add">${L.mas30}</button><button class="link" data-rest="skip">${L.saltar}</button>`;
    if (left <= 0) { stop(); try { navigator.vibrate?.([120, 80, 120]); } catch (e) {} onDone?.(); }
  };
  const stop = () => { clearInterval(iv); iv = null; el.classList.add("hidden"); };
  el.addEventListener("click", e => { const b = e.target.closest("[data-rest]"); if (!b) return; if (b.dataset.rest === "add") { fin += 30e3; total += 30; draw(); } else stop(); });
  return { start(sec = 90) { total = sec; fin = Date.now() + sec * 1000; el.classList.remove("hidden"); draw(); clearInterval(iv); iv = setInterval(draw, 250); }, stop };
}

export const vibrar = (ms = 12) => { try { navigator.vibrate?.(ms); } catch (e) {} };
export { norm };
