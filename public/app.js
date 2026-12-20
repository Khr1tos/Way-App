// Way App: planner personal. Inicio (dashboard), Universidad, Trabajo, Gimnasio y Personal.
// Usa el mismo proyecto de Firebase que la hoja de ruta (Trabajo › Proyectos y Curva S).
import { PLAN, FIG } from "./gym-data.js";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDKpYX3kfLZKA9MFOFhWAduQBvVMW5qzW4",
  authDomain: "roadmap-jhon-osma.firebaseapp.com",
  projectId: "roadmap-jhon-osma",
  storageBucket: "roadmap-jhon-osma.firebasestorage.app",
  messagingSenderId: "84389470455",
  appId: "1:84389470455:web:8ca6b145ce6a495206f3f2"
};
const FIREBASE_VERSION = "10.12.2";

/* ---------- Catálogos ---------- */
const AREAS = {
  universidad: { nombre: "Universidad", color: "var(--a-uni)" },
  trabajo: { nombre: "Trabajo", color: "var(--a-trabajo)" },
  personal: { nombre: "Personal", color: "var(--a-personal)" },
};
const COLORES = ["#5B8DB8", "#4E8F2F", "#D98B3A", "#B07CC6", "#C9584F", "#2F9C95", "#8A6E4B", "#6B7670"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_C = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_C = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const CLIMA = { 0: "Despejado", 1: "Mayormente despejado", 2: "Parcialmente nublado", 3: "Nublado", 45: "Niebla", 48: "Niebla", 51: "Llovizna", 53: "Llovizna", 55: "Llovizna fuerte",
  61: "Lluvia ligera", 63: "Lluvia", 65: "Lluvia fuerte", 80: "Chubascos", 81: "Chubascos", 82: "Chubascos fuertes", 95: "Tormenta", 96: "Tormenta con granizo", 99: "Tormenta con granizo" };

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const newId = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dateOf = iso => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => isoOf(new Date());
const addDays = (iso, n) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
const weekday = iso => dateOf(iso).getDay();
const fmtDate = iso => { if (!iso) return ""; const t = today(); if (iso === t) return "Hoy"; if (iso === addDays(t, 1)) return "Mañana"; if (iso === addDays(t, -1)) return "Ayer";
  const d = dateOf(iso); return `${DIAS_C[d.getDay()]} ${d.getDate()} ${MESES_C[d.getMonth()]}`; };
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), 2200); }

/* ---------- Estado ---------- */
const COLS = ["pendientes", "materias", "habitos", "gym"];
const state = { view: "inicio", rango: "hoy", gymDay: null, user: null, local: true, ready: false, pending: false, clima: null,
  data: { pendientes: {}, materias: {}, habitos: {}, gym: {}, tareas: {}, iniciativas: {} } };
let store = null;
const list = col => Object.values(state.data[col]);

/* ---------- Almacenamiento local (sin cuenta o sin conexión a Firebase) ---------- */
function localStore() {
  const KEY = "wayapp_v1";
  let mem; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { mem = {}; }
  COLS.forEach(c => mem[c] = mem[c] || {});
  // La hoja de ruta en modo local guarda sus tareas en otra clave: se leen para el dashboard.
  let road = {}; try { road = JSON.parse(localStorage.getItem("roadmap_gestor_v2")) || {}; } catch (e) {}
  const emit = () => { COLS.forEach(c => state.data[c] = mem[c]); state.data.tareas = road.tareas || {}; state.data.iniciativas = road.iniciativas || {}; state.ready = true; render(); };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} emit(); };
  return {
    start: emit,
    save(col, obj) { mem[col][obj._id] = { ...obj, actualizado: Date.now() }; write(); },
    remove(col, id) { delete mem[col][id]; write(); },
  };
}

/* ---------- Almacenamiento en Firestore: users/{uid}/{colección} ---------- */
function firestoreStore(fs, db, uid) {
  const col = n => fs.collection(db, "users", uid, n);
  const fail = e => { console.error(e); toast("No se pudo guardar: " + (e.code || e.message)); };
  const strip = o => { const { _id, ...rest } = o; return rest; };
  return {
    start() {
      const got = {}, pend = {};
      [...COLS, "tareas", "iniciativas"].forEach(name => {
        fs.onSnapshot(col(name), { includeMetadataChanges: true }, snap => {
          const m = {}; snap.forEach(d => m[d.id] = { ...d.data(), _id: d.id });
          state.data[name] = m; got[name] = true; pend[name] = snap.metadata.hasPendingWrites;
          state.pending = Object.values(pend).some(Boolean);
          state.ready = [...COLS, "tareas", "iniciativas"].every(n => got[n]);
          render();
        }, e => { console.error(name, e); got[name] = true; if (COLS.includes(name)) toast("Sin permiso para leer " + name + ": revisa las reglas de Firestore"); render(); });
      });
    },
    save(c, obj) { const d = strip(obj); d.actualizado = Date.now(); fs.setDoc(fs.doc(col(c), obj._id), d).catch(fail); },
    remove(c, id) { fs.deleteDoc(fs.doc(col(c), id)).catch(fail); },
  };
}

