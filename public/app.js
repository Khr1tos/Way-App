// Way App: planner personal. Inicio (dashboard), Universidad, Trabajo, Gimnasio y Personal.
// Proyecto de Firebase: way-app-jhon. La hoja de ruta (Trabajo › Proyectos y Curva S) usa el mismo.
import { T, setLang, getLang } from "./i18n.js?v=21";
import { FIN_COLS, crearFinanzas } from "./finanzas.js?v=21";
import { crearIngles } from "./modules/ingles.js?v=21";
import { crearGimnasio } from "./modules/gimnasio.js?v=21";
import { crearCalendario } from "./modules/calendario.js?v=21";
import { attach3d } from "./modules/gym3d.js?v=21";
import { parseTarea, parseGasto, confetti, countUp, ripples, swipe, restTimer, vibrar, norm } from "./ux.js?v=21";
import { icon, hasIcon, pageHead, vacio, plegable } from "./ui.js?v=21";
const MOON = "M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z";
const SUN = "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.22 5.64l1.42-1.42 2.12 2.12-1.42 1.42zM16.24 17.66l1.42-1.42 2.12 2.12-1.42 1.42zM16.24 6.34l2.12-2.12 1.42 1.42-2.12 2.12zM4.22 18.36l2.12-2.12 1.42 1.42-2.12 2.12z";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB35hEIq8PhpKEqNSSUKRLuhg0GL2li45c",
  authDomain: "way-app-jhon.firebaseapp.com",
  projectId: "way-app-jhon",
  storageBucket: "way-app-jhon.firebasestorage.app",
  messagingSenderId: "8992468826",
  appId: "1:8992468826:web:085b1fd4a82fa2ee2e0d63"
};
const FIREBASE_VERSION = "10.12.2";

/* ---------- Catálogos ---------- */
const AREA_COLOR = { universidad: "var(--a-uni)", trabajo: "var(--a-trabajo)", personal: "var(--a-personal)" };
const areaName = a => T().areas[a] || T().areas.personal;
const COLORES = ["#4F86C6", "#7C5CE0", "#2F9C95", "#D06BA8", "#E08A3C", "#C9584F", "#8A6E4B", "#6E6A7C"];

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const newId = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dateOf = iso => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => isoOf(new Date());
const addDays = (iso, n) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
const weekday = iso => dateOf(iso).getDay();
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const fmtDate = iso => { if (!iso) return ""; const t = today(), L = T();
  if (iso === t) return L.hoy; if (iso === addDays(t, 1)) return L.manana; if (iso === addDays(t, -1)) return L.ayer;
  const d = dateOf(iso); return L.fechaCorta(L.diasC[d.getDay()], d.getDate(), L.mesesC[d.getMonth()]); };
function toast(msg, undo) {
  const t = $("#toast"); t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button class="link" id="toastUndo">${T().ux.deshacer}</button>` : ""}`; t.classList.add("on");
  if (undo) $("#toastUndo").onclick = () => { undo(); t.classList.remove("on"); };
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), undo ? 5000 : 2400);
}

/* ---------- Estado ---------- */
/* ---------- Módulos ----------
   Cada sección nueva vive en su propio archivo (public/modules/) y se registra aquí. Un módulo es un objeto con:
   { id, prefix, cols, nav?: { view, icon, label(), after }, view(), onClick(act, el), onSubmit(kind, values, form), onChange(el), resumen?() }
   El núcleo le da: datos (state.data[col]), guardado (store), textos, utilidades y animaciones. Así se agregan secciones sin tocar el resto. */
const moduleCtx = { state: null, store: () => store, T, esc, today, addDays, newId, toast: (...a) => toast(...a), render: () => render(), getLang, fmtDate, confetti, vibrar,
  flash: () => flash, setFlash: id => { flash = id; }, restStart: s => rest.start(s), restStop: () => rest.stop(), pub: null, google: null,
  X: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>` };
const MODULES = [];
const COLS = ["pendientes", "materias", "habitos", "gym", "gym_rutina", "gym_logs", "gym_peso", "gym_ses", ...FIN_COLS, "ing_dias", "ing_cfg", "ing_tarjetas", "ing_errores", "cal_cache", "cal_cfg", "cal_puente"];
const state = { view: "inicio", rango: "hoy", gymDay: null, finMes: null, user: null, local: true, ready: false, pending: false, clima: null,
  data: { tareas: {}, iniciativas: {}, ...Object.fromEntries(COLS.map(c => [c, {}])) } };
moduleCtx.state = state;
const ingles = crearIngles(moduleCtx);
MODULES.push(ingles);
const gym = crearGimnasio(moduleCtx);
MODULES.push(gym);
const calendario = crearCalendario(moduleCtx, { gymPlan: gym.planOf });
MODULES.push(calendario);
const { itemsOf, gymDone, gymShare, gymStreak } = gym;
const mondayOf = iso => addDays(iso, -((weekday(iso) + 6) % 7));
let store = null;
const list = col => Object.values(state.data[col]);
let fin = null; // se crea después de definir las utilidades de render

/* ---------- Almacenamiento local (sin conexión a Firebase) ---------- */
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
  const fail = e => { console.error(e); toast(T().noGuardo + (e.code || e.message)); };
  const strip = o => { const { _id, ...rest } = o; return rest; };
  return {
    start() {
      const got = {}, pend = {}, all = [...COLS, "tareas", "iniciativas"];
      all.forEach(name => {
        fs.onSnapshot(col(name), { includeMetadataChanges: true }, snap => {
          const m = {}; snap.forEach(d => m[d.id] = { ...d.data(), _id: d.id });
          state.data[name] = m; got[name] = true; pend[name] = snap.metadata.hasPendingWrites;
          state.pending = Object.values(pend).some(Boolean);
          state.ready = all.every(n => got[n]);
          render();
        }, e => { console.error(name, e); got[name] = true; state.ready = all.every(n => got[n]); if (COLS.includes(name)) toast(T().sinPermiso(name)); render(); });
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
// Lee "hoy / mañana / pasado mañana" (o "today / tomorrow") en el texto para fijar la fecha.
function leerFecha(texto, fecha) {
  const reglas = [[/\s*\bpasado mañana\b\s*/i, 2], [/\s*\bday after tomorrow\b\s*/i, 2], [/\s*\bmañana\b\s*/i, 1], [/\s*\btomorrow\b\s*/i, 1], [/\s*\bhoy\b\s*/i, 0], [/\s*\btoday\b\s*/i, 0]];
  for (const [re, n] of reglas) if (re.test(texto)) return [texto.replace(re, " ").trim(), addDays(today(), n)];
  return [texto, fecha];
}
const toggle = p => store.save("pendientes", { ...p, hecha: !p.hecha, hechaEl: !p.hecha ? today() : null });
const abiertos = area => list("pendientes").filter(p => !p.hecha && (!area || p.area === area));
const PRIO = { alta: 0, media: 1, baja: 2 };
const ordenar = arr => [...arr].sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9") || (PRIO[a.prioridad] ?? 1) - (PRIO[b.prioridad] ?? 1) || (a.creado || 0) - (b.creado || 0));

// Tareas de proyectos (hoja de ruta) que piden atención: vencidas o que terminan en el rango.
function tareasProyecto(hasta) {
  const t = today(), proj = state.data.iniciativas;
  return list("tareas").filter(x => (Number(x.avance) || 0) < 100 && x.fin && x.fin <= hasta && proj[x.proyecto]?.estado !== "Cancelado")
    .map(x => ({ ...x, proyNombre: proj[x.proyecto]?.nombre || "", late: x.fin < t }));
}

/* ---------- Hábitos ---------- */
// habitos/{id} = { nombre, hechos: { "AAAA-MM-DD": 1 }, orden }
function habitStreak(h) { const hs = h.hechos || {}; let d = today(); if (!hs[d]) d = addDays(d, -1); let n = 0; while (hs[d] && n < 1000) { n++; d = addDays(d, -1); } return n; }
function habitToggle(h, t = today()) { const hs = { ...(h.hechos || {}) }; if (hs[t]) delete hs[t]; else hs[t] = 1; store.save("habitos", { ...h, hechos: hs }); }

function habitMejor(h) { let mejor = 0, n = 0, prev = ""; Object.keys(h.hechos || {}).sort().forEach(d => { n = prev && addDays(prev, 1) === d ? n + 1 : 1; prev = d; mejor = Math.max(mejor, n); }); return mejor; }
function habit30(h) { const t = today(), primero = Object.keys(h.hechos || {}).sort()[0]; if (!primero) return 0; let dias = 0, ok = 0; for (let i = 0; i < 30; i++) { const d = addDays(t, -i); if (d < primero) break; dias++; if (h.hechos[d]) ok++; } return dias ? Math.round(ok / dias * 100) : 0; }
const habitShare = iso => { const hs = list("habitos"); return hs.length ? hs.filter(h => h.hechos?.[iso]).length / hs.length : 0; };

/* ---------- Notas de la universidad ---------- */
// materias/{id}.notas = [{ id, n: nombre, p: porcentaje, v: nota 0–5 o null si aún no se califica }]
const NOTA_MAX = 5, NOTA_PASA = 3;
const fmtNota = v => Number(v).toLocaleString(getLang(), { minimumFractionDigits: 1, maximumFractionDigits: 2 });
function promedioDe(m) {
  const ns = m.notas || [], con = ns.filter(x => x.v != null && x.v !== ""), peso = con.reduce((a, x) => a + Number(x.p), 0), acum = con.reduce((a, x) => a + Number(x.v) * Number(x.p) / 100, 0);
  return { n: con.length, peso, acum, prom: peso ? acum / peso * 100 : null, falta: Math.max(0, 100 - peso), total: ns.reduce((a, x) => a + Number(x.p), 0) };
}
function textoNota(m) {
  const P = T().pro, q = promedioDe(m); if (q.total > 100) return [P.pesoAlto, "mal"]; if (!q.n) return ["", ""];
  if (q.falta < 0.5) return [P.final(q.acum >= NOTA_PASA - 1e-9), q.acum >= NOTA_PASA - 1e-9 ? "bien" : "mal"];
  if (q.acum >= NOTA_PASA - 1e-9) return [P.pasaste, "bien"];
  const x = (NOTA_PASA - q.acum) / q.falta * 100; return x > NOTA_MAX ? [P.noAlcanza(Math.round(q.falta)), "mal"] : [P.necesitas(fmtNota(Math.ceil(x * 100 - 1e-6) / 100), Math.round(q.falta)), ""];
}

/* ---------- Clima (Open-Meteo, sin clave) ---------- */
function cargarClima() {
  try { const c = JSON.parse(localStorage.getItem("wayapp_clima")); if (c && Date.now() - c.at < 30 * 60e3) { state.clima = c; return; } } catch (e) {}
  if (!navigator.geolocation) { state.clima = { error: "sinGeo" }; return; }
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const { latitude: la, longitude: lo } = pos.coords;
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(3)}&longitude=${lo.toFixed(3)}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`);
      const j = await r.json();
      state.clima = { at: Date.now(), temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), lluvia: j.daily.precipitation_probability_max[0] };
      localStorage.setItem("wayapp_clima", JSON.stringify(state.clima));
    } catch (e) { state.clima = { error: "climaError" }; }
    render();
  }, () => { state.clima = { error: "permiteUbicacion" }; render(); }, { maximumAge: 30 * 60e3, timeout: 15000 });
}

