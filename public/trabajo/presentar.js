// Vista "Presentar": prepara y proyecta el roadmap en láminas, con lenguaje de negocio.
// Nunca muestra comentarios internos, notas ni códigos de tareas.
export const EVIDENCIA = { hipotesis: "Por comprobar", implementado: "Implementado, en medición", medido: "Medido y validado" };
export const CAMPOS = [["valor", "qué gana el negocio"], ["problema", "problema"], ["propuesta", "propuesta"], ["kpi", "indicador"], ["base", "valor de hoy"], ["meta", "meta"], ["decision", "decisión que pides"]];
export const faltantes = it => CAMPOS.filter(([k]) => !String(it.caso?.[k] ?? "").trim()).map(([, l]) => l);
const TRI = ["Ene a mar", "Abr a jun", "Jul a sep", "Oct a dic"];

export function crearPresentar(ctx) {
  const { state, esc, st, sorted, planAt, realNow, monthEnd, dayNum, todayIso, fmtDate, pct, sortTasks, taskState, MESES } = ctx;
  const cfg = () => ({ titulo: `Roadmap ${state.year}`, mensaje: "", modo: "gerencia", nombre: state.user?.displayName || "", ...state.cfg });
  const activos = () => sorted(state.items).filter(i => i.estado !== "Cancelado");
  const banderas = () => activos().filter(i => i.bandera);
  const porFrente = () => { const g = {}; activos().forEach(i => (g[i.frente || "Sin frente"] ??= []).push(i)); return Object.entries(g); };

  function vista() {
    const c = cfg(), b = banderas(), a = activos();
    const revisar = [];
    if (!c.mensaje.trim()) revisar.push(`<li>Escribe tu mensaje central. Es lo primero que van a leer.</li>`);
    if (!b.length) revisar.push(`<li>Marca de 1 a 3 proyectos bandera con la estrella. Cada uno tendrá su propia lámina.</li>`);
    if (b.length > 3) revisar.push(`<li>Tienes ${b.length} proyectos bandera. Con más de 3 se pierde el foco.</li>`);
    if (a.length > 10) revisar.push(`<li>Son ${a.length} proyectos. Agruparlos en unos 8 se entiende mejor.</li>`);
    b.forEach(i => { const f = faltantes(i); if (f.length) revisar.push(`<li><button class="lnk" data-edit="${i._id}">${esc(i.nombre)}</button><div>Falta: ${esc(f.join(", "))}</div></li>`); });
    if (!a.some(i => i.caso?.decision)) revisar.push(`<li>Ningún proyecto pide una decisión. Agrega al menos una para cerrar la reunión con un acuerdo.</li>`);
    return `<div class="pr-grid"><section class="panel"><div class="ph"><h3>Tu presentación</h3></div>
      <div class="fg">
        <div class="f full"><label for="cfTitulo">Título</label><input id="cfTitulo" data-cfg="titulo" value="${esc(c.titulo)}"></div>
        <div class="f full"><label for="cfMensaje">Mensaje central</label><textarea id="cfMensaje" data-cfg="mensaje" rows="3" placeholder="Qué problema del negocio resuelves y cómo lo vas a demostrar">${esc(c.mensaje)}</textarea></div>
        <div class="f"><label for="cfNombre">Presenta</label><input id="cfNombre" data-cfg="nombre" value="${esc(c.nombre)}"></div>
        <div class="f"><label for="cfModo">Reunión</label><select id="cfModo" data-cfg="modo"><option value="gerencia" ${c.modo === "gerencia" ? "selected" : ""}>Aprobar el roadmap</option><option value="seguimiento" ${c.modo === "seguimiento" ? "selected" : ""}>Mostrar avance</option></select></div>
      </div>
      <div class="acts"><span class="pr-n">${laminas().length} láminas</span><div style="display:flex;gap:8px"><button class="ghost" data-act="pdf">Guardar PDF</button><button class="primary" data-act="present">Presentar</button></div></div></section>
      <section class="panel"><div class="ph"><h3>Antes de presentar</h3></div>${revisar.length ? `<ul class="pr-rev">${revisar.join("")}</ul>` : `<p class="pr-ok">Todo listo: cada proyecto bandera tiene problema, indicador, meta y decisión.</p>`}</section></div>
      <section class="group" style="margin-top:18px"><h2>Proyectos bandera <span class="cnt">${b.length}</span></h2><div class="tasks">${a.map(i => `<div class="task"><button class="star ${i.bandera ? "on" : ""}" data-star="${i._id}" aria-pressed="${!!i.bandera}" aria-label="Proyecto bandera: ${esc(i.nombre)}">${ctx.STAR}</button>
        <div class="body" data-edit="${i._id}"><div class="tn">${esc(i.nombre)}</div><div class="tm"><span>${esc(i.caso?.valor || "Sin mensaje de valor todavía")}</span></div></div><span class="tav" style="width:auto">${CAMPOS.length - faltantes(i).length} de ${CAMPOS.length}</span></div>`).join("")}</div></section>`;
  }

  function curva() {
    const pts = [[0, planAt(Date.UTC(state.year, 0, 1) / 864e5) ?? 0], ...MESES.map((_, k) => [k + 1, planAt(monthEnd(state.year, k)) ?? 0])].map(([x, v]) => [x / 12 * 1280, 650 - v * 420]);
    const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
    let d = `M${pts[0]}`; for (let i = 0; i < pts.length - 1; i++) { const [a, b, e, f] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; d += `C${b[0] + (e[0] - a[0]) / 6},${b[1] + (e[1] - a[1]) / 6} ${e[0] - (f[0] - b[0]) / 6},${e[1] - (f[1] - b[1]) / 6} ${e}`; }
    return `<svg class="s-curva" viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L1280,720L0,720Z" class="a"/><path d="${d}" class="l"/></svg>`;
  }
  function calendario() {
    const y0 = Date.UTC(state.year, 0, 1) / 864e5, y1 = Date.UTC(state.year + 1, 0, 1) / 864e5, t = dayNum(todayIso());
    const hoy = t >= y0 && t < y1 ? `<i class="s-hoy" style="left:${(t - y0) / (y1 - y0) * 100}%"></i>` : "";
    return `<div class="s-cal"><div></div><div class="s-tri">${TRI.map(q => `<span>${q}</span>`).join("")}</div>${porFrente().map(([f, its]) => `<div class="s-fr">${esc(f)}</div>${its.map(i => {
      const s = st(i), a = s.inicio == null ? null : Math.max(s.inicio, y0), b = s.fin == null ? null : Math.min(s.fin + 1, y1);
      return `<div class="s-nm">${esc(i.nombre)}</div><div class="s-ln">${a != null && b > a ? `<b class="${i.bandera ? "f" : ""}" style="left:${(a - y0) / (y1 - y0) * 100}%;width:${(b - a) / (y1 - y0) * 100}%"></b>` : ""}${hoy}</div>`; }).join("")}`).join("")}</div>
      <p class="s-pie"><b class="k f"></b> Proyecto bandera <b class="k"></b> Otros proyectos</p>`;
  }
  const lam = (t, cuerpo, cls = "") => `<section class="slide ${cls}"><div class="s-in">${t ? `<h2>${t}</h2>` : ""}${cuerpo}</div></section>`;
  function laminas() {
    const c = cfg(), out = [], seg = c.modo === "seguimiento";
    out.push(lam("", `<h1>${esc(c.titulo)}</h1>${c.mensaje ? `<p class="s-msg">${esc(c.mensaje)}</p>` : ""}<p class="s-aut">${esc(c.nombre)}<br>${esc(fmtDate(todayIso()))}</p>${curva()}`, "s-cover"));
    if (seg) {
      const r = realNow(), p = planAt(dayNum(todayIso())), ids = new Set(activos().map(i => i._id));
      const ts = sortTasks(state.tasks.filter(t => ids.has(t.proyecto))), h = dayNum(todayIso());
      const hechas = ts.filter(t => taskState(t) === "done").slice(-5).reverse(), sig = ts.filter(t => taskState(t) !== "done" && dayNum(t.fin) >= h).slice(0, 5), venc = ts.filter(t => taskState(t) === "late").slice(0, 3);
      const li = (l, vacio) => l.length ? `<ul>${l.map(t => `<li>${esc(t.nombre)}<small>${esc(fmtDate(t.fin))}</small></li>`).join("")}</ul>` : `<p>${vacio}</p>`;
      const dv = r == null || p == null ? null : Math.round((r - p) * 100);
      out.push(lam(dv == null ? "Avance" : dv >= 0 ? `Vamos en ${pct(r)}, al día con el plan` : `Vamos en ${pct(r)}, ${-dv} ${dv === -1 ? "punto" : "puntos"} por debajo del plan`,
        `<div class="s-col${venc.length ? "3" : "2"}"><div><h3>Terminado</h3>${li(hechas, "Aún sin tareas terminadas.")}</div><div><h3>Sigue</h3>${li(sig, "Sin tareas próximas.")}</div>${venc.length ? `<div><h3>Necesita atención</h3>${li(venc, "")}</div>` : ""}</div>`));
    }
    const g = porFrente(), n = activos().length;
    if (!seg) out.push(lam(`${n} ${n === 1 ? "proyecto" : "proyectos"} en ${g.length} ${g.length === 1 ? "frente" : "frentes"}`, `<div class="s-port">${g.map(([f, its]) => `<div class="s-f"><h3>${esc(f)}</h3><div style="--n:${Math.min(3, Math.max(2, its.length))}">${its.map(i => `<p><b>${esc(i.nombre)}</b>${i.caso?.valor ? `<span>${esc(i.caso.valor)}</span>` : ""}</p>`).join("")}</div></div>`).join("")}</div>`));
    out.push(lam(`Calendario ${state.year}`, calendario()));
    banderas().forEach(i => { const k = i.caso || {}, s = st(i);
      out.push(lam(esc(i.nombre), `${k.valor ? `<p class="s-valor">${esc(k.valor)}</p>` : ""}<div class="s-col2 s-caso"><div>${k.problema ? `<h3>Qué pasa hoy</h3><p>${esc(k.problema)}</p>` : ""}${k.propuesta ? `<h3>Qué proponemos</h3><p>${esc(k.propuesta)}</p>` : ""}</div>
        <div>${k.kpi ? `<h3>Cómo sabremos que funcionó</h3><p>${esc(k.kpi)}</p><dl><div><dt>Hoy</dt><dd>${esc(k.base || "Por medir")}</dd></div><div><dt>Meta</dt><dd>${esc(k.meta || "Por acordar")}</dd></div>${k.actual ? `<div><dt>Resultado</dt><dd>${esc(k.actual)}</dd></div>` : ""}</dl><p class="s-ev ${esc(k.evidencia || "hipotesis")}">${EVIDENCIA[k.evidencia] || EVIDENCIA.hipotesis}${k.validador ? `. Valida: ${esc(k.validador)}` : ""}</p>` : ""}${s.fin != null ? `<h3>Cierre previsto, con medición</h3><p>${esc(fmtDate(s.finIso))}</p>` : ""}</div></div>`)); });
    const dec = activos().filter(i => i.caso?.decision).sort((a, b) => !!b.bandera - !!a.bandera).slice(0, 4);
    if (dec.length) out.push(lam("Lo que necesito de esta reunión", `<div class="s-dec">${dec.map(i => `<div><p>${esc(i.caso.decision)}</p><small>${esc(i.nombre)}</small></div>`).join("")}</div>`));
    return out;
  }

  let deck = null, idx = 0;
  const ajustar = s => { const x = s.querySelector(".s-in"); x.style.fontSize = "";
    if (getComputedStyle(x).overflowY === "auto") return;
    const sobra = () => { const lim = x.getBoundingClientRect().bottom - parseFloat(getComputedStyle(x).paddingBottom) + 1; return [...x.querySelectorAll("p,li,h3,.s-nm,small")].some(e => e.getBoundingClientRect().bottom > lim); };
    for (let f = .96; f > .55 && sobra(); f -= .04) x.style.fontSize = f + "em"; };
  function ir(n) { const all = deck.querySelectorAll(".slide"); idx = Math.max(0, Math.min(all.length - 1, n)); all.forEach((s, i) => s.classList.toggle("on", i === idx)); ajustar(all[idx]);
    deck.querySelector(".d-n").textContent = `${idx + 1} de ${all.length}`; deck.querySelector("[data-d=prev]").disabled = !idx; deck.querySelector("[data-d=next]").disabled = idx === all.length - 1; }
  function tecla(e) { if (["ArrowRight", "PageDown", " ", "ArrowDown"].includes(e.key)) { e.preventDefault(); ir(idx + 1); } else if (["ArrowLeft", "PageUp", "ArrowUp"].includes(e.key)) { e.preventDefault(); ir(idx - 1); } else if (e.key === "Escape") cerrar(); else if (e.key === "Home") ir(0); else if (e.key === "End") ir(1e3); }
  const alto = () => deck && ir(idx), pantalla = () => { if (deck && !document.fullscreenElement && deck.dataset.full) cerrar(); };
  function cerrar() { if (!deck) return; const d = deck; deck = null; d.remove(); removeEventListener("keydown", tecla); removeEventListener("resize", alto); document.removeEventListener("fullscreenchange", pantalla); document.body.style.overflow = ""; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.querySelector('[data-act="present"]')?.focus(); }
  function montar() { cerrar(); idx = 0; deck = document.createElement("div"); deck.className = "deck"; deck.setAttribute("role", "dialog"); deck.setAttribute("aria-label", "Presentación");
    deck.innerHTML = laminas().join("") + `<div class="d-bar"><button data-d="prev" aria-label="Anterior">‹</button><span class="d-n" aria-live="polite"></span><button data-d="next" aria-label="Siguiente">›</button><button data-d="x">Salir</button></div>`;
    document.body.appendChild(deck); document.body.style.overflow = "hidden";
    deck.addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (b) { if (b.dataset.d === "x") cerrar(); else ir(idx + (b.dataset.d === "next" ? 1 : -1)); } else if (e.target.closest(".slide")) ir(idx + (e.clientX < innerWidth / 3 ? -1 : 1)); });
    addEventListener("keydown", tecla); addEventListener("resize", alto); ir(0); }
  function presentar() { montar(); document.addEventListener("fullscreenchange", pantalla); const d = deck; d.requestFullscreen?.().then(() => { d.dataset.full = 1; }).catch(() => {}); }
  function pdf() { montar(); deck.classList.add("printing"); deck.querySelectorAll(".slide").forEach(ajustar); const fin = () => { removeEventListener("afterprint", fin); cerrar(); }; addEventListener("afterprint", fin); setTimeout(() => print(), 150); }
  return { vista, presentar, pdf, cfg };
}