/* ---------- Pendientes ---------- */
// { _id, titulo, area, materia, fecha (AAAA-MM-DD), hecha, hechaEl, prioridad, origen, creado }
function nuevoPendiente(f) {
  const p = { _id: newId(), titulo: f.titulo.trim(), area: f.area || "personal", materia: f.materia || "", fecha: f.fecha || today(),
    prioridad: f.prioridad || "media", hecha: false, origen: "app", creado: Date.now() };
  store.save("pendientes", p); return p;
}
// Lee "mañana", "pasado mañana" u "hoy" en el texto para fijar la fecha.
function leerFecha(texto, fecha) {
  const t = texto.toLowerCase();
  if (/\bpasado mañana\b/.test(t)) return [texto.replace(/\s*pasado mañana\s*/i, " ").trim(), addDays(today(), 2)];
  if (/\bmañana\b/.test(t)) return [texto.replace(/\s*mañana\s*/i, " ").trim(), addDays(today(), 1)];
  if (/\bhoy\b/.test(t)) return [texto.replace(/\s*hoy\s*/i, " ").trim(), today()];
  return [texto, fecha];
}
const toggle = p => store.save("pendientes", { ...p, hecha: !p.hecha, hechaEl: !p.hecha ? today() : null });
const abiertos = area => list("pendientes").filter(p => !p.hecha && (!area || p.area === area));
const ordenar = arr => [...arr].sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9") || ({ alta: 0, media: 1, baja: 2 }[a.prioridad] ?? 1) - ({ alta: 0, media: 1, baja: 2 }[b.prioridad] ?? 1) || (a.creado || 0) - (b.creado || 0));

// Tareas de proyectos (hoja de ruta) que piden atención: vencidas o que terminan en el rango.
function tareasProyecto(hasta) {
  const t = today(), proj = state.data.iniciativas;
  return list("tareas").filter(x => (Number(x.avance) || 0) < 100 && x.fin && x.fin <= hasta && proj[x.proyecto]?.estado !== "Cancelado")
    .map(x => ({ ...x, proyNombre: proj[x.proyecto]?.nombre || "", late: x.fin < t }));
}

/* ---------- Gimnasio ---------- */
// gym/{AAAA-MM-DD} = { done: { "1-0": 1, ... } }. La racha cuenta días de entreno (lun a vie) completos seguidos; el fin de semana no la rompe.
const itemsOf = wd => (PLAN[wd]?.items ?? []).map(([name, sets, fig], i) => ({ id: wd + "-" + i, name, sets, fig }));
const gymDone = iso => state.data.gym[iso]?.done || {};
const gymShare = iso => { const it = itemsOf(weekday(iso)); return it.length ? it.filter(x => gymDone(iso)[x.id]).length / it.length : 0; };
const prevTraining = iso => { let d = addDays(iso, -1); while ([0, 6].includes(weekday(d))) d = addDays(d, -1); return d; };
function gymStreak() {
  let d = today(); if ([0, 6].includes(weekday(d))) d = prevTraining(d);
  if (d === today() && gymShare(d) < 1) d = prevTraining(d);
  let n = 0; while (gymShare(d) === 1 && n < 400) { n++; d = prevTraining(d); }
  return n;
}
const mondayOf = iso => addDays(iso, -((weekday(iso) + 6) % 7));
function gymToggle(iso, id) {
  const done = { ...gymDone(iso) }; if (done[id]) delete done[id]; else done[id] = 1;
  store.save("gym", { _id: iso, done });
}
function figSvg(key) {
  const C = { i: "#1F2023", a: "#2F7A5A", f: "#B3B7BE", e: "#C9CCD1", g: "#E2E4E8", m: "#7D828A", w: "#EEEFF1" };
  const parts = (FIG[key] || []).map(o => {
    if (o[0] === "P") return `<path d="${o[1]}" fill="${C[o[2]]}"/>`;
    if (o[0] === "C") return `<circle cx="${o[1]}" cy="${o[2]}" r="${o[3]}" fill="${C[o[4]]}"${o[6] ? ` stroke="${C[o[5]]}" stroke-width="${o[6]}"` : ""}/>`;
    if (o[0] === "L") return `<line x1="${o[1]}" y1="${o[2]}" x2="${o[3]}" y2="${o[4]}" stroke="${C[o[6]]}" stroke-width="${o[5]}" stroke-linecap="round"/>`;
    if (o[0] === "R") return `<rect x="${o[1]}" y="${o[2]}" width="${o[3]}" height="${o[4]}" rx="${o[5]}" fill="${C[o[6]]}"/>`;
    if (o[0] === "Y") return `<path d="${o[1]}" fill="none" stroke="${C[o[3]]}" stroke-width="${o[2]}" stroke-linecap="round"/>`;
    return "";
  }).join("");
  return `<svg class="fig" viewBox="0 0 120 100" aria-hidden="true">${parts}</svg>`;
}

