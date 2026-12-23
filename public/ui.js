// Piezas comunes de interfaz: íconos, encabezado de sección, estados vacíos y gráficas con lectura al pasar el mouse o el dedo.
const P = {
  // Navegación y acciones
  mas: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z", izq: "M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z", der: "M8.59 16.59 10 18l6-6-6-6-1.41 1.41L13.17 12z",
  buscar: "M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  descargar: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z", editar: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  ok: "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z", play: "M8 5v14l11-7z", girar: "M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8A5.87 5.87 0 0 1 6 12c0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z",
  ojo: "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z",
  ojoNo: "M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z",
  // Estado
  racha: "M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z",
  trofeo: "M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z",
  idea: "M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z",
  sube: "m16 6 2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z", baja: "m16 18 2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z",
  reloj: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
  fecha: "M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10z", mic: "M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z",
  lista: "M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z", libro: "M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z",
  gym: "M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z",
  idioma: "M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z",
  trabajo: "M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z",
  personal: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  // Categorías de gasto
  vivienda: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z", mercado: "M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42a.25.25 0 0 1-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z",
  transporte: "M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z",
  servicios: "M7 2v11h3v9l7-12h-4l4-8z", salud: "M19 3H5c-1.1 0-1.99.9-1.99 2L3 19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z", educacion: "M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3 1 9l11 6 9-4.91V17h2V9L12 3z",
  ocio: "M22 10V6c0-1.11-.9-2-2-2H4c-1.1 0-1.99.89-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2zm-9 7.5h-2v-2h2v2zm0-4.5h-2v-2h2v2zm0-4.5h-2v-2h2v2z",
  ropa: "M16 6V4c0-2.21-1.79-4-4-4S8 1.79 8 4v2H4v14c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6h-4zm-6-2c0-1.1.9-2 2-2s2 .9 2 2v2h-4V4zm0 7c0 .55-.45 1-1 1s-1-.45-1-1V9h2v2zm6 0c0 .55-.45 1-1 1s-1-.45-1-1V9h2v2z",
  deudas: "M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z", ahorro: "M4 10h3v7H4zM10.5 10h3v7h-3zM2 19h20v3H2zM17 10h3v7h-3zM12 1 2 6v2h20V6z",
  otros: "M12 2l-5.5 9h11L12 2zm5.5 11a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM3 21.5h8v-8H3v8z",
  // Clima
  sol: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.22 5.64l1.42-1.42 2.12 2.12-1.42 1.42zM16.24 17.66l1.42-1.42 2.12 2.12-1.42 1.42zM16.24 6.34l2.12-2.12 1.42 1.42-2.12 2.12zM4.22 18.36l2.12-2.12 1.42 1.42-2.12 2.12z",
  nube: "M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.99 5.99 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z", lluvia: "M12 2.69 6.34 8.35a8 8 0 1 0 11.32 0z", rayo: "M7 2v11h3v9l7-12h-4l4-8z",
};
export const icon = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${P[n] || P.otros}"/></svg>`;
export const hasIcon = n => !!P[n];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const pageHead = (title, sub = "", actions = "") => `<div class="phead"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${actions ? `<div class="pacts">${actions}</div>` : ""}</div>`;
export const vacio = (ico, title, text = "", action = "") => `<div class="blank"><span class="bico">${icon(ico, 24)}</span><b>${title}</b>${text ? `<span>${text}</span>` : ""}${action}</div>`;
// Formulario que se abre bajo demanda: la lista queda limpia y el "Agregar" siempre está en el mismo lugar.
export const plegable = (label, form) => `<details class="adder"><summary>${icon("mas", 18)}${label}</summary>${form}</details>`;
export const variacion = (now, prev, { alza = "mal" } = {}) => { if (!prev) return ""; const p = Math.round((now - prev) / prev * 100); if (!p) return `<span class="delta">=</span>`; const sube = p > 0; return `<span class="delta ${sube === (alza === "mal") ? "mal" : "bien"}">${icon(sube ? "sube" : "baja", 14)}${Math.abs(p)} %</span>`; };

