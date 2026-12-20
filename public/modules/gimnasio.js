// Módulo Gimnasio de Way App: rutina semanal editable, dibujos tipo maniquí con los músculos resaltados en púrpura,
// registro de pesos por ejercicio (récords, 1RM estimado, progreso), peso corporal y sincronización con el widget de Android.
// Colecciones en users/{uid}/:
//   gym/{AAAA-MM-DD}          { done: { id: 1 }, at }                 ejercicios marcados ese día
//   gym_rutina/{día 0-6}      { title, items: [{ id, key, name, sets, fig, rest }] }   rutina propia (si no existe, se usa PLAN)
//   gym_logs/{AAAA-MM-DD__key} { fecha, ex, nombre, sets: [{ kg, reps }] | [{ min, km }] }
//   gym_peso/{AAAA-MM-DD}     { kg }
// Puente con el widget (colección pública widget_gym, ver firestore.rules):
//   widget_gym/{AAAA-MM-DD} { done, at, src }   lo que se marca en el widget o en la app
//   widget_gym/rutina       { dias: { "1": { title, items: [{ id, n, s, f }] } }, at }
import { PLAN, FIG, MUSC, FIG_MUSC } from "../gym-data.js?v=10";
import { has3d } from "./gym3d.js?v=10";

const TXT = {
  es: {
    editar: "Editar rutina", listo: "Listo", restaurar: "Restaurar original", restaurada: "Rutina original restaurada", nombreDia: "Nombre del día",
    ejercicio: "Ejercicio", series: "Series × reps", descansoS: "Descanso (s)", agregar: "Agregar", dibujo: "Dibujo", sinDibujo: "Sin dibujo",
    subir: "Subir", bajar: "Bajar", quitar: "Quitar", quitado: n => `Quitaste ${n}`, agregado: n => `Agregaste ${n}`, descansoDia: "Día de descanso. Agrega ejercicios para entrenar este día.",
    nuevoEj: "Nuevo ejercicio", ejemploSets: "3 × 10–12", marcar: "Marcar hecho", desmarcar: "Quitar hecho", abrir: "Ver detalle y registrar pesos",
    ultimo: "Última vez", record: "Récord", rm: "1RM estimado", sinDatos: "Sin registros", serie: n => `Serie ${n}`, kg: "kg", reps: "reps", min: "min", km: "km",
    masSerie: "Serie", menosSerie: "Quitar serie", guardar: "Guardar y marcar hecho", guardarSolo: "Guardar", cerrar: "Cerrar", historialEj: "Sesiones",
    progreso: "Progreso", nuevoRecord: (n, kg, r) => `¡Nuevo récord en ${n}: ${kg} kg × ${r}! 🏆`, guardado: "Registro guardado", borrarLog: "Borrar registro de este día",
    sube: kg => `Completaste todas las series arriba del rango: prueba con ${kg} kg.`, objetivo: "Objetivo", descanso: s => `${s} s de descanso`,
    volumen: "Volumen esta semana", volumenAyuda: "kg × reps registrados", records: "Récords recientes", sinRecords: "Registra tus pesos y aquí verás cada récord nuevo.",
    pesoCorporal: "Peso corporal", pesoAyuda: "Anótalo una vez por semana, en ayunas", registrar: "Registrar", cambio30: d => `${d > 0 ? "+" : ""}${d} kg en 30 días`,
    pesoGuardado: "Peso guardado", futuro: "Ese día aún no llega: puedes ver el historial, no registrar.", corporal: "corporal",
    desdeWidget: "Se marcó un ejercicio desde el widget del celular", widget: "Widget conectado", hecho: "Hecho", pr: "Récord",
    diasCortos: ["D", "L", "M", "X", "J", "V", "S"],
  },
  en: {
    editar: "Edit routine", listo: "Done", restaurar: "Restore original", restaurada: "Original routine restored", nombreDia: "Day name",
    ejercicio: "Exercise", series: "Sets × reps", descansoS: "Rest (s)", agregar: "Add", dibujo: "Drawing", sinDibujo: "No drawing",
    subir: "Move up", bajar: "Move down", quitar: "Remove", quitado: n => `Removed ${n}`, agregado: n => `Added ${n}`, descansoDia: "Rest day. Add exercises to train on this day.",
    nuevoEj: "New exercise", ejemploSets: "3 × 10–12", marcar: "Mark done", desmarcar: "Unmark", abrir: "Open details and log weights",
    ultimo: "Last time", record: "Record", rm: "Estimated 1RM", sinDatos: "No logs yet", serie: n => `Set ${n}`, kg: "kg", reps: "reps", min: "min", km: "km",
    masSerie: "Set", menosSerie: "Remove set", guardar: "Save and mark done", guardarSolo: "Save", cerrar: "Close", historialEj: "Sessions",
    progreso: "Progress", nuevoRecord: (n, kg, r) => `New record on ${n}: ${kg} kg × ${r}! 🏆`, guardado: "Log saved", borrarLog: "Delete this day's log",
    sube: kg => `You beat the rep range on every set: try ${kg} kg.`, objetivo: "Target", descanso: s => `${s} s rest`,
    volumen: "Volume this week", volumenAyuda: "kg × reps logged", records: "Recent records", sinRecords: "Log your weights and every new record shows up here.",
    pesoCorporal: "Body weight", pesoAyuda: "Log it once a week, before breakfast", registrar: "Log", cambio30: d => `${d > 0 ? "+" : ""}${d} kg in 30 days`,
    pesoGuardado: "Weight saved", futuro: "That day hasn't come yet: you can see history, not log.", corporal: "bodyweight",
    desdeWidget: "An exercise was ticked on your phone widget", widget: "Widget connected", hecho: "Done", pr: "Record",
    diasCortos: ["S", "M", "T", "W", "T", "F", "S"],
  },
};