/* ---------- Hábitos ---------- */
// habitos/{id} = { nombre, hechos: { "AAAA-MM-DD": 1 }, orden }
function habitStreak(h) { const hs = h.hechos || {}; let d = today(); if (!hs[d]) d = addDays(d, -1); let n = 0; while (hs[d] && n < 1000) { n++; d = addDays(d, -1); } return n; }
function habitToggle(h) { const hs = { ...(h.hechos || {}) }; const t = today(); if (hs[t]) delete hs[t]; else hs[t] = 1; store.save("habitos", { ...h, hechos: hs }); }

/* ---------- Clima (Open-Meteo, sin clave) ---------- */
function cargarClima() {
  try { const c = JSON.parse(localStorage.getItem("wayapp_clima")); if (c && Date.now() - c.at < 30 * 60e3) { state.clima = c; return; } } catch (e) {}
  if (!navigator.geolocation) { state.clima = { error: "Tu navegador no comparte ubicación" }; return; }
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const { latitude: la, longitude: lo } = pos.coords;
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(3)}&longitude=${lo.toFixed(3)}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`);
      const j = await r.json();
      state.clima = { at: Date.now(), temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), lluvia: j.daily.precipitation_probability_max[0] };
      localStorage.setItem("wayapp_clima", JSON.stringify(state.clima));
    } catch (e) { state.clima = { error: "No se pudo leer el clima" }; }
    render();
  }, () => { state.clima = { error: "Permite la ubicación para ver el clima" }; render(); }, { maximumAge: 30 * 60e3, timeout: 15000 });
}

/* ---------- Piezas de interfaz ---------- */
function pendienteRow(p, opts = {}) {
  const t = today(), late = !p.hecha && p.fecha && p.fecha < t, a = AREAS[p.area] || AREAS.personal, m = state.data.materias[p.materia];
  return `<div class="row${p.hecha ? " done" : ""}">
    <button class="chk${p.hecha ? " on" : ""}" data-act="toggle" data-id="${p._id}" aria-label="${p.hecha ? "Marcar pendiente" : "Marcar hecha"}"></button>
    <div class="tt"><b>${esc(p.titulo)}</b><div class="meta">
      ${opts.area !== false ? `<span><span class="dot" style="background:${m?.color || a.color}"></span> ${esc(m ? m.nombre : a.nombre)}</span>` : m ? `<span>${esc(m.nombre)}</span>` : ""}
      ${p.fecha ? `<span class="tag${late ? " late" : ""}">${late ? "Vencida · " : ""}${fmtDate(p.fecha)}</span>` : ""}
      ${p.prioridad === "alta" ? `<span class="tag late">Alta</span>` : ""}
      ${p.origen && p.origen !== "app" ? `<span class="tag">vía ${esc(p.origen)}</span>` : ""}
    </div></div>
    <button class="icon-btn" data-act="del" data-id="${p._id}" aria-label="Borrar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
  </div>`;
}
function tareaRow(x) {
  return `<div class="row"><a class="chk" href="/trabajo/#todo" aria-label="Abrir en Proyectos" style="border-style:dashed"></a>
    <div class="tt"><b>${esc(x.nombre)}</b><div class="meta"><span><span class="dot" style="background:var(--a-trabajo)"></span> Proyecto: ${esc(x.proyNombre)}</span>
    <span class="tag${x.late ? " late" : ""}">${x.late ? "Vencida · " : ""}${fmtDate(x.fin)}</span><span class="tag">${Number(x.avance) || 0} %</span></div></div></div>`;
}
const formPendiente = (area, materia) => `<form class="add" data-form="pendiente" data-area="${area}" data-materia="${materia || ""}">
  <input name="titulo" placeholder="Nuevo pendiente" required autocomplete="off">
  <input name="fecha" type="date" value="${today()}">
  <select name="prioridad"><option value="media">Prioridad media</option><option value="alta">Alta</option><option value="baja">Baja</option></select>
  <button class="primary">Agregar</button></form>`;

/* ---------- Vistas ---------- */
function viewInicio() {
  const t = today(), d = new Date(), h = d.getHours();
  const saludo = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  const nombre = (state.user?.displayName || "").split(" ")[0];
  const hasta = state.rango === "hoy" ? t : state.rango === "manana" ? addDays(t, 1) : addDays(t, 6);
  const desde = state.rango === "manana" ? addDays(t, 1) : null;
  const pend = ordenar(list("pendientes").filter(p => p.fecha && p.fecha <= hasta && (desde ? p.fecha >= desde : true) && (!p.hecha || p.hechaEl === t || p.fecha >= t) && !(p.hecha && p.fecha < t && p.hechaEl !== t)));
  const vencidasFuera = desde ? [] : [];
  const tareas = tareasProyecto(hasta).filter(x => !desde || x.fin >= desde);
  // Estado del día: pendientes de hoy + ejercicios de hoy.
  const hoyP = list("pendientes").filter(p => p.fecha === t || (p.hecha && p.hechaEl === t) || (!p.hecha && p.fecha < t));
  const gymItems = itemsOf(weekday(t)), gymHechos = gymItems.filter(x => gymDone(t)[x.id]).length;
  const total = hoyP.length + gymItems.length, hechos = hoyP.filter(p => p.hecha).length + gymHechos;
  const pct = total ? Math.round(hechos / total * 100) : 0;
  const racha = gymStreak(), lunes = mondayOf(t);
  const semana = [0, 1, 2, 3, 4].map(i => { const iso = addDays(lunes, i), s = gymShare(iso); return `<span class="${s === 1 ? "full" : s > 0 ? "part" : ""}${iso === t ? " today" : ""}">${DIAS_C[(i + 1) % 7]}</span>`; }).join("");
  const plan = PLAN[weekday(t)];
  const c = state.clima;
  const climaHtml = !c ? `<div class="muted">Buscando tu ubicación…</div>` : c.error ? `<div class="muted small">${esc(c.error)}</div>`
    : `<div class="big">${c.temp}°</div><div>${esc(CLIMA[c.code] || "")}</div><div class="muted small">Máx ${c.max}° · Mín ${c.min}° · Lluvia ${c.lluvia ?? 0} %</div>`;
  const uni = abiertos("universidad"), trab = abiertos("trabajo"), pers = abiertos("personal");
  const habs = list("habitos"), habHoy = habs.filter(x => x.hechos?.[t]).length;
  const proxUni = ordenar(uni)[0];
  const tareasAbiertas = list("tareas").filter(x => (Number(x.avance) || 0) < 100);
  const tareasVencidas = tareasAbiertas.filter(x => x.fin && x.fin < t).length;
  const materiaOpts = Object.values(state.data.materias).map(m => `<option value="m:${m._id}">${esc(m.nombre)}</option>`).join("");
  return `
  <div class="grid top">
    <div class="card"><div class="muted small">${saludo}${nombre ? ", " + esc(nombre) : ""}</div><div class="clock" id="clock">${d.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</div>
      <div class="muted">${DIAS[d.getDay()][0].toUpperCase() + DIAS[d.getDay()].slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}</div></div>
    <div class="card"><div class="muted small">Clima</div>${climaHtml}</div>
    <div class="card"><div class="muted small">Estado del día</div><div class="big">${pct} %</div>
      <div class="muted small">${hechos} de ${total} cosas hechas hoy</div><div class="meter"><i style="width:${pct}%"></i></div></div>
  </div>
  <form class="quick" data-form="quick" style="margin:16px 0">
    <input type="text" name="titulo" placeholder="+ Nueva tarea… (escribe “mañana” para ponerla mañana)" autocomplete="off" required>
    <select name="area"><option value="personal">Personal</option><option value="trabajo">Trabajo</option><option value="universidad">Universidad</option>${materiaOpts}</select>
    <input type="date" name="fecha" value="${t}">
    <button class="primary">Agregar</button>
  </form>
  <div class="grid mid">
    <div class="card"><h2>Pendientes <span class="cnt">${pend.filter(p => !p.hecha).length + tareas.length}</span></h2>
      <div class="seg">${[["hoy", "Hoy"], ["manana", "Mañana"], ["semana", "Esta semana"]].map(([k, l]) => `<button data-act="rango" data-r="${k}" class="${state.rango === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="list">${pend.map(p => pendienteRow(p)).join("")}${tareas.map(tareaRow).join("")}</div>
      ${!pend.length && !tareas.length ? `<div class="empty">Nada pendiente ${state.rango === "hoy" ? "para hoy" : state.rango === "manana" ? "para mañana" : "esta semana"}.</div>` : ""}
    </div>
    <div class="side">
      <a class="card area" href="#gimnasio" style="--c:var(--a-gym)"><h2>Racha de gimnasio</h2>
        <div class="big">${racha} <span class="small muted" style="font-weight:400">día${racha === 1 ? "" : "s"} seguidos</span></div>
        <div class="week">${semana}</div>
        <div class="small">${plan ? `Hoy: <b>${esc(plan.title)}</b> · ${gymHechos}/${gymItems.length} ejercicios` : "Hoy es día de descanso"}</div></a>
      <div class="card"><h2>Próximos eventos</h2><div class="muted small">Aquí aparecerán tus clases, reuniones y entregas de Google Calendar (fase 4).</div></div>
    </div>
  </div>
  <div class="grid areas" style="margin-top:16px">
    <a class="card area" href="#universidad" style="--c:var(--a-uni)"><h2>Universidad <span class="cnt">${uni.length}</span></h2>
      <div class="small">${proxUni ? `Próximo: <b>${esc(proxUni.titulo)}</b> · ${fmtDate(proxUni.fecha)}` : `${Object.keys(state.data.materias).length} materias · sin pendientes abiertos`}</div></a>
    <a class="card area" href="#trabajo" style="--c:var(--a-trabajo)"><h2>Trabajo <span class="cnt">${trab.length}</span></h2>
      <div class="small">${tareasAbiertas.length} tareas de proyectos abiertas${tareasVencidas ? ` · <b style="color:var(--late)">${tareasVencidas} vencidas</b>` : ""}</div></a>
    <a class="card area" href="#personal" style="--c:var(--a-personal)"><h2>Personal <span class="cnt">${pers.length}</span></h2>
      <div class="small">${habs.length ? `Hábitos de hoy: <b>${habHoy}/${habs.length}</b>` : "Agrega tus hábitos diarios"}</div></a>
  </div>`;
}

function seccionPendientes(area, titulo) {
  const abiertosA = ordenar(abiertos(area)), hechos = list("pendientes").filter(p => p.area === area && p.hecha).sort((a, b) => (b.hechaEl || "").localeCompare(a.hechaEl || "")).slice(0, 8);
  return `<div class="card"><h2>${titulo} <span class="cnt">${abiertosA.length}</span></h2>
    <div class="list">${abiertosA.map(p => pendienteRow(p, { area: false })).join("") || `<div class="empty">Sin pendientes.</div>`}</div>
    ${formPendiente(area)}
    ${hechos.length ? `<h3 class="sec">Hechos recientes</h3><div class="list">${hechos.map(p => pendienteRow(p, { area: false })).join("")}</div>` : ""}</div>`;
}

function viewUniversidad() {
  const mats = Object.values(state.data.materias).sort((a, b) => (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre));
  const sueltos = ordenar(abiertos("universidad").filter(p => !p.materia || !state.data.materias[p.materia]));
  return `<h3 class="sec" style="margin-top:0">Materias</h3>
  <div class="grid areas">${mats.map(m => {
    const ps = ordenar(abiertos("universidad").filter(p => p.materia === m._id));
    return `<div class="card materia" style="--c:${esc(m.color)}"><h2><span class="dot" style="background:${esc(m.color)}"></span>${esc(m.nombre)} <span class="cnt">${ps.length}</span>
      <button class="icon-btn" style="margin-left:auto" data-act="delMateria" data-id="${m._id}" aria-label="Borrar materia"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></h2>
      ${m.profesor || m.horario ? `<div class="muted small" style="margin:-6px 0 6px">${esc([m.profesor, m.horario].filter(Boolean).join(" · "))}</div>` : ""}
      <div class="list">${ps.map(p => pendienteRow(p, { area: false })).join("") || `<div class="muted small">Sin pendientes.</div>`}</div>
      ${formPendiente("universidad", m._id)}</div>`;
  }).join("")}
    <div class="card"><h2>Agregar materia</h2>
      <form class="add" data-form="materia" style="margin-top:0">
        <input name="nombre" placeholder="Nombre de la materia" required autocomplete="off">
        <input name="profesor" placeholder="Profesor (opcional)" autocomplete="off">
        <input name="horario" placeholder="Horario, ej. Lun y Mié 6–8 pm" autocomplete="off">
        <button class="primary">Agregar materia</button></form></div>
  </div>
  <h3 class="sec">Otros pendientes de la universidad</h3>
  <div class="card"><div class="list">${sueltos.map(p => pendienteRow(p, { area: false })).join("") || `<div class="muted small">Sin pendientes sueltos.</div>`}</div>${formPendiente("universidad")}</div>`;
}

function viewTrabajo() {
  const t = today(), tareas = tareasProyecto(addDays(t, 6));
  const abiertas = list("tareas").filter(x => (Number(x.avance) || 0) < 100);
  return `<div class="grid mid">
    ${seccionPendientes("trabajo", "Pendientes de trabajo")}
    <div class="side">
      <a class="card area" href="/trabajo/" style="--c:var(--a-trabajo)"><h2>Proyectos y Curva S <span class="more">Abrir →</span></h2>
        <div class="small">${Object.keys(state.data.iniciativas).length} proyectos · ${abiertas.length} tareas abiertas</div>
        <div class="muted small" style="margin-top:4px">To-Do, Portafolio, Roadmap y Curva S, como antes.</div></a>
      <div class="card"><h2>Tareas de proyectos esta semana <span class="cnt">${tareas.length}</span></h2>
        <div class="list">${tareas.sort((a, b) => a.fin.localeCompare(b.fin)).map(tareaRow).join("") || `<div class="muted small">Nada vence esta semana.</div>`}</div></div>
    </div></div>`;
}

function viewGimnasio() {
  const t = today(), wdHoy = weekday(t), lunes = mondayOf(t);
  const wd = state.gymDay ?? (PLAN[wdHoy] ? wdHoy : 1);
  const iso = addDays(lunes, wd - 1), esHoy = iso === t, futuro = iso > t;
  const items = itemsOf(wd), done = gymDone(iso), n = items.filter(x => done[x.id]).length;
  // Historial: últimas 8 semanas, de lunes a viernes.
  const semanas = Array.from({ length: 8 }, (_, i) => addDays(lunes, -7 * (7 - i)));
  const total = Object.keys(state.data.gym).filter(k => gymShare(k) === 1).length;
  return `<div class="grid top">
    <div class="card"><div class="muted small">Racha</div><div class="big">${gymStreak()} días</div><div class="muted small">Días de entreno completos seguidos. El fin de semana no la rompe.</div></div>
    <div class="card"><div class="muted small">Esta semana</div><div class="week">${[1, 2, 3, 4, 5].map(i => { const d = addDays(lunes, i - 1), s = gymShare(d); return `<span class="${s === 1 ? "full" : s > 0 ? "part" : ""}${d === t ? " today" : ""}">${DIAS_C[i]}</span>`; }).join("")}</div></div>
    <div class="card"><div class="muted small">Total</div><div class="big">${total}</div><div class="muted small">días completos registrados</div></div>
  </div>
  <div class="card" style="margin-top:16px">
    <div class="seg">${[1, 2, 3, 4, 5].map(i => `<button data-act="gymDay" data-d="${i}" class="${i === wd ? "on" : ""}">${DIAS_C[i]}${i === wdHoy ? " (hoy)" : ""}</button>`).join("")}</div>
    <h2>${esc(PLAN[wd].title)} <span class="cnt">${n}/${items.length}</span>
      <span class="muted small" style="font-weight:400">${esHoy ? "Hoy" : DIAS[wd][0].toUpperCase() + DIAS[wd].slice(1) + " " + dateOf(iso).getDate()}</span>
      ${!futuro && n ? `<button class="link small" style="margin-left:auto" data-act="gymReset" data-iso="${iso}">Reiniciar día</button>` : ""}</h2>
    ${futuro ? `<div class="muted small" style="margin-bottom:10px">Vista previa: podrás marcarlo ese día.</div>` : ""}
    <div class="ex-grid">${items.map(x => `<button class="card ex${done[x.id] ? " on" : ""}" data-act="gym" data-iso="${iso}" data-id="${x.id}" ${futuro ? "disabled" : ""}>
      ${figSvg(x.fig)}<span class="chk${done[x.id] ? " on" : ""}"></span><b>${esc(x.name)}</b><span class="muted small">${esc(x.sets)}</span></button>`).join("")}</div>
  </div>
  <div class="card" style="margin-top:16px"><h2>Historial</h2>
    <div class="heat"><span></span>${[1, 2, 3, 4, 5].map(i => `<span class="muted" style="text-align:center">${DIAS_C[i]}</span>`).join("")}
    ${semanas.map(l => `<span class="muted" style="padding-right:6px">${dateOf(l).getDate()} ${MESES_C[dateOf(l).getMonth()]}</span>${[0, 1, 2, 3, 4].map(i => { const d = addDays(l, i), s = gymShare(d); return `<i class="${s === 1 ? "full" : s > 0 ? "part" : ""}" title="${fmtDate(d)}: ${Math.round(s * 100)} %"></i>`; }).join("")}`).join("")}</div></div>`;
}

function viewPersonal() {
  const t = today(), habs = list("habitos").sort((a, b) => (a.orden || 0) - (b.orden || 0));
  return `<div class="grid mid">
    ${seccionPendientes("personal", "Pendientes personales")}
    <div class="side"><div class="card"><h2>Hábitos de hoy <span class="cnt">${habs.filter(h => h.hechos?.[t]).length}/${habs.length}</span></h2>
      <div class="list">${habs.map(h => { const on = !!h.hechos?.[t], r = habitStreak(h); return `<div class="row${on ? " done" : ""}">
        <button class="chk${on ? " on" : ""}" data-act="habit" data-id="${h._id}" aria-label="Marcar hábito"></button>
        <div class="tt"><b>${esc(h.nombre)}</b><div class="meta">${r ? `Racha: ${r} día${r === 1 ? "" : "s"}` : "Sin racha aún"}</div></div>
        <button class="icon-btn" data-act="delHabit" data-id="${h._id}" aria-label="Borrar hábito"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>`; }).join("") || `<div class="muted small">Ejemplos: tomar 2 L de agua, leer 20 min, dormir antes de las 11.</div>`}</div>
      <form class="add" data-form="habito"><input name="nombre" placeholder="Nuevo hábito" required autocomplete="off"><button class="primary">Agregar</button></form></div>
      <div class="card"><h2>Próximamente</h2><div class="muted small">Alimentación y gastos leídos del correo, cuando definas esta sección.</div></div></div>
  </div>`;
}

/* ---------- Render ---------- */
const VIEWS = ["inicio", "universidad", "trabajo", "gimnasio", "personal"];
let deferred = false;
function render() {
  updateSync();
  if (state.view === "login") return;
  // No redibujar mientras se escribe en un campo: se redibuja al salir de él.
  const a = document.activeElement;
  if (a && $("#main").contains(a) && ["INPUT", "SELECT", "TEXTAREA"].includes(a.tagName) && a.value) { deferred = true; return; }
  deferred = false;
  $("#tabs").classList.remove("hidden");
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.view === state.view));
  if (!state.ready) { $("#main").innerHTML = `<div class="empty">Cargando datos…</div>`; return; }
  const banner = state.local ? `<div class="banner"><b>Modo local.</b> No se pudo conectar con Firebase, así que los datos se guardan solo en este navegador.</div>` : "";
  const html = state.view === "universidad" ? viewUniversidad() : state.view === "trabajo" ? viewTrabajo() : state.view === "gimnasio" ? viewGimnasio() : state.view === "personal" ? viewPersonal() : viewInicio();
  const sx = scrollX, sy = scrollY; $("#main").innerHTML = banner + html; scrollTo(sx, sy);
}
document.addEventListener("focusout", () => setTimeout(() => { if (deferred && !$("#main").contains(document.activeElement)) render(); }, 0));
function updateSync() {
  const s = $("#sync"); s.className = "sync" + (!navigator.onLine ? " off" : state.pending ? " pending" : "");
  s.title = !navigator.onLine ? "Sin conexión: los cambios se suben al reconectar" : state.pending ? "Subiendo cambios…" : state.local ? "Modo local" : "Sincronizado";
}
function fromHash() { const h = location.hash.slice(1); state.view = VIEWS.includes(h) ? h : "inicio"; }
addEventListener("hashchange", () => { fromHash(); state.gymDay = null; render(); scrollTo(0, 0); });
addEventListener("online", updateSync); addEventListener("offline", updateSync);
// Reloj del dashboard y cambio de día a medianoche.
let lastDay = today();
setInterval(() => { const c = $("#clock"); if (c) c.textContent = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }); if (today() !== lastDay) { lastDay = today(); render(); } }, 1000);