/* ---------- Piezas de interfaz ---------- */
let flash = null; // id del elemento recién cambiado, para animarlo al redibujar
const SNOOZE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const X_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`;
function pendienteRow(p, opts = {}) {
  const L = T(), t = today(), late = !p.hecha && p.fecha && p.fecha < t, m = state.data.materias[p.materia];
  return `<div class="row${p.hecha ? " done" : ""}${flash === p._id ? " just" : ""}" data-swipe="${p._id}" draggable="true" data-drag="${p._id}">
    <button class="chk${p.hecha ? " on" : ""}" data-act="toggle" data-id="${p._id}" aria-label="${p.hecha ? L.marcarPendiente : L.marcarHecha}"></button>
    <div class="tt"><b data-edit="${p._id}" title="${L.ux.editar}">${esc(p.titulo)}</b><div class="meta">
      ${opts.area !== false ? `<span><span class="dot" style="background:${m?.color || AREA_COLOR[p.area] || AREA_COLOR.personal}"></span> ${esc(m ? m.nombre : areaName(p.area))}</span>` : m ? (opts.materia === false ? "" : `<span>${esc(m.nombre)}</span>`) : ""}
      ${p.fecha ? `<span class="tag${late ? " late" : ""}">${late ? L.vencida + " · " : ""}${fmtDate(p.fecha)}</span>` : ""}
      ${p.prioridad === "alta" ? `<span class="tag late">${L.prio.alta}</span>` : ""}
      ${p.origen && p.origen !== "app" ? `<span class="tag">${L.via} ${esc(p.origen)}</span>` : ""}
    </div></div>
    ${!p.hecha ? `<button class="icon-btn hov" data-act="snooze" data-id="${p._id}" aria-label="${L.ux.posponer}" title="${L.ux.posponer}">${SNOOZE_ICON}</button>` : ""}
    <button class="icon-btn" data-act="del" data-id="${p._id}" aria-label="${L.borrar}">${X_ICON}</button>
  </div>`;
}
function tareaRow(x) {
  const L = T();
  return `<div class="row"><a class="chk" href="/trabajo/#todo" aria-label="${L.abrirProyectos}" style="border-style:dashed"></a>
    <div class="tt"><b>${esc(x.nombre)}</b><div class="meta"><span><span class="dot" style="background:var(--a-trabajo)"></span> ${L.proyecto}: ${esc(x.proyNombre)}</span>
    <span class="tag${x.late ? " late" : ""}">${x.late ? L.vencida + " · " : ""}${fmtDate(x.fin)}</span><span class="tag">${Number(x.avance) || 0} %</span></div></div></div>`;
}
const climaIcono = c => c <= 1 ? "sol" : c < 50 ? "nube" : c >= 95 ? "rayo" : "lluvia";
const formPendiente = (area, materia) => { const L = T(); return `<form class="add" data-form="pendiente" data-area="${area}" data-materia="${materia || ""}">
  <input name="titulo" placeholder="${L.nuevoPendiente}" required autocomplete="off">
  <input name="fecha" type="date" value="${today()}">
  <select name="prioridad"><option value="media">${L.prioMedia}</option><option value="alta">${L.prio.alta}</option><option value="baja">${L.prio.baja}</option></select>
  <button class="primary">${L.agregar}</button></form>`; };

/* ---------- Vistas ---------- */
function viewInicio() {
  const L = T(), t = today(), d = new Date(), h = d.getHours();
  const saludo = h < 12 ? L.saludo[0] : h < 19 ? L.saludo[1] : L.saludo[2];
  const nombre = (state.user?.displayName || "").split(" ")[0];
  const hasta = state.rango === "hoy" ? t : state.rango === "manana" ? addDays(t, 1) : addDays(t, 6);
  const desde = state.rango === "manana" ? addDays(t, 1) : null;
  const pend = ordenar(list("pendientes").filter(p => p.fecha && p.fecha <= hasta && (!desde || p.fecha >= desde) && !(p.hecha && p.fecha < t && p.hechaEl !== t)));
  const tareas = tareasProyecto(hasta).filter(x => !desde || x.fin >= desde);
  // Estado del día: pendientes de hoy (y vencidos) + ejercicios de hoy.
  const hoyP = list("pendientes").filter(p => p.fecha === t || (p.hecha && p.hechaEl === t) || (!p.hecha && p.fecha < t));
  const gymItems = itemsOf(weekday(t)), gymHechos = gymItems.filter(x => gymDone(t)[x.id]).length;
  const ing = ingles.resumen();
  const total = hoyP.length + gymItems.length + 1, hechos = hoyP.filter(p => p.hecha).length + gymHechos + (ing.min >= ing.meta ? 1 : 0);
  const pct = total ? Math.round(hechos / total * 100) : 0;
  const racha = gymStreak(), lunes = mondayOf(t);
  const plan0 = gym.planOf(weekday(t)), plan = plan0?.items.length ? plan0 : null;
  const P = L.pro, c = state.clima;
  const climaHtml = !c ? L.buscandoUbicacion : c.error ? L[c.error] : `<span class="tile t" style="--c:${c.code <= 1 ? "var(--c4)" : "var(--c1)"}">${icon(climaIcono(c.code), 22)}</span><span><b>${c.temp}° ${esc(L.clima[c.code] || "")}</b><small>${L.climaDetalle(c.max, c.min, c.lluvia ?? 0)}</small></span>`;
  const uni = abiertos("universidad"), trab = abiertos("trabajo"), pers = abiertos("personal");
  const habs = list("habitos"), habHoy = habs.filter(x => x.hechos?.[t]).length;
  const proxUni = ordenar(uni)[0];
  const tareasAbiertas = list("tareas").filter(x => (Number(x.avance) || 0) < 100);
  const tareasVencidas = tareasAbiertas.filter(x => x.fin && x.fin < t).length;
  const materiaOpts = Object.values(state.data.materias).map(m => `<option value="m:${m._id}">${esc(m.nombre)}</option>`).join("");
  const nada = { hoy: L.nadaHoy, manana: L.nadaManana, semana: L.nadaSemana }[state.rango];
  const RC = 2 * Math.PI * 30, n0 = hoyP.filter(p => !p.hecha).length;
  const linea = (ico, col, txt, h, t2) => `<div class="dline"><span class="tile t sm" style="--c:${col}">${icon(ico, 18)}</span><span>${txt}</span><span class="meter"><i style="width:${t2 ? Math.min(100, h / t2 * 100) : 0}%"></i></span><b>${h}/${t2}</b></div>`;
  return pageHead(`${saludo}${nombre ? ", " + esc(nombre) : ""}`, `${L.fechaLarga(cap(L.dias[d.getDay()]), d.getDate(), L.meses[d.getMonth()])}. ${P.resumenHoy(n0, plan && gymHechos < gymItems.length ? esc(plan.title) : "")}`,
    `<div class="hclima">${climaHtml}</div><div class="clock" id="clock">${d.toLocaleTimeString(getLang(), { hour: "2-digit", minute: "2-digit" })}</div>`) + `
  <form class="quick" data-form="quick">
    <input type="text" name="titulo" placeholder="${L.quickPlaceholder}" autocomplete="off" required>
    <select name="area"><option value="personal">${L.areas.personal}</option><option value="trabajo">${L.areas.trabajo}</option><option value="universidad">${L.areas.universidad}</option>${materiaOpts}</select>
    <input type="date" name="fecha" value="${t}">
    <button class="primary">${L.agregar}</button>
  </form>
  <div class="chips" id="quickChips"></div>
  <div class="grid mid">
    <div class="col"><div class="card"><h2>${L.pendientes} <span class="cnt">${pend.filter(p => !p.hecha).length + tareas.length}</span></h2>
      <div class="seg">${[["hoy", L.hoy], ["manana", L.manana], ["semana", L.estaSemana]].map(([k, l]) => `<button data-act="rango" data-r="${k}" ${k !== "semana" ? `data-drop="${k}"` : ""} class="${state.rango === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="list">${pend.map(p => pendienteRow(p)).join("")}${tareas.map(tareaRow).join("")}</div>
      ${!pend.length && !tareas.length ? vacio("ok", nada, P.libreD) : ""}
    </div>
    ${semanaCard(lunes, ing.meta)}</div>
    <div class="side">
      <div class="card hero dia"><div class="ringcard"><svg class="ring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" class="trk"/><circle cx="36" cy="36" r="30" class="val" style="stroke-dasharray:${RC};stroke-dashoffset:${RC * (1 - pct / 100)}"/></svg>
        <div><div class="muted small">${L.estadoDia}</div><div class="big" data-count="${pct}" data-suf=" %">${pct} %</div><div class="muted small">${L.hechasHoy(hechos, total)}</div></div></div>
        ${linea("lista", "var(--c1)", P.tareas, hoyP.length - n0, hoyP.length)}${gymItems.length ? linea("gym", "var(--a-gym)", L.nav.gimnasio, gymHechos, gymItems.length) : ""}${linea("idioma", "var(--c7)", esc(ingles.nav.label()), Math.min(ing.min, ing.meta), ing.meta)}${habs.length ? linea("ok", "var(--c3)", P.habitos, habHoy, habs.length) : ""}</div>
      <a class="card nava" href="#gimnasio"><span class="tile t" style="--c:var(--a-gym)">${icon("gym", 22)}</span><span><b>${plan ? esc(plan.title) : L.descanso}</b><small>${plan ? L.ejercicios(gymHechos, gymItems.length) + ". " : ""}${L.racha}: ${L.nDias(racha)}</small></span>${icon("der", 22)}</a>
      ${calendario.tarjeta()}
    </div>
  </div>
  <div class="grid areas" style="margin-top:16px">
    <a class="card nava" href="#universidad"><span class="tile t" style="--c:var(--a-uni)">${icon("educacion", 22)}</span><span><b>${L.areas.universidad}</b><small>${proxUni ? `${esc(proxUni.titulo)}, ${fmtDate(proxUni.fecha).toLowerCase()}` : L.sinPendientes}</small></span><em>${uni.length}</em></a>
    <a class="card nava" href="#trabajo"><span class="tile t" style="--c:var(--a-trabajo)">${icon("trabajo", 22)}</span><span><b>${L.areas.trabajo}</b><small>${L.tareasAbiertas(tareasAbiertas.length)}${tareasVencidas ? `, <b class="lt">${L.vencidas(tareasVencidas)}</b>` : ""}</small></span><em>${trab.length}</em></a>
    <a class="card nava" href="#${fin.resumen().ingresos ? "finanzas" : "personal"}"><span class="tile t" style="--c:var(--a-personal)">${icon(fin.resumen().ingresos ? "ahorro" : "personal", 22)}</span><span><b>${L.areas.personal}</b><small>${fin.resumen().ingresos ? L.fin.resumenInicio(fin.fmt(fin.resumen().queda)) : habs.length ? `${L.habitosHoy}: ${habHoy}/${habs.length}` : L.agregaHabitos}</small></span><em>${pers.length}</em></a>
  </div>`;
}

// Resumen de la semana: una fila por área y una celda por día, con la intensidad según lo que se hizo.
function semanaCard(lunes, metaIng) {
  const L = T(), P = L.pro, t = today(), dias = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(lunes, i));
  const hechas = d => list("pendientes").filter(p => p.hecha && p.hechaEl === d).length, minI = d => ingles.minDe(d);
  const horas = dias.reduce((a, d) => a + minI(d), 0) / 60, entrenos = dias.filter(d => gymShare(d) === 1).length, habs = list("habitos").length, pasados = dias.filter(d => d <= t);
  const filas = [
    [P.tareas, d => Math.min(1, hechas(d) / 4), d => P.nHechas(hechas(d)), P.nHechas(dias.reduce((a, d) => a + hechas(d), 0))],
    [L.nav.gimnasio, gymShare, d => Math.round(gymShare(d) * 100) + " %", P.nEntrenos(entrenos)],
    [esc(ingles.nav.label()), d => Math.min(1, minI(d) / metaIng), d => minI(d) + " min", horas.toLocaleString(getLang(), { maximumFractionDigits: 1 }) + " h"],
    ...(habs ? [[P.habitos, habitShare, d => Math.round(habitShare(d) * 100) + " %", Math.round(pasados.reduce((a, d) => a + habitShare(d), 0) / pasados.length * 100) + " %"]] : []),
  ];
  return `<div class="card"><h2>${P.tuSemana}</h2><div class="wgrid"><span></span>${dias.map(d => `<span class="wd${d === t ? " hoy" : ""}">${L.diasC[weekday(d)]}</span>`).join("")}<span></span>
    ${filas.map(([n, f, txt, tot]) => `<span>${n}</span>${dias.map(d => { const v = d > t ? -1 : f(d); return `<i class="hc${v < 0 ? " fut" : ""}" style="--v:${v > 0 ? 0.2 + v * 0.8 : 0}" title="${fmtDate(d)}: ${v < 0 ? "" : txt(d)}"></i>`; }).join("")}<b>${tot}</b>`).join("")}</div>
    <p class="muted small" style="margin:12px 0 0">${P.semanaAyuda}</p></div>`;
}

