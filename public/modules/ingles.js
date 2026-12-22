// Módulo Inglés de Way App: rutina diaria (meta 60 min), temporizador por bloque, racha, retos diarios y semanales,
// práctica (traducir, corregir errores, false friends), tarjetas con sistema Leitner, diario y registro de errores.
// Colecciones en users/{uid}/:
//   ing_dias/{AAAA-MM-DD} { bloques: {i: min}, extra: min, retos: {i: 1}, diario, ok, total }
//   ing_cfg/main { nivel, pista, meta, inicio, horasPrevias, semanas: {n: 1} }
//   ing_tarjetas/{id} { es, en, tipo, caja, proximo, propia }     ing_errores/{id} { mal, bien, fecha }
import { RUTINA, PLAN12, NIVELES, RETOS, FRASES, ERRORES, FALSE_FRIENDS } from "./ingles-data.js?v=20";
import { icon, pageHead, vacio, plegable } from "../ui.js?v=20";

const TXT = {
  es: {
    nav: "Inglés", hoy: "Hoy", meta: m => `de ${m} min`, racha: "Racha", dias: n => `${n} ${n === 1 ? "día" : "días"}`, xp: "XP",
    sesionLibre: "Sesión libre", sesionLibreAyuda: "Cronometra series, podcasts o clases", semana: "Esta semana", horasSemana: h => `${h} h esta semana`,
    nivel: "Tu nivel", horasTotal: (h, m) => `${h} de ${m} h de referencia para completarlo`, nivelListo: "Llegaste a las horas de referencia de C1.",
    faltan: (m, s) => `Con ${m} min diarios: ${s}`, semanasN: n => `≈ ${n} ${n === 1 ? "semana" : "semanas"}`, listoPrueba: n => `Ya tienes las horas: haz la prueba de salida para pasar a ${n}.`,
    rutina: "Rutina de hoy", iniciar: "Iniciar", pausar: "Pausar", seguir: "Seguir", terminar: "Terminar", cancelar: "Cancelar", guardar: "Guardar",
    metaLograda: "¡Meta de inglés de hoy cumplida!", bloqueListo: b => `Bloque listo: ${b}`,
    practica: "Practica", modos: { traducir: "Traducir", error: "Corrige el error", ff: "False friends", repaso: "Repaso" },
    traduce: "Traduce al inglés", corrige: "Corrige la frase", significa: "¿Qué significa en realidad?", tuRespuesta: "Escribe tu respuesta…",
    comprobar: "Comprobar", correcto: "¡Correcto!", casi: "Casi. La respuesta es:", incorrecto: "La respuesta es:", contarBien: "La tenía bien", siguiente: "Siguiente",
    escuchar: "Escuchar", hablar: "Dilo en voz alta", escuchando: "Escuchando…", trampa: "Trampa", aciertos: (a, t) => `${a}/${t} aciertos hoy`,
    repasoVacio: "No tienes tarjetas para hoy. Practica en Traducir o agrega las tuyas: entran al repaso automáticamente.", paraHoy: n => `${n} para hoy`, caja: n => `Caja ${n}`,
    retosHoy: "Retos de hoy", retoSemana: n => `Reto de la semana ${n}`, unidades: "Unidades", hecho: "Hecho", hito: "Hito",
    planTerminado: "Terminaste el plan de 12 semanas. Repite el ciclo con la siguiente pista.",
    diario: "Diario de hoy", diarioAyuda: "3 frases sobre tu día, en inglés", errores: "Registro de errores", mal: "Lo que dije", bien: "Lo correcto", agregar: "Agregar",
    tarjetas: "Mis tarjetas", frente: "Español", reverso: "Inglés", nTarjetas: n => `${n} tarjetas`, ajustes: "Ajustes del plan",
    pista: "Pista", metaMin: "Meta diaria (min)", inicio: "Inicio del plan", horasPrevias: "Horas previas", nivelActual: "Nivel actual",
    resumenInicio: (m, meta, r) => `${m}/${meta} min hoy${r ? `, racha ${r}` : ""}`, minutosAgregados: m => `+${m} min de inglés`,
  },
  en: {
    nav: "English", hoy: "Today", meta: m => `of ${m} min`, racha: "Streak", dias: n => `${n} ${n === 1 ? "day" : "days"}`, xp: "XP",
    sesionLibre: "Free session", sesionLibreAyuda: "Time series, podcasts or classes", semana: "This week", horasSemana: h => `${h} h this week`,
    nivel: "Your level", horasTotal: (h, m) => `${h} of ${m} reference hours to complete it`, nivelListo: "You reached the C1 reference hours.",
    faltan: (m, s) => `At ${m} min a day: ${s}`, semanasN: n => `≈ ${n} ${n === 1 ? "week" : "weeks"}`, listoPrueba: n => `You have the hours: take the exit test to move up to ${n}.`,
    rutina: "Today's routine", iniciar: "Start", pausar: "Pause", seguir: "Resume", terminar: "Finish", cancelar: "Cancel", guardar: "Save",
    metaLograda: "Today's English goal done!", bloqueListo: b => `Block done: ${b}`,
    practica: "Practice", modos: { traducir: "Translate", error: "Fix the error", ff: "False friends", repaso: "Review" },
    traduce: "Translate into English", corrige: "Fix the sentence", significa: "What does it really mean?", tuRespuesta: "Type your answer…",
    comprobar: "Check", correcto: "Correct!", casi: "Almost. The answer is:", incorrecto: "The answer is:", contarBien: "I had it right", siguiente: "Next",
    escuchar: "Listen", hablar: "Say it out loud", escuchando: "Listening…", trampa: "Trap", aciertos: (a, t) => `${a}/${t} correct today`,
    repasoVacio: "No cards due today. Practice in Translate or add your own: they join the review automatically.", paraHoy: n => `${n} due today`, caja: n => `Box ${n}`,
    retosHoy: "Today's challenges", retoSemana: n => `Week ${n} challenge`, unidades: "Units", hecho: "Done", hito: "Milestone",
    planTerminado: "You finished the 12-week plan. Repeat the cycle with the next track.",
    diario: "Today's journal", diarioAyuda: "3 sentences about your day, in English", errores: "Error log", mal: "What I said", bien: "Correct form", agregar: "Add",
    tarjetas: "My cards", frente: "Spanish", reverso: "English", nTarjetas: n => `${n} cards`, ajustes: "Plan settings",
    pista: "Track", metaMin: "Daily goal (min)", inicio: "Plan start", horasPrevias: "Previous hours", nivelActual: "Current level",
    resumenInicio: (m, meta, r) => `${m}/${meta} min today${r ? `, streak ${r}` : ""}`, minutosAgregados: m => `+${m} min of English`,
  },
};
const INTERVALOS = [1, 2, 4, 7, 15]; // días por caja de Leitner (Parte 8 de la guía)
const ICON = "M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z";