/* ---------- Acciones ---------- */
$("#main").addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b || !store) return;
  const id = b.dataset.id, act = b.dataset.act;
  if (act === "toggle") toggle(state.data.pendientes[id]);
  else if (act === "del") { const p = state.data.pendientes[id]; store.remove("pendientes", id); toast(`Borrado: ${p?.titulo || ""}`); }
  else if (act === "rango") { state.rango = b.dataset.r; render(); }
  else if (act === "gym") gymToggle(b.dataset.iso, id);
  else if (act === "gymReset") store.save("gym", { _id: b.dataset.iso, done: {} });
  else if (act === "gymDay") { state.gymDay = +b.dataset.d; render(); }
  else if (act === "habit") habitToggle(state.data.habitos[id]);
  else if (act === "delHabit") { if (confirm("¿Borrar este hábito y su racha?")) store.remove("habitos", id); }
  else if (act === "delMateria") {
    const n = abiertos("universidad").filter(p => p.materia === id).length;
    if (confirm(`¿Borrar la materia${n ? ` y sus ${n} pendientes abiertos` : ""}?`)) { list("pendientes").filter(p => p.materia === id).forEach(p => store.remove("pendientes", p._id)); store.remove("materias", id); }
  }
});
$("#main").addEventListener("submit", e => {
  const f = e.target.closest("form[data-form]"); if (!f || !store) return; e.preventDefault();
  const v = Object.fromEntries(new FormData(f).entries()), kind = f.dataset.form;
  if (kind === "quick") {
    let area = v.area, materia = "";
    if (area.startsWith("m:")) { materia = area.slice(2); area = "universidad"; }
    const [titulo, fecha] = leerFecha(v.titulo, v.fecha);
    if (!titulo) return;
    nuevoPendiente({ titulo, area, materia, fecha }); toast(`Agregado a ${AREAS[area].nombre} · ${fmtDate(fecha)}`);
  } else if (kind === "pendiente") {
    nuevoPendiente({ titulo: v.titulo, area: f.dataset.area, materia: f.dataset.materia, fecha: v.fecha, prioridad: v.prioridad });
  } else if (kind === "materia") {
    const n = Object.keys(state.data.materias).length;
    store.save("materias", { _id: newId(), nombre: v.nombre.trim(), profesor: v.profesor.trim(), horario: v.horario.trim(), color: COLORES[n % COLORES.length], orden: n + 1 });
  } else if (kind === "habito") {
    store.save("habitos", { _id: newId(), nombre: v.nombre.trim(), hechos: {}, orden: list("habitos").length + 1 });
  }
  f.reset(); document.activeElement?.blur(); deferred = false; render();
});