function seccionPendientes(area, titulo) {
  const L = T(), P = L.pro, abiertosA = ordenar(abiertos(area)), hechos = list("pendientes").filter(p => p.area === area && p.hecha).sort((a, b) => (b.hechaEl || "").localeCompare(a.hechaEl || "")).slice(0, 8);
  return `<div class="card"><h2>${titulo} <span class="cnt">${abiertosA.length}</span></h2>
    ${abiertosA.length ? `<div class="list">${abiertosA.map(p => pendienteRow(p, { area: false })).join("")}</div>` : vacio("ok", P.libreT, P.libreD)}
    ${formPendiente(area)}
    ${hechos.length ? `<details class="hist"><summary>${icon("der", 18)}${L.hechosRecientes} <span class="cnt">${hechos.length}</span></summary><div class="list">${hechos.map(p => pendienteRow(p, { area: false })).join("")}</div></details>` : ""}</div>`;
}

const diasHasta = iso => Math.round((dateOf(iso) - dateOf(today())) / 864e5);
function notasDe(m) {
  const L = T(), P = L.pro, q = promedioDe(m), [txt, tono] = textoNota(m), ns = m.notas || [];
  return `<div class="notas"><div class="nhead"><b>${P.notas}</b>${q.n ? `<span class="muted small">${P.evaluado(Math.round(q.peso))}</span><span class="nprom ${q.prom >= NOTA_PASA ? "" : "mal"}">${fmtNota(q.prom)}</span>` : ""}</div>
    ${q.n ? `<div class="nbar" role="img" aria-label="${esc(P.evaluado(Math.round(q.peso)))}">${ns.filter(x => x.v != null).map(x => `<i style="flex:${x.p};--v:${Math.max(0.12, x.v / NOTA_MAX)}" title="${esc(x.n)}: ${fmtNota(x.v)}, ${x.p} %"></i>`).join("")}${q.falta ? `<i class="fal" style="flex:${q.falta}"></i>` : ""}</div>` : ""}
    ${txt ? `<p class="ntxt ${tono}">${txt}</p>` : ""}
    ${ns.map(x => `<div class="nrow"><span>${esc(x.n)}</span><span class="muted small">${x.p} %</span><input type="number" min="0" max="${NOTA_MAX}" step="0.01" inputmode="decimal" value="${x.v ?? ""}" placeholder="–" data-nota="${m._id}.${x.id}" aria-label="${esc(P.notaDe(x.n))}"><button class="icon-btn" data-act="delNota" data-id="${m._id}" data-n="${x.id}" aria-label="${esc(P.borrarNota(x.n))}">${X_ICON}</button></div>`).join("")}
    ${plegable(P.notaAgregar, `<form class="add nota" data-form="nota" data-materia="${m._id}"><input name="n" placeholder="${P.evaluacion}" aria-label="${P.evaluacion}" required autocomplete="off"><input name="p" type="number" min="1" max="100" step="0.5" inputmode="decimal" placeholder="${P.peso}" aria-label="${P.peso}" required><input name="v" type="number" min="0" max="${NOTA_MAX}" step="0.01" inputmode="decimal" placeholder="${P.nota}" aria-label="${P.nota}"><button class="primary">${L.agregar}</button></form>`)}</div>`;
}
const formMateria = () => { const L = T(); return `<form class="add" data-form="materia" style="margin-top:0"><input name="nombre" placeholder="${L.nombreMateria}" required autocomplete="off"><input name="profesor" placeholder="${L.profesor}" autocomplete="off"><input name="horario" placeholder="${L.horario}" autocomplete="off" style="flex:1 1 220px"><button class="primary">${L.agregarMateria}</button>${state.uniForm ? `<button type="button" class="ghost" data-act="uniForm">${L.pro.cancelar}</button>` : ""}</form>`; };
function viewUniversidad() {
  const L = T(), P = L.pro, t = today(), mats = Object.values(state.data.materias).sort((a, b) => (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre));
  const uni = ordenar(abiertos("universidad")), sueltos = uni.filter(p => !p.materia || !state.data.materias[p.materia]);
  const prox = uni.filter(p => p.fecha && p.fecha <= addDays(t, 14)), venc = prox.filter(p => p.fecha < t).length, conNota = mats.filter(m => promedioDe(m).n);
  const head = pageHead(L.nav.universidad, P.uniSub(prox.length - venc, venc), mats.length ? `<button class="primary" data-act="uniForm">${icon("mas")}${L.agregarMateria}</button>` : "");
  if (!mats.length) return head + `<div class="card">${vacio("educacion", P.sinMaterias, P.sinMateriasD)}${formMateria()}</div>${sueltos.length ? `<div class="card" style="margin-top:16px"><h2>${L.otrosUni}</h2><div class="list">${sueltos.map(p => pendienteRow(p, { area: false })).join("")}</div></div>` : ""}`;
  return head + (state.uniForm ? `<div class="card" style="margin-bottom:16px"><h2>${L.agregarMateria}</h2>${formMateria()}</div>` : "") + `
  <div class="grid fmain"><div class="card"><h2>${P.entregas} <span class="cnt">${prox.length}</span></h2>
      ${prox.map(p => { const m = state.data.materias[p.materia], n = diasHasta(p.fecha), d = dateOf(p.fecha); return `<div class="pay${n < 0 ? " late" : ""}"><div class="pday"><b>${d.getDate()}</b><small>${L.mesesC[d.getMonth()]}</small></div><i class="mbar" style="background:${m ? esc(m.color) : "var(--outline-v)"}"></i><div class="tt"><b>${esc(p.titulo)}</b><div class="meta">${m ? esc(m.nombre) + ". " : ""}${P.enDias(n)}</div></div>${p.prioridad === "alta" ? `<span class="tag late">${L.prio.alta}</span>` : ""}<button class="chk" data-act="toggle" data-id="${p._id}" aria-label="${L.marcarHecha}"></button></div>`; }).join("") || vacio("fecha", P.sinEntregas, P.sinEntregasD)}</div>
    <div class="card"><h2>${P.promedio}</h2>${conNota.length ? conNota.map(m => { const q = promedioDe(m), [txt, tono] = textoNota(m); return `<div class="pmat"><div><span>${esc(m.nombre)}</span><b class="${q.prom >= NOTA_PASA ? "" : "mal"}">${fmtNota(q.prom)}</b></div><span class="meter pasa"><i style="width:${q.prom / NOTA_MAX * 100}%"></i></span><small class="ntxt ${tono}">${txt}</small></div>`; }).join("") : vacio("trofeo", P.sinNotas, P.sinNotasD)}</div></div>
  <div class="grid halves" style="margin-top:16px">${mats.map(m => {
    const ps = uni.filter(p => p.materia === m._id);
    return `<div class="card"><div class="mhead"><span class="tile t" style="--c:${esc(m.color)}">${icon("libro", 20)}</span><div><h2>${esc(m.nombre)}</h2>${m.profesor || m.horario ? `<div class="muted small">${esc([m.profesor, m.horario].filter(Boolean).join(", "))}</div>` : ""}</div>
      <button class="icon-btn" data-act="delMateria" data-id="${m._id}" aria-label="${L.borrarMateria}">${X_ICON}</button></div>
      <div class="list">${ps.map(p => pendienteRow(p, { area: false, materia: false })).join("") || `<div class="muted small" style="padding:6px 0">${L.sinPendientes}</div>`}</div>
      ${plegable(P.anadirTarea, formPendiente("universidad", m._id))}${notasDe(m)}</div>`;
  }).join("")}
    <div class="card"><h2>${L.otrosUni}</h2><div class="list">${sueltos.map(p => pendienteRow(p, { area: false })).join("") || `<div class="muted small">${L.sinSueltos}</div>`}</div>${plegable(P.anadirTarea, formPendiente("universidad"))}</div></div>`;
}

