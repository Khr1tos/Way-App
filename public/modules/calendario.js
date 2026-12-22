// Módulo Calendario de Way App: vista de mes, semana y agenda con los eventos de Google Calendar
// más los pendientes y las tareas de proyectos que tienen fecha.
// Colecciones en users/{uid}/:
//   cal_cache/main { at, desde, hasta, calendarios: [{ id, nombre, color, rw, primario }], eventos: [{ id, cal, t, s, e, all, loc, url, meet, ro, rec }] }
//     Copia de Google para verla al instante, sin señal y en los demás dispositivos. Google es la fuente de verdad.
//   cal_cfg/main { ocultos: { idCalendario: 1 }, capas: { pendientes, proyectos } }
// El permiso de Google lo da ctx.google (ver app.js): token() devuelve el vigente o null; conectar() abre la ventana de Google.
const API = "https://www.googleapis.com/calendar/v3";
const MIN = 60e3, SYNC_CADA = 5 * MIN, H_PX = 48, MAX_EVENTOS = 1500;
const URL_API = "https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=way-app-jhon";
const ICON = "M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5zm2 4h5v5H7z";

const TXT = {
  es: {
    nav: "Calendario", hoy: "Hoy", vistas: { mes: "Mes", semana: "Semana", agenda: "Agenda" }, anterior: "Anterior", siguiente: "Siguiente",
    conectar: "Conectar Google Calendar", conectaTitulo: "Conecta tu Google Calendar",
    conectaTexto: "Verás aquí tus clases, reuniones y entregas, y podrás crear eventos desde Way App. Usa la misma cuenta con la que ingresaste.",
    local: "En modo local no se puede conectar con Google. Vuelve a abrir la app con internet.",
    nuevo: "Evento", nuevoEvento: "Nuevo evento", editarEvento: "Editar evento", titulo: "Título", fecha: "Fecha", hasta: "Hasta", inicio: "Inicio", fin: "Fin", todoDia: "Todo el día", lugar: "Lugar (opcional)", calendario: "Calendario",
    guardar: "Guardar", borrar: "Borrar", cerrar: "Cerrar", editar: "Editar", abrirGoogle: "Abrir en Google", unirse: "Unirse a la reunión",
    creado: "Evento creado en Google Calendar", guardado: "Evento actualizado", borrado: "Evento borrado", confirmar: t => `¿Borrar “${t}” de tu Google Calendar?`, soloEsta: "Se repite: el cambio aplica solo a esta fecha.",
    finAntes: "El fin debe ser después del inicio.", sinEventos: "Nada en el calendario.", sinTitulo: "(Sin título)", mas: n => `+${n} más`,
    calendarios: "Mis calendarios", tambien: "También mostrar", capas: { pendientes: "Pendientes", proyectos: "Tareas de proyectos" }, proximos: "Próximos eventos",
    sincronizando: "Sincronizando…", actualizado: h => `Actualizado ${h}`, actualizar: "Actualizar", ahora: "hace un momento", haceMin: n => `hace ${n} min`, haceH: n => `hace ${n} h`, haceD: n => `hace ${n} d`,
    fueraRango: "Estas fechas aún no están sincronizadas. Toca Actualizar para traerlas.",
    errApi: "Falta activar Google Calendar en tu proyecto de Firebase. Ábrelo, pulsa Habilitar, espera un par de minutos y vuelve a actualizar.", activar: "Abrir y habilitar",
    errPermiso: "Google no dio permiso para el calendario. Conecta de nuevo y marca las casillas de Calendar.", errPopup: "El navegador bloqueó la ventana de Google. Permite ventanas emergentes para Way App.",
    errCuenta: "Elige la misma cuenta de Google con la que ingresaste a Way App.", errRed: "No se pudo hablar con Google Calendar. Se muestra la última copia.", errOtro: c => `Google respondió con un error: ${c}`, vencido: "Actualiza la conexión con Google e inténtalo de nuevo.",
  },
  en: {
    nav: "Calendar", hoy: "Today", vistas: { mes: "Month", semana: "Week", agenda: "Agenda" }, anterior: "Previous", siguiente: "Next",
    conectar: "Connect Google Calendar", conectaTitulo: "Connect your Google Calendar",
    conectaTexto: "See your classes, meetings and deadlines here, and create events from Way App. Use the same account you signed in with.",
    local: "Google can't be connected in local mode. Open the app again with internet.",
    nuevo: "Event", nuevoEvento: "New event", editarEvento: "Edit event", titulo: "Title", fecha: "Date", hasta: "Until", inicio: "Start", fin: "End", todoDia: "All day", lugar: "Location (optional)", calendario: "Calendar",
    guardar: "Save", borrar: "Delete", cerrar: "Close", editar: "Edit", abrirGoogle: "Open in Google", unirse: "Join meeting",
    creado: "Event created in Google Calendar", guardado: "Event updated", borrado: "Event deleted", confirmar: t => `Delete “${t}” from your Google Calendar?`, soloEsta: "Repeats: the change applies to this date only.",
    finAntes: "The end must be after the start.", sinEventos: "Nothing on the calendar.", sinTitulo: "(No title)", mas: n => `+${n} more`,
    calendarios: "My calendars", tambien: "Also show", capas: { pendientes: "To-dos", proyectos: "Project tasks" }, proximos: "Upcoming events",
    sincronizando: "Syncing…", actualizado: h => `Updated ${h}`, actualizar: "Refresh", ahora: "just now", haceMin: n => `${n} min ago`, haceH: n => `${n} h ago`, haceD: n => `${n} d ago`,
    fueraRango: "These dates aren't synced yet. Tap Refresh to bring them in.",
    errApi: "Google Calendar is not enabled in your Firebase project yet. Open it, press Enable, wait a couple of minutes and refresh.", activar: "Open and enable",
    errPermiso: "Google didn't grant calendar access. Connect again and tick the Calendar boxes.", errPopup: "The browser blocked Google's window. Allow pop-ups for Way App.",
    errCuenta: "Choose the same Google account you use for Way App.", errRed: "Couldn't reach Google Calendar. Showing the last copy.", errOtro: c => `Google returned an error: ${c}`, vencido: "Refresh the Google connection and try again.",
  },
};