/* ---------- Arranque ---------- */
let fb = null;
async function boot() {
  fromHash();
  cargarClima();
  try {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
    const [appM, authM, fs] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
    const app = appM.initializeApp(FIREBASE_CONFIG);
    const auth = authM.getAuth(app);
    let db; try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } catch (e) { db = fs.getFirestore(app); }
    fb = { authM, auth }; state.local = false;
    authM.getRedirectResult(auth).catch(e => console.warn(e));
    authM.onAuthStateChanged(auth, user => {
      state.user = user;
      if (!user) { renderLogin(); return; }
      fromHash();
      $("#userName").textContent = user.displayName || user.email;
      $("#btnOut").classList.remove("hidden");
      store = firestoreStore(fs, db, user.uid); store.start();
    });
  } catch (e) {
    console.warn("Firebase no disponible, modo local", e);
    state.local = true; store = localStore(); store.start();
  }
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js"); } catch (e) {}
}
function renderLogin() {
  state.view = "login";
  $("#tabs").classList.add("hidden"); $("#btnOut").classList.add("hidden"); $("#userName").textContent = "";
  $("#main").innerHTML = `<div class="login">
    <div class="logo" style="margin:0 auto;width:48px;height:48px;border-radius:12px"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M3 20c6 0 6-16 18-16"/></svg></div>
    <h2>Way App</h2><p>Tu día en un solo lugar: universidad, trabajo, gimnasio y lo personal. Ingresa con Google para sincronizar celular y PC.</p>
    <button class="primary" id="btnIn">Ingresar con Google</button></div>`;
  $("#btnIn").onclick = async () => {
    const p = new fb.authM.GoogleAuthProvider();
    try { await fb.authM.signInWithPopup(fb.auth, p); }
    catch (e) { if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/cancelled-popup-request"].includes(e.code)) fb.authM.signInWithRedirect(fb.auth, p); else toast("No se pudo ingresar: " + e.code); }
  };
}
$("#btnOut").onclick = () => { if (fb) fb.authM.signOut(fb.auth).then(() => location.reload()); };
boot();