function viewTrabajo() {
  const L = T(), P = L.pro, t = today(), tareas = tareasProyecto(addDays(t, 6));
  const abiertas = list("tareas").filter(x => (Number(x.avance) || 0) < 100);
  return pageHead(L.nav.trabajo, P.trabSub(abiertos("trabajo").length, tareas.length), `<a class="primary" href="/trabajo/">${icon("trabajo")}${P.abrirProy}</a>`) + `<div class="grid mid">
    ${seccionPendientes("trabajo", L.pendTrabajo)}
    <div class="side">
      <a class="card nava" href="/trabajo/"><span class="tile t" style="--c:var(--a-trabajo)">${icon("sube", 22)}</span><span><b>${L.proyectosCurva}</b><small>${L.proyTareas(Object.keys(state.data.iniciativas).length, abiertas.length)}</small></span>${icon("der", 22)}</a>
      <div class="card"><h2>${L.tareasSemana} <span class="cnt">${tareas.length}</span></h2>
        <div class="list">${tareas.sort((a, b) => a.fin.localeCompare(b.fin)).map(tareaRow).join("") || `<div class="muted small">${L.nadaVence}</div>`}</div></div>
    </div></div>`;
}

const subPersonal = () => `<div class="seg" style="margin-bottom:14px"><a class="segl${state.view === "personal" ? " on" : ""}" href="#personal">${T().fin.general}</a><a class="segl${state.view === "finanzas" ? " on" : ""}" href="#finanzas">${T().fin.tab}</a></div>`;
function viewPersonal() {
  const L = T(), P = L.pro, t = today(), habs = list("habitos").sort((a, b) => (a.orden || 0) - (b.orden || 0)), dias = [6, 5, 4, 3, 2, 1, 0].map(i => addDays(t, -i)), hoyH = habs.filter(h => h.hechos?.[t]).length;
  const lunes0 = addDays(mondayOf(t), -77), semanas = Array.from({ length: 12 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(lunes0, w * 7 + d))), f = fin.resumen();
  const formHabito = `<form class="add" data-form="habito"><input name="nombre" placeholder="${L.nuevoHabito}" aria-label="${L.nuevoHabito}" required autocomplete="off"><button class="primary">${L.agregar}</button></form>`;
  return subPersonal() + pageHead(L.nav.personal, P.persSub(abiertos("personal").length, hoyH, habs.length)) + `
  <div class="grid fmain"><div class="col"><div class="card"><h2>${P.habitos} <span class="cnt">${hoyH}/${habs.length}</span></h2>
      ${habs.length ? `<div class="hrow hh"><span></span>${dias.map(d => `<small class="${d === t ? "hoy" : ""}">${L.diasC[weekday(d)]}</small>`).join("")}<span></span></div>
      ${habs.map(h => { const r = habitStreak(h); return `<div class="hrow${flash === h._id ? " just" : ""}"><div class="tt"><b>${esc(h.nombre)}</b><div class="meta" title="${P.mejor(habitMejor(h))}">${r ? `<span class="flame">${icon("racha", 15)}${L.nDias(r)}</span>` : ""}<span>${P.ultimos30(habit30(h))}</span></div></div>
        ${dias.map(d => `<button class="hday${h.hechos?.[d] ? " on" : ""}${d === t ? " hoy" : ""}" data-act="habit" data-id="${h._id}" data-d="${d}" aria-pressed="${!!h.hechos?.[d]}" aria-label="${esc(P.marcarDia(h.nombre, fmtDate(d)))}" title="${fmtDate(d)}">${icon("ok", 18)}</button>`).join("")}
        <button class="icon-btn" data-act="delHabit" data-id="${h._id}" aria-label="${L.borrarHabito}">${X_ICON}</button></div>`; }).join("")}${plegable(L.nuevoHabito, formHabito)}` : vacio("racha", P.sinHabitos, L.ejemplosHabitos) + formHabito}</div>
    ${seccionPendientes("personal", L.pendPersonal)}</div>
    <div class="side">${habs.length ? `<div class="card"><h2>${P.constancia}</h2><div class="hm">${semanas.map((w, k) => `<div class="hmw"><small>${!k || dateOf(w[0]).getMonth() !== dateOf(semanas[k - 1][0]).getMonth() ? L.mesesC[dateOf(w[0]).getMonth()] : ""}</small>${w.map(d => { const v = habitShare(d); return `<i class="hc${d > t ? " fut" : ""}" style="--v:${v ? 0.2 + v * 0.8 : 0}" title="${fmtDate(d)}: ${Math.round(v * 100)} %"></i>`; }).join("")}</div>`).join("")}</div>
      <div class="hmk"><small>${P.menos}</small>${[0, 0.35, 0.6, 0.8, 1].map(v => `<i class="hc" style="--v:${v}"></i>`).join("")}<small>${P.mas}</small></div></div>` : ""}
      <a class="card nava" href="#finanzas"><span class="tile t" style="--c:var(--accent-d)">${icon("ahorro", 22)}</span><span><b>${f.ingresos ? fin.fmt(f.queda) : P.abrirFin}</b><small>${f.ingresos ? P.dinero : P.dineroVacio}</small></span>${icon("der", 22)}</a></div></div>`;
}