/* ---------- Gráficas ---------- */
// Tope del eje: 1, 2, 2.5 o 5 × 10ⁿ, para que las marcas sean números redondos.
export function tope(v) { if (!(v > 0)) return 1; const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 3, 4, 5, 6, 8, 10].find(k => k * e >= v) * e; }
// series: [{ nombre, vals (null = sin dato), clase: "a" | "b" | "c", area }]. etq: texto de cada punto en la lectura. marcas: [[índice, texto]].
export function lineas({ series, etq, marcas = [], fmt, corto = fmt, alto = 180, desde0 = true, leyenda = series.length > 1, resumen = "" }) {
  const all = series.flatMap(s => s.vals).filter(v => v != null); if (!all.length) return "";
  const n = etq.length, mx = Math.max(...all), mn = Math.min(...all);
  let lo = 0, hi = tope(mx); if (!desde0) { const r = (mx - mn) || Math.abs(mx) * 0.1 || 1; lo = Math.max(0, mn - r * 0.35); hi = mx + r * 0.25; }
  const X = i => n < 2 ? 50 : i / (n - 1) * 100, Y = v => 100 - (v - lo) / (hi - lo) * 100;
  const paths = series.map(s => {
    const pts = s.vals.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!pts.length) return "";
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2)).join("");
    return `${s.area ? `<path class="ar ${s.clase}" d="${d}L${pts.at(-1)[0]} 100L${pts[0][0]} 100Z"/>` : ""}<path class="ln ${s.clase}" d="${d}" vector-effect="non-scaling-stroke"/>`;
  }).join("");
  const fin = series.map(s => { let i = s.vals.length - 1; while (i >= 0 && s.vals[i] == null) i--; return i < 0 || s.clase === "b" ? "" : `<i class="pt ${s.clase}" style="left:${X(i)}%;top:${Y(s.vals[i])}%"></i>`; }).join("");
  const data = esc(JSON.stringify({ etq, x: etq.map((_, i) => X(i)), s: series.map(s => ({ n: s.nombre, c: s.clase, v: s.vals.map(v => v == null ? null : fmt(v)), y: s.vals.map(v => v == null ? null : Y(v)) })) }));
  return `<figure class="chart">${leyenda ? `<figcaption>${series.map(s => `<span><i class="lg ${s.clase}"></i>${esc(s.nombre)}</span>`).join("")}</figcaption>` : ""}
    <div class="plot" style="height:${alto}px" data-chart="${data}" tabindex="0" role="img" aria-label="${esc(resumen || series.map(s => s.nombre).join(", "))}">
      ${[0, 0.5, 1].map(k => `<span class="yt" style="bottom:${k * 100}%">${corto(lo + (hi - lo) * k)}</span>`).join("")}
      <div class="lz"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[0, 50, 100].map(y => `<line x1="0" x2="100" y1="${y}" y2="${y}" class="gr" vector-effect="non-scaling-stroke"/>`).join("")}${paths}</svg>${fin}<div class="cur" hidden></div><div class="tip" hidden></div></div></div>
    <div class="xt">${marcas.map(([i, t]) => `<span style="left:${X(i)}%">${esc(t)}</span>`).join("")}</div></figure>`;
}
// Barras agrupadas por período. grupos: [{ etq, vals: [..], hoy }] · series: [{ nombre, clase }]
export function barras({ grupos, series, fmt, corto = fmt, alto = 160 }) {
  const hi = tope(Math.max(0, ...grupos.flatMap(g => g.vals)));
  return `<figure class="chart">${series.length > 1 ? `<figcaption>${series.map(s => `<span><i class="lg sq ${s.clase}"></i>${esc(s.nombre)}</span>`).join("")}</figcaption>` : ""}
    <div class="plot bp" style="height:${alto}px">${[0, 0.5, 1].map(k => `<span class="yt" style="bottom:${k * 100}%">${corto(hi * k)}</span>`).join("")}
      <div class="lz">${[0, 50, 100].map(y => `<i class="hl" style="bottom:${y}%"></i>`).join("")}<div class="bgs">${grupos.map((g, i) => `<div class="bg${g.hoy ? " hoy" : ""}" tabindex="0" style="--i:${i}"><div class="bs">${g.vals.map((v, j) => `<i class="${series[j].clase}" style="height:${v > 0 ? Math.max(1.5, v / hi * 100) : 0}%"></i>`).join("")}</div>
        <div class="tip st"><b>${esc(g.titulo || g.etq)}</b>${g.vals.map((v, j) => `<span><i class="lg sq ${series[j].clase}"></i>${esc(series[j].nombre)}<em>${fmt(v)}</em></span>`).join("")}${g.nota ? `<small>${esc(g.nota)}</small>` : ""}</div>${grupos.length > 6 && (grupos.length - 1 - i) % 2 ? "" : `<span class="bx">${esc(g.etq)}</span>`}</div>`).join("")}</div></div></div></figure>`;
}
// Lectura de las líneas: guía vertical y valores del punto más cercano (mouse, dedo o flechas).
function leer(plot, i) {
  const d = plot._d || (plot._d = JSON.parse(plot.dataset.chart)); i = Math.max(0, Math.min(d.etq.length - 1, i)); plot._i = i;
  const cur = plot.querySelector(".cur"), tip = plot.querySelector(".tip"); cur.hidden = tip.hidden = false; cur.style.left = d.x[i] + "%";
  cur.innerHTML = d.s.map(s => s.y[i] == null ? "" : `<i class="pt ${s.c}" style="top:${s.y[i]}%"></i>`).join("");
  tip.innerHTML = `<b>${esc(d.etq[i])}</b>` + d.s.map(s => s.v[i] == null ? "" : `<span><i class="lg ${s.c}"></i>${esc(s.n)}<em>${esc(s.v[i])}</em></span>`).join("");
  tip.style.left = d.x[i] + "%"; tip.classList.toggle("flip", d.x[i] > 55);
}
const apagar = p => { p.querySelector(".cur").hidden = p.querySelector(".tip").hidden = true; };
if (typeof document !== "undefined") {
  document.addEventListener("pointermove", e => {
    const p = e.target.closest?.(".plot[data-chart]"); document.querySelectorAll(".plot[data-chart]").forEach(o => { if (o !== p && !o.querySelector(".tip").hidden && o !== document.activeElement) apagar(o); }); if (!p) return;
    const r = p.querySelector(".lz").getBoundingClientRect(), d = p._d || (p._d = JSON.parse(p.dataset.chart)); leer(p, Math.round((e.clientX - r.left) / r.width * (d.etq.length - 1)));
  }, { passive: true });
  document.addEventListener("keydown", e => { const p = e.target.closest?.(".plot[data-chart]"); if (!p) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); leer(p, (p._i ?? 0) + k); } else if (e.key === "Escape") apagar(p); });
  document.addEventListener("focusout", e => { const p = e.target.closest?.(".plot[data-chart]"); if (p) apagar(p); });
}