export function crearIngles(ctx) {
  const { state, store, esc, today, addDays, newId, toast, render, getLang, confetti, vibrar } = ctx;
  const L = () => TXT[getLang()] || TXT.es;
  const es = () => getLang() !== "en";
  const list = c => Object.values(state.data[c] || {});
  const cfg = () => ({ nivel: "A2", pista: "A2", meta: 60, inicio: null, horasPrevias: 100, semanas: {}, ...(state.data.ing_cfg?.main || {}) });
  const saveCfg = cambio => store().save("ing_cfg", { ...cfg(), ...cambio, _id: "main" });
  const dia = iso => state.data.ing_dias?.[iso] || { _id: iso, bloques: {}, extra: 0, retos: {}, diario: "", ok: 0, total: 0 };
  const saveDia = (iso, cambio) => { const d = dia(iso); store().save("ing_dias", { ...d, bloques: { ...(d.bloques || {}) }, retos: { ...(d.retos || {}) }, ...cambio(d), _id: iso }); };
  const minDe = iso => { const d = dia(iso); return Object.values(d.bloques || {}).reduce((s, x) => s + (Number(x) || 0), 0) + (Number(d.extra) || 0); };
  const wd = iso => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d).getDay(); };
  const rutinaDe = iso => RUTINA[wd(iso)];
  const racha = () => { const meta = cfg().meta; let d = today(); if (minDe(d) < meta) d = addDays(d, -1); let n = 0; while (minDe(d) >= meta && n < 2000) { n++; d = addDays(d, -1); } return n; };
  const minutosTotales = () => list("ing_dias").reduce((s, d) => s + minDe(d._id), 0);
  const xpTotal = () => list("ing_dias").reduce((s, d) => s + minDe(d._id) + Object.keys(d.retos || {}).reduce((a, i) => a + (RETOS[i]?.[1] || 0), 0) + (Number(d.ok) || 0) * 2, 0);
  // Retos del día: 3 elegidos de forma estable según la fecha.
  const retosDe = iso => { let h = 0; for (const c of iso) h = (h * 31 + c.charCodeAt(0)) >>> 0; const idx = []; let k = h; while (idx.length < 3) { k = (k * 1103515245 + 12345) >>> 0; const i = k % RETOS.length; if (!idx.includes(i)) idx.push(i); } return idx; };
  const semanaPlan = () => { const ini = cfg().inicio || today(); const [y, m, d] = ini.split("-").map(Number), [y2, m2, d2] = today().split("-").map(Number); return Math.floor((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y, m - 1, d)) / 6048e5) + 1; };

  /* ---------- Temporizador (bloque con cuenta atrás o sesión libre con cronómetro) ---------- */
  const TKEY = "wayapp_ing_timer";
  const leerT = () => { try { return JSON.parse(localStorage.getItem(TKEY)); } catch (e) { return null; } };
  const guardarT = t => { try { t ? localStorage.setItem(TKEY, JSON.stringify(t)) : localStorage.removeItem(TKEY); } catch (e) {} };
  const pill = document.createElement("div"); pill.className = "rest focus hidden"; pill.setAttribute("role", "timer"); document.body.appendChild(pill);
  let iv = null;
  const transcurrido = t => (t.pausa ? t.pausa - t.desde : Date.now() - t.desde) - (t.pausado || 0);
  function dibujarT() {
    const t = leerT(), U = L(); if (!t) { pill.classList.add("hidden"); clearInterval(iv); iv = null; return; }
    pill.classList.remove("hidden");
    const ms = transcurrido(t), R = 18, C = 2 * Math.PI * R;
    const cuenta = t.tipo === "bloque" ? Math.max(0, t.min * 60e3 - ms) : ms, s = Math.round(cuenta / 1000);
    const frac = t.tipo === "bloque" ? 1 - cuenta / (t.min * 60e3) : (ms % 3600e3) / 3600e3;
    pill.innerHTML = `<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="${R}" class="trk"/><circle cx="22" cy="22" r="${R}" class="val" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - frac)}"/></svg>
      <div class="ft"><div class="small muted">${esc(t.nombre)}</div><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</b></div>
      <button class="ghost sm" data-it="pausa">${t.pausa ? U.seguir : U.pausar}</button><button class="primary sm" data-it="fin">${t.tipo === "bloque" ? U.terminar : U.guardar}</button>
      <button class="icon-btn" data-it="x" aria-label="${U.cancelar}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button>`;
    if (t.tipo === "bloque" && cuenta <= 0 && !t.pausa) terminarT(true);
  }
  function iniciarT(t) { guardarT({ ...t, desde: Date.now(), pausado: 0, pausa: null }); dibujarT(); clearInterval(iv); iv = setInterval(dibujarT, 500); }
  function terminarT(auto) {
    const t = leerT(); if (!t) return; guardarT(null); dibujarT();
    const antes = minDe(t.iso);
    if (t.tipo === "bloque") { saveDia(t.iso, d => ({ bloques: { ...(d.bloques || {}), [t.i]: t.min } })); if (auto) { vibrar([120, 80, 120]); } toast(L().bloqueListo(t.nombre)); }
    else { const m = Math.max(1, Math.round(transcurrido(t) / 60e3)); saveDia(t.iso, d => ({ extra: (Number(d.extra) || 0) + m })); toast(L().minutosAgregados(m)); }
    celebrar(t.iso, antes);
  }
  function celebrar(iso, antes) { const meta = cfg().meta; if (antes < meta && minDe(iso) >= meta) { confetti(); toast(L().metaLograda); } }
  pill.addEventListener("click", e => {
    const b = e.target.closest("[data-it]"); if (!b) return; const t = leerT(); if (!t) return;
    if (b.dataset.it === "pausa") { if (t.pausa) guardarT({ ...t, pausado: (t.pausado || 0) + (Date.now() - t.pausa), pausa: null }); else guardarT({ ...t, pausa: Date.now() }); dibujarT(); }
    else if (b.dataset.it === "fin") terminarT(false);
    else { guardarT(null); dibujarT(); }
  });
  if (leerT()) { dibujarT(); iv = setInterval(dibujarT, 500); }

  /* ---------- Práctica ---------- */
  const P = { modo: "traducir", item: null, resp: "", estado: null, sim: 0, opciones: null, escuchando: false };
  const CONTR = [[/\bi'm\b/g, "i am"], [/\byou're\b/g, "you are"], [/\bwe're\b/g, "we are"], [/\bthey're\b/g, "they are"], [/\bit's\b/g, "it is"], [/\bthat's\b/g, "that is"], [/\bhe's\b/g, "he is"], [/\bshe's\b/g, "she is"],
    [/\bdon't\b/g, "do not"], [/\bdoesn't\b/g, "does not"], [/\bdidn't\b/g, "did not"], [/\bcan't\b/g, "cannot"], [/\bcan not\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/\bisn't\b/g, "is not"], [/\baren't\b/g, "are not"],
    [/\bi'll\b/g, "i will"], [/\bwe'll\b/g, "we will"], [/\byou'll\b/g, "you will"], [/\bi've\b/g, "i have"], [/\bwe've\b/g, "we have"], [/\bi'd\b/g, "i would"], [/\blet's\b/g, "let us"], [/\bwhat's\b/g, "what is"]];
  const normEn = s => { let x = String(s || "").toLowerCase().replace(/[’`]/g, "'"); CONTR.forEach(([re, r]) => x = x.replace(re, r)); return x.replace(/%/g, " percent").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim(); };
  const lev = (a, b) => { const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let prev = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; };
  const similar = (a, b) => { const x = normEn(a), y = normEn(b); if (!x || !y) return 0; return 1 - lev(x, y) / Math.max(x.length, y.length); };
  // Cada ítem: { id, tipo, pregunta, respuesta, nota }
  const itemDe = id => {
    const [t, n] = [id.replace(/\d+$/, ""), Number(id.match(/\d+$/)?.[0])];
    if (t === "f" && FRASES[n]) return { id, tipo: "traducir", pregunta: FRASES[n][0], respuesta: FRASES[n][1], tema: FRASES[n][2] };
    if (t === "e" && ERRORES[n]) return { id, tipo: "error", pregunta: ERRORES[n][0], respuesta: ERRORES[n][1], nota: ERRORES[n][2] };
    if (t === "ff" && FALSE_FRIENDS[n]) return { id, tipo: "ff", pregunta: FALSE_FRIENDS[n][0], respuesta: FALSE_FRIENDS[n][1], nota: FALSE_FRIENDS[n][2] };
    const c = state.data.ing_tarjetas?.[id]; if (c?.propia) return { id, tipo: "traducir", pregunta: c.es, respuesta: c.en, propia: true };
    return null;
  };
  const vence = () => list("ing_tarjetas").filter(c => c.proximo && c.proximo <= today() && itemDe(c._id)).sort((a, b) => (a.caja || 1) - (b.caja || 1));
  function elegir() {
    P.resp = ""; P.estado = null; P.opciones = null;
    if (P.modo === "repaso") { P.item = vence()[0] ? itemDe(vence()[0]._id) : null; return; }
    const pool = P.modo === "traducir" ? FRASES.map((_, i) => "f" + i) : P.modo === "error" ? ERRORES.map((_, i) => "e" + i) : FALSE_FRIENDS.map((_, i) => "ff" + i);
    // Prioriza las que no has visto o tocan hoy; evita repetir la anterior.
    const tc = state.data.ing_tarjetas || {}, prev = P.item?.id;
    const nuevas = pool.filter(id => !tc[id] && id !== prev), due = pool.filter(id => tc[id]?.proximo <= today() && id !== prev);
    const src = due.length ? due : nuevas.length ? nuevas : pool.filter(id => id !== prev);
    P.item = itemDe(src[Math.floor(Math.random() * src.length)]);
    if (P.item?.tipo === "ff") { const otros = FALSE_FRIENDS.filter(x => x[1] !== P.item.respuesta).sort(() => Math.random() - .5).slice(0, 3).map(x => x[1]); P.opciones = [...otros, P.item.respuesta].sort(() => Math.random() - .5); }
  }
  function calificar(bien) {
    const it = P.item; if (!it) return;
    const c = state.data.ing_tarjetas?.[it.id] || { _id: it.id, caja: 0 };
    const caja = bien ? Math.min(5, (c.caja || 0) + 1) : 1;
    store().save("ing_tarjetas", { ...c, _id: it.id, caja, proximo: caja >= 5 && bien && c.caja === 5 ? addDays(today(), 60) : addDays(today(), INTERVALOS[caja - 1]) });
    saveDia(today(), d => ({ ok: (Number(d.ok) || 0) + (bien ? 1 : 0), total: (Number(d.total) || 0) + 1 }));
  }
  function comprobar(texto) {
    const it = P.item; if (!it) return; P.resp = texto;
    if (it.tipo === "ff") { P.sim = texto === it.respuesta ? 1 : 0; } else P.sim = similar(texto, it.respuesta);
    P.estado = P.sim >= .9 ? "ok" : P.sim >= .7 ? "casi" : "mal";
    if (P.estado === "ok") { vibrar(); calificar(true); }
    document.activeElement?.blur?.(); render();
    setTimeout(() => document.querySelector('[data-act="ingNext"]')?.focus({ preventScroll: true }), 30);
  }
  const hablar = txt => { try { const u = new SpeechSynthesisUtterance(txt); u.lang = "en-US"; u.rate = .92; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function dictar() {
    if (!SR || P.escuchando) return; const r = new SR(); r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 1;
    P.escuchando = true; render();
    r.onresult = e => { const t = e.results[0][0].transcript; P.escuchando = false; comprobar(t); };
    r.onerror = r.onend = () => { if (P.escuchando) { P.escuchando = false; render(); } };
    r.start();
  }
  // Muestra en negrita las palabras de la respuesta que faltaron en lo que escribiste.
  const diff = (resp, ok) => { const tiene = new Set(normEn(resp).split(" ")); return esc(ok).split(" ").map(w => tiene.has(normEn(w)) ? w : `<mark>${w}</mark>`).join(" "); };

  /* ---------- Vista ---------- */
  const SPK = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z"/></svg>`;
  const MIC = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>`;
  const PLAY = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
  function vistaPractica() {
    const U = L(), d = dia(today()), nDue = vence().length;
    if (!P.item || (P.modo === "repaso" && !P.estado && !vence().some(c => c._id === P.item.id))) elegir();
    const it = P.item;
    const tabs = `<div class="seg">${Object.entries(U.modos).map(([k, l]) => `<button data-act="ingModo" data-m="${k}" class="${P.modo === k ? "on" : ""}">${l}${k === "repaso" && nDue ? ` <span class="cnt">${nDue}</span>` : ""}</button>`).join("")}</div>`;
    if (!it) return `<div class="card prac"><h2>${U.practica} <span class="muted small" style="margin-left:auto;font-weight:400">${U.aciertos(d.ok || 0, d.total || 0)}</span></h2>${tabs}<div class="empty">${U.repasoVacio}</div></div>`;
    const cab = it.tipo === "traducir" ? U.traduce : it.tipo === "error" ? U.corrige : U.significa;
    const caja = state.data.ing_tarjetas?.[it.id]?.caja;
    let cuerpo;
    if (it.tipo === "ff") {
      cuerpo = `<div class="opts">${P.opciones.map(o => { const cls = P.estado ? (o === it.respuesta ? " ok" : o === P.resp ? " bad" : "") : ""; return `<button class="opt${cls}" data-act="ingOpc" data-v="${esc(o)}" ${P.estado ? "disabled" : ""}>${esc(o)}</button>`; }).join("")}</div>`;
    } else {
      cuerpo = `<form class="ansform" data-form="ingResp"><input name="r" value="${esc(P.resp)}" placeholder="${P.escuchando ? U.escuchando : U.tuRespuesta}" autocomplete="off" autocapitalize="off" spellcheck="false" ${P.estado ? "readonly" : ""} lang="en">
        ${SR && !P.estado ? `<button type="button" class="iconbtn${P.escuchando ? " rec" : ""}" data-act="ingMic" title="${U.hablar}" aria-label="${U.hablar}">${MIC}</button>` : ""}
        ${!P.estado ? `<button class="primary">${U.comprobar}</button>` : ""}</form>`;
    }
    const fb = !P.estado ? "" : `<div class="fb ${P.estado}"><b>${P.estado === "ok" ? U.correcto : P.estado === "casi" ? U.casi : U.incorrecto}</b>
      ${P.estado !== "ok" || it.tipo !== "ff" ? `<div class="ansline">${it.tipo === "ff" ? esc(it.respuesta) : diff(P.resp, it.respuesta)}${it.tipo !== "ff" ? ` <button class="iconbtn" data-act="ingSay" data-t="${esc(it.respuesta)}" aria-label="${U.escuchar}">${SPK}</button>` : ""}</div>` : ""}
      ${it.nota ? `<div class="small muted">${it.tipo === "ff" ? `${U.trampa}: ` : ""}${esc(it.nota)}</div>` : ""}
      <div class="fbbtn">${P.estado !== "ok" && it.tipo !== "ff" ? `<button class="ghost sm" data-act="ingBien">${U.contarBien}</button>` : ""}<button class="primary sm" data-act="ingNext">${U.siguiente}</button></div></div>`;
    return `<div class="card prac"><h2>${U.practica} <span class="muted small" style="margin-left:auto;font-weight:400">${U.aciertos(d.ok || 0, d.total || 0)}</span></h2>${tabs}
      <div class="qcard${P.estado ? " " + P.estado : ""}" data-k="${it.id}"><div class="small muted">${cab}${caja ? ` · ${U.caja(caja)}` : ""}${it.tema ? ` · ${esc(it.tema)}` : ""}</div>
        <div class="q">${esc(it.pregunta)}${it.tipo !== "traducir" ? ` <button class="iconbtn" data-act="ingSay" data-t="${esc(it.pregunta)}" aria-label="${U.escuchar}">${SPK}</button>` : ""}</div>
        ${cuerpo}${fb}</div></div>`;
  }

  function view() {
    const U = L(), t = today(), c = cfg(), meta = c.meta || 60, min = minDe(t), pct = Math.min(100, Math.round(min / meta * 100)), r = racha();
    if (!c.inicio && store()) setTimeout(() => saveCfg({ inicio: t }), 0);
    const RC = 2 * Math.PI * 30, rut = rutinaDe(t), dd = dia(t), tm = leerT();
    // Semana (lunes a domingo)
    const lun = addDays(t, -((wd(t) + 6) % 7)), dias7 = Array.from({ length: 7 }, (_, i) => addDays(lun, i));
    const mins7 = dias7.map(minDe), maxBar = Math.max(meta, ...mins7), semH = (mins7.reduce((a, b) => a + b, 0) / 60).toFixed(1);
    const diasC = es() ? ["L", "M", "M", "J", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"];
    // Nivel y estimado
    const horas = (Number(c.horasPrevias) || 0) + minutosTotales() / 60;
    // Siguiente nivel según el nivel que marcaste; las horas son las de referencia de Cambridge.
    // Trabajas en tu nivel actual: se completa al llegar a sus horas de referencia; luego sigue el próximo.
    const iN = Math.max(0, NIVELES.findIndex(([n]) => n === c.nivel)), objetivo = NIVELES[iN][1], base = NIVELES[iN - 1]?.[1] || 0, sig = NIVELES[iN + 1] ? [NIVELES[iN + 1][0], objetivo] : null;
    const faltaH = Math.max(0, objetivo - horas);
    const semanas = faltaH > 0 ? Math.ceil(faltaH / (meta * 7 / 60)) : 0;
    const pctNivel = Math.max(0, Math.min(100, Math.round((horas - base) / (objetivo - base) * 100)));
    // Plan de 12 semanas
    const sem = semanaPlan(), fila = PLAN12[sem - 1], semHecha = c.semanas?.[sem];
    const retos = retosDe(t);
    const misTarjetas = list("ing_tarjetas").filter(x => x.propia).sort((a, b) => (b.creado || 0) - (a.creado || 0));
    const errs = list("ing_errores").sort((a, b) => (b.creado || 0) - (a.creado || 0));
    const nivelOpts = NIVELES.map(([n]) => `<option${n === c.nivel ? " selected" : ""}>${n}</option>`).join("");
    return pageHead(U.nav, `${es() ? "Hoy toca" : "Today's focus:"} ${esc(rut.foco[es() ? "es" : "en"])}. ${es() ? "Semana" : "Week"} ${Math.min(sem, 12)} ${es() ? "de 12 del plan" : "of 12 in the plan"}.`, !tm ? `<button class="primary" data-act="ingLibre" title="${U.sesionLibreAyuda}">${icon("play")}${U.sesionLibre}</button>` : "") + `
    <div class="grid top">
      <div class="card hero ringcard"><svg class="ring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" class="trk"/><circle cx="36" cy="36" r="30" class="val" style="stroke-dasharray:${RC};stroke-dashoffset:${RC * (1 - pct / 100)}"/></svg>
        <div style="flex:1"><div class="muted small">${U.hoy}</div><div class="big"><span data-count="${min}">${min}</span> <span class="small muted" style="font-weight:400">${U.meta(meta)}</span></div>
          <div class="small">${r ? `<span class="flame">${icon("racha", 15)}${U.dias(r)}</span> ` : ""}<b>${xpTotal()}</b> ${U.xp}</div>
        </div></div>
      <div class="card"><div class="muted small">${U.horasSemana(Number(semH).toLocaleString(es() ? "es" : "en", { maximumFractionDigits: 1 }))}</div>
        <div class="bars" style="--meta:${meta / maxBar * 100}%">${dias7.map((d, i) => `<div class="wbar${d === t ? " today" : ""}${mins7[i] >= meta ? " full" : ""}" title="${mins7[i]} min"><i style="height:${Math.max(3, mins7[i] / maxBar * 100)}%"></i><span>${diasC[i]}</span></div>`).join("")}</div></div>
      <div class="card"><div class="muted small">${U.nivel}</div><div class="big">${esc(c.nivel)}${sig ? ` <span class="small muted" style="font-weight:400">${es() ? "hacia" : "towards"} ${sig[0]}</span>` : ""}</div>
        <div class="muted small">${sig ? U.horasTotal(Math.round(horas), sig[1]) : U.nivelListo}</div><div class="meter"><i style="width:${pctNivel}%"></i></div>
        <div class="muted small" style="margin-top:6px">${sig ? (semanas ? U.faltan(meta, U.semanasN(semanas)) : U.listoPrueba(sig[0])) : ""}</div></div>
    </div>
    <div class="grid mid" style="margin-top:16px">
      <div class="col">
        <div class="card"><h2>${U.rutina} <span class="cnt">${min}/${meta} min</span></h2>
          <div class="list">${rut.bloques.map(([m, a, b], i) => { const on = !!dd.bloques?.[i], corre = tm?.tipo === "bloque" && tm.iso === t && tm.i === i, nom = es() ? a : b;
            return `<div class="row blk${on ? " done" : ""}${corre ? " running" : ""}"><button class="chk${on ? " on" : ""}" data-act="ingBloque" data-i="${i}" data-m="${m}" aria-label="${esc(nom)}"></button>
              <div class="tt"><b>${esc(nom)}</b></div><span class="tag">${m} min</span>
              ${!on && !tm ? `<button class="iconbtn play" data-act="ingPlay" data-i="${i}" data-m="${m}" data-n="${esc(nom)}" aria-label="${U.iniciar}" title="${U.iniciar}">${PLAY}</button>` : `<span style="width:40px"></span>`}</div>`; }).join("")}</div></div>
        ${vistaPractica()}
        <div class="grid halves"><div class="card" style="grid-column:1/-1"><h2>${U.diario}</h2><textarea class="diario" data-ing="diario" rows="4" lang="en" placeholder="${U.diarioAyuda}">${esc(dd.diario || "")}</textarea></div>
        <div class="card"><h2>${U.errores} <span class="cnt">${errs.length}</span></h2>
          <div class="list">${errs.slice(0, 5).map(e => `<div class="row"><div class="tt"><b><s class="muted">${esc(e.mal)}</s></b><div class="meta" style="color:var(--ink)">${esc(e.bien)}</div></div><button class="icon-btn" data-act="ingDel" data-col="ing_errores" data-id="${e._id}">${ctx.X}</button></div>`).join("")}</div>
          ${plegable(U.agregar, `<form class="add" data-form="ingError"><input name="mal" placeholder="${U.mal}" required autocomplete="off"><input name="bien" placeholder="${U.bien}" required autocomplete="off" lang="en"><button class="ghost">${U.agregar}</button></form>`)}</div>
        <div class="card"><h2>${U.tarjetas} <span class="cnt">${U.nTarjetas(misTarjetas.length)}</span></h2>
          <div class="list">${misTarjetas.slice(0, 5).map(x => `<div class="row"><div class="tt"><b>${esc(x.en)}</b><div class="meta">${esc(x.es)} · ${U.caja(x.caja || 1)}</div></div><button class="icon-btn" data-act="ingDel" data-col="ing_tarjetas" data-id="${x._id}">${ctx.X}</button></div>`).join("")}</div>
          ${plegable(U.agregar, `<form class="add" data-form="ingTarjeta"><input name="es" placeholder="${U.frente}" required autocomplete="off"><input name="en" placeholder="${U.reverso}" required autocomplete="off" lang="en"><button class="ghost">${U.agregar}</button></form>`)}</div></div>
      </div>
      <div class="side">
        <div class="card"><h2>${U.retosHoy} <span class="cnt">${retos.filter(i => dd.retos?.[i]).length}/3</span></h2>
          <div class="list">${retos.map(i => { const on = !!dd.retos?.[i]; return `<div class="row${on ? " done" : ""}"><button class="chk${on ? " on" : ""}" data-act="ingReto" data-i="${i}"></button><div class="tt"><b>${esc(RETOS[i][0])}</b></div><span class="tag xp">+${RETOS[i][1]} XP</span></div>`; }).join("")}</div></div>
        <div class="card area" style="--c:var(--accent-d)"><h2>${U.retoSemana(Math.min(sem, 12))}</h2>
          ${fila ? `<div class="q2">${icon("mic", 20)}<span>${esc(fila[2])}</span></div><div class="small muted" style="margin:6px 0 10px">${U.unidades} (${esc(c.pista)}): ${esc(c.pista === "A1" ? fila[0] : fila[1])}${fila[3] ? ` · ${U.hito}: <b>${esc(fila[3])}</b>` : ""}</div>
            <button class="${semHecha ? "ghost" : "primary"} sm" data-act="ingSemana" data-n="${sem}">${semHecha ? U.hecho : U.hecho}</button>` : `<div class="small">${U.planTerminado}</div>`}</div>
        <details class="card cfg"><summary>${U.ajustes}</summary>
          <form class="add" data-form="ingCfg">
            <label>${U.nivelActual}<select name="nivel">${nivelOpts}</select></label>
            <label>${U.pista}<select name="pista"><option${c.pista === "A1" ? " selected" : ""}>A1</option><option${c.pista === "A2" ? " selected" : ""}>A2</option></select></label>
            <label>${U.metaMin}<input name="meta" type="number" min="10" max="300" value="${meta}"></label>
            <label>${U.horasPrevias}<input name="horasPrevias" type="number" min="0" value="${Number(c.horasPrevias) || 0}"></label>
            <label>${U.inicio}<input name="inicio" type="date" value="${c.inicio || t}"></label>
            <button class="primary">${U.guardar}</button></form></details>
      </div>
    </div>`;
  }

  /* ---------- Acciones ---------- */
  function onClick(act, b) {
    const t = today();
    if (act === "ingBloque") { const i = b.dataset.i, m = Number(b.dataset.m), antes = minDe(t); saveDia(t, d => { const bl = { ...(d.bloques || {}) }; if (bl[i]) delete bl[i]; else bl[i] = m; return { bloques: bl }; }); if (!dia(t).bloques?.[i]) vibrar(); celebrar(t, antes); return true; }
    if (act === "ingPlay") { iniciarT({ tipo: "bloque", iso: t, i: Number(b.dataset.i), min: Number(b.dataset.m), nombre: b.dataset.n }); render(); return true; }
    if (act === "ingLibre") { iniciarT({ tipo: "libre", iso: t, nombre: L().sesionLibre }); render(); return true; }
    if (act === "ingReto") { const i = b.dataset.i; let nuevo = false; saveDia(t, d => { const rr = { ...(d.retos || {}) }; if (rr[i]) delete rr[i]; else { rr[i] = 1; nuevo = true; } return { retos: rr }; }); if (nuevo) { vibrar(); const rc = b.getBoundingClientRect(); if (retosDe(t).every(x => dia(t).retos?.[x])) confetti(rc.left + 11, rc.top + 11); } return true; }
    if (act === "ingSemana") { const n = b.dataset.n, s = { ...(cfg().semanas || {}) }; if (s[n]) delete s[n]; else { s[n] = t; confetti(); } saveCfg({ semanas: s }); return true; }
    if (act === "ingModo") { P.modo = b.dataset.m; P.item = null; elegir(); render(); return true; }
    if (act === "ingOpc") { comprobar(b.dataset.v); if (P.estado !== "ok") calificar(false); return true; }
    if (act === "ingNext") { if (P.estado && P.estado !== "ok" && P.item?.tipo !== "ff") calificar(false); elegir(); render(); setTimeout(() => document.querySelector(".ansform input")?.focus(), 30); return true; }
    if (act === "ingBien") { calificar(true); elegir(); render(); setTimeout(() => document.querySelector(".ansform input")?.focus(), 30); return true; }
    if (act === "ingSay") { hablar(b.dataset.t); return true; }
    if (act === "ingMic") { dictar(); return true; }
    if (act === "ingDel") { store().remove(b.dataset.col, b.dataset.id); return true; }
    return false;
  }
  function onSubmit(kind, v) {
    if (kind === "ingResp") { if (v.r?.trim()) comprobar(v.r.trim()); return "keep"; }
    if (kind === "ingError") { store().save("ing_errores", { _id: newId(), mal: v.mal.trim(), bien: v.bien.trim(), fecha: today(), creado: Date.now() }); return true; }
    if (kind === "ingTarjeta") { store().save("ing_tarjetas", { _id: newId(), es: v.es.trim(), en: v.en.trim(), propia: true, caja: 1, proximo: today(), creado: Date.now() }); return true; }
    if (kind === "ingCfg") { saveCfg({ nivel: v.nivel, pista: v.pista, meta: Math.max(10, Number(v.meta) || 60), horasPrevias: Math.max(0, Number(v.horasPrevias) || 0), inicio: v.inicio || today() }); toast("✓"); return true; }
    return false;
  }
  function onChange(el) {
    if (el.dataset.ing === "diario") { saveDia(today(), () => ({ diario: el.value })); return true; }
    return false;
  }
  function resumen() { const c = cfg(); return { min: minDe(today()), meta: c.meta || 60, racha: racha(), texto: L().resumenInicio(minDe(today()), c.meta || 60, racha()) }; }

  return {
    id: "ingles", prefix: "ing", cols: ["ing_dias", "ing_cfg", "ing_tarjetas", "ing_errores"],
    nav: { view: "ingles", icon: ICON, label: () => L().nav, after: "gimnasio" },
    view, onClick, onSubmit, onChange, resumen, minDe,
  };
}