fin = crearFinanzas({ state, store: () => store, T, esc, today, newId, toast, render: () => render(), getLang, fmtDate });
MODULES.push({ id: "finanzas", prefix: "fin", cols: FIN_COLS, view: () => subPersonal() + fin.view(), onClick: (a, b) => fin.onClick(a, b), onSubmit: (k, v, f) => fin.onSubmit(k, v, f), onChange: el => fin.onChange(el), parent: "personal" });
const modOf = view => MODULES.find(m => m.id === view);

/* ---------- Render ---------- */
// Navegación: secciones base + las que registran los módulos (en la posición que piden).
const NAV = [
  { view: "inicio", icon: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" },
  { view: "universidad", icon: "M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z" },
  { view: "trabajo", icon: "M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z" },
  { view: "gimnasio", icon: "M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z" },
  { view: "personal", icon: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" },
];
MODULES.filter(m => m.nav).forEach(m => { const i = NAV.findIndex(n => n.view === m.nav.after); NAV.splice(i >= 0 ? i + 1 : NAV.length, 0, { view: m.nav.view, icon: m.nav.icon, mod: m }); });
const navLabel = n => n.mod ? n.mod.nav.label() : T().nav[n.view];
const VIEWS = [...new Set([...NAV.map(n => n.view), ...MODULES.filter(m => !m.nav).map(m => m.id)])];
function buildNav() {
  $("#tabs").innerHTML = NAV.map(n => `<a class="tab" href="#${n.view}" data-view="${n.view}"><span class="pill"><svg class="ms" viewBox="0 0 24 24" aria-hidden="true"><path d="${n.icon}"/></svg></span><span>${esc(navLabel(n))}</span></a>`).join("");
}
let deferred = false;
function applyStatic() {
  const L = T();
  document.documentElement.lang = getLang();
  document.querySelectorAll("[data-i18n]").forEach(el => { const v = el.dataset.i18n.split(".").reduce((o, k) => o?.[k], L); if (typeof v === "string") el.textContent = v; });
  buildNav();
  $("#btnLang").textContent = getLang() === "es" ? "EN" : "ES";
  $("#btnLang").setAttribute("aria-label", L.cambiarIdioma);
  const dark = document.documentElement.dataset.theme === "dark";
  $("#themeIcon").setAttribute("d", dark ? SUN : MOON); $("#btnTheme").title = dark ? L.temaClaro : L.temaOscuro; $("#btnTheme").setAttribute("aria-label", $("#btnTheme").title);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1F1D24" : "#F7F2FA";
}
function render() {
  updateSync();
  if (state.view === "login") { renderLogin(); return; }
  // No redibujar mientras se escribe en un campo: se redibuja al salir de él.
  const a = document.activeElement;
  if (a && $("#main").contains(a) && ((["INPUT", "SELECT", "TEXTAREA"].includes(a.tagName) && a.value) || a.isContentEditable)) { deferred = true; return; }
  deferred = false;
  $("#tabs").classList.remove("hidden"); $("#fab").classList.remove("hidden");
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.view === (modOf(state.view)?.parent || state.view)));
  if (!state.ready) { $("#main").innerHTML = `<div class="skel"><i></i><i></i><i></i><i class="w"></i><i class="w2"></i><i class="w3"></i></div>`; return; }
  const banner = state.local ? `<div class="banner">${T().modoLocal}</div>` : "";
  const html = state.view === "universidad" ? viewUniversidad() : state.view === "trabajo" ? viewTrabajo() : state.view === "personal" ? viewPersonal() : modOf(state.view) ? modOf(state.view).view() : viewInicio();
  const sx = scrollX, sy = scrollY, m = $("#main"); m.innerHTML = banner + html; scrollTo(sx, sy);
  // Entrada escalonada de tarjetas solo al cambiar de sección (no en cada guardado).
  if (entering) {
    entering = false; m.classList.remove("enter"); void m.offsetWidth; m.classList.add("enter");
    m.querySelectorAll(".card").forEach((c, i) => c.style.setProperty("--i", Math.min(i, 10)));
    countUp(m, { money: n => fin.fmt(n) });
    clearTimeout(render._e); render._e = setTimeout(() => m.classList.remove("enter"), 900);
  }
  if (flash) setTimeout(() => { flash = null; }, 0);
  quickChips();
  gym.sync(); if (state.view === "finanzas") fin.despues();
  if (m.querySelector("canvas[data-g3d]")) attach3d(m);
}
let entering = true;
document.addEventListener("focusout", () => setTimeout(() => { if (deferred && !$("#main").contains(document.activeElement)) render(); }, 0));
function updateSync() {
  const s = $("#sync"), L = T(); s.className = "sync" + (!navigator.onLine ? " off" : state.pending ? " pending" : "");
  s.title = !navigator.onLine ? L.sinConexion : state.pending ? L.subiendo : state.local ? L.modoLocalCorto : L.sincronizado;
}
function fromHash() { const h = location.hash.slice(1); state.view = VIEWS.includes(h) ? h : "inicio"; }
addEventListener("hashchange", () => { if (state.view === "login") return; fromHash(); state.gymDay = null; entering = true; deferred = false; render(); scrollTo(0, 0); });
addEventListener("online", updateSync); addEventListener("offline", updateSync);
$("#btnTheme").onclick = () => { const r = document.documentElement, t = r.dataset.theme === "dark" ? "light" : "dark"; r.dataset.theme = t; try { localStorage.setItem("wayapp_theme", t); } catch (e) {} applyStatic(); };
$("#btnLang").onclick = () => { setLang(getLang() === "es" ? "en" : "es"); applyStatic(); deferred = false; render(); };
// Reloj del dashboard y cambio de día a medianoche.
let lastDay = today();
setInterval(() => { const c = $("#clock"); if (c) c.textContent = new Date().toLocaleTimeString(getLang(), { hour: "2-digit", minute: "2-digit" }); if (today() !== lastDay) { lastDay = today(); render(); } }, 1000);

