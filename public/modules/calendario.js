// Módulo Calendario de Way App: vista de mes, semana y agenda con los eventos de Google Calendar
// más los pendientes, las tareas de proyectos, el horario de clases y el gimnasio.
// Colecciones en users/{uid}/:
//   cal_cache/main { at, desde, hasta, calendarios: [{ id, nombre, color, rw, primario }], eventos: [{ id, cal, t, s, e, all, loc, url, meet, ro, rec }] }
//     Copia de Google para verla al instante, sin señal y en los demás dispositivos. Google es la fuente de verdad.
//   cal_cfg/main { ocultos: { idCalendario: 1 }, capas: { pendientes, proyectos, clases, gym }, gym: { hora: "18:00", min: 90 } }
//   cal_puente/main { clave, url }  conexión permanente (ver cal-puente.js)
// Además escribe materias.horario (texto) y pendientes.reserva { id, cal, s, e } (evento reservado para esa tarea).
// El permiso de Google lo da ctx.google (ver app.js): token() devuelve el vigente o null; conectar() abre la ventana de Google.
import { leerHorario, parseEvento } from "./cal-texto.js?v=21";
import { PUENTE_URL, nuevaClave, guion } from "./cal-puente.js?v=21";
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
    calendarios: "Mis calendarios", tambien: "También mostrar", capas: { pendientes: "Pendientes", proyectos: "Tareas de proyectos", clases: "Clases", gym: "Gimnasio" }, proximos: "Próximos eventos",
    horario: "Horario semanal", horarioAyuda: "Se muestra en Semana y Agenda. No se copia a Google.", horarioEj: "Lun y Mié 6–8 pm", noLeido: "Escribe días y horas, ej. Lun y Mié 6–8 pm", sinMaterias: "Agrega tus materias en Universidad para ver aquí tus clases.", gymHora: "Hora del gimnasio", gymMin: "Minutos",
    porAgendar: "Reservar tiempo", porAgendarAyuda: "Arrastra un pendiente a la hora que quieras, o toca Reservar.", reservar: "Reservar", reservado: h => `Reservado ${h}`, reservaHecha: h => `Reservado: ${h}`, deshecho: "Reserva deshecha", todoAgendado: "No tienes pendientes abiertos.",
    crearEvento: "Crear evento",
    permanente: "Conexión permanente", permActiva: "Conexión permanente activa", permConfig: "Configurar", permQuitar: "Desconectar", permQuitarConf: "¿Desconectar? Seguirás viendo la última copia. Para apagar el script del todo, archívalo en script.google.com.",
    permTexto: "Un script gratuito que vive en tu cuenta de Google y mantiene el calendario al día sin volver a pedir permiso. Se configura una sola vez, desde el computador.",
    permPasos: ["Abre un proyecto nuevo de Apps Script.", "Borra lo que aparece, pega este código y guarda.", "A la izquierda, junto a “Servicios”, pulsa +, elige “Google Calendar API” y pulsa Agregar.", "Arriba a la derecha: Implementar › Nueva implementación › engranaje › Aplicación web. En “Ejecutar como” elige “Yo” y en “Quién tiene acceso”, “Cualquier usuario”.", "Pulsa Implementar y autoriza con tu cuenta. Si Google avisa que no está verificada: Configuración avanzada › Ir al proyecto.", "Copia la URL de la aplicación web (termina en /exec) y pégala aquí."],
    permAbrir: "Abrir Apps Script", permCopiar: "Copiar código", permCopiado: "Código copiado", permProbar: "Probar y guardar", permProbando: "Probando…", permListo: "Conexión permanente lista", permUrlMala: "Esa no es la URL de la aplicación web. Empieza con https://script.google.com/ y termina en /exec.", permSeguro: "El código lleva una clave privada: no lo compartas.",
    errPuente: "No se pudo hablar con tu script. Revisa tu internet y que “Quién tiene acceso” sea “Cualquier usuario”.", errClave: "El script tiene otra clave. Copia el código de nuevo, pégalo y publica una versión nueva.", errServicio: "Al script le falta el permiso de Calendar: agrega el servicio “Google Calendar API” (paso 3), vuelve a implementar y autoriza.",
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
    calendarios: "My calendars", tambien: "Also show", capas: { pendientes: "To-dos", proyectos: "Project tasks", clases: "Classes", gym: "Gym" }, proximos: "Upcoming events",
    horario: "Weekly schedule", horarioAyuda: "Shown in Week and Agenda. Not copied to Google.", horarioEj: "Mon & Wed 6–8 pm", noLeido: "Type days and times, e.g. Mon & Wed 6–8 pm", sinMaterias: "Add your courses in University to see your classes here.", gymHora: "Gym time", gymMin: "Minutes",
    porAgendar: "Block time", porAgendarAyuda: "Drag a to-do to the time you want, or tap Block.", reservar: "Block", reservado: h => `Blocked ${h}`, reservaHecha: h => `Blocked: ${h}`, deshecho: "Block undone", todoAgendado: "You have no open to-dos.",
    crearEvento: "Create event",
    permanente: "Permanent connection", permActiva: "Permanent connection on", permConfig: "Set up", permQuitar: "Disconnect", permQuitarConf: "Disconnect? You'll still see the last copy. To switch the script off for good, archive it at script.google.com.",
    permTexto: "A free script that lives in your Google account and keeps the calendar up to date without asking again. Set it up once, on your computer.",
    permPasos: ["Open a new Apps Script project.", "Delete what's there, paste this code and save.", "On the left, next to “Services”, press +, choose “Google Calendar API” and press Add.", "Top right: Deploy › New deployment › gear › Web app. Under “Execute as” choose “Me” and under “Who has access”, “Anyone”.", "Press Deploy and authorize with your account. If Google says it isn't verified: Advanced › Go to project.", "Copy the web app URL (it ends in /exec) and paste it here."],
    permAbrir: "Open Apps Script", permCopiar: "Copy code", permCopiado: "Code copied", permProbar: "Test and save", permProbando: "Testing…", permListo: "Permanent connection ready", permUrlMala: "That isn't the web app URL. It starts with https://script.google.com/ and ends in /exec.", permSeguro: "The code carries a private key: don't share it.",
    errPuente: "Couldn't reach your script. Check your internet and that “Who has access” is “Anyone”.", errClave: "The script has a different key. Copy the code again, paste it and deploy a new version.", errServicio: "The script is missing Calendar access: add the “Google Calendar API” service (step 3), deploy again and authorize.",
    sincronizando: "Syncing…", actualizado: h => `Updated ${h}`, actualizar: "Refresh", ahora: "just now", haceMin: n => `${n} min ago`, haceH: n => `${n} h ago`, haceD: n => `${n} d ago`,
    fueraRango: "These dates aren't synced yet. Tap Refresh to bring them in.",
    errApi: "Google Calendar is not enabled in your Firebase project yet. Open it, press Enable, wait a couple of minutes and refresh.", activar: "Open and enable",
    errPermiso: "Google didn't grant calendar access. Connect again and tick the Calendar boxes.", errPopup: "The browser blocked Google's window. Allow pop-ups for Way App.",
    errCuenta: "Choose the same Google account you use for Way App.", errRed: "Couldn't reach Google Calendar. Showing the last copy.", errOtro: c => `Google returned an error: ${c}`, vencido: "Refresh the Google connection and try again.",
  },
};