// Colores del maniquí: el estudio oscuro y el gris no cambian con el tema; el músculo usa el púrpura de la app.
const FILL = { i: "url(#gw-i)", f: "url(#gw-f)", a: "url(#gw-a)", e: "url(#gw-e)", g: "#34333B", m: "url(#gw-m)", w: "#25242B" };
const STROKE = { i: "#C9C8D0", f: "#6E6D76", a: "#B79BFF", e: "#57565F", g: "#3B3A43", m: "#A9A8B2", w: "#25242B" };
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="gw-i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F3F7"/><stop offset=".5" stop-color="#BDBCC5"/><stop offset="1" stop-color="#7F7E89"/></linearGradient>
  <linearGradient id="gw-f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9A99A3"/><stop offset="1" stop-color="#55545D"/></linearGradient>
  <radialGradient id="gw-a" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="#F1E8FF"/><stop offset=".4" stop-color="#B98CFF"/><stop offset="1" stop-color="#6D3FE0"/></radialGradient>
  <linearGradient id="gw-e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E5D67"/><stop offset="1" stop-color="#393842"/></linearGradient>
  <linearGradient id="gw-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D5D4DC"/><stop offset="1" stop-color="#77767F"/></linearGradient>
  <radialGradient id="gw-sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs></svg>`;