/* ---------- Acciones ---------- */
$("#main").addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || !store) return;
  const id = b.dataset.id, act = b.dataset.act, L = T();
  for (const m of MODULES) if (act.startsWith(m.prefix) && m.onClick?.(act, b)) return;
  if (act === "toggle") completar(id, b.closest(".row"));
  else if (act === "del") borrarPendiente(id);
  else if (act === "snooze") posponer(id);
  else if (act === "rango") { state.rango = b.dataset.r; render(); }
  else if (act === "habit") {
    const h = state.data.habitos[id], dia = b.dataset.d || today(), was = !!h.hechos?.[dia], r = b.getBoundingClientRect(); flash = id; habitToggle(h, dia);
    if (!was && dia === today()) { vibrar(); const hs = list("habitos"); if (hs.length > 1 && hs.every(x => x.hechos?.[today()])) { confetti(r.left + 11, r.top + 11); toast(L.ux.habitosCompletos); } }
  }
  else if (act === "delHabit") { if (confirm(L.confirmBorrarHabito)) store.remove("habitos", id); }
  else if (act === "uniForm") { state.uniForm = !state.uniForm; render(); if (state.uniForm) document.querySelector('form[data-form=materia] input')?.focus(); }
  else if (act === "delNota") {
    const m = state.data.materias[id]; if (!m) return; store.save("materias", { ...m, notas: (m.notas || []).filter(x => x.id !== b.dataset.n) }); toast(L.borrado, () => store.save("materias", { ...m }));
  }
  else if (act === "delMateria") {
    const n = abiertos("universidad").filter(p => p.materia === id).length;
    if (confirm(L.confirmBorrarMateria(n))) { list("pendientes").filter(p => p.materia === id).forEach(p => store.remove("pendientes", p._id)); store.remove("materias", id); }
  }
});
$("#main").addEventListener("submit", e => {
  const f = e.target.closest("form[data-form]"); if (!f || !store) return; e.preventDefault();
  const v = Object.fromEntries(new FormData(f).entries()), kind = f.dataset.form;
  const mod = MODULES.find(m => kind.startsWith(m.prefix));
  if (mod) { const r = mod.onSubmit?.(kind, v, f); if (r && r !== "keep") { f.reset(); document.activeElement?.blur(); deferred = false; render(); } return; }
  if (kind === "quick") {
    const g = parseGasto(v.titulo, { categorias: list("fin_categorias"), lang: getLang() });
    if (g) { fin.onSubmit("finMov", { monto: g.monto, categoria: g.categoria, nota: g.nota, fecha: v.fecha }); toast(`${T().ux.gasto}: ${fin.fmtReal(g.monto)}`); }
    else {
      const q = parseQuickForm(v); if (!q.titulo) return;
      const p = nuevoPendiente(q); flash = p._id; toast(T().agregadoA(areaName(q.area), fmtDate(q.fecha)), () => store.remove("pendientes", p._id));
    }
  } else if (kind === "pendiente") {
    nuevoPendiente({ titulo: v.titulo, area: f.dataset.area, materia: f.dataset.materia, fecha: v.fecha, prioridad: v.prioridad });
  } else if (kind === "materia") {
    const n = Object.keys(state.data.materias).length;
    store.save("materias", { _id: newId(), nombre: v.nombre.trim(), profesor: v.profesor.trim(), horario: v.horario.trim(), color: COLORES[n % COLORES.length], orden: n + 1 }); state.uniForm = false;
  } else if (kind === "nota") {
    const m = state.data.materias[f.dataset.materia]; if (!m) return;
    store.save("materias", { ...m, notas: [...(m.notas || []), { id: newId(), n: v.n.trim(), p: Number(v.p), v: v.v === "" ? null : Number(v.v) }] });
  } else if (kind === "habito") {
    store.save("habitos", { _id: newId(), nombre: v.nombre.trim(), hechos: {}, orden: list("habitos").length + 1 });
  }
  f.reset(); document.activeElement?.blur(); deferred = false; render();
});

$("#main").addEventListener("change", e => { if (!store) return;
  const nota = e.target.closest("[data-nota]");
  if (nota) { const [mid, nid] = nota.dataset.nota.split("."), m = state.data.materias[mid]; if (!m || !nota.checkValidity()) { nota.reportValidity(); return; } nota.blur(); store.save("materias", { ...m, notas: m.notas.map(x => x.id === nid ? { ...x, v: nota.value === "" ? null : Number(nota.value) } : x) }); return; }
  for (const m of MODULES) { const el = e.target.closest(`[data-${m.prefix}]`); if (el && m.onChange?.(el)) return; } });