export function crearCalendario(ctx, { gymPlan = () => null } = {}) {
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
  const cfg = () => ({ ocultos: {}, ...(state.data.cal_cfg?.main || {}), gym: { hora: "", min: 90, ...(state.data.cal_cfg?.main?.gym || {}) }, capas: { pendientes: true, proyectos: true, clases: true, gym: true, ...(state.data.cal_cfg?.main?.capas || {}) } });
  const saveCfg = c => store().save("cal_cfg", { ...cfg(), ...c, _id: "main" });
  const puente = () => { const p = state.data.cal_puente?.main; return p?.url && PUENTE_URL.test(p.url) ? p : null; };
  const conectado = () => !!(puente() || ctx.google?.token());
  const calDe = id => cache()?.calendarios?.find(c => c.id === id);
  const vista = () => ui.vista || (movil() ? "agenda" : "mes");

  /* ---------- Google Calendar ---------- */
  async function api(ruta, { method = "GET", body, params } = {}, via = puente()) {
    if (via) return porPuente(via, ruta, method, params, body);
    const tk = ctx.google?.token(); if (!tk) throw { tipo: "vencido" };
    const q = params ? "?" + new URLSearchParams(params) : "";
    let r;
    try { r = await fetch(API + ruta + q, { method, headers: { Authorization: `Bearer ${tk}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) }); }
    catch (e) { throw { tipo: "red" }; }
    if (r.ok) return r.status === 204 ? null : r.json();
    if (r.status === 401) { ctx.google.olvidar(); throw { tipo: "vencido" }; }
    throw errorDe(r.status, await r.json().catch(() => null));
  }
  function errorDe(status, cuerpo) {
    const err = cuerpo?.error || {}, razon = [err.errors?.[0]?.reason, ...(err.details || []).map(d => d.reason)].join(" ");
    if (/accessNotConfigured|SERVICE_DISABLED/.test(razon)) return { tipo: "api" };
    if (/insufficientPermissions|SCOPE_INSUFFICIENT/.test(razon)) { ctx.google?.olvidar(); return { tipo: "permiso" }; }
    return { tipo: "otro", codigo: `${status} ${err.message || ""}`.trim() };
  }
  // Cuerpo como texto plano: así el navegador no hace la consulta previa (CORS) que Apps Script no responde.
  async function porPuente(p, ruta, metodo, params, cuerpo) {
    let j; try { j = await (await fetch(p.url, { method: "POST", body: JSON.stringify({ k: p.clave, ruta, metodo, params, cuerpo }) })).json(); } catch (e) { throw { tipo: "puente" }; }
    if (j.status >= 200 && j.status < 300) return j.cuerpo;
    if (j.status === 401 && !j.cuerpo) throw { tipo: "clave" };
    const err = errorDe(j.status, j.cuerpo); throw err.tipo === "api" || err.tipo === "permiso" ? { tipo: "servicio" } : err;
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
  let otra = false; // pidieron sincronizar mientras ya se sincronizaba
  async function sincronizar() {
    if (!store() || !conectado()) return;
    if (ui.sync) { otra = true; return; }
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
    ui.sync = false; pintar(); if (otra) { otra = false; sincronizar(); }
  }
  async function traerRango() {
    const c = cache(), [a, b] = rango();
    if (!c || !fuera() || ui.sync || !conectado()) return;
    ui.sync = true; pintar();
    try { extra = { desde: a, hasta: b, eventos: await traer(c.calendarios, a, b) }; } catch (e) { fallo(e); }
    ui.sync = false; pintar(); if (!ui.error && fuera()) traerRango();
  }
  function fallo(e) {
    if (!e?.tipo) console.error(e);
    ui.error = e?.tipo ? e : { tipo: "otro", codigo: e?.message || String(e) };
  }
  const textoError = e => ({ api: L().errApi, permiso: L().errPermiso, popup: L().errPopup, cuenta: L().errCuenta, red: L().errRed, vencido: L().vencido, puente: L().errPuente, clave: L().errClave, servicio: L().errServicio })[e.tipo] || L().errOtro(e.codigo || "");
  async function conectar() {
    if (puente()) return true;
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
    if (document.hidden || !state.ready || !navigator.onLine || !conectado()) return;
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
  function porDia(desde, hasta, { soloGoogle = false, semanal = true } = {}) {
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
    if (!soloGoogle && semanal) for (let d = desde; d <= hasta; d = addDays(d, 1)) {
      const wd = dateOf(d).getDay(), hm = n => { const x = dateOf(d); x.setHours(0, n); return x.getTime(); };
      if (g.capas.clases) Object.values(state.data.materias).forEach(m => leerHorario(m.horario).filter(x => x.wd === wd).forEach(x => poner(d, { tipo: "clase", t: m.nombre, color: m.color || "var(--a-uni)", s: hm(x.a), e: hm(x.b), href: "#universidad" })));
      const plan = g.capas.gym && g.gym.hora ? gymPlan(wd) : null;
      if (plan?.items?.length) { const [h, mi] = g.gym.hora.split(":").map(Number), a = h * 60 + mi; poner(d, { tipo: "gym", t: plan.title || L().capas.gym, color: "var(--a-gym)", s: hm(a), e: hm(Math.min(1440, a + (Number(g.gym.min) || 90))), href: "#gimnasio" }); }
    }
    const orden = { google: 0, pendiente: 1, proyecto: 2, clase: 3, gym: 4 };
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
  const fila = x => { const tag = x.tipo === "google" ? "button" : "a", sub = x.tipo === "google" ? [calDe(x.ev.cal)?.nombre, x.ev.loc] : [L().capas[{ pendiente: "pendientes", proyecto: "proyectos", clase: "clases", gym: "gym" }[x.tipo]]];
    return `<${tag} class="cfila" style="--c:${esc(x.color)}" ${x.href ? `href="${x.href}"` : ""} ${attrs(x)}><time>${x.all ? L().todoDia : `${hora(x.s)}<small>${hora(x.e)}</small>`}</time><i></i><span><b>${esc(x.t)}</b><small>${esc(sub.filter(Boolean).join(" · "))}</small></span></${tag}>`; };
  const nombreDia = iso => { const t = T(), d = dateOf(iso); return `${t.dias[d.getDay()][0].toUpperCase()}${t.dias[d.getDay()].slice(1)}`; };
  function tituloRango() {
    const t = T(), d = dateOf(ui.dia), cap = s => s[0].toUpperCase() + s.slice(1);
    if (vista() === "semana") { const [a, b] = rango().map(dateOf); return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${t.mesesC[b.getMonth()]} ${b.getFullYear()}` : `${a.getDate()} ${t.mesesC[a.getMonth()]} – ${b.getDate()} ${t.mesesC[b.getMonth()]} ${b.getFullYear()}`; }
    return `${cap(t.meses[d.getMonth()])} ${d.getFullYear()}`;
  }
  function vistaMes() {
    const [a, b] = rango(), dias = porDia(a, b, { semanal: false }), mes = ui.dia.slice(0, 7), t = today(), t0 = T();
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
      const tag = it.tipo === "google" ? "button" : "a";
      return `<${tag} ${it.href ? `href="${it.href}"` : ""} class="cblk ${it.tipo}${alto < 40 ? " corto" : ""}" style="--c:${esc(it.color)};top:${top}px;height:${alto - 2}px;left:${col / n * 100}%;width:calc(${100 / n}% - 3px)" ${attrs(it)} title="${esc(it.t)}"><b>${esc(it.t)}</b><small>${hora(it.s)}</small></${tag}>`; }).join("")}${iso === t ? `<i class="cahora"></i>` : ""}</div>`; };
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
    const perm = ctx.google || puente() ? `<div class="cperm"><span class="small">${puente() ? `<span class="dot" style="background:var(--a-trabajo)"></span> ${l.permActiva}` : l.permanente}</span><button class="link" data-act="${puente() ? "calPermQuitar" : "calPerm"}">${puente() ? l.permQuitar : l.permConfig}</button></div>` : "";
    const lado = `<div class="side">${v === "semana" && c ? tarjetaReservar() : ""}${v === "mes" ? `<div class="card"><h2>${ui.dia === t ? l.hoy : `${nombreDia(ui.dia)} ${dateOf(ui.dia).getDate()}`} <span class="cnt">${delDia.length}</span></h2>${delDia.map(fila).join("") || `<div class="muted small">${l.sinEventos}</div>`}</div>` : ""}
      <div class="card">${c ? `<h2>${l.calendarios}</h2>${c.calendarios.map(x => chk(x.id, "cal", !g.ocultos[x.id], x.nombre, x.color)).join("")}<h3 class="sec">${l.tambien}</h3>` : `<h2>${l.tambien}</h2>`}
        ${chk("pendientes", "capa", g.capas.pendientes, l.capas.pendientes, "var(--a-personal)")}${chk("proyectos", "capa", g.capas.proyectos, l.capas.proyectos, "var(--a-trabajo)")}${chk("clases", "capa", g.capas.clases, l.capas.clases, "var(--a-uni)")}${chk("gym", "capa", g.capas.gym, l.capas.gym, "var(--a-gym)")}${perm}</div>${tarjetaHorario()}</div>`;
    setTimeout(despues, 0);
    return `${conecta}${aviso}${barra}<div class="grid cmid">${v === "mes" ? vistaMes() : v === "semana" ? vistaSemana() : vistaAgenda()}${lado}</div>`;
  }
  // Reserva vigente: si el evento ya no está en Google (dentro de lo sincronizado), el pendiente vuelve a estar libre.
  function reservaDe(p) {
    const r = p.reserva, c = cache(); if (!r) return null;
    const ev = c?.eventos.find(e => e.id === r.id && e.cal === r.cal); if (ev) return ev;
    const d = isoOf(new Date(r.s)); return c && c.at > (r.at || 0) + MIN && d >= c.desde && d <= c.hasta ? null : r;
  }
  const horaCorta = r => r.all ? fmtDate(r.s) : `${fmtDate(isoOf(new Date(r.s)))} ${hora(r.s)}`;
  function tarjetaReservar() {
    const l = L(), ps = Object.values(state.data.pendientes).filter(p => !p.hecha).sort((a, b) => !!reservaDe(a) - !!reservaDe(b) || (a.fecha || "9").localeCompare(b.fecha || "9")).slice(0, 8);
    return `<div class="card"><h2>${l.porAgendar}</h2>${ps.length ? `<p class="muted small cay">${l.porAgendarAyuda}</p>` : ""}${ps.map(p => { const r = reservaDe(p);
      return `<div class="cres" draggable="true" data-drag="${p._id}"><span><b>${esc(p.titulo)}</b><small>${r ? esc(l.reservado(horaCorta(r))) : fmtDate(p.fecha)}</small></span>${r ? "" : `<button class="link" data-act="calReservar" data-id="${p._id}">${l.reservar}</button>`}</div>`; }).join("") || `<div class="muted small">${l.todoAgendado}</div>`}</div>`;
  }
  let horarioAbierto = false;
  function tarjetaHorario() {
    const l = L(), g = cfg(), ms = Object.values(state.data.materias).sort((a, b) => a.nombre.localeCompare(b.nombre));
    const lee = m => { const xs = leerHorario(m.horario), h = n => hora(new Date(2000, 0, 1, 0, n)); return xs.length ? xs.map(x => `${T().diasC[x.wd]} ${h(x.a)}–${h(x.b)}`).join(" · ") : m.horario ? l.noLeido : ""; };
    return `<details class="card chor" data-hor ${horarioAbierto ? "open" : ""}><summary>${l.horario}</summary><p class="muted small cay">${l.horarioAyuda}</p>
      ${ms.map(m => `<label class="chl"><span><span class="dot" style="background:${esc(m.color)}"></span> ${esc(m.nombre)}</span><input data-cal="horario" data-id="${m._id}" value="${esc(m.horario || "")}" placeholder="${l.horarioEj}" autocomplete="off"><small>${esc(lee(m))}</small></label>`).join("") || `<p class="muted small">${l.sinMaterias}</p>`}
      <div class="chg"><label class="chl"><span><span class="dot" style="background:var(--a-gym)"></span> ${l.gymHora}</span><input type="time" data-cal="gymHora" value="${esc(g.gym.hora)}"></label><label class="chl"><span>${l.gymMin}</span><input type="number" min="15" max="300" step="5" data-cal="gymMin" value="${Number(g.gym.min) || 90}"></label></div></details>`;
  }
  document.addEventListener("toggle", e => { if (e.target.matches?.("[data-hor]")) horarioAbierto = e.target.open; }, true);

  /* ---------- Reservar tiempo y crear escribiendo ---------- */
  const zona = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  const calPropio = () => (cache()?.calendarios || []).find(c => c.primario) || (cache()?.calendarios || []).find(c => c.rw);
  const enFecha = (iso, min) => { const d = dateOf(iso); d.setHours(0, min); return d; };
  async function crear(titulo, a, b, extraCuerpo = {}) {
    const c = calPropio(); if (!c) { toast(L().conectaTitulo); return null; }
    const r = await escribir(`/calendars/${encodeURIComponent(c.id)}/events`, "POST", { summary: titulo, start: { dateTime: a.toISOString(), timeZone: zona() }, end: { dateTime: b.toISOString(), timeZone: zona() }, ...extraCuerpo });
    return r ? { id: r.id, cal: c.id, s: a.getTime(), e: b.getTime(), at: Date.now() } : null;
  }
  const marcaDe = p => ({ extendedProperties: { private: { wayapp: p._id } } });
  function guardarReserva(id, reserva) { const p = state.data.pendientes[id]; if (p) store().save("pendientes", { ...p, reserva }); }
  async function quitarEvento(r) { if (!await escribir(`/calendars/${encodeURIComponent(r.cal)}/events/${encodeURIComponent(r.id)}`, "DELETE")) return false; Object.values(state.data.pendientes).filter(p => p.reserva?.id === r.id).forEach(p => guardarReserva(p._id, null)); sincronizar(); return true; }
  async function reservarEn(id, dia, min) {
    const p = state.data.pendientes[id]; if (!p) return; const r = await crear(p.titulo, enFecha(dia, min), enFecha(dia, min + 60), marcaDe(p)); if (!r) return;
    guardarReserva(id, r); sincronizar(); toast(L().reservaHecha(`${p.titulo} · ${horaCorta(r)}`), () => quitarEvento(r).then(ok => ok && toast(L().deshecho)));
  }
  const minEn = (col, y) => Math.max(0, Math.min(23 * 60, Math.floor((y - col.getBoundingClientRect().top) / H_PX * 2) * 30));
  const colDe = e => document.body.classList.contains("dnd") ? e.target.closest?.(".ccol") : null;
  const quitarSombra = () => document.querySelector(".csombra")?.remove();
  document.addEventListener("dragover", e => {
    const col = colDe(e); if (!col) return quitarSombra(); e.preventDefault(); e.dataTransfer.dropEffect = "move";
    const min = minEn(col, e.clientY); let s = document.querySelector(".csombra"); if (!s || s.parentNode !== col) { quitarSombra(); s = document.createElement("div"); s.className = "csombra"; col.appendChild(s); }
    s.style.top = min / 60 * H_PX + "px"; s.textContent = hora(enFecha(col.dataset.d, min));
  });
  document.addEventListener("dragend", quitarSombra);
  document.addEventListener("drop", e => { const col = e.target.closest?.(".ccol"), id = e.dataTransfer?.getData("text/plain"); quitarSombra(); document.body.classList.remove("dnd"); if (!col || !state.data.pendientes[id]) return; e.preventDefault(); reservarEn(id, col.dataset.d, minEn(col, e.clientY)); });
  // Para la paleta (botón +): devuelve el evento leído del texto o null.
  function leerEvento(texto) {
    if (!cache()) return null; const n = new Date(), ev = parseEvento(texto, { hoy: today(), ahora: n.getHours() * 60 + n.getMinutes(), sumar: addDays }); if (!ev) return null;
    const a = enFecha(ev.fecha, ev.a), b = enFecha(ev.fecha, ev.b);
    return { ico: "◷", label: `${L().crearEvento}: ${ev.titulo}`, sub: `${fmtDate(ev.fecha)} · ${hora(a)} – ${hora(b)}`, run: async () => {
      const r = await crear(ev.titulo, a, b); if (!r) return; sincronizar(); toast(`${L().creado} · ${horaCorta(r)}`, () => quitarEvento(r).then(ok => ok && toast(L().borrado))); } };
  }

  /* ---------- Conexión permanente ---------- */
  function hojaPuente() {
    const l = L(); let p = state.data.cal_puente?.main; if (!p?.clave) { p = { _id: "main", clave: nuevaClave(), url: "" }; store().save("cal_puente", p); }
    const s = abrir(`<h2>${l.permanente}</h2><p class="muted">${l.permTexto}</p><ol class="cpasos">${l.permPasos.map((x, i) => `<li>${x}${i === 0 ? `<br><a class="ghost sm" href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">${l.permAbrir}</a>` : i === 1 ? `<br><button class="ghost sm" data-cop>${l.permCopiar}</button> <small class="muted">${l.permSeguro}</small><textarea readonly rows="3" class="ccod" aria-label="${l.permCopiar}"></textarea>` : ""}</li>`).join("")}</ol>
      <form class="cform"><label class="full"><input name="url" required autocomplete="off" inputmode="url" aria-label="URL" placeholder="https://script.google.com/macros/s/…/exec"></label><div class="gbtns full" style="margin-top:0"><button class="primary">${l.permProbar}</button><span class="cerr" role="alert"></span></div></form>`, l.permanente);
    const cod = s.querySelector(".ccod"), f = s.querySelector("form"), err = f.querySelector(".cerr"), btn = f.querySelector(".primary"); cod.value = guion(p.clave);
    s.querySelector("[data-cop]").onclick = async () => { try { await navigator.clipboard.writeText(cod.value); } catch (e) { cod.select(); document.execCommand("copy"); } toast(l.permCopiado); };
    f.onsubmit = async e => {
      e.preventDefault(); const url = f.elements.url.value.trim(); err.textContent = "";
      if (!PUENTE_URL.test(url)) { err.textContent = l.permUrlMala; return; }
      btn.disabled = true; btn.textContent = l.permProbando; const nuevo = { _id: "main", clave: p.clave, url };
      try { await api("/users/me/calendarList", { params: { maxResults: "1" } }, nuevo); store().save("cal_puente", nuevo); ui.error = null; if (hoja === s) cerrar(); toast(l.permListo); sincronizar(); }
      catch (x) { err.textContent = textoError(x); }
      btn.disabled = false; btn.textContent = l.permProbar;
    };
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
      if (await quitarEvento(e)) { cerrar(); toast(l.borrado); }
    });
  }
  async function escribir(ruta, method, body) {
    if (!await conectar()) { if (ui.error) toast(textoError(ui.error)); return false; }
    try { return await api(ruta, { method, body, params: { sendUpdates: "none" } }) || true; } catch (e) { fallo(e); toast(textoError(ui.error)); pintar(); return false; }
  }
  function formulario(e, dia = ui.dia, h0 = null, pend = null) {
    const l = L(), cals = (cache()?.calendarios || []).filter(c => c.rw), ini = e && !e.all ? new Date(e.s) : null, fin = e && !e.all ? new Date(e.e) : null;
    const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`, h = h0 ?? Math.min(new Date().getHours() + 1, 22);
    const v = { t: e?.t || pend?.titulo || "", d: e ? (e.all ? e.s : isoOf(ini)) : dia, d2: e ? (e.all ? addDays(e.e, -1) : isoOf(fin)) : dia, a: ini ? hm(ini) : `${p2(h)}:00`, b: fin ? hm(fin) : h >= 23 ? "23:59" : `${p2(h + 1)}:00`, all: !!e?.all, loc: e?.loc || "" };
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
      ev.preventDefault(); const all = el.all.checked;
      const a = new Date(`${el.d.value}T${all ? "00:00" : el.a.value}`), b = new Date(`${el.d2.value}T${all ? "00:00" : el.b.value}`);
      if (all ? b < a : b <= a) { f.querySelector(".cerr").textContent = l.finAntes; return; }
      // Al pasar de "con hora" a "todo el día" (o al revés), null borra el campo anterior.
      const cambia = e && !!e.all !== all, punto = (d, iso) => all ? { date: iso, ...(cambia && { dateTime: null, timeZone: null }) } : { dateTime: d.toISOString(), timeZone: zona(), ...(cambia && { date: null }) };
      const body = { summary: el.t.value.trim(), location: el.loc.value.trim(), start: punto(a, el.d.value), end: punto(b, all ? addDays(el.d2.value, 1) : ""), ...(pend && marcaDe(pend)) };
      const btn = f.querySelector(".primary"); btn.disabled = true;
      const ok = await escribir(`/calendars/${encodeURIComponent(e ? e.cal : el.cal.value)}/events${e ? "/" + encodeURIComponent(e.id) : ""}`, e ? "PATCH" : "POST", body);
      btn.disabled = false; if (!ok) return;
      if (pend && ok.id) guardarReserva(pend._id, { id: ok.id, cal: el.cal.value, s: all ? el.d.value : a.getTime(), e: all ? body.end.date : b.getTime(), all, at: Date.now() });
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
    else if (act === "calReservar") formulario(null, state.data.pendientes[d.id]?.fecha > today() ? state.data.pendientes[d.id].fecha : today(), null, state.data.pendientes[d.id]);
    else if (act === "calPerm") hojaPuente();
    else if (act === "calPermQuitar") { if (confirm(L().permQuitarConf)) store().remove("cal_puente", "main"); }
    else if (act === "calVer") { const e = buscar(d.id, d.c, d.s); if (e) ficha(e); }
    else return false;
    return true;
  }
  let clicY = 0; addEventListener("pointerup", e => { clicY = e.clientY; }, true);
  const ultimoClic = col => Math.max(0, Math.min(23, Math.floor((clicY - col.getBoundingClientRect().top) / H_PX)));
  function onChange(el) {
    const g = cfg(), k = el.dataset.id;
    if (el.dataset.cal === "cal") { const o = { ...g.ocultos }; if (el.checked) delete o[k]; else o[k] = 1; saveCfg({ ocultos: o }); }
    else if (el.dataset.cal === "horario") { const m = state.data.materias[k]; if (m) store().save("materias", { ...m, horario: el.value.trim() }); }
    else if (el.dataset.cal === "gymHora") saveCfg({ gym: { ...g.gym, hora: el.value } });
    else if (el.dataset.cal === "gymMin") saveCfg({ gym: { ...g.gym, min: Math.max(15, Math.min(300, Number(el.value) || 90)) } });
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
  return { id: "calendario", prefix: "cal", cols: ["cal_cache", "cal_cfg", "cal_puente"], nav, view: () => { setTimeout(auto, 0); return view(); }, onClick, onChange, onSubmit: () => false, tarjeta, leerEvento };
}
