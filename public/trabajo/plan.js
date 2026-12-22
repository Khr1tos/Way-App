// Aplica un "plan de consolidación" (JSON) sobre los proyectos actuales.
// Agrupa proyectos conservando sus tareas, fechas y avances; el avance del grupo se recalcula desde las tareas.
export const PLAN_TIPO = "way-plan";
const norm = s => String(s ?? "").trim().toLowerCase();

export function esPlan(d) { return !!d && d.tipo === PLAN_TIPO && Array.isArray(d.proyectos) && d.proyectos.length > 0 && d.proyectos.every(p => p.codigo && p.nombre); }

export function calcularPlan(plan, { items, tasks, newId, resp }) {
  const porCodigo = new Map(items.map(i => [norm(i.codigo), i]));
  const usados = new Set(), ops = [], filas = [], faltan = [];
  plan.proyectos.forEach((p, n) => {
    const previo = porCodigo.get(norm(p.codigo));
    const origen = [];
    (p.agrupa || []).forEach(c => {
      const it = porCodigo.get(norm(c));
      if (it && it !== previo && !usados.has(it._id)) { usados.add(it._id); origen.push(it); }
      else if (!it && !previo) faltan.push(c);
    });
    const estados = origen.map(i => i.estado), id = previo?._id || newId();
    const estado = previo?.estado || (estados.length && estados.every(e => e === "Completado") ? "Completado" : estados.some(e => ["En curso", "Completado"].includes(e)) ? "En curso" : "Planeado");
    ops.push({ col: "iniciativas", obj: {
      comentarios: "", tipo: "Proyecto", prioridad: "Media", responsable: resp, ...previo,
      _id: id, codigo: p.codigo, nombre: p.nombre, frente: p.frente || previo?.frente || "Sin frente", estado,
      ...(p.tipo && { tipo: p.tipo }), ...(p.prioridad && { prioridad: p.prioridad }),
      peso: Number(p.peso) || previo?.peso || 1, entregable: p.entregable ?? previo?.entregable ?? "",
      ...(p.comentarios && { comentarios: p.comentarios }),
      // Lo que ya escribiste en la ficha gana sobre lo que trae el archivo.
      caso: { ...p.caso, ...Object.fromEntries(Object.entries(previo?.caso || {}).filter(([, v]) => v !== "" && v != null)) },
      bandera: previo?.bandera ?? !!p.bandera, orden: n + 1 } });
    const propias = tasks.filter(t => previo && t.proyecto === previo._id);
    const movidas = tasks.filter(t => origen.some(o => o._id === t.proyecto));
    movidas.forEach(t => ops.push({ col: "tareas", obj: { ...t, proyecto: id, origen: t.origen || origen.find(o => o._id === t.proyecto).codigo } }));
    const ya = new Set([...propias, ...movidas].map(t => norm(t.nombre)));
    const nuevas = (p.tareasNuevas || []).filter(t => !ya.has(norm(t.nombre)));
    nuevas.forEach((t, k) => ops.push({ col: "tareas", obj: { _id: newId(), proyecto: id, nombre: t.nombre, inicio: t.inicio || "", fin: t.fin || "", avance: 0, notas: t.notas || "", orden: 1000 + n * 10 + k } }));
    filas.push({ codigo: p.codigo, nombre: p.nombre, existe: !!previo, agrupa: origen.map(o => o.codigo), movidas: movidas.length, nuevas: nuevas.length });
  });
  items.filter(i => usados.has(i._id)).forEach(i => ops.push({ col: "iniciativas", id: i._id, del: true }));
  const tocados = new Set(ops.filter(o => o.col === "iniciativas").map(o => o.del ? o.id : o.obj._id));
  return { ops, filas, faltan, intactos: items.filter(i => !tocados.has(i._id)).map(i => i.codigo) };
}

// Etapas para estructurar un proyecto: siempre empieza midiendo y termina midiendo.
export const ETAPAS = [
  ["Línea base: medir cómo funciona hoy", .10], ["Diagnóstico con usuarios y causa raíz", .15], ["Diseño y acuerdo de alcance", .15],
  ["Construcción", .35], ["Validación con usuarios", .10], ["Medir adopción y resultado contra la línea base", .15]];
export function repartirEtapas(ini, fin) {
  const day = iso => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const habiles = []; for (let n = day(ini); n <= day(fin); n++) { const w = new Date(n * 864e5).getUTCDay(); if (w && w < 6) habiles.push(n); }
  if (habiles.length < ETAPAS.length) return null;
  const extra = habiles.length - ETAPAS.length; let acum = 0, i = 0;
  return ETAPAS.map(([nombre, f], k) => { acum += f; const j = k === ETAPAS.length - 1 ? habiles.length : k + 1 + Math.round(extra * acum);
    const r = { nombre, inicio: iso(habiles[i]), fin: iso(habiles[j - 1]) }; i = j; return r; });
}