/* ---------- Interacciones: completar, deshacer, posponer, editar, arrastrar, deslizar ---------- */
const rest = restTimer({ labels: () => T().ux });
ripples(".primary,.ghost,.seg button,.seg .segl,.fab,.ex,.pill,.palitem");
function completar(id, row) {
  const p = state.data.pendientes[id]; if (!p) return;
  if (p.hecha) { toggle(p); return; }
  vibrar(); row?.classList.add("completing");
  setTimeout(() => { toggle(p); toast(`${T().ux.hecha}: ${p.titulo}`, () => store.save("pendientes", { ...p })); }, 380);
}
function salir(id, cls, fn) {
  const row = document.querySelector(`.row[data-swipe="${id}"]`);
  if (row && !row.classList.contains("gone")) { row.classList.add(cls); setTimeout(fn, 220); } else fn();
}
function borrarPendiente(id) {
  const p = state.data.pendientes[id]; if (!p) return;
  salir(id, "gone-l", () => { store.remove("pendientes", id); toast(`${T().ux.borrada}: ${p.titulo}`, () => store.save("pendientes", { ...p })); });
}
function moverA(id, fecha) {
  const p = state.data.pendientes[id]; if (!p || p.fecha === fecha) return;
  store.save("pendientes", { ...p, fecha }); toast(T().ux.movidaA(fmtDate(fecha)), () => store.save("pendientes", { ...p }));
}
function posponer(id) {
  const p = state.data.pendientes[id]; if (!p) return; const t = today();
  const nueva = !p.fecha || p.fecha <= t ? addDays(t, 1) : addDays(p.fecha, 1);
  salir(id, "gone-r", () => moverA(id, nueva));
}
// Edición en línea del título
$("#main").addEventListener("click", e => {
  const b = e.target.closest("[data-edit]"); if (!b || b.isContentEditable || !store) return;
  const row = b.closest(".row"); if (row) row.draggable = false;
  b.dataset.orig = b.textContent; b.contentEditable = "true"; b.focus();
  const r = document.createRange(); r.selectNodeContents(b); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
});
$("#main").addEventListener("keydown", e => {
  const b = e.target.closest?.("[data-edit]"); if (!b || !b.isContentEditable) return;
  if (e.key === "Enter") { e.preventDefault(); b.blur(); }
  if (e.key === "Escape") { b.textContent = b.dataset.orig; b.blur(); }
});
$("#main").addEventListener("focusout", e => {
  const b = e.target.closest?.("[data-edit]"); if (!b || !b.isContentEditable) return;
  b.contentEditable = "false"; const row = b.closest(".row"); if (row) row.draggable = true;
  const txt = b.textContent.replace(/\s+/g, " ").trim(), p = state.data.pendientes[b.dataset.edit];
  if (p && txt && txt !== p.titulo) { store.save("pendientes", { ...p, titulo: txt }); toast(T().ux.editada, () => store.save("pendientes", { ...p })); }
  else if (!txt) b.textContent = b.dataset.orig;
});
// Arrastrar una tarea a "Hoy" o "Mañana" (escritorio)
$("#main").addEventListener("dragstart", e => {
  const r = e.target.closest?.("[data-drag]"); if (!r) return;
  e.dataTransfer.setData("text/plain", r.dataset.drag); e.dataTransfer.effectAllowed = "move";
  r.classList.add("dragged"); document.body.classList.add("dnd");
});
const dndFin = () => { document.body.classList.remove("dnd"); document.querySelectorAll(".dragged,.over").forEach(x => x.classList.remove("dragged", "over")); };
document.addEventListener("dragend", dndFin);
$("#main").addEventListener("dragover", e => { const d = e.target.closest?.("[data-drop]"); if (!d) return; e.preventDefault(); d.classList.add("over"); });
$("#main").addEventListener("dragleave", e => { const d = e.target.closest?.("[data-drop]"); if (d) d.classList.remove("over"); });
$("#main").addEventListener("drop", e => {
  const d = e.target.closest?.("[data-drop]"); if (!d) return; e.preventDefault();
  const id = e.dataTransfer.getData("text/plain"); dndFin(); moverA(id, d.dataset.drop === "manana" ? addDays(today(), 1) : today());
});
// Deslizar en el celular
swipe($("#main"), { right: id => { const p = state.data.pendientes[id]; if (p && !p.hecha) { vibrar(); toggle(p); toast(`${T().ux.hecha}: ${p.titulo}`, () => store.save("pendientes", { ...p })); } else render(); }, left: id => posponer(id) });

/* ---------- Escritura natural en la barra rápida ---------- */
function parseQuickForm(v) {
  let area = v.area || "personal", materia = "";
  if (area.startsWith("m:")) { materia = area.slice(2); area = "universidad"; }
  const q = parseTarea(v.titulo, { materias: list("materias"), area, fecha: v.fecha || today() });
  if (!q.materia && q.area === area) q.materia = materia;
  return q;
}
function chipsDe(q, L = T()) {
  const m = state.data.materias[q.materia];
  return `<span class="chip"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10z"/></svg>${fmtDate(q.fecha)}</span>
    <span class="chip"><span class="dot" style="background:${m?.color || AREA_COLOR[q.area]}"></span>${esc(m ? m.nombre : areaName(q.area))}</span>
    ${q.prioridad === "alta" ? `<span class="chip hot">${L.ux.alta}</span>` : q.prioridad === "baja" ? `<span class="chip">${L.prio.baja}</span>` : ""}`;
}
function quickChips() {
  const f = document.querySelector("form.quick"), c = $("#quickChips"); if (!f || !c) return;
  const v = Object.fromEntries(new FormData(f).entries());
  if (!v.titulo?.trim()) { c.innerHTML = ""; return; }
  const g = parseGasto(v.titulo, { categorias: list("fin_categorias"), lang: getLang() });
  c.innerHTML = g ? `<span class="chip hot">${T().ux.gasto}: ${fin.fmtReal(g.monto)}</span>${g.categoria ? `<span class="chip">${esc(state.data.fin_categorias[g.categoria]?.nombre)}</span>` : ""}` : chipsDe(parseQuickForm(v));
}
$("#main").addEventListener("input", e => { if (e.target.closest("form.quick")) quickChips(); });

