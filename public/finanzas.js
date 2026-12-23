// Finanzas personales de Way App: presupuesto mensual, gastos fijos, deudas, ahorros y gastos del mes.
// Colecciones en users/{uid}/:
//   fin_categorias {nombre, clave?, orden}            fin_meses/{AAAA-MM} {ingresos:{id:{nombre,monto}}, limites:{catId:monto}}
//   fin_fijos {nombre, monto, dia, categoria}          fin_movs {fecha, mes, monto, categoria, nota, fijoId?, deudaId?, ahorroId?}
//   fin_deudas {nombre, saldoInicial, cuota, tasa, dia} fin_ahorros {nombre, meta, inicial}
// Los pagos de fijos y deudas y los aportes a ahorros se guardan como gastos del mes (fin_movs), así cuentan en "Te queda".
import { icon, pageHead, vacio, plegable, variacion, lineas, barras } from "./ui.js?v=21";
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
  const fmtReal = n => { const c = moneda(); try { return new Intl.NumberFormat(getLang() === "en" ? "en-US" : "es-CO", { style: "currency", currency: c, maximumFractionDigits: ["COP", "CLP", "JPY"].includes(c) ? 0 : 2 }).format(n || 0); } catch (e) { return String(Math.round(n || 0)); } };
  // Ocultar saldos: se recuerda en este navegador. Todo monto pasa por fmt o corto, así que se tapan todos, también los de las gráficas, Inicio y Personal.
  const OCULTO = "wayapp_ocultar_saldos", PUNTOS = "••••";
  let oculto = false; try { oculto = localStorage.getItem(OCULTO) === "1"; } catch (e) {}
  const marcarOculto = () => document.documentElement.classList.toggle("oculto", oculto); marcarOculto();
  const fmt = n => { if (!oculto) return fmtReal(n); const simbolo = fmtReal(0).replace(/[\d.,\s]/g, ""); return `${simbolo} ${PUNTOS}`; };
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

  /* ---------- Textos de la vista nueva ---------- */
  const X2 = {
    es: { sub: n => `Vas en el día ${n} del mes.`, subPas: "Mes cerrado.", subFut: "Mes por venir.", porDia: (v, n) => `Puedes gastar <b>${v}</b> al día durante los ${n} días que quedan, ya descontados los fijos por pagar.`, ultimo: v => `Es el último día del mes y te quedan <b>${v}</b> libres.`,
      pasado: v => `Con los fijos por pagar te faltan <b>${v}</b> este mes.`, sinIngreso: "Agrega tus ingresos del mes para saber cuánto puedes gastar por día.", cerro: "Es lo que sobró del mes.", ritmo: "Gasto acumulado", esteMes: "Este mes", mesPasado: "Mes pasado", diaN: d => `Día ${d}`,
      ingresos: "Ingresos", gastado: "Gastado", vsPrev: "frente al mes pasado a esta fecha", fijosPag: "Fijos por pagar", nPag: n => n ? `${n} ${n === 1 ? "pago pendiente" : "pagos pendientes"}` : "Todo pagado", patrimonio: "Patrimonio neto", patriSub: (a, d) => `Ahorros ${a}, deudas ${d}`,
      seis: "Ingresos y gastos, últimos 6 meses", tasa: p => `Ahorraste ${p} % del ingreso`, tasaNeg: "Gastaste más de lo que entró", seisProm: v => `En promedio gastas ${v} al mes.`, proximos: "Próximos pagos", ocultar: "Ocultar saldos", mostrar: "Mostrar saldos", vencido: "Vencido", hoy: "Vence hoy", enDias: n => n === 1 ? "Mañana" : `En ${n} días`, pagar: "Pagar", sinPagos: "No hay pagos pendientes", sinPagosT: "Tus gastos fijos y cuotas del mes están al día.",
      gasto: "Registrar gasto", editar: "Editar gasto", guardar: "Guardar", cerrar: "Cerrar", categoria: "Categoría", fecha: "Fecha", desc: "Descripción", buscar: "Buscar en los gastos del mes", todas: "Todas las categorías", csv: "Descargar CSV", nada: "Ningún gasto coincide con la búsqueda.", verTodos: "Ver todos los gastos del mes", cuota: "Cuota", total: "Total", borrado: "Gasto borrado", guardado: "Gasto guardado", registrado: v => `Registraste ${v}`,
      cab: ["Fecha", "Descripción", "Categoría", "Monto", "Moneda"], nuevoIngreso: "Agregar ingreso", nuevoFijo: "Agregar gasto fijo", nuevaDeuda: "Agregar deuda", nuevoAhorro: "Agregar meta de ahorro", nuevaCat: "Agregar categoría", asignar: "asignado", sinLim: "Sin límite", vacioT: "Aún no hay gastos este mes", vacioP: "Registra el primero aquí o escribe $25000 mercado en cualquier sección con el botón +.", deudaT: "Sin deudas registradas", ahorroT: "Aún no tienes metas", fijoT: "Agrega lo que pagas cada mes" },
    en: { sub: n => `Day ${n} of the month.`, subPas: "Closed month.", subFut: "Upcoming month.", porDia: (v, n) => `You can spend <b>${v}</b> a day for the ${n} days left, with unpaid fixed costs already set aside.`, ultimo: v => `It's the last day of the month and you have <b>${v}</b> free.`,
      pasado: v => `With unpaid fixed costs you're short <b>${v}</b> this month.`, sinIngreso: "Add this month's income to see how much you can spend per day.", cerro: "This is what was left at the end of the month.", ritmo: "Cumulative spending", esteMes: "This month", mesPasado: "Last month", diaN: d => `Day ${d}`,
      ingresos: "Income", gastado: "Spent", vsPrev: "vs last month to date", fijosPag: "Fixed costs to pay", nPag: n => n ? `${n} ${n === 1 ? "payment" : "payments"} pending` : "All paid", patrimonio: "Net worth", patriSub: (a, d) => `Savings ${a}, debts ${d}`,
      seis: "Income and spending, last 6 months", tasa: p => `You kept ${p} % of your income`, tasaNeg: "You spent more than you earned", seisProm: v => `You spend ${v} a month on average.`, proximos: "Upcoming payments", ocultar: "Hide balances", mostrar: "Show balances", vencido: "Overdue", hoy: "Due today", enDias: n => n === 1 ? "Tomorrow" : `In ${n} days`, pagar: "Pay", sinPagos: "No payments pending", sinPagosT: "This month's fixed costs and installments are up to date.",
      gasto: "Log expense", editar: "Edit expense", guardar: "Save", cerrar: "Close", categoria: "Category", fecha: "Date", desc: "Description", buscar: "Search this month's expenses", todas: "All categories", csv: "Download CSV", nada: "No expense matches your search.", verTodos: "Show all expenses this month", cuota: "Installment", total: "Total", borrado: "Expense deleted", guardado: "Expense saved", registrado: v => `Logged ${v}`,
      cab: ["Date", "Description", "Category", "Amount", "Currency"], nuevoIngreso: "Add income", nuevoFijo: "Add fixed cost", nuevaDeuda: "Add debt", nuevoAhorro: "Add savings goal", nuevaCat: "Add category", asignar: "assigned", sinLim: "No limit", vacioT: "No expenses this month yet", vacioP: "Log the first one here, or type $25 groceries from any section with the + button.", deudaT: "No debts logged", ahorroT: "No goals yet", fijoT: "Add what you pay every month" },
  };
  const Z = () => X2[getLang()] || X2.es;
  const corto = n => { if (oculto) return PUNTOS; try { return new Intl.NumberFormat(getLang() === "en" ? "en-US" : "es-CO", { notation: "compact", maximumFractionDigits: 1 }).format(n); } catch (e) { return String(Math.round(n)); } };
  const diasDe = m => { const [y, mm] = m.split("-").map(Number); return new Date(y, mm, 0).getDate(); };
  const fechaEn = (m, dia) => `${m}-${String(Math.min(Math.max(1, Number(dia) || 1), diasDe(m))).padStart(2, "0")}`;
  // Color e ícono fijos por categoría: no cambian si cambia el orden de los gastos.
  const CLAVES = ["vivienda", "mercado", "transporte", "servicios", "salud", "educacion", "ocio", "ropa"];
  const catColor = id => { const i = CLAVES.indexOf(state.data.fin_categorias[id]?.clave); return `var(--c${i + 1})`; };
  const catTile = (id, sm = " sm") => `<span class="tile t${sm}" style="--c:${catColor(id)}">${icon(state.data.fin_categorias[id]?.clave || "otros", 18)}</span>`;

  // Pagos que faltan este mes: gastos fijos sin marcar y cuotas de deudas sin abono, por fecha.
  function porPagar(m = mesActual()) {
    const movs = movsMes(m);
    const f = list("fin_fijos").filter(x => !movs.some(y => y.fijoId === x._id)).map(x => ({ tipo: "fijo", id: x._id, nombre: x.nombre, monto: num(x.monto), fecha: fechaEn(m, x.dia), cat: x.categoria }));
    const d = list("fin_deudas").filter(x => num(x.cuota) && deudaSaldo(x) > 0 && !movs.some(y => y.deudaId === x._id)).map(x => ({ tipo: "deuda", id: x._id, nombre: x.nombre, monto: Math.min(num(x.cuota), deudaSaldo(x)), fecha: x.dia ? fechaEn(m, x.dia) : "", cat: catPorClave("deudas") }));
    return [...f, ...d].sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9"));
  }
  const acumulado = m => { const n = diasDe(m), v = Array(n).fill(0); movsMes(m).forEach(x => { v[Math.min(n, Number(x.fecha.slice(8)) || 1) - 1] += num(x.monto); }); let s = 0; return v.map(x => s += x); };

  function donut(cs, gastoCat, sinCat, total) {
    const z = Z(), U = T().ux;
    const todas = cs.map((c, i) => ({ id: c._id, n: c.nombre, v: gastoCat(c._id), k: catColor(c._id), o: (CLAVES.indexOf(c.clave) + 1) || 20 + i })).concat(sinCat ? [{ id: "", n: L().sinCategoria, v: sinCat, k: "var(--c0)", o: 99 }] : []).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    if (!total || !todas.length) return `<div class="card"><h2>${U.enQueSeVa}</h2>${vacio("lista", z.vacioT, z.vacioP)}</div>`;
    const top = todas.slice(0, 6), resto = suma(todas.slice(6).map(x => x.v)); if (resto) top.push({ n: getLang() === "en" ? "Other" : "Las demás", v: resto, k: "var(--c0)", o: 98 });
    const R = 42, C = 2 * Math.PI * R; let acc = 0;
    const segs = [...top].sort((a, b) => a.o - b.o).map((x, i) => { const len = x.v / total * C, seg = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${x.k}" stroke-width="13" stroke-dasharray="${Math.max(0.6, len - 1.8)} ${C}" stroke-dashoffset="${-acc}" style="--d:${i * 60}ms"><title>${esc(x.n)}: ${fmt(x.v)}</title></circle>`; acc += len; return seg; }).join("");
    return `<div class="card"><h2>${U.enQueSeVa}</h2><div class="donut"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-90 60 60)">${segs}</g></svg><div class="hole">${z.total}<b>${corto(total)}</b></div>
      <div class="dlegend">${top.map(x => `<div title="${fmt(x.v)}"><span class="dot" style="background:${x.k}"></span><span class="dn">${esc(x.n)}</span><span class="muted">${corto(x.v)}</span><b>${Math.round(x.v / total * 100)} %</b></div>`).join("")}</div></div></div>`;
  }

  function view() {
    const F = L(), z = Z(), m = mesActual(), hoyM = mesDe(today()), esActual = m === hoyM, dm = datosMes(m), r = resumen(m), movs = movsMes(m);
    const cs = cats(), lim = dm.limites || {}, gastoCat = id => suma(movs.filter(x => (x.categoria || "") === id).map(x => x.monto));
    const vacioMes = !Object.keys(dm.ingresos || {}).length && !Object.keys(lim).length, mPrev = mesMover(m, -1);
    const prev = datosMes(mPrev), hayPrev = Object.keys(prev.ingresos || {}).length || Object.keys(prev.limites || {}).length;
    const orden = (a, b) => (a.creado || 0) - (b.creado || 0), deudas = list("fin_deudas").sort(orden), ahorros = list("fin_ahorros").sort(orden), fijos = list("fin_fijos").sort((a, b) => (a.dia || 0) - (b.dia || 0));
    const sinCatGasto = gastoCat(""), n = diasDe(m), dia = Number(today().slice(8)), quedan = n - dia + 1;
    const pagos = porPagar(m), totalPagos = suma(pagos.map(p => p.monto)), libre = r.queda - totalPagos;
    // Curva de gasto: este mes hasta hoy contra el mes pasado completo.
    const ac = acumulado(m), acP = acumulado(mPrev), corte = esActual ? dia : m < hoyM ? n : 0, prevAFecha = acP[Math.min(acP.length, esActual ? dia : n) - 1] || 0;
    const largo = Math.max(n, acP.at(-1) ? acP.length : 0);
    const curva = r.gastado || acP.at(-1) ? lineas({ etq: Array.from({ length: largo }, (_, i) => z.diaN(i + 1)), marcas: [[0, "1"], [Math.floor(largo / 3), String(Math.floor(largo / 3) + 1)], [Math.floor(largo * 2 / 3), String(Math.floor(largo * 2 / 3) + 1)], [largo - 1, String(largo)]], fmt, corto, alto: 170, resumen: z.ritmo,
      series: [...(acP.at(-1) ? [{ nombre: z.mesPasado, clase: "b", vals: Array.from({ length: largo }, (_, i) => acP[i] ?? null) }] : []), { nombre: z.esteMes, clase: "a", area: true, vals: Array.from({ length: largo }, (_, i) => i < corte ? ac[i] : null) }] }) : "";
    const frase = !r.ingresos ? z.sinIngreso : m < hoyM ? z.cerro : libre < 0 ? z.pasado(fmt(-libre)) : esActual ? (quedan > 1 ? z.porDia(fmt(Math.floor(libre / quedan)), quedan) : z.ultimo(fmt(libre))) : z.porDia(fmt(Math.floor(libre / n)), n);
    const seis = Array.from({ length: 6 }, (_, i) => mesMover(m, i - 5)).map(k => { const q = resumen(k), neto = q.ingresos - q.gastado + q.ahorradoMes; return { k, etq: T().mesesC[Number(k.slice(5)) - 1], titulo: mesNombre(k), vals: [q.ingresos, q.gastado], hoy: k === m, nota: q.ingresos ? (neto >= 0 ? z.tasa(Math.round(neto / q.ingresos * 100)) : z.tasaNeg) : "" }; });
    const conGasto = seis.filter(g => g.vals[1] > 0), hayDatos = conGasto.length || r.ingresos;
    const tAhorro = suma(ahorros.map(ahorroTotal)), tDeuda = suma(deudas.map(deudaSaldo)), patr = tAhorro - tDeuda;
    const dato = (ico, t, sub, v, sub2 = "", c = "") => `<div class="fact"><span class="tile">${icon(ico, 18)}</span><span>${t}<small>${sub}</small></span><span><b${c}>${v}</b>${sub2 ? `<small>${sub2}</small>` : ""}</span></div>`;
    const acciones = `<div class="mnav"><button data-act="finMes" data-n="-1" aria-label="${F.mesAnterior}">${icon("izq")}</button><span>${mesNombre(m)}</span><button data-act="finMes" data-n="1" aria-label="${F.mesSiguiente}">${icon("der")}</button></div>
      <select data-fin="moneda" aria-label="${F.moneda}">${["COP", "USD", "EUR", "MXN", "PEN", "CLP", "ARS"].map(c => `<option${c === moneda() ? " selected" : ""}>${c}</option>`).join("")}</select>
      <button class="primary" data-act="finNuevo">${icon("mas")}${z.gasto}</button>`;
    return pageHead(F.tab, esActual ? z.sub(dia) : `${m < hoyM ? z.subPas : z.subFut} <button class="link" data-act="finHoy">${F.irMesActual}</button>`, acciones) + `
    ${vacioMes && hayPrev ? `<div class="banner">${F.mesVacio} <button class="link" data-act="finCopiar">${F.copiarAnterior}</button></div>` : ""}
    <div class="grid fmain">
      <div class="card fhero"><div class="htop"><span class="muted">${F.teQueda}</span><button class="ojo" data-act="finOcultar" aria-pressed="${oculto}">${icon(oculto ? "ojo" : "ojoNo")}${oculto ? z.mostrar : z.ocultar}</button></div>
        <div class="big"${r.queda < 0 && !oculto ? ` style="color:var(--late)"` : ""} ${r.queda > 0 && !oculto ? `data-count="${r.queda}" data-fmt="money"` : ""}>${fmt(r.queda)}</div>
        <p class="sub">${frase}</p>${curva}</div>
      <div class="card facts">
        ${dato("sube", z.ingresos, F.presupuestado(fmt(r.presupuestado)), fmt(r.ingresos))}
        ${dato("baja", z.gastado, r.ingresos ? F.delIngreso(Math.round(r.gastado / r.ingresos * 100)) : z.vsPrev, fmt(r.gastado), prevAFecha && r.gastado ? `<span title="${z.vsPrev}">${variacion(r.gastado, prevAFecha)}</span>` : "")}
        ${dato("fecha", z.fijosPag, z.nPag(pagos.length), fmt(totalPagos))}
        ${dato("ahorro", F.ahorroTotal, F.ahorroMes(fmt(r.ahorradoMes)), fmt(tAhorro))}
        ${dato("deudas", z.patrimonio, z.patriSub(corto(tAhorro), corto(tDeuda)), fmt(patr), "", patr < 0 && !oculto ? ` style="color:var(--late)"` : "")}
      </div>
    </div>
    <div class="grid halves" style="margin-top:16px">
      <div class="card"><h2>${z.seis}</h2>${hayDatos ? `<p class="muted small" style="margin:-6px 0 14px">${conGasto.length > 1 ? z.seisProm(fmt(Math.round(suma(conGasto.map(g => g.vals[1])) / conGasto.length))) : ""}</p>` + barras({ grupos: seis, fmt, corto, series: [{ nombre: z.ingresos, clase: "b" }, { nombre: z.gastado, clase: "a" }] }) : vacio("sube", z.vacioT, F.sinIngresos)}</div>
      ${donut(cs, gastoCat, sinCatGasto, r.gastado)}
    </div>
    <div class="grid fmain" style="margin-top:16px;align-items:start">
      <div class="card"><h2>${F.presupuestoCat}</h2>
        ${cs.length ? `<div class="budget">${cs.map(c => { const g = gastoCat(c._id), l = Number(lim[c._id]) || 0, over = l && g > l;
          return `<div class="brow">${catTile(c._id, "")}<div class="bname"><b>${esc(c.nombre)}</b><span class="muted small">${l ? (over ? `<span style="color:var(--late)">${F.excedido(fmt(g - l))}</span>` : F.restan(fmt(l - g))) : g ? F.gastadoSin(fmt(g)) : z.sinLim}</span></div>
            <div class="bnums"><span class="small">${fmt(g)} /</span><input class="money" type="number" min="0" step="any" inputmode="decimal" value="${l || ""}" placeholder="0" data-fin="limite" data-cat="${c._id}" aria-label="${F.limiteDe(esc(c.nombre))}">
            <button class="icon-btn" data-act="finDelCat" data-id="${c._id}" aria-label="${F.borrarCategoria}">${X}</button></div>
            ${l ? bar(g, l, over) : ""}</div>`; }).join("")}
          ${sinCatGasto ? `<div class="brow">${catTile("", "")}<div class="bname"><b>${F.sinCategoria}</b><span class="muted small">${F.gastadoSin(fmt(sinCatGasto))}</span></div></div>` : ""}</div>
          ${r.ingresos ? `<div class="small" style="margin-top:16px">${r.sinAsignar >= 0 ? F.sinAsignar(`<b>${fmt(r.sinAsignar)}</b>`) : `<span style="color:var(--late)">${F.sobreAsignado(fmt(-r.sinAsignar))}</span>`}</div>` : ""}`
        : vacio("lista", F.sinCategorias, "", `<button class="primary" data-act="finSeed">${F.usarSugeridas}</button>`)}
        ${plegable(z.nuevaCat, `<form class="add" data-form="finCat"><input name="nombre" placeholder="${F.nuevaCategoria}" required autocomplete="off"><button class="primary">${T().agregar}</button></form>`)}
      </div>
      <div class="side">
        <div class="card"><h2>${z.proximos}</h2>
          ${pagos.length ? pagos.slice(0, 7).map(p => { const dif = p.fecha ? Math.round((new Date(p.fecha + "T12:00") - new Date(today() + "T12:00")) / 864e5) : null, late = dif != null && dif < 0;
            return `<div class="pay${late ? " late" : ""}"><div class="pday">${p.fecha ? `<b>${Number(p.fecha.slice(8))}</b><small>${T().mesesC[Number(p.fecha.slice(5, 7)) - 1]}</small>` : icon("deudas")}</div><div class="tt"><b>${esc(p.nombre)}</b><div class="meta">${dif == null ? z.cuota : late ? z.vencido : dif ? z.enDias(dif) : z.hoy}, ${fmt(p.monto)}</div></div>
              <button class="ghost sm" data-act="finPagar" data-tipo="${p.tipo}" data-id="${p.id}">${z.pagar}</button></div>`; }).join("") : vacio("ok", z.sinPagos, fijos.length || deudas.length ? z.sinPagosT : z.fijoT)}</div>
        <div class="card"><h2>${F.ingresosMes} <span class="cnt">${fmt(r.ingresos)}</span></h2>
          <div class="list">${Object.entries(dm.ingresos || {}).map(([id, x]) => `<div class="row"><div class="tt"><b>${esc(x.nombre)}</b></div><span>${fmt(x.monto)}</span><button class="icon-btn" data-act="finDelIngreso" data-id="${id}" aria-label="${T().borrar}">${X}</button></div>`).join("") || `<div class="muted small">${F.sinIngresos}</div>`}</div>
          ${plegable(z.nuevoIngreso, `<form class="add" data-form="finIngreso"><input name="nombre" placeholder="${F.fuente}" required autocomplete="off"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required><button class="primary">${T().agregar}</button></form>`)}</div>
      </div>
    </div>
    <div class="grid areas" style="margin-top:16px;align-items:start">
      <div class="card"><h2>${F.fijos} <span class="cnt">${fmt(suma(fijos.map(f => f.monto)))}</span></h2>
        <div class="list">${fijos.map(f => { const pago = movs.find(x => x.fijoId === f._id); return `<div class="row${pago ? " done" : ""}">
          <button class="chk${pago ? " on" : ""}" data-act="finFijo" data-id="${f._id}" aria-label="${pago ? F.desmarcarPago : F.marcarPagado}"></button>
          <div class="tt"><b>${esc(f.nombre)}</b><div class="meta"><span>${F.dia(f.dia)}</span><span>${esc(catNombre(f.categoria))}</span></div></div>
          <span class="small">${fmt(f.monto)}</span><button class="icon-btn" data-act="finDel" data-col="fin_fijos" data-id="${f._id}" aria-label="${T().borrar}">${X}</button></div>`; }).join("") || vacio("fecha", z.fijoT, F.sinFijos)}</div>
        ${plegable(z.nuevoFijo, `<form class="add" data-form="finFijo"><input name="nombre" placeholder="${F.nombreFijo}" required autocomplete="off"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required>
          <input name="dia" type="number" min="1" max="31" placeholder="${F.diaPago}" style="width:115px"><select name="categoria">${catOpts(catPorClave("vivienda"))}</select><button class="primary">${T().agregar}</button></form>`)}</div>
      <div class="card"><h2>${F.deudas} <span class="cnt">${fmt(tDeuda)}</span></h2>
        <div class="list">${deudas.map(d => { const s = deudaSaldo(d), ini = Number(d.saldoInicial) || 0, nm = mesesRestantes(d), pagadoMes = suma(movs.filter(x => x.deudaId === d._id).map(x => x.monto));
          return `<div class="row" style="flex-wrap:wrap"><div class="tt"><b>${esc(d.nombre)}</b><div class="meta"><span>${F.saldo}: ${fmt(s)}</span>${d.cuota ? `<span>${F.cuota}: ${fmt(d.cuota)}</span>` : ""}${d.tasa ? `<span>${d.tasa} % ${F.mensual}</span>` : ""}</div>
            <div class="meta">${s === 0 ? `<span class="tag" style="color:var(--good)">${F.pagada}</span>` : nm === Infinity ? `<span class="tag late">${F.cuotaNoCubre}</span>` : nm ? `<span>${F.terminasEn(nm)}</span>` : ""}${pagadoMes ? `<span>${F.pagadoEsteMes(fmt(pagadoMes))}</span>` : ""}</div></div>
            <button class="icon-btn" data-act="finDel" data-col="fin_deudas" data-id="${d._id}" aria-label="${T().borrar}">${X}</button>
            <div style="flex-basis:100%">${bar(ini - s, ini)}</div>
            ${s > 0 ? `<form class="add mini" data-form="finPagoDeuda" data-id="${d._id}"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" value="${d.cuota || ""}" placeholder="${F.monto}" required><button class="ghost">${F.registrarPago}</button></form>` : ""}</div>`; }).join("") || vacio("deudas", z.deudaT, F.sinDeudas)}</div>
        ${plegable(z.nuevaDeuda, `<form class="add" data-form="finDeuda"><input name="nombre" placeholder="${F.nombreDeuda}" required autocomplete="off"><input name="saldo" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.saldoActual}" required>
          <input name="cuota" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.cuotaMensual}"><input name="tasa" type="number" min="0" step="any" placeholder="${F.tasa}" style="width:125px"><input name="dia" type="number" min="1" max="31" placeholder="${F.diaPago}" style="width:115px"><button class="primary">${T().agregar}</button></form>`)}</div>
      <div class="card"><h2>${F.ahorros} <span class="cnt">${fmt(tAhorro)}</span></h2>
        <div class="list">${ahorros.map(a => { const t = ahorroTotal(a), meta = Number(a.meta) || 0;
          return `<div class="row" style="flex-wrap:wrap"><div class="tt"><b>${esc(a.nombre)}</b><div class="meta"><span>${fmt(t)}${meta ? ` ${F.de} ${fmt(meta)}` : ""}</span>${meta ? `<span>${t >= meta ? F.metaCumplida : F.faltan(fmt(meta - t))}</span>` : ""}</div></div>
            ${meta ? `<b class="small" style="font-weight:500">${Math.min(100, Math.round(t / meta * 100))} %</b>` : ""}<button class="icon-btn" data-act="finDel" data-col="fin_ahorros" data-id="${a._id}" aria-label="${T().borrar}">${X}</button>
            ${meta ? `<div style="flex-basis:100%">${bar(t, meta)}</div>` : ""}
            <form class="add mini" data-form="finAporte" data-id="${a._id}"><input name="monto" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.monto}" required><button class="ghost">${F.aportar}</button></form></div>`; }).join("") || vacio("ahorro", z.ahorroT, F.sinAhorros)}</div>
        ${plegable(z.nuevoAhorro, `<form class="add" data-form="finAhorro"><input name="nombre" placeholder="${F.nombreAhorro}" required autocomplete="off"><input name="meta" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.meta}">
          <input name="inicial" class="money" type="number" min="0" step="any" inputmode="decimal" placeholder="${F.yaTengo}"><button class="primary">${T().agregar}</button></form>`)}</div>
    </div>
    ${movimientos(m, movs, cs)}${hoja()}`;
  }

  const plano = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function movimientos(m, movs, cs) {
    const F = L(), z = Z(), cat = state.finCat ?? "*", q = state.finQ || "", vis = cat === "*" ? movs : movs.filter(x => (x.categoria || "") === cat), dias = [...new Set(vis.map(x => x.fecha))];
    return `<div class="card" style="margin-top:16px" id="finMovs"><h2>${F.movimientos} <span class="cnt">${movs.length}</span></h2>
      ${movs.length ? `<div class="mtools"><label class="msearch">${icon("buscar", 18)}<input type="search" id="finQ" value="${esc(q)}" placeholder="${z.buscar}" aria-label="${z.buscar}" autocomplete="off"></label>
        <select data-fin="filtro" aria-label="${z.categoria}"><option value="*">${z.todas}</option>${cs.map(c => `<option value="${c._id}"${c._id === cat ? " selected" : ""}>${esc(c.nombre)}</option>`).join("")}<option value=""${cat === "" ? " selected" : ""}>${F.sinCategoria}</option></select>
        <button class="ghost" data-act="finCsv" style="display:inline-flex;align-items:center;gap:8px;padding:0 16px 0 12px">${icon("descargar", 18)}${z.csv}</button></div>
      ${dias.map(d => { const xs = vis.filter(x => x.fecha === d); return `<div class="dayg"><div class="dayh"><span>${ctx.fmtDate(d)}</span><span>${fmt(suma(xs.map(x => x.monto)))}</span></div>${xs.map(x => `<button class="row mov" data-act="finEdit" data-id="${x._id}" data-q="${esc(plano(`${x.nota} ${catNombre(x.categoria)} ${x.monto}`))}">${catTile(x.categoria)}<span class="tt"><b>${esc(x.nota || catNombre(x.categoria))}</b><span class="meta"><span>${esc(catNombre(x.categoria))}</span>${x.fijoId ? `<span class="tag">${F.fijo}</span>` : ""}${x.deudaId ? `<span class="tag">${F.pagoDeuda}</span>` : ""}${x.ahorroId ? `<span class="tag">${F.aporte}</span>` : ""}</span></span><span>${fmt(x.monto)}</span></button>`).join("")}</div>`; }).join("")}
      <div class="empty nores"${vis.length ? " hidden" : ""}>${z.nada}</div><button class="ghost" data-act="finTodos" style="margin:12px auto 0;display:block">${z.verTodos}</button>` : vacio("lista", z.vacioT, z.vacioP, `<button class="primary" data-act="finNuevo">${z.gasto}</button>`)}</div>`;
  }
  function filtrar() {
    const card = document.getElementById("finMovs"); if (!card) return; const q = plano(state.finQ).trim(); let n = 0;
    card.querySelectorAll(".dayg").forEach(g => { let k = 0; g.querySelectorAll(".mov").forEach(b => { const on = !q || b.dataset.q.includes(q); b.hidden = !on; b.style.display = on ? "" : "none"; if (on) k++; }); g.style.display = k && (q || state.finTodos || n < 12) ? "" : "none"; n += k; });
    const mas = card.querySelector("[data-act=finTodos]"); if (mas) mas.style.display = q || state.finTodos || n <= 12 ? "none" : "";
    const e = card.querySelector(".nores"); if (e) e.hidden = n > 0;
  }
  if (typeof document !== "undefined") {
    document.addEventListener("input", e => { if (e.target.id === "finQ") { state.finQ = e.target.value; filtrar(); } });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && state.finHoja) { e.preventDefault(); cerrar(); } });
    addEventListener("hashchange", () => { if (state.finHoja) { state.finHoja = null; document.body.classList.remove("lock"); } });
  }
  // Hoja para registrar o editar un gasto.
  function hoja() {
    const h = state.finHoja; document.body.classList.toggle("lock", !!h || !!state.gymSheet); if (!h) return "";
    const F = L(), z = Z(), m = mesActual(), x = h === "nuevo" ? null : state.data.fin_movs[h]; if (h !== "nuevo" && !x) return "";
    return `<div class="gsheet${state.finHojaNueva ? " in" : ""}" data-act="finCerrar"><div class="gpanel" role="dialog" aria-modal="true" aria-label="${x ? z.editar : z.gasto}" data-act="finNoop" style="max-width:480px">
      <h2 style="margin:4px 0 16px;font-size:22px;font-weight:400">${x ? z.editar : z.gasto}</h2>
      <form class="fform" data-form="finMov"${x ? ` data-id="${x._id}"` : ""}>
        <label class="full">${F.monto}<input class="amt" name="monto" type="number" min="0" step="any" inputmode="decimal" placeholder="0" required value="${x ? x.monto : ""}"></label>
        <label class="full">${z.desc}<input name="nota" autocomplete="off" value="${esc(x?.nota || "")}"></label>
        <label>${z.categoria}<select name="categoria">${catOpts(x?.categoria || "")}</select></label>
        <label>${z.fecha}<input name="fecha" type="date" required value="${x ? x.fecha : m === mesDe(today()) ? today() : m + "-01"}"></label>
        <div class="gbtns">${x ? `<button type="button" class="link" style="color:var(--late);margin-right:auto" data-act="finDelMov" data-id="${x._id}">${T().borrar}</button>` : ""}<button type="button" class="ghost" data-act="finCerrar">${z.cerrar}</button><button class="primary">${z.guardar}</button></div>
      </form></div></div>`;
  }
  function cerrar() { document.activeElement?.blur?.(); state.finHoja = null; document.body.classList.remove("lock"); render(); }
  function abrir(id) { state.finHoja = id; state.finHojaNueva = true; render(); state.finHojaNueva = false; setTimeout(() => document.querySelector(".gpanel input")?.focus({ preventScroll: true }), 60); }
  function csv() {
    const z = Z(), m = mesActual(), c = v => { const t = String(v ?? ""), s = /^[=+\-@\t\r]/.test(t) ? "'" + t : t; return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const filas = [z.cab, ...movsMes(m).slice().reverse().map(x => [x.fecha, x.nota || "", catNombre(x.categoria), x.monto, moneda()])];
    // Punto y coma y BOM: así Excel en español lo abre en columnas y con tildes.
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + filas.map(f => f.map(c).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = `way-${T().fin.tab.toLowerCase()}-${m}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function onClick(act, b) {
    const F = L(), m = mesActual();
    if (act === "finNoop") return true;
    if (act === "finOcultar") {
      oculto = !oculto; try { localStorage.setItem(OCULTO, oculto ? "1" : "0"); } catch (e) {}
      marcarOculto(); render(); document.querySelector("[data-act=finOcultar]")?.focus(); return true;
    }
    if (act === "finNuevo") { abrir("nuevo"); return true; }
    if (act === "finEdit") { abrir(b.dataset.id); return true; }
    if (act === "finCerrar") { cerrar(); return true; }
    if (act === "finTodos") { state.finTodos = true; filtrar(); return true; }
    if (act === "finCsv") { csv(); return true; }
    if (act === "finDelMov") { const x = state.data.fin_movs[b.dataset.id]; state.finHoja = null; store().remove("fin_movs", x._id); cerrar(); toast(Z().borrado, () => store().save("fin_movs", x)); return true; }
    if (act === "finPagar") { const p = porPagar(m).find(q => q.id === b.dataset.id && q.tipo === b.dataset.tipo); if (!p) return true;
      nuevoMov({ monto: p.monto, categoria: p.cat, nota: p.tipo === "fijo" ? p.nombre : `${F.pagoDeuda}: ${p.nombre}`, [p.tipo === "fijo" ? "fijoId" : "deudaId"]: p.id, fecha: m === mesDe(today()) ? today() : p.fecha || `${m}-01` }); toast(Z().registrado(fmt(p.monto))); return true; }
    if (act === "finMes") { state.finQ = ""; state.finCat = "*"; state.finMes = mesMover(m, +b.dataset.n); render(); return true; }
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
    else if (kind === "finMov") {
      const x = f?.dataset.id && state.data.fin_movs[f.dataset.id]; if (!num(v.monto)) return "keep";
      if (x) { const { actualizado, ...resto } = x; store().save("fin_movs", { ...resto, monto: num(v.monto), categoria: v.categoria || "", nota: (v.nota || "").trim(), fecha: v.fecha || x.fecha, mes: mesDe(v.fecha || x.fecha) }); }
      else nuevoMov({ monto: v.monto, categoria: v.categoria, nota: v.nota, fecha: v.fecha || fecha });
      if (state.finHoja) { state.finHoja = null; document.body.classList.remove("lock"); toast(x ? Z().guardado : Z().registrado(fmt(num(v.monto)))); }
    }
    else if (kind === "finIngreso") guardarMes(m, dm => ({ ingresos: { ...(dm.ingresos || {}), [newId()]: { nombre: v.nombre.trim(), monto: num(v.monto) } } }));
    else if (kind === "finFijo") store().save("fin_fijos", { _id: newId(), nombre: v.nombre.trim(), monto: num(v.monto), dia: Number(v.dia) || 1, categoria: v.categoria || "", creado: Date.now() });
    else if (kind === "finDeuda") store().save("fin_deudas", { _id: newId(), nombre: v.nombre.trim(), saldoInicial: num(v.saldo), cuota: num(v.cuota), tasa: Number(v.tasa) || 0, dia: Number(v.dia) || 0, creado: Date.now() });
    else if (kind === "finPagoDeuda") { const d = state.data.fin_deudas[f.dataset.id]; nuevoMov({ monto: v.monto, categoria: catPorClave("deudas"), nota: `${F.pagoDeuda}: ${d?.nombre || ""}`, deudaId: f.dataset.id, fecha }); }
    else if (kind === "finAhorro") store().save("fin_ahorros", { _id: newId(), nombre: v.nombre.trim(), meta: num(v.meta), inicial: num(v.inicial), creado: Date.now() });
    else if (kind === "finAporte") { const a = state.data.fin_ahorros[f.dataset.id]; nuevoMov({ monto: v.monto, categoria: catPorClave("ahorro"), nota: `${F.aporte}: ${a?.nombre || ""}`, ahorroId: f.dataset.id, fecha }); }
    else return false;
    return true;
  }

  function onChange(el) {
    if (el.dataset.fin === "moneda") { try { localStorage.setItem("wayapp_moneda", el.value); } catch (e) {} render(); return true; }
    if (el.dataset.fin === "filtro") { state.finCat = el.value; el.blur(); render(); filtrar(); return true; }
    if (el.dataset.fin === "limite") { const cat = el.dataset.cat, val = num(el.value); guardarMes(mesActual(), dm => { const l = { ...(dm.limites || {}) }; if (val) l[cat] = val; else delete l[cat]; return { limites: l }; }); return true; }
    return false;
  }

  return { view, onClick, onSubmit, onChange, resumen, fmt, fmtReal, porPagar, despues: filtrar };
}