export function crearCalendario(ctx) {
  const { state, store, T, esc, today, addDays, toast, render, getLang, fmtDate } = ctx;
  const L = () => TXT[getLang()] || TXT.es;
  const $ = s => document.querySelector(s);
  const p2 = n => String(n).padStart(2, "0");
  const isoOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const dateOf = iso => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
  const lunesDe = iso => addDays(iso, -((dateOf(iso).getDay() + 6) % 7));
  const mesMas = (iso, n) => { const d = dateOf(iso); return isoOf(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
  const hora = ms => new Date(ms).toLocaleTimeString(getLang(), { hour: "numeric", minute: "2-digit" });
  const movil = () => matchMedia("(max-width:760px)").matches;

  const ui = { vista: null, dia: today(), sync: false, error: null, scroll: true };
  let extra = null; // rango fuera de la copia guardada: { desde, hasta, eventos }, solo en memoria
  let intento = 0;

  const cache = () => state.data.cal_cache?.main || null;
  const cfg = () => ({ ocultos: {}, ...(state.data.cal_cfg?.main || {}), capas: { pendientes: true, proyectos: true, ...(state.data.cal_cfg?.main?.capas || {}) } });
  const saveCfg = c => store().save("cal_cfg", { ...cfg(), ...c, _id: "main" });
  const calDe = id => cache()?.calendarios?.find(c => c.id === id);
  const vista = () => ui.vista || (movil() ? "agenda" : "mes");

  /* ---------- Google Calendar ---------- */
  async function api(ruta, { method = "GET", body, params } = {}) {
    const tk = ctx.google?.token(); if (!tk) throw { tipo: "vencido" };
    const q = params ? "?" + new URLSearchParams(params) : "";
    let r;
    try { r = await fetch(API + ruta + q, { method, headers: { Authorization: `Bearer ${tk}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) }); }
    catch (e) { throw { tipo: "red" }; }
    if (r.ok) return r.status === 204 ? null : r.json();
    if (r.status === 401) { ctx.google.olvidar(); throw { tipo: "vencido" }; }
    const err = (await r.json().catch(() => ({}))).error || {}, razon = [err.errors?.[0]?.reason, ...(err.details || []).map(d => d.reason)].join(" ");
    if (/accessNotConfigured|SERVICE_DISABLED/.test(razon)) throw { tipo: "api" };
    if (/insufficientPermissions|SCOPE_INSUFFICIENT/.test(razon)) { ctx.google.olvidar(); throw { tipo: "permiso" }; }
    throw { tipo: "otro", codigo: `${r.status} ${err.message || ""}`.trim() };
  }
  async function todas(ruta, params) {
    const out = []; let pageToken;
    do { const j = await api(ruta, { params: { ...params, ...(pageToken ? { pageToken } : {}) } }); out.push(...(j.items || [])); pageToken = j.nextPageToken; } while (pageToken);
    return out;
  }
  // Deja solo lo que se muestra (Firestore no acepta undefined).
  function limpiar(e, cal) {
    if (e.status === "cancelled" || e.eventType === "workingLocation" || !e.start || !e.end) return null;
    if (e.attendees?.some(a => a.self && a.responseStatus === "declined")) return null;
    const all = !!e.start.date;
    return { id: e.id, cal: cal.id, t: (e.summary || "").slice(0, 200), all, s: all ? e.start.date : Date.parse(e.start.dateTime), e: all ? e.end.date : Date.parse(e.end.dateTime),
      loc: (e.location || "").slice(0, 200), url: e.htmlLink || "", meet: e.hangoutLink || e.conferenceData?.entryPoints?.find(x => x.entryPointType === "video")?.uri || "",
      rec: !!e.recurringEventId, ro: !cal.rw || (e.eventType || "default") !== "default" || (e.organizer?.self !== true && !e.guestsCanModify && !!e.attendees?.length) };
  }
  async function traer(cals, desde, hasta) {
    const params = { singleEvents: "true", orderBy: "startTime", maxResults: "2500", timeMin: dateOf(desde).toISOString(), timeMax: dateOf(addDays(hasta, 1)).toISOString() };
    const partes = await Promise.all(cals.map(async c => {
      try { return (await todas(`/calendars/${encodeURIComponent(c.id)}/events`, params)).map(e => limpiar(e, c)).filter(Boolean); }
      catch (e) { if (e.tipo === "otro") { console.warn("calendario", c.nombre, e.codigo); return []; } throw e; } // un calendario suscrito roto no tumba los demás
    }));
    return partes.flat();
  }
  const inicioMs = e => e.all ? dateOf(e.s).getTime() : e.s;
  async function sincronizar() {
    if (ui.sync || !store() || !ctx.google?.token()) return;
    ui.sync = true; ui.error = null; intento = Date.now(); pintar();
    try {
      const cals = (await todas("/users/me/calendarList", { maxResults: "250" })).filter(c => c.selected || c.primary)
        .map(c => ({ id: c.id, nombre: c.summaryOverride || c.summary || c.id, color: /^#[0-9a-f]{6}$/i.test(c.backgroundColor || "") ? c.backgroundColor : "#7C5CE0", rw: c.accessRole === "owner" || c.accessRole === "writer", primario: !!c.primary }))
        .sort((a, b) => b.primario - a.primario || b.rw - a.rw || a.nombre.localeCompare(b.nombre));
      const desde = lunesDe(mesMas(today(), -1)); let hasta = addDays(mesMas(today(), 4), 6);
      let eventos = (await traer(cals, desde, hasta)).sort((a, b) => inicioMs(a) - inicioMs(b));
      if (eventos.length > MAX_EVENTOS) { eventos = eventos.slice(0, MAX_EVENTOS); hasta = addDays(isoOf(new Date(inicioMs(eventos.at(-1)))), -1); }
      extra = null;
      store().save("cal_cache", { _id: "main", at: Date.now(), desde, hasta, calendarios: cals, eventos });
      const [a, b] = rango(); if (a < desde || b > hasta) extra = { desde: a, hasta: b, eventos: await traer(cals, a, b) };
    } catch (e) { fallo(e); }
    ui.sync = false; pintar();
  }
  async function traerRango() {
    const c = cache(), [a, b] = rango();
    if (!c || !fuera() || ui.sync || !ctx.google?.token()) return;
    ui.sync = true; pintar();
    try { extra = { desde: a, hasta: b, eventos: await traer(c.calendarios, a, b) }; } catch (e) { fallo(e); }
    ui.sync = false; pintar(); if (!ui.error && fuera()) traerRango();
  }
  function fallo(e) {
    if (!e?.tipo) console.error(e);
    ui.error = e?.tipo ? e : { tipo: "otro", codigo: e?.message || String(e) };
  }
  const textoError = e => ({ api: L().errApi, permiso: L().errPermiso, popup: L().errPopup, cuenta: L().errCuenta, red: L().errRed, vencido: L().vencido })[e.tipo] || L().errOtro(e.codigo || "");
  async function conectar() {
    if (!ctx.google) { toast(L().local); return false; }
    if (ctx.google.token()) return true;
    try { await ctx.google.conectar(); ui.error = null; return true; }
    catch (e) {
      const c = e.code || "";
      if (/popup-closed|cancelled-popup/.test(c)) return false;
      fallo({ tipo: c === "auth/popup-blocked" ? "popup" : c === "auth/user-mismatch" ? "cuenta" : "otro", codigo: c || e.message }); pintar(); return false;
    }
  }
  // Mientras el permiso esté vigente se actualiza solo: al abrir, al volver a la pestaña y cada 5 minutos.
  function auto() {
    if (document.hidden || !state.ready || !navigator.onLine || !ctx.google?.token()) return;
    if (Date.now() - Math.max(cache()?.at || 0, intento) >= SYNC_CADA) sincronizar();
  }
  setInterval(() => { auto(); lineaAhora(); }, 30e3);
  document.addEventListener("visibilitychange", auto); addEventListener("online", auto);
  const pintar = () => { if (state.view === "calendario" || state.view === "inicio") render(); };

  /* ---------- Datos por día ---------- */
  function rango() {
    const v = vista();
    if (v === "mes") { const a = lunesDe(mesMas(ui.dia, 0)); return [a, addDays(a, 41)]; }
    if (v === "semana") { const a = movil() ? ui.dia : lunesDe(ui.dia); return [a, addDays(a, movil() ? 2 : 6)]; }
    return [ui.dia, addDays(ui.dia, 29)];
  }
  function fuera() { const c = cache(), [a, b] = rango(); if (!c) return false; return !(a >= c.desde && b <= c.hasta) && !(extra && a >= extra.desde && b <= extra.hasta); }
  // { "AAAA-MM-DD": [item] }: un evento de varios días aparece en cada uno, recortado a ese día.
  function porDia(desde, hasta, { soloGoogle = false } = {}) {
    const out = {}, c = cache(), g = cfg(), poner = (iso, x) => { if (iso >= desde && iso <= hasta) (out[iso] ||= []).push(x); };
    const usaExtra = extra && (desde < (c?.desde || "9") || hasta > (c?.hasta || "0"));
    for (const e of (usaExtra ? extra.eventos : c?.eventos) || []) {
      if (g.ocultos[e.cal]) continue;
      const base = { tipo: "google", ev: e, t: e.t || L().sinTitulo, color: calDe(e.cal)?.color || "#7C5CE0" };
      if (e.all) { for (let d = e.s < desde ? desde : e.s; d < e.e && d <= hasta; d = addDays(d, 1)) poner(d, { ...base, all: true }); continue; }
      const ult = isoOf(new Date(Math.max(e.s, e.e - 1)));
      for (let d = isoOf(new Date(e.s)); d <= ult && d <= hasta; d = addDays(d, 1)) {
        const ini = dateOf(d).getTime(), fin = dateOf(addDays(d, 1)).getTime();
        const completo = e.s <= ini && e.e >= fin; poner(d, { ...base, all: completo, s: Math.max(e.s, ini), e: Math.min(e.e, fin) });
      }
    }
    if (!soloGoogle) {
      if (g.capas.pendientes) Object.values(state.data.pendientes).forEach(p => { if (p.fecha && !p.hecha) poner(p.fecha, { tipo: "pendiente", all: true, t: p.titulo, color: state.data.materias[p.materia]?.color || `var(--a-${{ universidad: "uni", trabajo: "trabajo" }[p.area] || "personal"})`, href: "#" + (["universidad", "trabajo"].includes(p.area) ? p.area : "personal") }); });
      if (g.capas.proyectos) Object.values(state.data.tareas).forEach(x => { if (x.fin && (Number(x.avance) || 0) < 100 && state.data.iniciativas[x.proyecto]?.estado !== "Cancelado") poner(x.fin, { tipo: "proyecto", all: true, t: x.nombre || "", color: "var(--a-trabajo)", href: "/trabajo/#todo" }); });
    }
    const orden = { google: 0, pendiente: 1, proyecto: 2 };
    Object.values(out).forEach(a => a.sort((x, y) => !!y.all - !!x.all || (x.s || 0) - (y.s || 0) || orden[x.tipo] - orden[y.tipo] || x.t.localeCompare(y.t)));
    return out;
  }
  // Reparte en columnas los eventos que se cruzan.
  function columnas(items) {
    const out = []; let grupo = [], fin = 0;
    const cerrar = () => { const n = Math.max(0, ...grupo.map(x => x.col + 1)); grupo.forEach(x => out.push({ ...x, n })); grupo = []; };
    for (const it of items) {
      const e = Math.max(it.e, it.s + 25 * MIN); // alto mínimo legible
      if (it.s >= fin) { cerrar(); fin = 0; }
      const ocupadas = grupo.filter(x => x.finV > it.s).map(x => x.col); let col = 0; while (ocupadas.includes(col)) col++;
      grupo.push({ it, col, finV: e }); fin = Math.max(fin, e);
    }
    cerrar(); return out;
  }

  /* ---------- Vistas ---------- */
  const attrs = x => x.tipo === "google" ? `data-act="calVer" data-id="${esc(x.ev.id)}" data-c="${esc(x.ev.cal)}" data-s="${esc(x.ev.s)}"` : "";
  const chipEv = x => { const tag = x.tipo === "google" ? "button" : "a";
    return `<${tag} class="cev ${x.all ? "all" : ""} ${x.tipo}" style="--c:${esc(x.color)}" ${x.href ? `href="${x.href}"` : ""} ${attrs(x)} title="${esc(x.t)}">${x.all ? "" : `<time>${hora(x.s)}</time>`}<span>${esc(x.t)}</span></${tag}>`; };
  const fila = x => { const tag = x.tipo === "google" ? "button" : "a", sub = x.tipo === "google" ? [calDe(x.ev.cal)?.nombre, x.ev.loc] : [L().capas[x.tipo === "pendiente" ? "pendientes" : "proyectos"]];
    return `<${tag} class="cfila" style="--c:${esc(x.color)}" ${x.href ? `href="${x.href}"` : ""} ${attrs(x)}><time>${x.all ? L().todoDia : `${hora(x.s)}<small>${hora(x.e)}</small>`}</time><i></i><span><b>${esc(x.t)}</b><small>${esc(sub.filter(Boolean).join(" · "))}</small></span></${tag}>`; };
  const nombreDia = iso => { const t = T(), d = dateOf(iso); return `${t.dias[d.getDay()][0].toUpperCase()}${t.dias[d.getDay()].slice(1)}`; };
  function tituloRango() {
    const t = T(), d = dateOf(ui.dia), cap = s => s[0].toUpperCase() + s.slice(1);
    if (vista() === "semana") { const [a, b] = rango().map(dateOf); return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${t.mesesC[b.getMonth()]} ${b.getFullYear()}` : `${a.getDate()} ${t.mesesC[a.getMonth()]} – ${b.getDate()} ${t.mesesC[b.getMonth()]} ${b.getFullYear()}`; }
    return `${cap(t.meses[d.getMonth()])} ${d.getFullYear()}`;
  }
  function vistaMes() {
    const [a, b] = rango(), dias = porDia(a, b), mes = ui.dia.slice(0, 7), t = today(), t0 = T();
    const semanas = addDays(a, 35).slice(0, 7) > mes ? 5 : 6, celdas = [];
    for (let i = 0; i < semanas * 7; i++) {
      const iso = addDays(a, i), xs = dias[iso] || [], n = xs.length > 3 ? 2 : 3;
      celdas.push(`<div class="cdia${iso.slice(0, 7) !== mes ? " otro" : ""}${iso === t ? " hoy" : ""}${iso === ui.dia ? " sel" : ""}" data-act="calDia" data-d="${iso}">
        <button class="cnum" data-act="calDia" data-d="${iso}" aria-label="${esc(fmtDate(iso))}, ${xs.length}">${dateOf(iso).getDate()}</button>
        <div class="cevs">${xs.slice(0, n).map(chipEv).join("")}${xs.length > n ? `<span class="cmas">${L().mas(xs.length - n)}</span>` : ""}</div>
        <div class="cpts">${xs.slice(0, 4).map(x => `<i style="background:${esc(x.color)}"></i>`).join("")}</div></div>`);
    }
    return `<div class="card ccard"><div class="cmes"><div class="chead">${[1, 2, 3, 4, 5, 6, 0].map(i => `<span>${t0.diasC[i]}</span>`).join("")}</div><div class="cgrid">${celdas.join("")}</div></div></div>`;
  }
  function vistaSemana() {
    const [a, b] = rango(), dias = porDia(a, b), t = today(), lista = []; for (let d = a; d <= b; d = addDays(d, 1)) lista.push(d);
    const horas = Array.from({ length: 24 }, (_, h) => `<span style="top:${h * H_PX}px">${h ? new Date(2000, 0, 1, h).toLocaleTimeString(getLang(), { hour: "numeric" }) : ""}</span>`).join("");
    const col = iso => { const ini = dateOf(iso).getTime(); return `<div class="ccol${iso === t ? " hoy" : ""}" data-act="calHueco" data-d="${iso}">${columnas((dias[iso] || []).filter(x => !x.all)).map(({ it, col, n }) => {
      const top = (it.s - ini) / 36e5 * H_PX, alto = Math.max((it.e - it.s) / 36e5 * H_PX, 22);
      return `<button class="cblk${alto < 40 ? " corto" : ""}" style="--c:${esc(it.color)};top:${top}px;height:${alto - 2}px;left:${col / n * 100}%;width:calc(${100 / n}% - 3px)" ${attrs(it)} title="${esc(it.t)}"><b>${esc(it.t)}</b><small>${hora(it.s)}</small></button>`; }).join("")}${iso === t ? `<i class="cahora"></i>` : ""}</div>`; };
    return `<div class="card ccard"><div class="csem" style="--n:${lista.length}">
      <div class="csh"><span></span>${lista.map(d => `<button class="${d === t ? "hoy" : ""}" data-act="calDia" data-d="${d}"><small>${T().diasC[dateOf(d).getDay()]}</small><b>${dateOf(d).getDate()}</b></button>`).join("")}</div>
      <div class="csall"><span></span>${lista.map(d => { const xs = (dias[d] || []).filter(x => x.all); return `<div>${xs.slice(0, 3).map(chipEv).join("")}${xs.length > 3 ? `<button class="cmas" data-act="calAgenda" data-d="${d}">${L().mas(xs.length - 3)}</button>` : ""}</div>`; }).join("")}</div>
      <div class="cscroll"><div class="chrs" style="height:${24 * H_PX}px">${horas}</div>${lista.map(col).join("")}</div></div></div>`;
  }
  function vistaAgenda() {
    const [a, b] = rango(), dias = porDia(a, b), claves = Object.keys(dias).sort();
    return `<div class="card">${claves.map(d => `<section class="cag${d === today() ? " hoy" : ""}"><header><b>${dateOf(d).getDate()}</b><span>${nombreDia(d)}<small>${T().mesesC[dateOf(d).getMonth()]}</small></span></header><div>${dias[d].map(fila).join("")}</div></section>`).join("") || `<div class="empty">${L().sinEventos}</div>`}</div>`;
  }
  function hace(at) { const m = Math.floor((Date.now() - at) / MIN); return m < 2 ? L().ahora : m < 60 ? L().haceMin(m) : m < 1440 ? L().haceH(Math.floor(m / 60)) : L().haceD(Math.floor(m / 1440)); }
  function view() {
    const l = L(), c = cache(), g = cfg(), v = vista(), t = today();
    const aviso = ui.error ? `<div class="banner cban"><span>${esc(textoError(ui.error))}</span>${ui.error.tipo === "api" ? `<a class="ghost sm" href="${URL_API}" target="_blank" rel="noopener">${l.activar}</a>` : ""}</div>` : c && fuera() && !ui.sync ? `<div class="banner cban"><span>${l.fueraRango}</span></div>` : "";
    const conecta = !c ? `<div class="card cconn"><svg class="ms" viewBox="0 0 24 24"><path d="${ICON}"/></svg><div><h2>${l.conectaTitulo}</h2><p class="muted">${ctx.google ? l.conectaTexto : l.local}</p></div>${ctx.google ? `<button class="primary" data-act="calSync" ${ui.sync ? "disabled" : ""}>${ui.sync ? l.sincronizando : l.conectar}</button>` : ""}</div>` : "";
    const barra = `<div class="cbar"><div class="cnav"><button class="iconbtn" data-act="calMover" data-n="-1" aria-label="${l.anterior}">‹</button><button class="iconbtn" data-act="calMover" data-n="1" aria-label="${l.siguiente}">›</button><h2>${tituloRango()}</h2><button class="ghost sm" data-act="calHoy">${l.hoy}</button></div>
      <div class="seg">${Object.entries(l.vistas).map(([k, n]) => `<button data-act="calVista" data-v="${k}" class="${v === k ? "on" : ""}">${n}</button>`).join("")}</div>
      ${c ? `<div class="cacts"><span class="muted small">${ui.sync ? l.sincronizando : l.actualizado(hace(c.at))}</span><button class="ghost sm" data-act="calSync" ${ui.sync ? "disabled" : ""}>${l.actualizar}</button><button class="primary sm" data-act="calNuevo">+ ${l.nuevo}</button></div>` : ""}</div>`;
    const delDia = porDia(ui.dia, ui.dia)[ui.dia] || [];
    const chk = (k, tipo, on, nombre, color) => `<label class="ccal" style="--c:${esc(color)}"><input type="checkbox" data-cal="${tipo}" data-id="${esc(k)}" ${on ? "checked" : ""}><span>${esc(nombre)}</span></label>`;
    const lado = `<div class="side">${v === "mes" ? `<div class="card"><h2>${ui.dia === t ? l.hoy : `${nombreDia(ui.dia)} ${dateOf(ui.dia).getDate()}`} <span class="cnt">${delDia.length}</span></h2>${delDia.map(fila).join("") || `<div class="muted small">${l.sinEventos}</div>`}</div>` : ""}
      <div class="card">${c ? `<h2>${l.calendarios}</h2>${c.calendarios.map(x => chk(x.id, "cal", !g.ocultos[x.id], x.nombre, x.color)).join("")}<h3 class="sec">${l.tambien}</h3>` : `<h2>${l.tambien}</h2>`}
        ${chk("pendientes", "capa", g.capas.pendientes, l.capas.pendientes, "var(--a-personal)")}${chk("proyectos", "capa", g.capas.proyectos, l.capas.proyectos, "var(--a-trabajo)")}</div></div>`;
    setTimeout(despues, 0);
    return `${conecta}${aviso}${barra}<div class="grid cmid">${v === "mes" ? vistaMes() : v === "semana" ? vistaSemana() : vistaAgenda()}${lado}</div>`;
  }
  let scrollSem = null;
  function despues() {
    const s = $(".cscroll"); if (!s) return;
    if (scrollSem === null) scrollSem = Math.max(0, (Math.min(new Date().getHours(), 16) - 2) * H_PX);
    s.scrollTop = scrollSem; s.onscroll = () => { scrollSem = s.scrollTop; }; lineaAhora();
  }
  function lineaAhora() { const i = $(".cahora"); if (i) { const d = new Date(); i.style.top = (d.getHours() + d.getMinutes() / 60) * H_PX + "px"; } }

  /* ---------- Ficha y formulario ---------- */
  let hoja = null, foco = null;
  function cerrar() { hoja?.remove(); hoja = null; document.body.classList.remove("lock"); foco?.isConnected && foco.focus(); }
  function abrir(html, etiqueta) {
    if (hoja) hoja.remove(); else foco = document.activeElement;
    hoja = document.createElement("div"); hoja.className = "gsheet in";
    hoja.innerHTML = `<div class="gpanel chj" role="dialog" aria-modal="true" aria-label="${esc(etiqueta)}"><button class="icon-btn cx" data-x aria-label="${L().cerrar}">${ctx.X}</button>${html}</div>`;
    document.body.appendChild(hoja); document.body.classList.add("lock");
    hoja.addEventListener("click", e => { if (e.target === hoja || e.target.closest("[data-x]")) cerrar(); });
    return hoja;
  }
  // Captura: Escape y los atajos de la app no deben actuar detrás de la hoja.
  document.addEventListener("keydown", e => { if (!hoja) return; if (e.key === "Escape") { e.preventDefault(); cerrar(); } if (!e.target.closest?.(".gsheet") || e.key === "Escape") e.stopPropagation(); }, true);
  const buscar = (id, cal, s) => [...(cache()?.eventos || []), ...(extra?.eventos || [])].find(e => e.id === id && e.cal === cal && String(e.s) === s);
  const https = u => /^https:\/\//.test(u) ? u : "";
  function cuando(e) {
    if (e.all) { const u = addDays(e.e, -1); return u > e.s ? `${fmtDate(e.s)} – ${fmtDate(u)}` : `${fmtDate(e.s)} · ${L().todoDia}`; }
    const a = isoOf(new Date(e.s)), b = isoOf(new Date(e.e)); return `${fmtDate(a)} · ${hora(e.s)} – ${a !== b ? fmtDate(b) + " " : ""}${hora(e.e)}`;
  }
  function ficha(e) {
    const l = L(), c = calDe(e.cal);
    const h = abrir(`<h2 class="cft" style="--c:${esc(c?.color || "")}">${esc(e.t || l.sinTitulo)}</h2><p>${esc(cuando(e))}</p>${e.loc ? `<p class="muted">${esc(e.loc)}</p>` : ""}<p class="muted small">${esc(c?.nombre || "")}</p>
      <div class="gbtns">${https(e.meet) ? `<a class="primary clk" href="${esc(e.meet)}" target="_blank" rel="noopener">${l.unirse}</a>` : ""}${e.ro ? "" : `<button class="ghost" data-ed>${l.editar}</button>`}${https(e.url) ? `<a class="ghost clk" href="${esc(e.url)}" target="_blank" rel="noopener">${l.abrirGoogle}</a>` : ""}${e.ro ? "" : `<button class="link cdel" data-del>${l.borrar}</button>`}</div>`, e.t || l.sinTitulo);
    h.querySelector("[data-ed]")?.addEventListener("click", () => formulario(e));
    h.querySelector("[data-del]")?.addEventListener("click", async () => {
      if (!confirm(l.confirmar(e.t || l.sinTitulo) + (e.rec ? "\n" + l.soloEsta : ""))) return;
      if (await escribir(`/calendars/${encodeURIComponent(e.cal)}/events/${encodeURIComponent(e.id)}`, "DELETE")) { cerrar(); toast(l.borrado); sincronizar(); }
    });
  }
  async function escribir(ruta, method, body) {
    if (!await conectar()) { if (ui.error) toast(textoError(ui.error)); return false; }
    try { await api(ruta, { method, body, params: { sendUpdates: "none" } }); return true; } catch (e) { fallo(e); toast(textoError(ui.error)); pintar(); return false; }
  }
  function formulario(e, dia = ui.dia, h0 = null) {
    const l = L(), cals = (cache()?.calendarios || []).filter(c => c.rw), ini = e && !e.all ? new Date(e.s) : null, fin = e && !e.all ? new Date(e.e) : null;
    const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`, h = h0 ?? Math.min(new Date().getHours() + 1, 22);
    const v = { t: e?.t || "", d: e ? (e.all ? e.s : isoOf(ini)) : dia, d2: e ? (e.all ? addDays(e.e, -1) : isoOf(fin)) : dia, a: ini ? hm(ini) : `${p2(h)}:00`, b: fin ? hm(fin) : h >= 23 ? "23:59" : `${p2(h + 1)}:00`, all: !!e?.all, loc: e?.loc || "" };
    const s = abrir(`<h2>${e ? l.editarEvento : l.nuevoEvento}</h2>${e?.rec ? `<p class="gtip">${l.soloEsta}</p>` : ""}<form class="cform">
      <label class="full">${l.titulo}<input name="t" required maxlength="200" autocomplete="off" value="${esc(v.t)}"></label>
      <label class="full cchk"><input type="checkbox" name="all" ${v.all ? "checked" : ""}> ${l.todoDia}</label>
      <label>${l.fecha}<input type="date" name="d" required value="${v.d}"></label><label>${l.hasta}<input type="date" name="d2" required value="${v.d2}"></label>
      <label class="ch">${l.inicio}<input type="time" name="a" required value="${v.a}"></label><label class="ch">${l.fin}<input type="time" name="b" required value="${v.b}"></label>
      <label class="full">${l.lugar}<input name="loc" maxlength="200" autocomplete="off" value="${esc(v.loc)}"></label>
      ${e ? "" : `<label class="full">${l.calendario}<select name="cal">${cals.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("")}</select></label>`}
      <div class="gbtns full"><button class="primary">${l.guardar}</button><span class="cerr" role="alert"></span></div></form>`, e ? l.editarEvento : l.nuevoEvento);
    const f = s.querySelector("form"), el = f.elements, horas = () => f.querySelectorAll(".ch").forEach(x => { x.classList.toggle("hidden", el.all.checked); x.querySelector("input").disabled = el.all.checked; });
    let previo = v.d; el.d.onchange = () => { if (!el.d.value) return; if (el.d2.value === previo || el.d2.value < el.d.value) el.d2.value = el.d.value; previo = el.d.value; };
    el.all.onchange = horas; horas(); el.t.focus();
    f.onsubmit = async ev => {
      ev.preventDefault(); const all = el.all.checked, zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const a = new Date(`${el.d.value}T${all ? "00:00" : el.a.value}`), b = new Date(`${el.d2.value}T${all ? "00:00" : el.b.value}`);
      if (all ? b < a : b <= a) { f.querySelector(".cerr").textContent = l.finAntes; return; }
      // null borra el campo anterior al pasar de "con hora" a "todo el día" y viceversa.
      const punto = (d, iso) => all ? { date: iso, dateTime: null, timeZone: null } : { dateTime: d.toISOString(), timeZone: zona, date: null };
      const body = { summary: el.t.value.trim(), location: el.loc.value.trim(), start: punto(a, el.d.value), end: punto(b, all ? addDays(el.d2.value, 1) : "") };
      const btn = f.querySelector(".primary"); btn.disabled = true;
      const ok = await escribir(`/calendars/${encodeURIComponent(e ? e.cal : el.cal.value)}/events${e ? "/" + encodeURIComponent(e.id) : ""}`, e ? "PATCH" : "POST", body);
      btn.disabled = false; if (!ok) return;
      cerrar(); ui.dia = el.d.value; toast(e ? l.guardado : l.creado); sincronizar();
    };
  }

  /* ---------- Eventos de la interfaz ---------- */
  function ir(dia) { ui.dia = dia; render(); traerRango(); }
  function onClick(act, b) {
    const d = b.dataset;
    if (act === "calSync") conectar().then(ok => { if (ok) sincronizar(); });
    else if (act === "calVista") { ui.vista = d.v; ir(ui.dia); }
    else if (act === "calHoy") ir(today());
    else if (act === "calMover") { const n = Number(d.n), v = vista(); ir(v === "semana" ? addDays(ui.dia, n * (movil() ? 3 : 7)) : mesMas(ui.dia, n)); }
    else if (act === "calDia") ir(d.d);
    else if (act === "calAgenda") { ui.vista = "agenda"; ir(d.d); }
    else if (act === "calNuevo") formulario(null);
    else if (act === "calHueco") { if (cache()?.calendarios.some(c => c.rw)) formulario(null, d.d, ultimoClic(b)); }
    else if (act === "calVer") { const e = buscar(d.id, d.c, d.s); if (e) ficha(e); }
    else return false;
    return true;
  }
  let clicY = 0; addEventListener("pointerup", e => { clicY = e.clientY; }, true);
  const ultimoClic = col => Math.max(0, Math.min(23, Math.floor((clicY - col.getBoundingClientRect().top) / H_PX)));
  function onChange(el) {
    const g = cfg(), k = el.dataset.id;
    if (el.dataset.cal === "cal") { const o = { ...g.ocultos }; if (el.checked) delete o[k]; else o[k] = 1; saveCfg({ ocultos: o }); }
    else saveCfg({ capas: { ...g.capas, [k]: el.checked } });
    el.blur(); return true;
  }
  // Tarjeta de Inicio: lo que sigue hoy y en los próximos 7 días.
  function tarjeta() {
    setTimeout(auto, 0); // primera carga del día, si el permiso sigue vigente
    const l = L(), c = cache(), t = today();
    if (!c) return `<div class="card"><h2>${l.proximos}</h2><div class="muted small">${l.conectaTexto}</div><a class="link" style="padding:8px 0 0;display:inline-block;text-decoration:none" href="#calendario">${l.conectar} →</a></div>`;
    const dias = porDia(t, addDays(t, 7), { soloGoogle: true });
    const xs = Object.keys(dias).sort().flatMap(d => dias[d].filter(x => x.all || x.e > Date.now()).map(x => ({ ...x, d }))).filter((x, i, a) => a.findIndex(y => y.ev === x.ev) === i).slice(0, 4);
    return `<a class="card area" href="#calendario" style="--c:var(--accent-d)"><h2>${l.proximos}</h2>${xs.map(x => `<div class="cprox" style="--c:${esc(x.color)}"><i></i><span><b>${esc(x.t)}</b><small>${fmtDate(x.d)} · ${x.all ? l.todoDia : hora(x.s)}</small></span></div>`).join("") || `<div class="muted small">${l.sinEventos}</div>`}</a>`;
  }
  const nav = { view: "calendario", icon: ICON, label: () => L().nav, after: "inicio" };
  return { id: "calendario", prefix: "cal", cols: ["cal_cache", "cal_cfg"], nav, view: () => { setTimeout(auto, 0); return view(); }, onClick, onChange, onSubmit: () => false, tarjeta };
}