/* ---------- Paleta de comandos (Ctrl K / N) ---------- */
const pal = document.createElement("div"); pal.className = "pal hidden"; pal.id = "pal";
pal.innerHTML = `<div class="palbox" role="dialog" aria-modal="true"><div class="palin"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg><input id="palIn" autocomplete="off"></div><div class="chips" id="palChips"></div><div class="pallist" id="palList"></div><div class="palhelp" id="palHelp"></div></div>`;
document.body.appendChild(pal);
const PAL_ICO = { "→": "der", "+": "mas", "$": "ahorro", "◐": "sol", "A": "idioma", "○": "lista" };
let palItems = [], palSel = 0, palHelpMode = false;
const VIEW_KEYS = VIEWS;
function palBuild() {
  const L = T(), raw = $("#palIn").value, q = raw.trim(), n = norm(q), items = [];
  $("#palChips").innerHTML = "";
  if (palHelpMode) {
    $("#palList").innerHTML = `<div class="keys">${L.ux.atajosLista.map(([k, d]) => `<div><kbd>${esc(k)}</kbd><span>${esc(d)}</span></div>`).join("")}</div>`; palItems = []; return;
  }
  if (q) {
    const g = parseGasto(q, { categorias: list("fin_categorias"), lang: getLang() });
    if (g) {
      items.push({ ico: "$", label: `${L.ux.gasto}: ${fin.fmtReal(g.monto)}`, sub: [state.data.fin_categorias[g.categoria]?.nombre, g.nota].filter(Boolean).join(" · "),
        run: () => { fin.onSubmit("finMov", { monto: g.monto, categoria: g.categoria, nota: g.nota, fecha: today() }); toast(`${L.ux.gasto}: ${fin.fmtReal(g.monto)}`); } });
    } else {
      const ev = calendario.leerEvento(q); if (ev) items.push(ev); // con hora clara, primero el evento
      const t = parseTarea(q, { materias: list("materias"), area: ["universidad", "trabajo", "personal"].includes(state.view) ? state.view : "personal", fecha: today() });
      if (t.titulo) {
        $("#palChips").innerHTML = chipsDe(t);
        items.push({ ico: "+", label: `${L.ux.crear}: ${t.titulo}`, sub: "", run: () => { const p = nuevoPendiente(t); flash = p._id; toast(L.agregadoA(areaName(t.area), fmtDate(t.fecha)), () => store.remove("pendientes", p._id)); render(); } });
      }
    }
  }
  VIEW_KEYS.forEach(v => { const nv = NAV.find(n => n.view === v), name = nv ? navLabel(nv) : L.nav[v]; if (!n || norm(name).includes(n)) items.push({ ico: "→", label: `${L.ux.irA} ${name}`, sub: "", run: () => { location.hash = "#" + v; } }); });
  if (!n || norm(L.temaOscuro + L.temaClaro).includes(n)) items.push({ ico: "◐", label: document.documentElement.dataset.theme === "dark" ? L.temaClaro : L.temaOscuro, sub: "", run: () => $("#btnTheme").click() });
  if (!n || norm(L.cambiarIdioma + " idioma language").includes(n)) items.push({ ico: "A", label: L.cambiarIdioma, sub: "", run: () => $("#btnLang").click() });
  if (n.length > 1) list("pendientes").filter(p => !p.hecha && norm(p.titulo).includes(n)).slice(0, 5).forEach(p => items.push({ ico: "○", label: p.titulo, sub: `${L.ux.buscarEn} · ${areaName(p.area)} · ${fmtDate(p.fecha)}`,
    run: () => { flash = p._id; if (location.hash === "#" + p.area) render(); else location.hash = "#" + p.area; } }));
  // Si lo escrito es el nombre de una sección, ir allá va primero.
  const ir = items.findIndex(it => it.ico === "→" && n.length >= 3 && norm(it.label).endsWith(n));
  if (ir > 0) items.unshift(...items.splice(ir, 1));
  palItems = items; palSel = Math.min(palSel, Math.max(0, items.length - 1));
  $("#palList").innerHTML = items.map((it, i) => `<button class="palitem${i === palSel ? " on" : ""}" data-i="${i}"><span class="pico">${PAL_ICO[it.ico] ? icon(PAL_ICO[it.ico], 18) : esc(it.ico)}</span><span><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span>${i === palSel ? `<kbd>↵</kbd>` : ""}</button>`).join("");
  $("#palList .on")?.scrollIntoView({ block: "nearest" });
}
function palOpen(help = false) {
  if (!store) return; palHelpMode = help; palSel = 0; const L = T();
  $("#palIn").value = ""; $("#palIn").placeholder = help ? L.ux.atajos : L.ux.paleta; $("#palHelp").textContent = help ? "" : L.ux.ayudaPaleta + " · " + L.ux.gastoAyuda;
  pal.classList.remove("hidden"); requestAnimationFrame(() => pal.classList.add("on")); palBuild(); setTimeout(() => $("#palIn").focus(), 30);
}
function palClose() { pal.classList.remove("on"); setTimeout(() => pal.classList.add("hidden"), 160); $("#palIn").blur(); }
function palRun(i) { const it = palItems[i]; if (!it) return; palClose(); it.run(); }
$("#palIn").addEventListener("input", () => { palHelpMode = false; palSel = 0; palBuild(); });
$("#palIn").addEventListener("keydown", e => {
  if (e.key === "ArrowDown") { e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); palBuild(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); palSel = Math.max(0, palSel - 1); palBuild(); }
  else if (e.key === "Enter") { e.preventDefault(); palRun(palSel); }
  else if (e.key === "Escape") palClose();
});
pal.addEventListener("click", e => { if (e.target === pal) return palClose(); const b = e.target.closest(".palitem"); if (b) palRun(+b.dataset.i); });
$("#fab").onclick = () => palOpen();
// Atajos de teclado
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("hidden") ? palOpen() : palClose(); return; }
  if (!pal.classList.contains("hidden")) { if (e.key === "Escape") palClose(); return; }
  const a = document.activeElement; if (e.ctrlKey || e.metaKey || e.altKey || (a && (["INPUT", "SELECT", "TEXTAREA"].includes(a.tagName) || a.isContentEditable))) return;
  if (state.view === "login") return;
  const k = e.key.toLowerCase();
  if (k === "n" || k === "/") { e.preventDefault(); palOpen(); }
  else if (k === "?") palOpen(true);
  else if (/^[1-9]$/.test(k) && NAV[Number(k) - 1]) location.hash = "#" + NAV[Number(k) - 1].view;
  else if (k === "f") location.hash = "#finanzas";
  else if (k === "t") $("#btnTheme").click();
});

/* ---------- Permiso de Google Calendar ----------
   Se pide aparte del ingreso, solo al conectar el calendario. Google da un permiso de 1 hora; se guarda en este
   navegador hasta que vence o se cierra sesión. Para otra API de Google (p. ej. Gmail) se agrega su scope aquí. */
const GOOGLE_SCOPES = ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"];
const GOOGLE_KEY = "wayapp_google";
function googleAcceso(authM, user) {
  const olvidar = () => { try { localStorage.removeItem(GOOGLE_KEY); } catch (e) {} mem = null; };
  let mem = null; try { mem = JSON.parse(localStorage.getItem(GOOGLE_KEY)); } catch (e) {}
  if (mem && mem.uid !== user.uid) olvidar();
  return {
    olvidar,
    token: () => mem && mem.vence > Date.now() ? mem.token : null,
    async conectar() {
      const p = new authM.GoogleAuthProvider(); GOOGLE_SCOPES.forEach(s => p.addScope(s));
      if (user.email) p.setCustomParameters({ login_hint: user.email });
      const r = await authM.reauthenticateWithPopup(user, p), token = authM.GoogleAuthProvider.credentialFromResult(r)?.accessToken;
      if (!token) throw new Error("sin token");
      mem = { uid: user.uid, token, vence: Date.now() + 55 * 60e3 };
      try { localStorage.setItem(GOOGLE_KEY, JSON.stringify(mem)); } catch (e) {}
    },
  };
}

/* ---------- Arranque ---------- */
let fb = null;
async function boot() {
  applyStatic();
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
      if (!user) { state.view = "login"; renderLogin(); return; }
      fromHash();
      $("#userName").textContent = user.displayName || user.email;
      $("#btnOut").classList.remove("hidden");
      moduleCtx.google = googleAcceso(authM, user);
      store = firestoreStore(fs, db, user.uid); store.start();
      // Puente público con el widget de Android (colección widget_gym; ver firestore.rules y modules/gimnasio.js).
      const wdoc = id => fs.doc(db, "widget_gym", id);
      moduleCtx.pub = { set: (id, data) => fs.setDoc(wdoc(id), data).catch(e => console.warn("widget_gym", e)),
        watch: (id, cb) => fs.onSnapshot(wdoc(id), s => cb(s.exists() ? s.data() : null), e => console.warn("widget_gym", e)) };
      fs.getDoc(wdoc("_owner")).then(s => { if (!s.exists()) return fs.setDoc(wdoc("_owner"), { uid: user.uid }); }).catch(e => console.warn("widget_gym", e));
    });
  } catch (e) {
    console.warn("Firebase no disponible, modo local", e);
    state.local = true; store = localStore(); store.start();
  }
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js"); } catch (e) {}
}
function renderLogin() {
  const L = T();
  $("#tabs").classList.add("hidden"); $("#fab").classList.add("hidden"); $("#btnOut").classList.add("hidden"); $("#userName").textContent = "";
  $("#main").innerHTML = `<div class="login card">
    <div class="logo"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M3 20c6 0 6-16 18-16"/></svg></div>
    <h2>${L.pro.login}</h2>
    <ul>${L.pro.loginPuntos.map(([i, x]) => `<li><span class="tile t" style="--c:var(--accent-d)">${icon(i)}</span>${x}</li>`).join("")}</ul>
    <button class="gbtn" id="btnIn"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>${L.ingresar}</button>
    <p class="small">${L.pro.loginNota}</p></div>`;
  $("#btnIn").onclick = async () => {
    const p = new fb.authM.GoogleAuthProvider();
    try { await fb.authM.signInWithPopup(fb.auth, p); }
    catch (e) { if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/cancelled-popup-request"].includes(e.code)) fb.authM.signInWithRedirect(fb.auth, p); else toast(T().noIngreso + e.code); }
  };
}
$("#btnOut").onclick = () => { moduleCtx.google?.olvidar(); if (fb) fb.authM.signOut(fb.auth).then(() => location.reload()); };
boot();