export function crearGimnasio(ctx) {
  const { state, store, esc, today, addDays, newId, toast, render, getLang, fmtDate, confetti, vibrar } = ctx;
  const L = () => TXT[getLang()] || TXT.es, C = () => ctx.T();
  const en = () => getLang() === "en";
  const dateOf = iso => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
  const weekday = iso => dateOf(iso).getDay();
  const mondayOf = iso => addDays(iso, -((weekday(iso) + 6) % 7));
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const exKey = name => norm(name).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "ej";
  const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
  const fmtN = n => (Math.round(n * 10) / 10).toLocaleString(getLang(), { maximumFractionDigits: 1 });
  const list = c => Object.values(state.data[c] || {});
  if (typeof document !== "undefined" && !document.getElementById("gw-i")) document.body.insertAdjacentHTML("beforeend", DEFS);

  /* ---------- Rutina ---------- */
  const defaults = wd => (PLAN[wd]?.items ?? []).map(([name, sets, fig], i) => ({ id: wd + "-" + i, key: exKey(name), name, sets, fig, rest: fig === "caminadora" ? 0 : 90 }));
  function planOf(wd) {
    const c = state.data.gym_rutina?.[wd];
    if (c) return { title: c.title || "", items: c.items || [], custom: true };
    return PLAN[wd] ? { title: PLAN[wd].title, items: defaults(wd), custom: false } : null;
  }
  const itemsOf = wd => planOf(wd)?.items ?? [];
  const keyOf = it => it.key || exKey(it.name);
  const trainDay = wd => itemsOf(wd).length > 0;
  function saveRoutine(wd, title, items) {
    store().save("gym_rutina", { _id: String(wd), title, items });
    publishRoutine({ [wd]: { title, items } });
  }
  const editable = wd => { const p = planOf(wd) || { title: "", items: [] }; return { title: p.title, items: p.items.map(x => ({ ...x, key: keyOf(x) })) }; };

  /* ---------- Marcar ejercicios y racha ---------- */
  const gymDone = iso => state.data.gym?.[iso]?.done || {};
  const gymShare = iso => { const it = itemsOf(weekday(iso)); return it.length ? it.filter(x => gymDone(iso)[x.id]).length / it.length : 0; };
  const prevTraining = iso => { let d = addDays(iso, -1); while ([0, 6].includes(weekday(d)) && !trainDay(weekday(d))) d = addDays(d, -1); return d; };
  function gymStreak() {
    let d = today(); if (!trainDay(weekday(d))) d = prevTraining(d);
    if (d === today() && gymShare(d) < 1) d = prevTraining(d);
    let n = 0; while (gymShare(d) === 1 && n < 400) { n++; d = prevTraining(d); }
    return n;
  }
  function setDone(iso, done) {
    const at = Date.now();
    store().save("gym", { _id: iso, done, at });
    ctx.pub?.set(iso, { done, at, src: "app" });
  }
  function toggle(iso, id) { const done = { ...gymDone(iso) }; if (done[id]) delete done[id]; else done[id] = 1; setDone(iso, done); return !!done[id]; }

  /* ---------- Widget del celular ---------- */
  // La app escucha widget_gym/{día} de esta semana: si el widget marcó algo más nuevo, lo copia a tus datos.
  const watched = new Set();
  function sync() {
    if (!ctx.pub || !state.ready) return;
    const t = today();
    for (let i = 0; i < 10; i++) { const iso = addDays(t, -i); if (watched.has(iso)) continue; watched.add(iso); ctx.pub.watch(iso, d => merge(iso, d)); }
    if (!watched.has("rutina")) { watched.add("rutina"); ctx.pub.watch("rutina", d => { if (!d && list("gym_rutina").length) publishRoutine({}); }); }
  }
  function merge(iso, d) {
    const mine = state.data.gym?.[iso], mineAt = mine?.at || mine?.actualizado || 0;
    // El widget lee los últimos 10 días: si un día solo existe en la app, se le copia (así su racha coincide).
    if (!d) { if (mine?.done && Object.keys(mine.done).length) ctx.pub.set(iso, { done: mine.done, at: mineAt || Date.now(), src: "app" }); return; }
    if (typeof d.done !== "object") return;
    if ((d.at || 0) <= mineAt) return;
    const k = o => JSON.stringify(Object.keys(o || {}).filter(x => o[x]).sort());
    if (k(d.done) === k(mine?.done)) return;
    store().save("gym", { _id: iso, done: d.done, at: d.at });
    if (d.src === "widget") toast(L().desdeWidget);
  }
  function publishRoutine(cambio) {
    if (!ctx.pub) return;
    const dias = {};
    for (let wd = 0; wd < 7; wd++) {
      const p = cambio[wd] || planOf(wd);
      if (p && p.items.length) dias[wd] = { title: p.title, items: p.items.map(x => ({ id: x.id, n: x.name, s: x.sets, f: x.fig || "" })) };
    }
    ctx.pub.set("rutina", { dias, at: Date.now() });
  }

  /* ---------- Registro de pesos ---------- */
  const isCardio = it => it.fig === "caminadora";
  const e1 = s => { const kg = num(s.kg), r = num(s.reps); return kg <= 0 || r <= 0 ? 0 : r === 1 ? kg : kg * (1 + r / 30); };
  const logsOf = key => list("gym_logs").filter(l => l.ex === key).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  function bestOf(log) {
    const sets = log?.sets || [];
    if (!sets.length) return null;
    if (sets[0].min != null) return { min: Math.max(...sets.map(s => num(s.min))), km: Math.max(...sets.map(s => num(s.km))) };
    const b = sets.reduce((m, s) => { const v = e1(s), r = num(s.reps); return v > m.v || (v === m.v && r > m.r) ? { v, r, s } : m; }, { v: -1, r: -1, s: null });
    return { kg: num(b.s.kg), reps: num(b.s.reps), e1: b.v };
  }
  const score = b => b ? (b.e1 > 0 ? b.e1 : b.reps || b.min || 0) : 0;
  const setTxt = s => s.min != null ? `${fmtN(num(s.min))} ${L().min}${num(s.km) ? ` · ${fmtN(num(s.km))} ${L().km}` : ""}` : `${num(s.kg) ? fmtN(num(s.kg)) + " kg" : L().corporal} × ${num(s.reps)}`;
  function parseSets(s) {
    const m = String(s || "").match(/(\d+)\s*[×x*]\s*(\d+)(?:\s*[–-]\s*(\d+))?/i);
    return m ? { n: +m[1], lo: +m[2], hi: +(m[3] || m[2]) } : { n: 3, lo: 0, hi: 0 };
  }
  // Récords: cada sesión que supera la mejor marca anterior del mismo ejercicio.
  function prEvents() {
    const by = {}; list("gym_logs").forEach(l => (by[l.ex] = by[l.ex] || []).push(l));
    const out = [];
    Object.values(by).forEach(ls => {
      ls.sort((a, b) => a.fecha < b.fecha ? -1 : 1);
      let max = 0;
      ls.forEach(l => { const b = bestOf(l); if (!b || b.min != null) return; const v = score(b); if (max > 0 && v > max) out.push({ fecha: l.fecha, nombre: l.nombre, kg: b.kg, reps: b.reps }); max = Math.max(max, v); });
    });
    return out.sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  }

  /* ---------- Dibujos ---------- */
  function figSvg(key, cls = "") {
    const ops = FIG[key];
    if (!ops) return `<svg class="fig gw ${cls}" viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="93" rx="30" ry="3" fill="url(#gw-sh)"/><g fill="url(#gw-m)"><rect x="30" y="44" width="60" height="6" rx="3"/><rect x="24" y="34" width="10" height="26" rx="3"/><rect x="86" y="34" width="10" height="26" rx="3"/></g></svg>`;
    const acc = o => o.slice(1).includes("a") ? ` class="acc"` : "";
    const body = o => ["i", "f", "a"].includes(o) ? ` stroke="rgba(0,0,0,.28)" stroke-width=".35"` : "";
    const parts = ops.map(o => {
      if (o[0] === "P") return `<path${acc(o)} d="${o[1]}" fill="${FILL[o[2]]}"${body(o[2])}/>`;
      if (o[0] === "C") return `<circle${acc(o)} cx="${o[1]}" cy="${o[2]}" r="${o[3]}" fill="${FILL[o[4]]}"${o[6] ? ` stroke="${STROKE[o[5]]}" stroke-width="${o[6]}"` : body(o[4])}/>`;
      if (o[0] === "L") return o[2] === 92 && o[4] === 92 && o[6] === "g" ? "" : `<line${acc(o)} x1="${o[1]}" y1="${o[2]}" x2="${o[3]}" y2="${o[4]}" stroke="${STROKE[o[6]]}" stroke-width="${o[5]}" stroke-linecap="round"/>`;
      if (o[0] === "R") return `<rect${acc(o)} x="${o[1]}" y="${o[2]}" width="${o[3]}" height="${o[4]}" rx="${o[5]}" fill="${FILL[o[6]]}"/>`;
      if (o[0] === "Y") return `<path${acc(o)} d="${o[1]}" fill="none" stroke="${STROKE[o[3]]}" stroke-width="${o[2]}" stroke-linecap="round"/>`;
      return "";
    }).join("");
    return `<svg class="fig gw ${cls}" viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="93" rx="40" ry="3.6" fill="url(#gw-sh)"/><line x1="6" y1="92.6" x2="114" y2="92.6" stroke="#3A3942" stroke-width=".8"/><g class="rep">${parts}</g></svg>`;
  }
  // Maniquí 3D animado (Three.js) con el dibujo plano de respaldo si no hay WebGL.
  const fig3d = (key, still) => has3d(key) ? `<canvas class="g3d" data-g3d="${key}" data-musc="${(FIG_MUSC[key] || []).join(",")}"${still ? ` data-still="1"` : ""} aria-hidden="true"></canvas>${figSvg(key)}` : figSvg(key);
  const muscles = fig => (FIG_MUSC[fig] || []).map(m => MUSC[m]?.[en() ? 1 : 0]).filter(Boolean);
  const chips = (fig, max = 9) => muscles(fig).slice(0, max).map(m => `<span class="mchip">${esc(m)}</span>`).join("");

  /* ---------- Vista ---------- */
  const dayLabel = wd => C().diasC[wd];
  function view() {
    const Lc = C(), l = L(), t = today(), wdHoy = weekday(t), lunes = mondayOf(t);
    const edit = !!state.gymEdit;
    const dias = edit ? [1, 2, 3, 4, 5, 6, 0] : [1, 2, 3, 4, 5, 6, 0].filter(d => d >= 1 && d <= 5 || trainDay(d));
    const wd = state.gymDay ?? (trainDay(wdHoy) ? wdHoy : 1);
    const iso = addDays(lunes, (wd + 6) % 7), esHoy = iso === t, futuro = iso > t;
    const plan = planOf(wd), items = plan?.items ?? [], done = gymDone(iso), n = items.filter(x => done[x.id]).length;
    const semanas = Array.from({ length: 8 }, (_, i) => addDays(lunes, -7 * (7 - i)));
    const vol = list("gym_logs").filter(g => g.fecha >= lunes && g.fecha <= t).reduce((s, g) => s + (g.sets || []).reduce((a, x) => a + num(x.kg) * num(x.reps), 0), 0);
    const proxima = items.find(y => !done[y.id])?.id;
    document.body.classList.toggle("lock", !!state.gymSheet);
    const card = x => {
      const ult = logsOf(keyOf(x)).filter(g => g.fecha <= iso).pop(), b = bestOf(ult);
      return `<div class="card ex${done[x.id] ? " on" : ""}${ctx.flash() === x.id ? " just" : ""}${esHoy && x.id === proxima ? " now" : ""}" data-act="gymOpen" data-wd="${wd}" data-iso="${iso}" data-id="${esc(x.id)}" title="${esc(l.abrir)}">
        <div class="gfig">${fig3d(x.fig)}</div>
        <button class="chk${done[x.id] ? " on" : ""}" data-act="gym" data-iso="${iso}" data-id="${esc(x.id)}" aria-label="${esc((done[x.id] ? l.desmarcar : l.marcar) + ": " + x.name)}" ${futuro ? "disabled" : ""}></button>
        <b>${esc(x.name)}</b><span class="muted small">${esc(x.sets)}${x.rest ? ` · ${x.rest} s` : ""}</span>
        <div class="gmeta">${chips(x.fig, 2)}${b && b.min == null ? `<span class="glast">${esc(setTxt(b))}</span>` : b ? `<span class="glast">${esc(setTxt(b))}</span>` : ""}</div></div>`;
    };
    return `<div class="grid top">
      <div class="card hero"><div class="muted small">${Lc.racha}</div><div class="big">${Lc.nDias(gymStreak())}</div><div class="muted small">${Lc.rachaExplica}</div></div>
      <div class="card"><div class="muted small">${Lc.estaSemana}</div><div class="week">${[1, 2, 3, 4, 5].map(i => { const d = addDays(lunes, i - 1), s = gymShare(d); return `<span class="${s === 1 ? "full" : s > 0 ? "part" : ""}${d === t ? " today" : ""}">${Lc.diasC[i]}</span>`; }).join("")}</div></div>
      <div class="card"><div class="muted small">${l.volumen}</div><div class="big"><span data-count="${Math.round(vol)}">${Math.round(vol).toLocaleString(getLang())}</span> <span class="small muted">kg</span></div><div class="muted small">${l.volumenAyuda}</div></div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="seg">${dias.map(i => `<button data-act="gymDay" data-d="${i}" class="${i === wd ? "on" : ""}">${dayLabel(i)}${i === wdHoy ? ` (${Lc.hoy.toLowerCase()})` : ""}</button>`).join("")}</div>
      ${edit ? editor(wd) : `<h2 class="gtitle">${esc(plan?.title || Lc.descanso)} ${items.length ? `<span class="cnt">${n}/${items.length}</span>` : ""}
        <span class="muted small" style="font-weight:400">${esHoy ? Lc.hoy : ctxCap(Lc.dias[wd]) + " " + dateOf(iso).getDate()}</span>
        <span class="gacts">${!futuro && n ? `<button class="link small" data-act="gymReset" data-iso="${iso}">${Lc.reiniciarDia}</button>` : ""}
        <button class="ghost gedbtn" data-act="gymEdit"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>${l.editar}</button></span></h2>
        ${futuro ? `<div class="muted small" style="margin-bottom:10px">${Lc.vistaPrevia}</div>` : ""}
        ${items.length ? `<div class="ex-grid">${items.map(card).join("")}</div>` : `<div class="muted" style="padding:12px 0">${l.descansoDia}</div>`}`}
    </div>
    <div class="grid two" style="margin-top:16px">${pesoCard()}${recordsCard()}</div>
    <div class="card" style="margin-top:16px"><h2>${Lc.historial}</h2>
      <div class="heat"><span></span>${[1, 2, 3, 4, 5].map(i => `<span class="muted" style="text-align:center">${Lc.diasC[i]}</span>`).join("")}
      ${semanas.map(w => `<span class="muted" style="padding-right:6px">${dateOf(w).getDate()} ${Lc.mesesC[dateOf(w).getMonth()]}</span>${[0, 1, 2, 3, 4].map(i => { const d = addDays(w, i), s = gymShare(d); return `<i class="${s === 1 ? "full" : s > 0 ? "part" : ""}" title="${fmtDate(d)}: ${Math.round(s * 100)} %"></i>`; }).join("")}`).join("")}</div></div>
    <p class="muted small gcredit">${en() ? "3D anatomy" : "Anatomía 3D"}: <a href="https://github.com/robin38n/human-muscle-rig" target="_blank" rel="noopener">human-muscle-rig</a> © Robin Neubauer, ${en() ? "adapted from" : "adaptado de"} BodyParts3D © DBCLS, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>
    ${sheet()}`;
  }
  const ctxCap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  function pesoCard() {
    const l = L(), ps = list("gym_peso").sort((a, b) => a._id < b._id ? -1 : 1).slice(-20), last = ps.at(-1);
    const hace = ps.filter(p => p._id <= addDays(today(), -30)).pop() || ps[0];
    const d = last && hace && last !== hace ? Math.round((num(last.kg) - num(hace.kg)) * 10) / 10 : null;
    return `<div class="card"><h2>${l.pesoCorporal}</h2>
      <div style="display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap">
        <div><div class="big">${last ? fmtN(num(last.kg)) + ` <span class="small muted">kg</span>` : "—"}</div><div class="muted small">${d != null ? l.cambio30(fmtN(d)) : l.pesoAyuda}</div></div>
        ${ps.length > 1 ? spark(ps.map(p => num(p.kg)), "gspark") : ""}</div>
      <form class="add" data-form="gymPeso"><input name="kg" type="number" step="0.1" min="20" max="400" inputmode="decimal" placeholder="kg" required style="width:110px"><button class="primary">${l.registrar}</button></form></div>`;
  }
  function recordsCard() {
    const l = L(), ev = prEvents().slice(0, 4);
    return `<div class="card"><h2>${l.records}</h2>${ev.length ? `<div class="glist">${ev.map(e => `<div class="grow2"><span class="gpr">🏆</span><span style="flex:1;min-width:0"><b>${esc(e.nombre)}</b><br><span class="muted small">${fmtDate(e.fecha)}</span></span><b>${fmtN(e.kg)} kg × ${e.reps}</b></div>`).join("")}</div>` : `<div class="muted small">${l.sinRecords}</div>`}</div>`;
  }
  function spark(vals, cls, w = 160, h = 48) {
    const lo = Math.min(...vals), hi = Math.max(...vals), r = hi - lo || 1;
    const pts = vals.map((v, i) => [vals.length === 1 ? w / 2 : 4 + i * (w - 8) / (vals.length - 1), h - 6 - (v - lo) / r * (h - 14)]);
    const dPath = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const lp = pts.at(-1);
    return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${dPath} L${lp[0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h} Z" fill="var(--accent-s)" opacity=".6"/><path d="${dPath}" fill="none" stroke="var(--accent-d)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><circle cx="${lp[0].toFixed(1)}" cy="${lp[1].toFixed(1)}" r="3.5" fill="var(--accent-d)"/></svg>`;
  }

  /* ---------- Hoja de detalle: dibujo grande, récords, progreso y registro de series ---------- */
  function sheet() {
    const s = state.gymSheet; if (!s) return "";
    const l = L(), it = itemsOf(s.wd).find(x => x.id === s.id); if (!it) return "";
    const key = keyOf(it), logs = logsOf(key), cardio = isCardio(it), futuro = s.iso > today();
    const hoyLog = state.data.gym_logs?.[s.iso + "__" + key], prev = logs.filter(g => g.fecha < s.iso).pop();
    const base = hoyLog || prev, ps = parseSets(it.sets), draft = state.gymDraft || {};
    const n = cardio ? 1 : (state.gymSets ?? (base?.sets?.length || ps.n));
    const bPrev = bestOf(prev), rec = logs.reduce((m, g) => { const b = bestOf(g); return b && score(b) > score(m) ? b : m; }, null);
    const done = !!gymDone(s.iso)[it.id];
    // Sugerencia de progresión: si en la sesión anterior todas las series llegaron al tope del rango, subir 2,5 kg.
    const sube = !cardio && !hoyLog && prev && ps.hi && prev.sets.length >= ps.n && prev.sets.every(x => num(x.reps) >= ps.hi && num(x.kg) > 0) ? Math.max(...prev.sets.map(x => num(x.kg))) + 2.5 : null;
    const rows = Array.from({ length: n }, (_, i) => {
      const src = base?.sets?.[i] || base?.sets?.at(-1) || {};
      if (cardio) return `<div class="gset"><span class="muted small">${l.serie(1)}</span>
        <label><input name="min0" type="number" step="1" min="0" inputmode="numeric" value="${esc(draft.min0 ?? src.min ?? parseInt(it.sets) ?? "")}"><span>${l.min}</span></label>
        <label><input name="km0" type="number" step="0.1" min="0" inputmode="decimal" value="${esc(draft.km0 ?? src.km ?? "")}"><span>${l.km}</span></label></div>`;
      return `<div class="gset"><span class="muted small">${l.serie(i + 1)}</span>
        <label><input name="kg${i}" type="number" step="0.5" min="0" inputmode="decimal" value="${esc(draft["kg" + i] ?? src.kg ?? "")}" placeholder="0"><span>${l.kg}</span></label>
        <span class="muted">×</span>
        <label><input name="r${i}" type="number" step="1" min="0" inputmode="numeric" value="${esc(draft["r" + i] ?? src.reps ?? (ps.hi || ""))}"><span>${l.reps}</span></label></div>`;
    }).join("");
    const serie = logs.slice(-12).map(g => score(bestOf(g)));
    const hist = logs.slice(-6).reverse();
    const stat = (k, v) => `<div class="gstat"><span class="muted small">${k}</span><b>${v}</b></div>`;
    return `<div class="gsheet${state.gymSheetNew ? " in" : ""}" data-act="gymClose">
      <div class="gpanel" role="dialog" aria-modal="true" aria-label="${esc(it.name)}" data-act="gymNoop">
        <button class="gclose" data-act="gymClose" aria-label="${esc(l.cerrar)}">${ctx.X}</button>
        <div class="gfig big">${fig3d(it.fig)}</div>
        <div class="ghead"><h2 style="margin:0">${esc(it.name)}</h2><div class="muted small">${l.objetivo}: ${esc(it.sets)}${it.rest ? " · " + l.descanso(it.rest) : ""}</div><div class="gmeta">${chips(it.fig)}</div></div>
        <div class="gstats">${stat(l.ultimo, bPrev ? esc(setTxt(bPrev)) : "—")}${stat(l.record, rec ? esc(setTxt(rec)) : "—")}${!cardio ? stat(l.rm, rec?.e1 ? fmtN(rec.e1) + " kg" : "—") : ""}</div>
        ${serie.length > 1 ? `<div class="gchart"><span class="muted small">${l.progreso}</span>${spark(serie, "gline", 300, 70)}</div>` : ""}
        ${sube ? `<div class="gtip">💡 ${esc(l.sube(fmtN(sube)))}</div>` : ""}
        ${futuro ? `<div class="muted small">${l.futuro}</div>` : `<form data-form="gymLog" data-wd="${s.wd}" data-iso="${s.iso}" data-id="${esc(it.id)}" class="glog">${rows}
          <div class="gbtns">${cardio ? "" : `<button type="button" class="ghost" data-act="gymSetAdd">+ ${l.masSerie}</button>${n > 1 ? `<button type="button" class="ghost" data-act="gymSetDel" aria-label="${esc(l.menosSerie)}">−</button>` : ""}`}
          <button class="primary" style="margin-left:auto">${done ? l.guardarSolo : l.guardar}</button></div></form>`}
        ${hist.length ? `<h3 class="small muted" style="margin:16px 0 6px">${l.historialEj}</h3><div class="glist">${hist.map(g => `<div class="grow2"><span style="flex:none;width:88px" class="muted small">${fmtDate(g.fecha)}</span><span style="flex:1;min-width:0" class="small">${esc(g.sets.map(setTxt).join(" · "))}</span>${g.fecha === s.iso ? `<button class="link small" data-act="gymLogDel" data-lid="${esc(g._id)}" aria-label="${esc(l.borrarLog)}">${ctx.X}</button>` : ""}</div>`).join("")}</div>` : ""}
      </div></div>`;
  }
  function readDraft() { const f = document.querySelector("form.glog"); state.gymDraft = f ? Object.fromEntries(new FormData(f).entries()) : {}; }

  /* ---------- Editor de rutina ---------- */
  function editor(wd) {
    const l = L(), p = editable(wd), opts = Object.keys(FIG);
    const figName = k => { for (const d of Object.values(PLAN)) { const f = d.items.find(x => x[2] === k); if (f) return f[0]; } return k; };
    const ico = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
    return `<div class="gedit">
      <label class="gfield"><span class="muted small">${l.nombreDia}</span><input data-gym="title" data-wd="${wd}" value="${esc(p.title)}" autocomplete="off"></label>
      <div class="glist">${p.items.map((x, i) => `<div class="gerow">
        <div class="gfig mini">${fig3d(x.fig, true)}</div>
        <input class="gname" data-gym="name" data-wd="${wd}" data-i="${i}" value="${esc(x.name)}" aria-label="${esc(l.ejercicio)}">
        <input class="gsets" data-gym="sets" data-wd="${wd}" data-i="${i}" value="${esc(x.sets)}" aria-label="${esc(l.series)}">
        <input class="grest" data-gym="rest" data-wd="${wd}" data-i="${i}" type="number" min="0" step="15" value="${x.rest || 0}" aria-label="${esc(l.descansoS)}" title="${esc(l.descansoS)}">
        <select class="gfigsel" data-gym="fig" data-wd="${wd}" data-i="${i}" aria-label="${esc(l.dibujo)}"><option value="">${l.sinDibujo}</option>${opts.map(k => `<option value="${k}"${k === x.fig ? " selected" : ""}>${esc(figName(k))}</option>`).join("")}</select>
        <span class="gmove"><button class="icon" data-act="gymUp" data-wd="${wd}" data-i="${i}" aria-label="${esc(l.subir)}" ${i ? "" : "disabled"}>${ico("M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z")}</button>
        <button class="icon" data-act="gymDown" data-wd="${wd}" data-i="${i}" aria-label="${esc(l.bajar)}" ${i < p.items.length - 1 ? "" : "disabled"}>${ico("M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z")}</button>
        <button class="icon" data-act="gymDel" data-wd="${wd}" data-i="${i}" aria-label="${esc(l.quitar + ": " + x.name)}">${ctx.X}</button></span></div>`).join("")}
      </div>
      ${p.items.length ? "" : `<div class="muted small" style="padding:8px 0">${l.descansoDia}</div>`}
      <form class="add" data-form="gymAdd" data-wd="${wd}"><input name="nombre" placeholder="${esc(l.nuevoEj)}" required autocomplete="off"><input name="sets" placeholder="${esc(l.ejemploSets)}" style="width:120px">
        <select name="fig"><option value="">${l.dibujo}…</option>${opts.map(k => `<option value="${k}">${esc(figName(k))}</option>`).join("")}</select><button class="primary">${l.agregar}</button></form>
      <div class="gbtns" style="margin-top:14px">${planOf(wd)?.custom && PLAN[wd] ? `<button class="link" data-act="gymRestore" data-wd="${wd}">${l.restaurar}</button>` : ""}<button class="primary" style="margin-left:auto" data-act="gymEditDone">${l.listo}</button></div>
    </div>`;
  }

  /* ---------- Eventos ---------- */
  function onClick(act, b) {
    const l = L(), id = b.dataset.id;
    if (act === "gymNoop") return true;
    if (act === "gymClose") { close(); return true; }
    if (act === "gym") {
      const iso = b.dataset.iso, r = b.getBoundingClientRect(); ctx.setFlash(id);
      const on = toggle(iso, id), it = itemsOf(weekday(iso)).find(x => x.id === id);
      if (on) { vibrar(); if (gymShare(iso) === 1) { ctx.restStop(); confetti(r.left + r.width / 2, r.top + 10); toast(C().ux.diaCompleto); } else if (iso === today() && it?.rest) ctx.restStart(it.rest); }
      render(); return true;
    }
    if (act === "gymOpen") { state.gymSheet = { wd: +b.dataset.wd, iso: b.dataset.iso, id }; state.gymSets = null; state.gymDraft = null; state.gymSheetNew = true; render(); state.gymSheetNew = false; setTimeout(() => document.querySelector(".gpanel input")?.focus({ preventScroll: true }), 50); return true; }
    if (act === "gymSetAdd" || act === "gymSetDel") { readDraft(); const cur = document.querySelectorAll(".gset").length; state.gymSets = Math.max(1, Math.min(12, cur + (act === "gymSetAdd" ? 1 : -1))); render(); return true; }
    if (act === "gymLogDel") { const lid = b.dataset.lid, old = state.data.gym_logs[lid]; store().remove("gym_logs", lid); toast(C().borrado, () => store().save("gym_logs", old)); return true; }
    if (act === "gymReset") { const iso = b.dataset.iso, old = { ...gymDone(iso) }; setDone(iso, {}); toast(C().reiniciarDia, () => setDone(iso, old)); return true; }
    if (act === "gymDay") { state.gymDay = +b.dataset.d; render(); return true; }
    if (act === "gymEdit") { state.gymEdit = true; render(); return true; }
    if (act === "gymEditDone") { state.gymEdit = false; render(); return true; }
    const wd = +b.dataset.wd, i = +b.dataset.i;
    if (act === "gymUp" || act === "gymDown") {
      const p = editable(wd), j = act === "gymUp" ? i - 1 : i + 1; if (j < 0 || j >= p.items.length) return true;
      [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; saveRoutine(wd, p.title, p.items); return true;
    }
    if (act === "gymDel") {
      const p = editable(wd), antes = editable(wd), [x] = p.items.splice(i, 1);
      saveRoutine(wd, p.title, p.items); toast(l.quitado(x.name), () => saveRoutine(wd, antes.title, antes.items)); return true;
    }
    if (act === "gymRestore") { store().remove("gym_rutina", String(wd)); publishRoutine({ [wd]: { title: PLAN[wd].title, items: defaults(wd) } }); toast(l.restaurada); return true; }
    return false;
  }
  function close() { document.activeElement?.blur?.(); state.gymSheet = null; state.gymDraft = null; state.gymSets = null; document.body.classList.remove("lock"); render(); }
  function onSubmit(kind, v, f) {
    const l = L();
    if (kind === "gymAdd") {
      const wd = +f.dataset.wd, p = editable(wd), name = String(v.nombre || "").trim(); if (!name) return false;
      p.items.push({ id: newId(), key: exKey(name), name, sets: String(v.sets || "").trim() || "3 × 10–12", fig: v.fig || "", rest: v.fig === "caminadora" ? 0 : 90 });
      saveRoutine(wd, p.title || name, p.items); toast(l.agregado(name)); return true;
    }
    if (kind === "gymPeso") { const kg = num(v.kg); if (kg < 20 || kg > 400) return false; store().save("gym_peso", { _id: today(), kg }); toast(l.pesoGuardado); return true; }
    if (kind === "gymLog") {
      const wd = +f.dataset.wd, iso = f.dataset.iso, id = f.dataset.id, it = itemsOf(wd).find(x => x.id === id); if (!it) return false;
      const key = keyOf(it), cardio = isCardio(it);
      const sets = cardio ? [{ min: num(v.min0), km: num(v.km0) }].filter(s => s.min > 0)
        : Object.keys(v).filter(k => /^r\d+$/.test(k)).sort((a, b) => +a.slice(1) - +b.slice(1)).map(k => ({ kg: num(v["kg" + k.slice(1)]), reps: Math.round(num(v[k])) })).filter(s => s.reps > 0);
      if (!sets.length) return "keep";
      const antes = logsOf(key).filter(g => g.fecha !== iso).reduce((m, g) => Math.max(m, score(bestOf(g))), 0);
      const log = { _id: iso + "__" + key, fecha: iso, ex: key, nombre: it.name, sets };
      store().save("gym_logs", log);
      const b = bestOf(log), r = f.getBoundingClientRect();
      if (!gymDone(iso)[id]) toggle(iso, id);
      vibrar();
      if (!cardio && antes > 0 && score(b) > antes) { confetti(r.left + r.width / 2, r.top + 20); toast(l.nuevoRecord(it.name, fmtN(b.kg), b.reps)); }
      else if (gymShare(iso) === 1) { confetti(r.left + r.width / 2, r.top + 20); toast(C().ux.diaCompleto); ctx.restStop(); }
      else { toast(l.guardado); if (iso === today() && it.rest) ctx.restStart(it.rest); }
      ctx.setFlash(id); state.gymSheet = null; state.gymDraft = null; state.gymSets = null; document.body.classList.remove("lock");
      return true;
    }
    return false;
  }
  function onChange(el) {
    const wd = +el.dataset.wd, campo = el.dataset.gym, p = editable(wd);
    if (campo === "title") p.title = el.value.trim();
    else { const x = p.items[+el.dataset.i]; if (!x) return true; if (campo === "rest") x.rest = Math.max(0, Math.round(num(el.value))); else if (campo === "name") { x.name = el.value.trim() || x.name; } else x[campo] = el.value.trim(); }
    saveRoutine(wd, p.title, p.items); return true;
  }
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", e => { if (e.key === "Escape" && state.gymSheet) { e.preventDefault(); close(); } });
    addEventListener("hashchange", () => { state.gymSheet = null; state.gymEdit = false; document.body.classList.remove("lock"); });
  }

  return {
    id: "gimnasio", prefix: "gym", cols: ["gym", "gym_rutina", "gym_logs", "gym_peso"], view, onClick, onSubmit, onChange,
    planOf, itemsOf, gymDone, gymShare, gymStreak, sync, figSvg,
  };
}
