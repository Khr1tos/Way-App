// Finanzas personales de Way App: presupuesto mensual, gastos fijos, deudas, ahorros y gastos del mes.
// Colecciones en users/{uid}/:
//   fin_categorias {nombre, clave?, orden}            fin_meses/{AAAA-MM} {ingresos:{id:{nombre,monto}}, limites:{catId:monto}}
//   fin_fijos {nombre, monto, dia, categoria}          fin_movs {fecha, mes, monto, categoria, nota, fijoId?, deudaId?, ahorroId?}
//   fin_deudas {nombre, saldoInicial, cuota, tasa, dia} fin_ahorros {nombre, meta, inicial}
// Los pagos de fijos y deudas y los aportes a ahorros se guardan como gastos del mes (fin_movs), así cuentan en "Te queda".
export const FIN_COLS = ["fin_categorias", "fin_meses", "fin_fijos", "fin_movs", "fin_deudas", "fin_ahorros"];

export function crearFinanzas(ctx) {
  const { state, store, T, esc, today, newId, toast, render, getLang } = ctx;
  const L = () => T().fin;
  const list = c => Object.values(state.data[c] || {});
  const mesDe = iso => iso.slice(0, 7);
  const mesActual = () => state.finMes || mesDe(today());
  const mesMover = (m, n) => { const [y, mm] = m.split("-").map(Number); const d = new Date(y, mm - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
  const mesNombre = m => { const [y, mm] = m.split("-").map(Number); const s = T().meses[mm - 1]; return `${s[0].toUpperCase() + s.slice(1)} ${y}`; };
  const num = v => { const n = Number(v); return isFinite(n) && n > 0 ? n : 0; };
  const moneda = () => { try { return localStorage.getItem("wayapp_moneda") || "COP"; } catch (e) { return "COP"; } };
  const fmt = n => { const c = moneda(); try { return new Intl.NumberFormat(getLang() === "en" ? "en-US" : "es-CO", { style: "currency", currency: c, maximumFractionDigits: ["COP", "CLP", "JPY"].includes(c) ? 0 : 2 }).format(n || 0); } catch (e) { return String(Math.round(n || 0)); } };
  const cats = () => list("fin_categorias").sort((a, b) => (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre));
  const catPorClave = k => cats().find(c => c.clave === k)?._id || "";
  const catNombre = id => state.data.fin_categorias[id]?.nombre || L().sinCategoria;
  const datosMes = m => state.data.fin_meses[m] || { _id: m, ingresos: {}, limites: {} };
  const movsMes = m => list("fin_movs").filter(x => x.mes === m).sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || 0) - (a.creado || 0));
  const suma = arr => arr.reduce((s, x) => s + (Number(x) || 0), 0);
  const deudaSaldo = d => Math.max(0, (Number(d.saldoInicial) || 0) - suma(list("fin_movs").filter(x => x.deudaId === d._id).map(x => x.monto)));
  const ahorroTotal = a => (Number(a.inicial) || 0) + suma(list("fin_movs").filter(x => x.ahorroId === a._id).map(x => x.monto));
  // Meses para terminar una deuda: con tasa mensual r usa la fórmula de amortización; sin tasa, saldo / cuota.
  const mesesRestantes = d => { const S = deudaSaldo(d), P = Number(d.cuota) || 0, r = (Number(d.tasa) || 0) / 100;
    if (!S) return 0; if (!P) return null; if (!r) return Math.ceil(S / P); if (P <= S * r) return Infinity; return Math.ceil(-Math.log(1 - r * S / P) / Math.log(1 + r)); };

  function resumen(m = mesActual()) {
    const dm = datosMes(m), movs = movsMes(m);
    const ingresos = suma(Object.values(dm.ingresos || {}).map(x => x.monto));
    const presupuestado = suma(Object.values(dm.limites || {}));
    const gastado = suma(movs.map(x => x.monto));
    const fijosPend = list("fin_fijos").filter(f => !movs.some(x => x.fijoId === f._id));
    const pendienteFijos = suma(fijosPend.map(f => f.monto));
    const ahorradoMes = suma(movs.filter(x => x.ahorroId).map(x => x.monto));
    return { ingresos, presupuestado, gastado, queda: ingresos - gastado, libre: ingresos - gastado - pendienteFijos, pendienteFijos, fijosPend, sinAsignar: ingresos - presupuestado, ahorradoMes };
  }

  function nuevoMov(o) { const fecha = o.fecha || today(); store().save("fin_movs", { _id: newId(), fecha, mes: mesDe(fecha), monto: num(o.monto), categoria: o.categoria || "", nota: (o.nota || "").trim(), fijoId: o.fijoId || "", deudaId: o.deudaId || "", ahorroId: o.ahorroId || "", creado: Date.now() }); }
  const guardarMes = (m, cambio) => { const dm = datosMes(m); store().save("fin_meses", { ...dm, ingresos: { ...(dm.ingresos || {}) }, limites: { ...(dm.limites || {}) }, ...cambio(dm), _id: m }); };
  const catOpts = (sel = "") => `<option value="">${L().sinCategoria}</option>` + cats().map(c => `<option value="${c._id}"${c._id === sel ? " selected" : ""}>${esc(c.nombre)}</option>`).join("");
  const bar = (v, max, over) => `<div class="meter"><i style="width:${max > 0 ? Math.min(100, v / max * 100) : 0}%;${over ? "background:var(--late)" : ""}"></i></div>`;
  const X = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`;

  // Dona de gastos por categoría (como Monarch o YNAB).
  const DONUT = ["#7E5BD6", "#4F86C6", "#2F9C95", "#D06BA8", "#E08A3C", "#C9584F", "#8A6E4B", "#B39DDB", "#6E6A7C"];
  function donut(cs, gastoCat, sinCat, total) {
    const U = T().ux;
    const parts = cs.map(c => ({ n: c.nombre, v: gastoCat(c._id) })).concat(sinCat ? [{ n: L().sinCategoria, v: sinCat }] : []).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    if (!total || !parts.length) return `<div class="card"><h2>${U.enQueSeVa}</h2><div class="muted small">${U.sinGastos}</div></div>`;
    const top = parts.slice(0, 5), rest = parts.slice(5).reduce((s, x) => s + x.v, 0); if (rest) top.push({ n: getLang() === "en" ? "Other" : "Otros", v: rest });
    const R = 42, C = 2 * Math.PI * R; let acc = 0;
    const segs = top.map((x, i) => { const len = x.v / total * C, seg = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${DONUT[i % DONUT.length]}" stroke-width="16" stroke-dasharray="${Math.max(0, len - 2)} ${C}" stroke-dashoffset="${-acc}" style="--d:${i * 70}ms"><title>${esc(x.n)}: ${fmt(x.v)}</title></circle>`; acc += len; return seg; }).join("");
    return `<div class="card"><h2>${U.enQueSeVa}</h2><div class="donut"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-90 60 60)">${segs}</g></svg>
      <div class="dlegend">${top.map((x, i) => `<div><span class="dot" style="background:${DONUT[i % DONUT.length]}"></span><span class="dn">${esc(x.n)}</span><b>${Math.round(x.v / total * 100)} %</b></div>`).join("")}</div></div></div>`;
  }

  function view() {
    const F = L(), m = mesActual(), dm = datosMes(m), r = resumen(m), movs = movsMes(m), esActual = m === mesDe(today());
    const cs = cats(), lim = dm.limites || {};
    const gastoCat = id => suma(movs.filter(x => (x.categoria || "") === id).map(x => x.monto));
    const vacioMes = !Object.keys(dm.ingresos || {}).length && !Object.keys(lim).length;
    const prev = datosMes(mesMover(m, -1)), hayPrev = Object.keys(prev.ingresos || {}).length || Object.keys(prev.limites || {}).length;
    const deudas = list("fin_deudas").sort((a, b) => (a.creado || 0) - (b.creado || 0));
    const ahorros = list("fin_ahorros").sort((a, b) => (a.creado || 0) - (b.creado || 0));
    const fijos = list("fin_fijos").sort((a, b) => (a.dia || 0) - (b.dia || 0));
    const sinCatGasto = gastoCat("");
    return `
    <div class="finbar">
      <button class="ghost" data-act="finMes" data-n="-1" aria-label="${F.mesAnterior}">‹</button>
      <h2 style="margin:0">${mesNombre(m)}</h2>
      <button class="ghost" data-act="finMes" data-n="1" aria-label="${F.mesSiguiente}">›</button>
      ${!esActual ? `<button class="link small" data-act="finHoy">${F.irMesActual}</button>` : ""}
      <select data-fin="moneda" aria-label="${F.moneda}" style="margin-left:auto">${["COP", "USD", "EUR", "MXN", "PEN", "CLP", "ARS"].map(c => `<option${c === moneda() ? " selected" : ""}>${c}</option>`).join("")}</select>
    </div>
    <div class="grid four" style="margin-top:12px">
      <div class="card"><div class="muted small">${F.ingresos}</div><div class="big" data-count="${r.ingresos}" data-fmt="money">${fmt(r.ingresos)}</div><div class="muted small">${F.presupuestado(fmt(r.presupuestado))}</div></div>
      <div class="card"><div class="muted small">${F.gastado}</div><div class="big" data-count="${r.gastado}" data-fmt="money">${fmt(r.gastado)}</div>${bar(r.gastado, r.ingresos, r.gastado > r.ingresos)}<div class="muted small" style="margin-top:6px">${r.ingresos ? F.delIngreso(Math.round(r.gastado / r.ingresos * 100)) : ""}</div></div>
      <div class="card hero"><div class="muted small">${F.teQueda}</div><div class="big" style="color:${r.queda < 0 ? "var(--late)" : "var(--accent-d)"}" ${r.queda > 0 ? `data-count="${r.queda}" data-fmt="money"` : ""}>${fmt(r.queda)}</div><div class="muted small">${r.pendienteFijos ? F.libreTrasFijos(fmt(r.libre)) : F.fijosAlDia}</div></div>
      <div class="card"><div class="muted small">${F.ahorroTotal}</div><div class="big">${fmt(suma(ahorros.map(ahorroTotal)))}</div><div class="muted small">${F.ahorroMes(fmt(r.ahorradoMes))}${r.ingresos ? ` · ${Math.round(r.ahorradoMes / r.ingresos * 100)} %` : ""}</div></div>
    </div>
    ${vacioMes && hayPrev ? `<div class="banner" style="margin-top:16px">${F.mesVacio} <button class="link" data-act="finCopiar">${F.copiarAnterior}</button></div>` : ""}
    <div class="grid mid" style="margin-top:16px">
      <div class="card"><h2>${F.presupuestoCat}</h2>
        ${cs.length ? `<div class="budget">${cs.map(c => { const g = gastoCat(c._id), l = Number(lim[c._id]) || 0, over = l && g > l;
          return `<div class="brow"><div class="bname"><b>${esc(c.nombre)}</b><span class="muted small">${l ? (over ? `<span style="color:var(--late)">${F.excedido(fmt(g - l))}</span>` : F.restan(fmt(l - g))) : g ? F.gastadoSin(fmt(g)) : ""}</span></div>
            <div class="bnums"><span class="small">${fmt(g)} /</span><input class="money" type="number" min="0" step="any" inputmode="decimal" value="${l || ""}" placeholder="0" data-fin="limite" data-cat="${c._id}" aria-label="${F.limiteDe(esc(c.nombre))}">
            <button class="icon-btn" data-act="finDelCat" data-id="${c._id}" aria-label="${F.borrarCategoria}">${X}</button></div>
            ${bar(g, l, over)}</div>`; }).join("")}
          ${sinCatGasto ? `<div class="brow"><div class="bname"><b>${F.sinCategoria}</b><span class="muted small">${fmt(sinCatGasto)}</span></div></div>` : ""}</div>
          <div class="small" style="margin-top:10px">${r.sinAsignar >= 0 ? F.sinAsignar(fmt(r.sinAsignar)) : `<span style="color:var(--late)">${F.sobreAsignado(fmt(-r.sinAsignar))}</span>`}</div>`
        : `<div class="empty">${F.sinCategorias}<br><button class="primary" style="margin-top:10px" data-act="finSeed">${F.usarSugeridas}</button></div>`}
        <form class="add" data-form="finCat"><input name="nombre" placeholder="${F.nuevaCategoria}" required autocomplete="off"><button class="ghost">${T().agregar}</button></form>
      </div>
      <div class="side">
        ${donut(cs, gastoCat, sinCatGasto, r.gastado)}
        <div class="card"><h2>${F.registrarGasto}</h2>
          <form class="add" data-form="finMov" style="margin-top:0">
            <input name="monto" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required class="money">
            <select name="categoria">${catOpts()}</select>
            <input name="nota" placeholder="${F.descripcion}" autocomplete="off">
            <input name="fecha" type="date" value="${esActual ? today() : m + "-01"}">
            <button class="primary">${T().agregar}</button></form></div>
        <div class="card"><h2>${F.ingresosMes} <span class="cnt">${fmt(r.ingresos)}</span></h2>
          <div class="list">${Object.entries(dm.ingresos || {}).map(([id, x]) => `<div class="row"><div class="tt"><b>${esc(x.nombre)}</b></div><span>${fmt(x.monto)}</span><button class="icon-btn" data-act="finDelIngreso" data-id="${id}" aria-label="${T().borrar}">${X}</button></div>`).join("") || `<div class="muted small">${F.sinIngresos}</div>`}</div>
          <form class="add" data-form="finIngreso"><input name="nombre" placeholder="${F.fuente}" required autocomplete="off"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required><button class="ghost">${T().agregar}</button></form></div>
      </div>
    </div>
    <div class="grid areas" style="margin-top:16px">
      <div class="card"><h2>${F.fijos} <span class="cnt">${fmt(suma(fijos.map(f => f.monto)))}</span></h2>
        <div class="muted small" style="margin:-4px 0 6px">${r.pendienteFijos ? F.fijosPendientes(r.fijosPend.length, fmt(r.pendienteFijos)) : fijos.length ? F.fijosTodosPagos : ""}</div>
        <div class="list">${fijos.map(f => { const pago = movs.find(x => x.fijoId === f._id); return `<div class="row${pago ? " done" : ""}">
          <button class="chk${pago ? " on" : ""}" data-act="finFijo" data-id="${f._id}" aria-label="${pago ? F.desmarcarPago : F.marcarPagado}"></button>
          <div class="tt"><b>${esc(f.nombre)}</b><div class="meta"><span>${F.dia(f.dia)}</span><span>${esc(catNombre(f.categoria))}</span></div></div>
          <span class="small">${fmt(f.monto)}</span><button class="icon-btn" data-act="finDel" data-col="fin_fijos" data-id="${f._id}" aria-label="${T().borrar}">${X}</button></div>`; }).join("") || `<div class="muted small">${F.sinFijos}</div>`}</div>
        <form class="add" data-form="finFijo"><input name="nombre" placeholder="${F.nombreFijo}" required autocomplete="off"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required>
          <input name="dia" type="number" min="1" max="31" placeholder="${F.diaPago}" style="width:115px"><select name="categoria">${catOpts(catPorClave("vivienda"))}</select><button class="ghost">${T().agregar}</button></form></div>
      <div class="card"><h2>${F.deudas} <span class="cnt">${fmt(suma(deudas.map(deudaSaldo)))}</span></h2>
        <div class="list">${deudas.map(d => { const s = deudaSaldo(d), ini = Number(d.saldoInicial) || 0, n = mesesRestantes(d), pagadoMes = suma(movs.filter(x => x.deudaId === d._id).map(x => x.monto));
          return `<div class="row" style="flex-wrap:wrap"><div class="tt"><b>${esc(d.nombre)}</b><div class="meta"><span>${F.saldo}: ${fmt(s)}</span>${d.cuota ? `<span>${F.cuota}: ${fmt(d.cuota)}</span>` : ""}${d.tasa ? `<span>${d.tasa} % ${F.mensual}</span>` : ""}</div>
            <div class="meta">${s === 0 ? `<span class="tag" style="color:var(--accent-d)">${F.pagada}</span>` : n === Infinity ? `<span class="tag late">${F.cuotaNoCubre}</span>` : n ? `<span>${F.terminasEn(n)}</span>` : ""}${pagadoMes ? `<span>${F.pagadoEsteMes(fmt(pagadoMes))}</span>` : ""}</div></div>
            <button class="icon-btn" data-act="finDel" data-col="fin_deudas" data-id="${d._id}" aria-label="${T().borrar}">${X}</button>
            <div style="flex-basis:100%">${bar(ini - s, ini)}</div>
            ${s > 0 ? `<form class="add mini" data-form="finPagoDeuda" data-id="${d._id}"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" value="${d.cuota || ""}" placeholder="${F.monto}" required><button class="ghost">${F.registrarPago}</button></form>` : ""}</div>`; }).join("") || `<div class="muted small">${F.sinDeudas}</div>`}</div>
        <form class="add" data-form="finDeuda"><input name="nombre" placeholder="${F.nombreDeuda}" required autocomplete="off"><input name="saldo" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.saldoActual}" required>
          <input name="cuota" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.cuotaMensual}"><input name="tasa" type="number" min="0" step="any" placeholder="${F.tasa}" style="width:125px"><button class="ghost">${T().agregar}</button></form></div>
      <div class="card"><h2>${F.ahorros} <span class="cnt">${fmt(suma(ahorros.map(ahorroTotal)))}</span></h2>
        <div class="list">${ahorros.map(a => { const t = ahorroTotal(a), meta = Number(a.meta) || 0;
          return `<div class="row" style="flex-wrap:wrap"><div class="tt"><b>${esc(a.nombre)}</b><div class="meta"><span>${fmt(t)}${meta ? ` ${F.de} ${fmt(meta)}` : ""}</span>${meta ? `<span>${t >= meta ? F.metaCumplida : F.faltan(fmt(meta - t))}</span>` : ""}</div></div>
            <button class="icon-btn" data-act="finDel" data-col="fin_ahorros" data-id="${a._id}" aria-label="${T().borrar}">${X}</button>
            ${meta ? `<div style="flex-basis:100%">${bar(t, meta)}</div>` : ""}
            <form class="add mini" data-form="finAporte" data-id="${a._id}"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required><button class="ghost">${F.aportar}</button></form></div>`; }).join("") || `<div class="muted small">${F.sinAhorros}</div>`}</div>
        <form class="add" data-form="finAhorro"><input name="nombre" placeholder="${F.nombreAhorro}" required autocomplete="off"><input name="meta" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.meta}">
          <input name="inicial" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.yaTengo}"><button class="ghost">${T().agregar}</button></form></div>
    </div>
    <div class="card" style="margin-top:16px"><h2>${F.movimientos} <span class="cnt">${movs.length}</span></h2>
      <div class="list">${movs.map(x => `<div class="row"><div class="tt"><b>${esc(x.nota || catNombre(x.categoria))}</b><div class="meta"><span>${ctx.fmtDate(x.fecha)}</span><span>${esc(catNombre(x.categoria))}</span>${x.fijoId ? `<span class="tag">${F.fijo}</span>` : ""}${x.deudaId ? `<span class="tag">${F.pagoDeuda}</span>` : ""}${x.ahorroId ? `<span class="tag">${F.aporte}</span>` : ""}</div></div>
        <span>${fmt(x.monto)}</span><button class="icon-btn" data-act="finDel" data-col="fin_movs" data-id="${x._id}" aria-label="${T().borrar}">${X}</button></div>`).join("") || `<div class="muted small">${F.sinMovimientos}</div>`}</div></div>`;
  }

  function onClick(act, b) {
    const F = L(), m = mesActual();
    if (act === "finMes") { state.finMes = mesMover(m, +b.dataset.n); render(); return true; }
    if (act === "finHoy") { state.finMes = null; render(); return true; }
    if (act === "finSeed") { F.sugeridas.forEach(([clave, nombre], i) => store().save("fin_categorias", { _id: newId(), nombre, clave, orden: i + 1 })); return true; }
    if (act === "finDelCat") { if (confirm(F.confirmBorrarCat)) { store().remove("fin_categorias", b.dataset.id); guardarMes(m, dm => { const l = { ...(dm.limites || {}) }; delete l[b.dataset.id]; return { limites: l }; }); } return true; }
    if (act === "finDelIngreso") { guardarMes(m, dm => { const g = { ...(dm.ingresos || {}) }; delete g[b.dataset.id]; return { ingresos: g }; }); return true; }
    if (act === "finCopiar") { const p = datosMes(mesMover(m, -1)); guardarMes(m, () => ({ ingresos: { ...(p.ingresos || {}) }, limites: { ...(p.limites || {}) } })); toast(F.copiado); return true; }
    if (act === "finFijo") {
      const f = state.data.fin_fijos[b.dataset.id], pago = movsMes(m).find(x => x.fijoId === f._id);
      if (pago) store().remove("fin_movs", pago._id);
      else { const dia = String(Math.min(Number(f.dia) || 1, 28)).padStart(2, "0"); nuevoMov({ monto: f.monto, categoria: f.categoria, nota: f.nombre, fijoId: f._id, fecha: m === mesDe(today()) ? today() : `${m}-${dia}` }); }
      return true;
    }
    if (act === "finDel") {
      const col = b.dataset.col, id = b.dataset.id;
      if (col === "fin_movs" || confirm(F.confirmBorrar)) store().remove(col, id);
      return true;
    }
    return false;
  }

  function onSubmit(kind, v, f) {
    const F = L(), m = mesActual(), fecha = m === mesDe(today()) ? today() : `${m}-01`;
    if (kind === "finCat") store().save("fin_categorias", { _id: newId(), nombre: v.nombre.trim(), orden: cats().length + 1 });
    else if (kind === "finMov") nuevoMov({ monto: v.monto, categoria: v.categoria, nota: v.nota, fecha: v.fecha || fecha });
    else if (kind === "finIngreso") guardarMes(m, dm => ({ ingresos: { ...(dm.ingresos || {}), [newId()]: { nombre: v.nombre.trim(), monto: num(v.monto) } } }));
    else if (kind === "finFijo") store().save("fin_fijos", { _id: newId(), nombre: v.nombre.trim(), monto: num(v.monto), dia: Number(v.dia) || 1, categoria: v.categoria || "", creado: Date.now() });
    else if (kind === "finDeuda") store().save("fin_deudas", { _id: newId(), nombre: v.nombre.trim(), saldoInicial: num(v.saldo), cuota: num(v.cuota), tasa: Number(v.tasa) || 0, creado: Date.now() });
    else if (kind === "finPagoDeuda") { const d = state.data.fin_deudas[f.dataset.id]; nuevoMov({ monto: v.monto, categoria: catPorClave("deudas"), nota: `${F.pagoDeuda}: ${d?.nombre || ""}`, deudaId: f.dataset.id, fecha }); }
    else if (kind === "finAhorro") store().save("fin_ahorros", { _id: newId(), nombre: v.nombre.trim(), meta: num(v.meta), inicial: num(v.inicial), creado: Date.now() });
    else if (kind === "finAporte") { const a = state.data.fin_ahorros[f.dataset.id]; nuevoMov({ monto: v.monto, categoria: catPorClave("ahorro"), nota: `${F.aporte}: ${a?.nombre || ""}`, ahorroId: f.dataset.id, fecha }); }
    else return false;
    return true;
  }

  function onChange(el) {
    if (el.dataset.fin === "moneda") { try { localStorage.setItem("wayapp_moneda", el.value); } catch (e) {} render(); return true; }
    if (el.dataset.fin === "limite") { const cat = el.dataset.cat, val = num(el.value); guardarMes(mesActual(), dm => { const l = { ...(dm.limites || {}) }; if (val) l[cat] = val; else delete l[cat]; return { limites: l }; }); return true; }
    return false;
  }

  return { view, onClick, onSubmit, onChange, resumen, fmt };
}
