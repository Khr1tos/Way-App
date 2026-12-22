// Maniquí anatómico 3D del Gimnasio.
// Modelo: human-muscle-rig (261 músculos, 76 articulaciones) © 2026 Robin Neubauer, CC BY 4.0,
// adaptado de BodyParts3D © The Database Center for Life Science, CC BY 4.0. Ver /models/NOTICE.md.
// Un solo renderer WebGL dibuja todas las tarjetas: en cada cuadro pone al maniquí en la pose del ejercicio,
// muestra su equipo, renderiza y copia la imagen al <canvas> 2D de esa tarjeta.
// Músculos: la paleta del modelo tiene una celda por músculo; los que trabaja el ejercicio se pintan en púrpura y brillan.
// Ángulos con nombre (grados), positivos hacen lo que dice el nombre en ambos lados:
//   arm [flexión, abducción, horizontal, rotación] · el codo · sup supinación (0 palmas al frente, -80 neutro, -150 palmas atrás)
//   wr [flexión, desviación] · hip [flexión, abducción, rotación] · kn rodilla · an dorsiflexión · sp columna · pv pelvis · nk cuello
//   sc [protracción, elevación, rotación superior] · grip dedos · root [flexión, inclinación lateral, giro]
// Anclaje: at = posición de la pelvis · floor = piso a esa altura · grip = manos a esa altura (barra).
let T = null;
const D = Math.PI / 180, VER = "?v=11";

/* ---------- Ejercicios ---------- */
const SEAT = { hip: [88, 4, 0], kn: [88] }, SITAT = [0, 0.565, 0.02];
const EX = {
  // De pie, para el mapa corporal de la semana (no es un ejercicio).
  _cuerpo: { cam: "map", eq: [], hold: "none", floor: 0, base: { grip: 0.25, sup: -30, arm: [0, 13, 0, 0], el: 8, hip: [0, 5, 0] }, A: {}, B: {}, musc: [] },
  press_inclinado: { cam: "side", eq: ["incline:35"], hold: "db", at: [0, 0.535, -0.03], root: [-55], base: { hip: [42, 6, 0], kn: [95], grip: 1 },
    A: { arm: [12, 72, 0, 0], el: 100, sup: -40 }, B: { arm: [86, 14, 0, 0], el: 6, sup: -40 }, musc: ["chest", "shoulders", "triceps"] },
  press_banca: { cam: "side", eq: ["bench"], hold: "bar", at: [0, 0.515, 0.2], root: [-90], base: { hip: [-18, 10, 0], kn: [88], an: 10, grip: 1, sup: -120 },
    A: { arm: [10, 75, 0, 0], el: 95 }, B: { arm: [88, 16, 0, 0], el: 4 }, musc: ["chest", "triceps", "shoulders"] },
  peck_deck: { cam: "front", eq: ["seat", "flytop"], hold: "fly", at: SITAT, base: { ...SEAT, grip: 1, sup: -80 },
    A: { arm: [0, 82, -12, 0], el: 25 }, B: { arm: [0, 82, 80, 0], el: 25 }, musc: ["chest"] },
  ext_overhead: { cam: "side", eq: ["cableLow:0,0.3,-0.7"], hold: "rope", floor: 0, root: [10], base: { hipR: [-14, 3, 0], hipL: [10, 3, 0], knL: [8], knR: [4], grip: 1, sup: -80 },
    A: { arm: [168, 6, 0, 0], el: 125 }, B: { arm: [165, 6, 0, 0], el: 6 }, musc: ["triceps"] },
  pushdown: { cam: "side", eq: ["cableTop:0,2.15,0.42"], hold: "cbar", floor: 0, base: { pv: 10, hip: [4, 3, 0], kn: [8], grip: 1, sup: -150 },
    A: { arm: [16, 6, 0, 0], el: 105 }, B: { arm: [4, 6, 0, 0], el: 4 }, musc: ["triceps"] },
  fondos: { cam: "side", eq: ["dipbars"], hold: "none", grip: [1.15, 0.05], base: { pv: 12, hip: [22, 3, 0], kn: [80], grip: 1, sup: -80 },
    A: { arm: [-58, 14, 0, 0], el: 85 }, B: { arm: [-10, 14, 0, 0], el: 4 }, musc: ["triceps", "chest"] },
  caminadora: { cam: "side", eq: ["treadmill"], hold: "none", floor: 0.11, period: 0.9, base: { pv: 6, grip: 0.4, sup: -80 },
    A: { hipL: [30, 0, 0], hipR: [-22, 0, 0], knL: [20], knR: [60], anL: 5, anR: -20, armL: [-30, 6, 0, 0], armR: [30, 6, 0, 0], elL: 80, elR: 90 },
    B: { hipL: [-22, 0, 0], hipR: [30, 0, 0], knL: [60], knR: [20], anL: -20, anR: 5, armL: [30, 6, 0, 0], armR: [-30, 6, 0, 0], elL: 90, elR: 80 }, musc: ["quads", "calves", "glutes", "hamstrings"] },
  jalon: { cam: "back", eq: ["stool", "cableTop:0,2.3,0.12,0.5"], hold: "lbar", at: SITAT, root: [-8], base: { ...SEAT, grip: 1, sup: -150 },
    A: { arm: [0, 162, 0, 0], el: 4 }, B: { arm: [0, 80, 0, 0], el: 105, armR: [0, 80, 0, 0] }, musc: ["lats", "biceps", "upper_back"] },
  remo_polea: { cam: "side", eq: ["floorseat", "cableLow:0,0.45,1.15"], hold: "handles", at: [0, 0.5, 0], base: { hip: [80, 6, 0], kn: [22], an: 5, grip: 1, sup: -80 },
    A: { sp: 30, pv: 12, arm: [80, 8, 0, 0], el: 4 }, B: { sp: -6, pv: -6, arm: [-28, 10, 0, 0], el: 100, sc: [-15, 0, 0] }, musc: ["lats", "upper_back", "traps", "biceps"] },
  pullover_polea: { cam: "side", eq: ["cableTop:0,2.2,0.75"], hold: "cbar", floor: 0, base: { pv: 28, hip: [24, 3, 0], kn: [12], grip: 1, sup: -150 },
    A: { arm: [150, 8, 0, 0], el: 10 }, B: { arm: [12, 8, 0, 0], el: 8 }, musc: ["lats"] },
  curl_inclinado: { cam: "side", eq: ["incline:45"], hold: "db", at: [0, 0.535, -0.04], root: [-45], base: { hip: [45, 6, 0], kn: [92], grip: 1, sup: 0 },
    A: { arm: [-40, 6, 0, 0], el: 4 }, B: { arm: [-40, 6, 0, 0], el: 128 }, musc: ["biceps"] },
  curl_predicador: { cam: "side", eq: ["seat", "preacher"], hold: "cbar", at: SITAT, base: { ...SEAT, sp: 14, grip: 1, sup: 0 },
    A: { arm: [52, 10, 0, 0], el: 18 }, B: { arm: [52, 10, 0, 0], el: 122 }, musc: ["biceps"] },
  curl_martillo: { cam: "three", eq: [], hold: "db", floor: 0, base: { grip: 1, sup: -85 },
    A: { arm: [0, 2, 0, 0], el: 5 }, B: { arm: [6, 2, 0, 0], el: 130 }, musc: ["biceps", "forearm_flexors"] },
  sentadilla: { cam: "three", eq: [], hold: "backbar", floor: 0, base: { arm: [0, 58, -52, 40], el: 120, sup: -150, grip: 1, hip: [0, 8, 0], an: 0 },
    A: {}, B: { pv: 38, hip: [108, 12, 0], kn: [118], an: 28, sp: 8 }, musc: ["quads", "glutes"] },
  rumano: { cam: "side", eq: [], hold: "bar", floor: 0, base: { grip: 1, sup: -150, arm: [0, 4, 0, 0] },
    A: {}, B: { pv: 62, hip: [56, 0, 0], kn: [16], arm: [52, 4, 0, 0], sp: 6 }, musc: ["hamstrings", "glutes", "lower_back"] },
  hip_thrust: { cam: "side", eq: ["benchside"], hold: "hipbar", base: { arm: [22, 24, 0, 0], el: 25, grip: 1, sup: -150 },
    A: { at: [0, 0.27, 0.05], root: [-60], hip: [62, 8, 0], kn: [78], an: 5 }, B: { at: [0, 0.5, 0], root: [-88], hip: [-2, 8, 0], kn: [92], an: 0 }, musc: ["glutes", "hamstrings"] },
  extension_cuad: { cam: "side", eq: ["seat", "legpad"], leg: 1, hold: "none", at: SITAT, base: { hip: [86, 4, 0], arm: [-10, 18, 0, 0], el: 30, grip: 0.8, sup: -80 },
    A: { kn: [88] }, B: { kn: [6] }, musc: ["quads"] },
  curl_femoral: { cam: "side", eq: ["seat", "legpad"], leg: -1, hold: "none", at: SITAT, base: { hip: [86, 4, 0], arm: [-10, 18, 0, 0], el: 30, grip: 0.8, sup: -80 },
    A: { kn: [6] }, B: { kn: [100] }, musc: ["hamstrings", "calves"] },
  gemelos: { cam: "side", eq: ["step"], hold: "db", floor: 0.12, base: { grip: 1, sup: -85, arm: [0, 2, 0, 0] },
    A: { an: 15 }, B: { an: -38 }, musc: ["calves"] },
  press_militar: { cam: "front", eq: ["seat"], hold: "db", at: SITAT, base: { ...SEAT, grip: 1, sup: 0 },
    A: { arm: [0, 84, 0, 90], el: 95 }, B: { arm: [0, 165, 0, 20], el: 8 }, musc: ["shoulders", "triceps"] },
  laterales: { cam: "front", eq: [], hold: "db", floor: 0, base: { grip: 1, sup: -85, pv: 4 },
    A: { arm: [4, 4, 0, 0], el: 12 }, B: { arm: [4, 84, 0, 0], el: 12 }, musc: ["shoulders"] },
  face_pull: { cam: "back", eq: ["cableTop:0,1.62,1.1"], hold: "rope", floor: 0, root: [-4], base: { hipR: [-12, 3, 0], hipL: [10, 3, 0], knL: [6], knR: [4], grip: 1, sup: -85 },
    A: { arm: [85, 8, 0, 0], el: 6 }, B: { arm: [0, 85, -10, 90], el: 100, sc: [-12, 0, 0] }, musc: ["shoulders", "upper_back", "traps"] },
  encogimientos: { cam: "front", eq: [], hold: "db", floor: 0, base: { grip: 1, sup: -85, arm: [0, 3, 0, 0] },
    A: { sc: [0, 0, 0] }, B: { sc: [0, 24, 0] }, musc: ["traps"] },
  curl_muneca: { cam: "side", eq: ["seat"], hold: "db", at: SITAT, base: { ...SEAT, sp: 25, pv: 10, arm: [32, 12, 0, 0], el: 78, sup: 0, grip: 1 },
    A: { wr: [-45, 0] }, B: { wr: [50, 0] }, musc: ["forearm_flexors"] },
  curl_muneca_inv: { cam: "side", eq: ["seat"], hold: "db", at: SITAT, base: { ...SEAT, sp: 25, pv: 10, arm: [32, 12, 0, 0], el: 78, sup: -165, grip: 1 },
    A: { wr: [45, 0] }, B: { wr: [-50, 0] }, musc: ["forearm_extensors"] },
  curl_inverso: { cam: "three", eq: [], hold: "bar", floor: 0, base: { grip: 1, sup: -155, arm: [0, 6, 0, 0] },
    A: { el: 5 }, B: { arm: [8, 6, 0, 0], el: 125 }, musc: ["forearm_extensors", "biceps"] },
  crunch_declinado: { cam: "side", eq: ["decline:20", "roller:0,0.76,0.78"], hold: "none", at: [0, 0.545, 0.1], root: [-110], base: { hip: [42, 6, 0], kn: [100], arm: [150, 40, 0, 0], el: 125, grip: 0.4, sup: -80 },
    A: {}, B: { sp: 60, pv: 22, nk: 20, hip: [64, 6, 0], at: [0, 0.505, 0.1] }, musc: ["abs", "obliques"] },
  elev_piernas_banco: { cam: "side", eq: ["bench"], hold: "none", at: [0, 0.515, -0.12], root: [-90], base: { arm: [-14, 14, 0, 0], el: 10, grip: 0.6, sup: -150 },
    A: { hip: [4, 3, 0], kn: [6] }, B: { hip: [88, 3, 0], kn: [10] }, musc: ["abs", "hip_flexors"] },
  elev_piernas: { cam: "three", eq: ["pullup"], hold: "none", grip: [2.22, 0], base: { arm: [178, 10, 0, 0], el: 0, grip: 1, sup: -150 },
    A: { hip: [4, 3, 0], kn: [8] }, B: { hip: [96, 3, 0], kn: [55] }, musc: ["abs", "hip_flexors"] },
};
// Músculos de la app (gym-data.js) → grupos del modelo.
// Un número es la celda de un músculo concreto (p. ej. 142 = pectoral mayor clavicular derecho).
const MUSC3D = { pecho: ["chest"], pecho_sup: [142, 143, 144, 145], triceps: ["triceps"], biceps: ["biceps"], hombro_ant: [180, 181], hombro_lat: [182, 183], hombro_post: [184, 185],
  dorsal: ["lats", "upper_back"], trapecio: ["traps"], braquial: [200, 201, 194, 195, 196, 197], antebrazo: ["forearm_flexors", "forearm_extensors"], cuadriceps: ["quads"], isquios: ["hamstrings"],
  gluteos: ["glutes"], gemelos: ["calves"], abdomen: ["abs", "obliques"], cardio: ["quads", "calves", "glutes", "hamstrings"] };

/* ---------- Ángulos con nombre → articulaciones ---------- */
const SIDES = [["r", "R"], ["l", "L"]];
function expand(p) {
  const o = {}, put = (j, d, v) => { if (v == null) return; (o[j] = o[j] || {})[d] = v; };
  for (const [s, S] of SIDES) {
    const g = k => p[k + S] ?? p[k];
    const arm = g("arm"); if (arm) ["flexion", "abduction", "horizontal", "rotation"].forEach((d, i) => put("upper_arm_" + s, d, arm[i]));
    put("forearm_" + s, "flexion", g("el")); put("radius_" + s, "supination", g("sup"));
    const wr = g("wr"); if (wr) { put("hand_" + s, "flexion", wr[0]); put("hand_" + s, "deviation", wr[1]); }
    const hip = g("hip"); if (hip) ["flexion", "abduction", "rotation"].forEach((d, i) => put("thigh_" + s, d, hip[i]));
    const kn = g("kn"); if (kn) { put("shin_" + s, "flexion", kn[0]); put("shin_" + s, "rotation", kn[1]); }
    put("foot_" + s, "dorsiflexion", g("an"));
    const sc = g("sc"); if (sc) ["protraction", "elevation", "upward"].forEach((d, i) => put("scapula_" + s, d, sc[i]));
    const gr = g("grip"); if (gr != null) {
      for (const f of ["index", "middle", "ring", "little"]) { put(f + "_01_" + s, "flexion", 55 * gr); put(f + "_02_" + s, "flexion", 75 * gr); put(f + "_03_" + s, "flexion", 45 * gr); }
      put("thumb_01_" + s, "flexion", 20 * gr); put("thumb_02_" + s, "flexion", 35 * gr); put("thumb_03_" + s, "flexion", 30 * gr);
    }
  }
  if (p.sp) for (let i = 1; i <= 5; i++) put("spine_0" + i, "flexion", p.sp / 5);
  if (p.nk) for (const j of ["neck_01", "neck_02", "head"]) put(j, "flexion", p.nk / 3);
  put("pelvis", "flexion", p.pv);
  if (p.root) ["flexion", "side_bend", "rotation"].forEach((d, i) => put("root", d, p.root[i]));
  return o;
}
const ease = t => 0.5 - 0.5 * Math.cos(t * Math.PI);
function mixPose(a, b, t) {
  const o = {};
  for (const j of new Set([...Object.keys(a), ...Object.keys(b)])) {
    o[j] = {}; const x = a[j] || {}, y = b[j] || {};
    for (const d of new Set([...Object.keys(x), ...Object.keys(y)])) o[j][d] = (x[d] ?? 0) + ((y[d] ?? 0) - (x[d] ?? 0)) * t;
  }
  return o;
}
const lerp3 = (a, b, t) => a && b ? a.map((v, i) => v + (b[i] - v) * t) : a || b;

/* ---------- Escena ---------- */
let renderer, scene, camera, meta, bones = {}, meshes = [], full = [], figure, mats, pal, emi, keyLight, eqCache = {}, fig = {}, ready = null;
const v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
const mesh = (g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(r[0] * D, r[1] * D, r[2] * D); return o; };

function palette() {
  const { cells, cellPixels, rows, width, height, shadeMin } = meta.palette;
  const mk = () => { const data = new Uint8Array(width * height * 4); const t = new T.DataTexture(data, width, height, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; return t; };
  pal = mk(); emi = mk();
  const paint = (tex, cell, [r, g, b], floor = shadeMin) => {
    for (let row = 0; row < rows; row++) { const f = floor + (1 - floor) * (row / (rows - 1));
      for (let p = 0; p < cellPixels; p++) tex.image.data.set([Math.round(r * f), Math.round(g * f), Math.round(b * f), 255], (row * width + cell * cellPixels + p) * 4); }
    tex.needsUpdate = true;
  };
  pal.paint = (c, rgb, fl) => paint(pal, c, rgb, fl); emi.paint = (c, rgb) => paint(emi, c, rgb, 0.55);
  // Músculo en gris medio, tendones y huesos más claros: así se lee cada vientre muscular.
  const TONE = { muscles: [158, 157, 167], bones: [214, 212, 212], connective: [208, 207, 214], shell: [176, 175, 185] };
  const tone = c => TONE[meta.layers.find(l => c >= l.cells[0] && c <= l.cells[1])?.id] || TONE.muscles;
  pal.base = () => { for (let c = 0; c < cells; c++) { pal.paint(c, tone(c)); emi.paint(c, [0, 0, 0]); } };
}
let lit = "";
const cellsOf = ids => {
  const on = new Set(ids.flatMap(g => typeof g === "number" ? [g] : meta.groups[g] || []));
  for (const c of [...on]) (meta.surface[c] || []).forEach(x => on.add(x));
  for (const p of meta.patches) if (p.cells.some(c => on.has(c))) on.add(p.cell);
  return on;
};
const mix3 = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// levels: [[grupos o celdas, intensidad 0–1]]. 1 = músculo principal; los secundarios quedan en lila suave.
function highlight(levels) {
  const key = JSON.stringify(levels); if (key === lit) return; lit = key;
  pal.base();
  for (const [ids, k] of [...levels].sort((a, b) => a[1] - b[1])) {
    if (k <= 0) continue;
    for (const c of cellsOf(ids)) { pal.paint(c, mix3([164, 152, 194], [150, 92, 255], k)); emi.paint(c, mix3([8, 5, 18], [104, 44, 235], k * k)); }
  }
}

/* ---------- Detalle anatómico ---------- */
// Dirección de las fibras: eje principal de cada músculo en reposo (potencias sobre la covarianza de sus vértices).
// Guarda por vértice: rp = posición en reposo (m) · fib = [dirección de la fibra, posición -1..1 a lo largo del músculo].
function addFibers(o) {
  const g = o.geometry, n = g.attributes.position.count, uv = g.attributes.uv, rp = new Float32Array(n * 3), fib = new Float32Array(n * 4), v = new T.Vector3(), by = new Map();
  const cells = meta.palette.cells, musc = meta.layers.find(l => l.id === "muscles").cells;
  for (let i = 0; i < n; i++) {
    o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); rp.set([v.x, v.y, v.z], i * 3);
    const c = Math.floor(uv.getX(i) * cells); if (c < musc[0] || c > musc[1]) continue;
    let a = by.get(c); if (!a) by.set(c, a = []); a.push(i);
  }
  for (const ids of by.values()) {
    const m = [0, 0, 0]; for (const i of ids) for (let a = 0; a < 3; a++) m[a] += rp[i * 3 + a] / ids.length;
    const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const i of ids) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a * 3 + b] += (rp[i * 3 + a] - m[a]) * (rp[i * 3 + b] - m[b]);
    let d = [0.31, 0.9, 0.23];
    for (let k = 0; k < 24; k++) { const q = [0, 1, 2].map(a => C[a * 3] * d[0] + C[a * 3 + 1] * d[1] + C[a * 3 + 2] * d[2]), l = Math.hypot(...q) || 1; d = q.map(x => x / l); }
    let lo = 1e9, hi = -1e9; const t = ids.map(i => { const x = [0, 1, 2].reduce((s, a) => s + (rp[i * 3 + a] - m[a]) * d[a], 0); lo = Math.min(lo, x); hi = Math.max(hi, x); return x; });
    ids.forEach((i, k) => fib.set([...d, (t[k] - lo) / (hi - lo || 1) * 2 - 1], i * 4));
  }
  g.setAttribute("rp", new T.BufferAttribute(rp, 3)); g.setAttribute("fib", new T.BufferAttribute(fib, 4));
}
// Sombreador: fascículos y fibras finas en relieve siguiendo la dirección del músculo, y puntas más claras hacia el tendón.
function fiberShader(sh) {
  sh.vertexShader = "attribute vec3 rp; attribute vec4 fib; varying vec3 vRp; varying vec4 vFib;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vRp = rp; vFib = fib;");
  sh.fragmentShader = `varying vec3 vRp; varying vec4 vFib;
    float fh1(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float fno(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(mix(fh1(i),fh1(i+vec3(1,0,0)),f.x),mix(fh1(i+vec3(0,1,0)),fh1(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh1(i+vec3(0,0,1)),fh1(i+vec3(1,0,1)),f.x),mix(fh1(i+vec3(0,1,1)),fh1(i+vec3(1,1,1)),f.x),f.y),f.z); }
    vec2 fibers(){ float L = length(vFib.xyz); if (L < .5) return vec2(.5, 0.);
      vec3 f = vFib.xyz / L, a = normalize(cross(f, abs(f.y) < .9 ? vec3(0,1,0) : vec3(0,0,1))), b = cross(f, a);
      float s = dot(vRp, f); vec2 q = vec2(dot(vRp, a), dot(vRp, b)) + .0016 * vec2(sin(s * 55.), cos(s * 47.));
      float w = length(fwidth(vRp)); float c1 = 1. - smoothstep(.0022, .0075, w), c2 = 1. - smoothstep(.0007, .0024, w);
      float h = mix(.5, fno(vec3(q * 210. + 40., s * 7. + 9.)), c1) + (fno(vec3(q * 620. + 90., s * 16. + 5.)) - .5) * .5 * c2;
      return vec2(h, L); }
  ` + sh.fragmentShader
    .replace("#include <map_fragment>", `#include <map_fragment>
      vec2 fbr = fibers(); float tend = smoothstep(.74, 1., abs(vFib.w)) * fbr.y;
      diffuseColor.rgb *= mix(1., .66 + .68 * fbr.x, fbr.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .45 + vec3(.42,.41,.44), tend * .7);`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float hh = fbr.x * .0013 * fbr.y; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection;
        vec3 gr = sign(dt) * (dFdx(hh) * r1 + dFdy(hh) * r2); vec3 nn = abs(dt) * normal - gr; if (dot(nn, nn) > 1e-20) normal = normalize(nn); }`)
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance *= mix(1., .45 + 1.1 * fbr.x, fbr.y) * (1. - tend * .6);`);
}
// Cabeza de maniquí con rasgos: se muestrea el óvalo del modelo en una malla fina y se esculpen cejas, ojos, nariz, boca y orejas.
function sculptHead(o) {
  const g = o.geometry, uv = g.attributes.uv, idx = g.index, cell = 480, cells = meta.palette.cells, v = new T.Vector3(), tris = [], keep = [];
  const P = i => { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z]; };
  for (let k = 0; k < idx.count; k += 3) { const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2);
    if (Math.floor(uv.getX(a) * cells) === cell) tris.push([P(a), P(b), P(c)]); else keep.push(a, b, c); }
  if (!tris.length) return null;
  g.setIndex(keep);
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; tris.flat().forEach(q => q.forEach((x, a) => { mn[a] = Math.min(mn[a], x); mx[a] = Math.max(mx[a], x); }));
  const c = mn.map((x, a) => (x + mx[a]) / 2), H = mx[1] - mn[1], NU = 112, NV = 84, R = new Float32Array((NU + 1) * (NV + 1));
  const E = tris.map(([a, b, d]) => ({ a, e1: b.map((x, i) => x - a[i]), e2: d.map((x, i) => x - a[i]) }));
  const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Más columnas al frente (z+) para que la cara tenga resolución de ~1,5 mm.
  const ang = i => { const t = i / NU * 2 - 1; return Math.PI * (0.45 * t + 0.55 * t * t * t); };
  const dir = (i, j) => { const th = Math.PI * j / NV, f = ang(i); return [Math.sin(th) * Math.sin(f), Math.cos(th), Math.sin(th) * Math.cos(f)]; };
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const d = dir(i, j); let best = 0;
    for (const { a, e1, e2 } of E) { const h = X(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) continue; const s = c.map((x, q) => x - a[q]), u = dot(s, h) / det; if (u < -1e-4 || u > 1.0001) continue; const q = X(s, e1), w = dot(d, q) / det; if (w < -1e-4 || u + w > 1.0001) continue; best = Math.max(best, dot(e2, q) / det); }
    R[j * (NU + 1) + i] = best || H / 2;
  }
  const at = (i, j) => R[Math.min(NV, Math.max(0, j)) * (NU + 1) + (i + NU) % NU];
  for (let k = 0; k < 3; k++) { const S = R.slice(); for (let j = 1; j < NV; j++) for (let i = 0; i <= NU; i++) S[j * (NU + 1) + i] = (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1) + 2 * at(i, j)) / 6; R.set(S); }
  const G = (x, y, cx, cy, sx, sy) => Math.exp(-0.5 * (((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)), u = H / 0.235;
  const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const face = (x, y, z) => { // x lateral e y desde el mentón, en metros de una cabeza de 23,5 cm
    const ax = Math.abs(x); let h = 0;
    h -= 0.0125 * G(ax, y, 0.031, 0.113, 0.0145, 0.0095); h += 0.0088 * G(ax, y, 0.0315, 0.1105, 0.0098, 0.0052); h -= 0.0026 * G(ax, y, 0.031, 0.1065, 0.012, 0.0011);
    h += 0.0052 * G(ax, y, 0.027, 0.129, 0.019, 0.0052); h -= 0.0025 * G(x, y, 0, 0.125, 0.008, 0.008);
    const ny = st(0.118, 0.073, y) * (1 - st(0.071, 0.063, y)); h += (0.005 + 0.0165 * ny) * Math.exp(-0.5 * (x / (0.0052 + 0.0035 * ny)) ** 2) * st(0.06, 0.072, y) * (1 - st(0.112, 0.128, y));
    h += 0.0062 * G(ax, y, 0.0125, 0.0735, 0.0045, 0.0052);
    h += 0.0052 * G(ax, y, 0.044, 0.088, 0.015, 0.011); h -= 0.0042 * G(ax, y, 0.042, 0.056, 0.012, 0.016);
    h += 0.0052 * G(x, y, 0, 0.0535, 0.0165, 0.0042) + 0.006 * G(x, y, 0, 0.0425, 0.0145, 0.0044) - 0.0048 * G(x, y, 0, 0.0482, 0.019, 0.0014);
    h -= 0.0035 * G(x, y, 0, 0.033, 0.014, 0.004) - 0.0055 * G(x, y, 0, 0.018, 0.014, 0.0085); h -= 0.0012 * G(x, y, 0, 0.062, 0.0028, 0.005);
    return h * st(0.12, 0.6, z);
  };
  // Nuca limpia: desde el occipital baja en curva suave hacia el cuello (el óvalo original tiene ahí un pliegue).
  for (let i = 0; i <= NU; i++) {
    const az = Math.abs(ang(i)) / Math.PI, bk = st(0.39, 0.54, az); if (!bk) continue;
    let j0 = 0; while (j0 < NV && dir(i, j0)[1] * R[j0 * (NU + 1) + i] + c[1] - mn[1] > 0.112 * u) j0++;
    const r0 = R[j0 * (NU + 1) + i]; for (let j = j0; j <= NV; j++) { const k = j * (NU + 1) + i, q = (j - j0) / (NV - j0); R[k] += (r0 * (1 - 0.42 * q * q) - R[k]) * bk; }
  }
  for (let k = 0; k < 4; k++) { const S = R.slice(); for (let j = 1; j < NV; j++) for (let i = 0; i <= NU; i++) S[j * (NU + 1) + i] = (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1) + 2 * at(i, j)) / 6; R.set(S); }
  const pos = [], uvs = [], index = [], zf = mx[2] - c[2];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const d = dir(i, j), r = R[j * (NU + 1) + (i === NU ? 0 : i)], q = d.map(x => x * r), h = face(q[0] / u, (q[1] + c[1] - mn[1]) / u, q[2] / zf) * u;
    pos.push(c[0] + q[0], c[1] + q[1], c[2] + q[2] + h); const dark = Math.min(0, h) * 55; uvs.push((cell + 0.5) / cells, (0.5 + Math.max(0.35, 0.96 + dark) * (meta.palette.rows - 1)) / meta.palette.rows);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, e = a + NU + 1, f = e + 1; index.push(a, e, b, b, e, f); }
  const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); ge.setAttribute("uv", new T.BufferAttribute(new Float32Array(uvs), 2)); ge.setIndex(index); ge.computeVertexNormals();
  const no = ge.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU, q = [0, 1, 2].map(k => no.array[a * 3 + k] + no.array[b * 3 + k]), l = Math.hypot(...q) || 1; for (const e of [a, b]) no.setXYZ(e, q[0] / l, q[1] / l, q[2] / l); }
  const head = new T.Group(), m = mesh(ge, mats.head); head.add(m);
  // Orejas: hélice, antihélice y lóbulo.
  const w = mx[0] - c[0];
  for (const s of [-1, 1]) { const e = new T.Group();
    e.add(mesh(new T.SphereGeometry(1, 20, 14), mats.head, [0, 0, 0], [0.005 * u, 0.027 * u, 0.0155 * u]));
    e.add(mesh(new T.TorusGeometry(0.0205 * u, 0.0042 * u, 10, 32, 5.1), mats.head, [0.0045 * u, 0.004 * u, 0], [0.72, 1.18, 1], [0, 90, 0]));
    e.add(mesh(new T.TorusGeometry(0.0105 * u, 0.003 * u, 8, 22, 4.2), mats.head, [0.005 * u, 0.001 * u, 0], [0.8, 1.25, 1], [0, 90, 0]));
    e.add(mesh(new T.SphereGeometry(0.0062 * u, 12, 10), mats.head, [0.0025 * u, -0.022 * u, 0.004 * u]));
    e.children.forEach(o => { const q = o.geometry.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, (cell + 0.5) / cells, 0.86); });
    e.position.set(c[0] + s * (w * 0.965), mn[1] + 0.098 * u, c[2] - 0.004 * u); e.rotation.set(-0.16, s > 0 ? 0.36 : -0.36, 0); e.scale.set(s, 1, 1); head.add(e); }
  bones.head.updateWorldMatrix(true, false); const inv = bones.head.matrixWorld.clone().invert(); head.applyMatrix4(inv);
  head.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; });
  bones.head.add(head); return head;
}
// Malla completa (122 000 triángulos de músculo) sobre el mismo esqueleto que la ligera.
async function loadFull(loader) {
  const g = await loader.loadAsync("/models/human-muscle-rig.meshopt.glb" + VER), found = [];
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isSkinnedMesh) found.push(o); });
  for (const o of found) {
    addFibers(o); if (o.material.name === "shell") sculptKeep(o);
    o.material = mats.skin; o.frustumCulled = false; o.castShadow = o.receiveShadow = true;
    const inv = o.skeleton.boneInverses, bs = o.skeleton.bones.map(b => bones[b.name]);
    figure.add(o); o.bind(new T.Skeleton(bs, inv), o.bindMatrix); o.visible = false; full.push(o);
  }
}
const sculptKeep = o => { const uv = o.geometry.attributes.uv, ix = o.geometry.index, k = []; for (let i = 0; i < ix.count; i += 3) if (Math.floor(uv.getX(ix.getX(i)) * meta.palette.cells) !== 480) k.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); o.geometry.setIndex(k); };
const setQuality = hq => { const f = hq && full.length > 0; meshes.forEach(o => { o.visible = !f; }); full.forEach(o => { o.visible = f; }); };

function build(gltf) {
  figure = gltf.scene; scene.add(figure);
  figure.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh || o.isMesh) { o.frustumCulled = false; o.material = mats.skin; o.castShadow = o.receiveShadow = true; meshes.push(o); }
  });
  figure.updateMatrixWorld(true);
  meshes.forEach(addFibers); meshes.forEach(sculptHead);
  for (const [n, b] of Object.entries(bones)) { b.userData.rest = b.position.clone(); }
  // Mancuernas en las manos (siguen al hueso de la mano).
  const dbGeo = () => {
    const g = new T.Group(), z = [0, 0, 90];
    const grip = [[0.0125, -0.066], [0.0125, -0.05], [0.0155, -0.022], [0.0165, 0], [0.0155, 0.022], [0.0125, 0.05], [0.0125, 0.066]].map(p => new T.Vector2(...p));
    g.add(mesh(new T.LatheGeometry(grip, 20), mats.metal, [0, 0, 0], [1, 1, 1], z));
    for (const s of [-1, 1]) {
      const head = [[0, -0.034], [0.043, -0.034], [0.05, -0.026], [0.05, 0.026], [0.043, 0.034], [0, 0.034]].map(p => new T.Vector2(...p));
      g.add(mesh(new T.LatheGeometry(head, 6), mats.rubber, [0.098 * s, 0, 0], [1, 1, 1], z));
      g.add(mesh(new T.CylinderGeometry(0.02, 0.02, 0.004, 20), mats.metal, [0.133 * s, 0, 0], [1, 1, 1], z));
      g.add(mesh(new T.CylinderGeometry(0.019, 0.019, 0.006, 20), mats.metal, [0.062 * s, 0, 0], [1, 1, 1], z));
    }
    return g; };
  for (const s of ["r", "l"]) {
    const h = bones["hand_" + s], m = bones["middle_01_" + s], w = meta.joints["hand_" + s].pos, k = meta.joints["middle_01_" + s].pos;
    const d = dbGeo(); d.position.set((k[0] - w[0]) * 0.75 + (s === "r" ? 0.012 : -0.012), (k[1] - w[1]) * 0.75, (k[2] - w[2]) * 0.75 + 0.022); h.add(d); fig["db" + s] = d;
  }
}
// Piezas de máquina: tubo de acero de sección rectangular entre dos puntos, tapizado con base y costura, pie de goma.
function kit(g) {
  const { frame, metal, rubber, pad, seam, accent } = mats, add = o => (g.add(o), o);
  const beam = (a, b, w = 0.05, d = 0.05, m = frame) => { const A = v3(a), B = v3(b), L = A.distanceTo(B), o = mesh(new T.RoundedBoxGeometry(w, L + w * 0.5, d, 3, Math.min(w, d) * 0.22), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return add(o); };
  const rod = (a, b, r = 0.012, m = metal) => { const A = v3(a), B = v3(b), L = A.distanceTo(B), o = mesh(new T.CylinderGeometry(r, r, L, 18), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return add(o); };
  const cushion = (w, h, d, p, r = [0, 0, 0]) => { const c = new T.Group(); c.add(mesh(new T.RoundedBoxGeometry(w, h, d, 5, h * 0.42), pad), mesh(new T.RoundedBoxGeometry(w * 1.004, 0.004, d * 1.004, 2, 0.002), seam, [0, -h * 0.12, 0]), mesh(new T.RoundedBoxGeometry(w * 0.9, 0.014, d * 0.94, 2, 0.006), rubber, [0, -h * 0.52, 0])); c.position.set(...p); c.rotation.set(r[0] * D, r[1] * D, r[2] * D); return add(c); };
  const foot = (x, z, w = 0.46) => { beam([x - w / 2, 0.03, z], [x + w / 2, 0.03, z], 0.05, 0.06); for (const s of [-1, 1]) add(mesh(new T.RoundedBoxGeometry(0.045, 0.034, 0.07, 2, 0.01), rubber, [x + s * (w / 2 + 0.012), 0.017, z])); };
  const roll = (y, z, w = 0.4, r = 0.055) => { add(mesh(new T.CapsuleGeometry(r, w - r * 1.2, 8, 24), pad, [0, y, z], [1, 1, 1], [0, 0, 90])); rod([-w / 2 - 0.05, y, z], [w / 2 + 0.05, y, z], 0.013); for (const s of [-1, 1]) add(mesh(new T.CylinderGeometry(0.022, 0.022, 0.012, 20), accent, [s * (w / 2 + 0.052), y, z], [1, 1, 1], [0, 0, 90])); };
  return { add, beam, rod, cushion, foot, roll };
}
// Torre de poleas: dos columnas, guías, placas de peso con selector y polea con carcasa.
function tower(g, x, y, z, off = 0.2) {
  const K = kit(g), { metal, rubber, accent, frame } = mats, s = z > 0 ? 1 : -1, zb = z + off * s, H = Math.max(y + 0.16, 2.3), first = g.children.length;
  for (const sx of [-0.2, 0.2]) { K.beam([sx, 0.03, zb], [sx, H, zb], 0.05, 0.07); K.rod([sx * 0.62, 0.1, zb], [sx * 0.62, H - 0.1, zb], 0.009); }
  K.beam([-0.2, H, zb], [0.2, H, zb], 0.05, 0.07); K.foot(0, zb, 0.62); K.beam([0, 0.03, zb - 0.22], [0, 0.03, zb + 0.22], 0.05, 0.05);
  for (let i = 0; i < 13; i++) K.add(mesh(new T.RoundedBoxGeometry(0.3, 0.036, 0.1, 2, 0.006), i === 7 ? frame : rubber, [0, 0.13 + i * 0.041, zb]));
  K.add(mesh(new T.CylinderGeometry(0.008, 0.008, 0.05, 12), accent, [0, 0.13 + 7 * 0.041, zb - 0.07 * s], [1, 1, 1], [90, 0, 0])); K.rod([0, 0.62, zb], [0, H - 0.05, zb], 0.004);
  for (const o of g.children.slice(first)) o.userData.nofit = true;
  K.beam([-0.2, y + 0.01, zb], [0.2, y + 0.01, zb], 0.045, 0.05); K.beam([0, y + 0.01, zb], [0, y + 0.01, z + 0.03 * s], 0.03, 0.05);
  for (const sx of [-0.016, 0.016]) K.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.006, 28), frame, [x + sx, y, z], [1, 1, 1], [0, 0, 90]));
  K.add(mesh(new T.CylinderGeometry(0.043, 0.043, 0.022, 28), metal, [x, y, z], [1, 1, 1], [0, 0, 90])); K.add(mesh(new T.CylinderGeometry(0.012, 0.012, 0.046, 16), accent, [x, y, z], [1, 1, 1], [0, 0, 90]));
  g.userData.pulley = [x, y, z];
}
function equipment(key) {
  if (eqCache[key]) return eqCache[key];
  const g = new T.Group(), { metal, rubber, accent } = mats, { add, beam, rod, cushion, foot, roll } = kit(g);
  const [name, arg] = key.split(":");
  if (name === "bench" || name === "benchside") {
    const z0 = name === "benchside" ? -0.75 : -0.3; cushion(0.3, 0.075, 1.18, [0, 0.42, z0]);
    beam([0, 0.355, z0 - 0.5], [0, 0.355, z0 + 0.5], 0.055, 0.045);
    for (const s of [-0.42, 0.42]) { beam([0, 0.05, z0 + s * 1.05], [0, 0.35, z0 + s * 0.95]); foot(0, z0 + s * 1.05, 0.42); }
  }
  if (name === "incline" || name === "decline") {
    const a = +arg * (name === "incline" ? 1 : -1), th = a * D;
    cushion(0.3, 0.075, 0.42, [0, 0.42, 0.1]);
    const back = new T.Group(); back.position.set(0, 0.45, -0.1); back.rotation.x = -(90 - a) * D;
    const kb = kit(back); kb.cushion(0.3, 0.075, 0.84, [0, 0.43, -0.06], [90, 0, 0]); kb.beam([0, 0.03, -0.125], [0, 0.76, -0.125], 0.05, 0.035); g.add(back);
    const at = l => [0, 0.45 + Math.sin(th) * l - Math.cos(th) * 0.125, -0.1 - Math.cos(th) * l - Math.sin(th) * 0.125];
    beam([0, 0.355, 0.28], [0, 0.355, -0.16], 0.055, 0.045); beam([0, 0.05, 0.3], [0, 0.35, 0.2]); foot(0, 0.3, 0.46);
    beam([0, 0.05, -0.62], [0, 0.35, -0.12]); foot(0, -0.62, 0.52); if (name === "incline") beam([0, 0.07, -0.58], at(0.5), 0.038, 0.038, metal); else beam([0, 0.07, -0.6], at(0.55), 0.045, 0.045);
    beam([0, 0.04, 0.3], [0, 0.04, -0.62], 0.05, 0.045);
  }
  if (name === "seat") {
    cushion(0.38, 0.08, 0.4, [0, 0.425, 0.02]); cushion(0.34, 0.075, 0.62, [0, 0.82, -0.165], [90, 0, 0]);
    beam([0, 0.05, -0.24], [0, 1.0, -0.24], 0.055, 0.055); beam([0, 0.35, -0.24], [0, 0.35, 0.16], 0.05, 0.045); beam([0, 0.05, 0.1], [0, 0.35, 0.06]);
    beam([0, 0.04, -0.34], [0, 0.04, 0.2], 0.05, 0.045); foot(0, -0.34, 0.5); foot(0, 0.16, 0.36);
  }
  if (name === "stool") {
    cushion(0.38, 0.08, 0.4, [0, 0.425, 0.02]); beam([0, 0.05, 0.02], [0, 0.36, 0.02], 0.06, 0.06); beam([0, 0.04, -0.2], [0, 0.04, 0.62], 0.055, 0.05); foot(0, -0.2, 0.46);
    beam([0, 0.05, 0.42], [0, 0.72, 0.42], 0.055, 0.055); roll(0.7, 0.36, 0.44, 0.05);
  }
  if (name === "flytop") { beam([0, 0.95, -0.24], [0, 1.82, -0.24], 0.055, 0.055); beam([-0.24, 1.82, -0.2], [0.24, 1.82, -0.2], 0.06, 0.06); for (const x of [-0.2, 0.2]) add(mesh(new T.CylinderGeometry(0.036, 0.036, 0.1, 28), accent, [x, 1.82, -0.16])); }
  if (name === "floorseat") {
    cushion(0.3, 0.08, 0.72, [0, 0.36, 0.1]); beam([0, 0.3, -0.2], [0, 0.3, 0.95], 0.055, 0.05); beam([0, 0.05, -0.15], [0, 0.3, -0.15]); foot(0, -0.15, 0.44); beam([0, 0.05, 0.98], [0, 0.3, 0.92]); foot(0, 0.98, 0.5);
    for (const s of [-1, 1]) { add(mesh(new T.RoundedBoxGeometry(0.13, 0.3, 0.022, 3, 0.01), rubber, [0.12 * s, 0.24, 0.93], [1, 1, 1], [-15, 0, 0])); for (let i = 0; i < 4; i++) add(mesh(new T.RoundedBoxGeometry(0.11, 0.008, 0.01, 2, 0.003), metal, [0.12 * s, 0.15 + i * 0.055, 0.905 + (0.09 - i * 0.055) * 0.26], [1, 1, 1], [-15, 0, 0])); }
  }
  if (name === "preacher") { cushion(0.44, 0.075, 0.32, [0, 0.8, 0.33], [40, 0, 0]); beam([0, 0.05, 0.46], [0, 0.72, 0.37], 0.055, 0.055); foot(0, 0.46, 0.5); beam([0, 0.04, 0.16], [0, 0.04, 0.46], 0.05, 0.045); }
  if (name === "legpad") {
    // Brazo con el eje en la rodilla (origen del grupo); props() lo gira con la espinilla.
    roll(-0.34, 0, 0.42, 0.05); for (const x of [-0.25, 0.25]) beam([x, 0, 0], [x, -0.34, 0], 0.032, 0.045); rod([-0.27, 0, 0], [0.27, 0, 0], 0.014);
    for (const x of [-0.275, 0.275]) add(mesh(new T.CylinderGeometry(0.036, 0.036, 0.022, 28), metal, [x, 0, 0], [1, 1, 1], [0, 0, 90]));
  }
  if (name === "dipbars") for (const x of [-0.27, 0.27]) { rod([x, 1.13, -0.32], [x, 1.13, 0.42], 0.02); rod([x, 1.13, -0.1], [x, 1.13, 0.2], 0.024, rubber); beam([x * 1.25, 0.05, -0.28], [x, 1.12, -0.28]); beam([x * 1.25, 0.05, 0.38], [x, 1.12, 0.38]); beam([x * 1.25, 0.03, -0.4], [x * 1.25, 0.03, 0.5], 0.055, 0.05); beam([x, 0.62, -0.28], [x, 0.62, 0.38], 0.04, 0.04); }
  if (name === "dipbars") beam([-0.31, 0.2, -0.34], [0.31, 0.2, -0.34], 0.05, 0.045);
  if (name === "pullup") {
    rod([-0.62, 2.22, 0], [0.62, 2.22, 0], 0.018); for (const x of [-0.6, 0.6]) { beam([x, 0.03, -0.42], [x, 2.3, -0.42], 0.06, 0.07); beam([x, 2.27, -0.42], [x, 2.22, 0.02], 0.045, 0.05); beam([x, 0.03, -0.62], [x, 0.03, 0.3], 0.06, 0.05); beam([x, 1.86, -0.42], [x, 2.2, -0.12], 0.035, 0.035); }
    beam([-0.6, 2.27, -0.42], [0.6, 2.27, -0.42], 0.06, 0.06); beam([-0.6, 0.03, -0.55], [0.6, 0.03, -0.55], 0.06, 0.05);
    for (const s of [-1, 1]) rod([0.16 * s, 2.22, 0], [0.42 * s, 2.22, 0], 0.0205, rubber);
  }
  if (name === "roller") { const [, y, z] = arg.split(",").map(Number); roll(y + 0.06, z, 0.38, 0.048); roll(y - 0.06, z, 0.38, 0.048); beam([0, 0.05, z + 0.1], [0, y + 0.06, z + 0.06]); beam([0, 0.04, 0.3], [0, 0.04, z + 0.14], 0.05, 0.045); foot(0, z + 0.12, 0.46); }
  if (name === "step") { add(mesh(new T.RoundedBoxGeometry(0.6, 0.09, 0.34, 4, 0.02), mats.frame, [0, 0.05, 0.02])); add(mesh(new T.RoundedBoxGeometry(0.58, 0.03, 0.32, 3, 0.012), rubber, [0, 0.105, 0.02])); for (let i = -4; i <= 4; i++) add(mesh(new T.BoxGeometry(0.004, 0.003, 0.28), mats.seam, [i * 0.06, 0.1205, 0.02])); }
  if (name === "treadmill") {
    add(mesh(new T.RoundedBoxGeometry(0.72, 0.09, 1.62, 4, 0.03), mats.frame, [0, 0.05, -0.05])); add(mesh(new T.RoundedBoxGeometry(0.5, 0.022, 1.5, 3, 0.01), rubber, [0, 0.1, -0.05]));
    for (const s of [-1, 1]) { add(mesh(new T.RoundedBoxGeometry(0.075, 0.02, 1.56, 3, 0.008), metal, [0.305 * s, 0.1, -0.05])); beam([0.33 * s, 0.08, 0.56], [0.33 * s, 1.18, 0.68], 0.05, 0.075); rod([0.33 * s, 0.98, 0.66], [0.33 * s, 0.96, 0.26], 0.018, rubber); beam([0.33 * s, 0.94, 0.27], [0.33 * s, 0.62, 0.61], 0.03, 0.035); }
    add(mesh(new T.RoundedBoxGeometry(0.72, 0.26, 0.05, 4, 0.02), mats.frame, [0, 1.24, 0.66], [1, 1, 1], [-28, 0, 0])); add(mesh(new T.RoundedBoxGeometry(0.4, 0.17, 0.01, 3, 0.004), mats.screen, [0, 1.243, 0.63], [1, 1, 1], [-28, 0, 0]));
    add(mesh(new T.RoundedBoxGeometry(0.72, 0.15, 0.24, 4, 0.05), mats.frame, [0, 0.12, 0.68]));
  }
  if (name === "cableTop" || name === "cableLow") tower(g, ...arg.split(",").map(Number));
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.visible = false; scene.add(g); eqCache[key] = g; return g;
}

function init(THREE) {
  T = THREE;
  const cv = document.createElement("canvas");
  renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(30, 1.2, 0.05, 30);
  // Estudio fotográfico: tres cajas de luz para los reflejos, luz principal con sombra y contraluz lila.
  const studio = new T.Scene(), soft = (w, h, p, c, k) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); o.position.set(...p); o.lookAt(0, 1, 0); studio.add(o); };
  studio.add(new T.Mesh(new T.BoxGeometry(14, 9, 14), new T.MeshBasicMaterial({ color: 0x1b1a20, side: T.BackSide })));
  soft(3.2, 4.2, [4.5, 3.2, 3.2], 0xffffff, 7); soft(1.4, 5, [-5, 2, 1.5], 0xe9e4ff, 5); soft(5, 1.6, [0, 4.3, -1], 0xffffff, 5); soft(2, 3.4, [-2.5, 2.4, -5.5], 0xb79bff, 6);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, 0.03).texture; scene.environmentIntensity = 0.55; pm.dispose();
  keyLight = new T.DirectionalLight(0xfff8f0, 2.7); keyLight.position.set(2.2, 4.2, 2.8); keyLight.castShadow = true; keyLight.shadow.mapSize.set(1024, 1024); keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.012; keyLight.shadow.radius = 3;
  Object.assign(keyLight.shadow.camera, { left: -1.7, right: 1.7, top: 1.9, bottom: -1.7, near: 0.5, far: 10 }); scene.add(keyLight, keyLight.target); keyLight.target.position.set(0, 0.8, 0);
  rim = new T.DirectionalLight(0xB9A2FF, 2.6); rim.position.set(-3, 2.8, -3); scene.add(rim);
  rim2 = new T.DirectionalLight(0xffffff, 0.9); rim2.position.set(3, 2, -3.5); scene.add(rim2);
  palette();
  const std = o => new T.MeshStandardMaterial(o);
  mats = {
    skin: std({ map: pal, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.46, metalness: 0.04, side: T.DoubleSide }),
    head: std({ map: pal, roughness: 0.42, metalness: 0.04, side: T.DoubleSide }),
    metal: std({ color: 0xC4C3CC, roughness: 0.22, metalness: 0.95 }),
    frame: std({ color: 0x4B4954, roughness: 0.42, metalness: 0.55 }),
    rubber: std({ color: 0x26252C, roughness: 0.62, metalness: 0.08 }),
    pad: std({ color: 0x302E38, roughness: 0.55, metalness: 0.02 }),
    seam: std({ color: 0x6E5AA8, roughness: 0.6, metalness: 0.1 }),
    accent: std({ color: 0x8F6BF0, roughness: 0.35, metalness: 0.35 }),
    screen: std({ color: 0x14121c, emissive: 0x6f4fe0, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.1 }),
    cable: std({ color: 0xB9B7C4, roughness: 0.4, metalness: 0.7 }),
  };
  mats.skin.onBeforeCompile = fiberShader;
  const { metal, rubber, accent, frame } = mats, z90 = [0, 0, 90];
  const cyl = (g, r, l, m, x = 0, y = 0) => g.add(mesh(new T.CylinderGeometry(r, r, l, 28), m, [x, y, 0], [1, 1, 1], z90));
  // Barra olímpica: eje moleteado, casquillos, discos con aro y cierres.
  const plate = (g, x, r, th) => { const q = [[0.026, -th / 2], [r * 0.42, -th / 2], [r * 0.46, -th * 0.28], [r * 0.8, -th * 0.28], [r * 0.85, -th / 2], [r * 0.97, -th / 2], [r, -th * 0.36], [r, th * 0.36], [r * 0.97, th / 2], [r * 0.85, th / 2], [r * 0.8, th * 0.28], [r * 0.46, th * 0.28], [r * 0.42, th / 2], [0.026, th / 2]].map(p => new T.Vector2(...p)); g.add(mesh(new T.LatheGeometry(q, 48), rubber, [x, 0, 0], [1, 1, 1], z90)); for (const s of [-1, 1]) g.add(mesh(new T.TorusGeometry(r * 0.905, 0.0028, 8, 56), accent, [x + s * th * 0.5, 0, 0], [1, 1, 1], [0, 90, 0])); };
  fig.bar = new T.Group(); cyl(fig.bar, 0.014, 1.2, metal);
  for (const s of [-1, 1]) { cyl(fig.bar, 0.0152, 0.24, frame, 0.28 * s); cyl(fig.bar, 0.03, 0.02, metal, 0.565 * s); cyl(fig.bar, 0.0235, 0.26, metal, 0.7 * s); plate(fig.bar, 0.603 * s, 0.185, 0.05); plate(fig.bar, 0.652 * s, 0.14, 0.04); cyl(fig.bar, 0.034, 0.026, accent, 0.69 * s); }
  fig.cbar = new T.Group(); cyl(fig.cbar, 0.013, 0.62, metal); for (const s of [-1, 1]) { cyl(fig.cbar, 0.0165, 0.15, rubber, 0.2 * s); cyl(fig.cbar, 0.02, 0.014, accent, 0.315 * s); } fig.cbar.add(mesh(new T.TorusGeometry(0.018, 0.005, 10, 20), metal, [0, 0.028, 0]));
  fig.lbar = new T.Group(); cyl(fig.lbar, 0.013, 0.74, metal); fig.lbar.add(mesh(new T.TorusGeometry(0.018, 0.005, 10, 20), metal, [0, 0.028, 0])); for (const s of [-1, 1]) { fig.lbar.add(mesh(new T.CylinderGeometry(0.013, 0.013, 0.22, 20), metal, [0.468 * s, -0.035, 0], [1, 1, 1], [0, 0, 90 - 18 * s])); fig.lbar.add(mesh(new T.CylinderGeometry(0.0165, 0.0165, 0.15, 20), rubber, [0.49 * s, -0.042, 0], [1, 1, 1], [0, 0, 90 - 18 * s])); }
  fig.handle = new T.Group(); cyl(fig.handle, 0.012, 0.6, metal); for (const s of [-1, 1]) cyl(fig.handle, 0.017, 0.13, rubber, 0.24 * s);
  // Cuerda: dos ramales desde el mosquetón hasta cada mano. Contractora: dos brazos desde el eje superior.
  const strand = (r, m) => mesh(new T.CylinderGeometry(r, r, 1, 14), m), knob = (r, m) => mesh(new T.SphereGeometry(r, 18, 14), m);
  fig.rope = new T.Group(); fig.ropeP = [-1, 1].map(() => ({ s: strand(0.012, mats.seam), k: knob(0.023, rubber) })); fig.ropeP.forEach(o => fig.rope.add(o.s, o.k)); fig.ropeRing = mesh(new T.TorusGeometry(0.018, 0.005, 10, 20), metal); fig.rope.add(fig.ropeRing);
  fig.fly = new T.Group(); fig.flyP = [-1, 1].map(() => ({ a: strand(0.021, frame), b: strand(0.021, frame), j: knob(0.03, frame), g: mesh(new T.CapsuleGeometry(0.017, 0.13, 6, 16), rubber) })); fig.flyP.forEach(o => fig.fly.add(o.a, o.b, o.j, o.g));
  const cg = new T.CylinderGeometry(0.0045, 0.0045, 1, 10); fig.cable = new T.Mesh(cg, mats.cable); fig.cable2 = new T.Mesh(cg, mats.cable);
  for (const k of ["bar", "cbar", "lbar", "handle", "rope", "fly", "cable", "cable2"]) { fig[k].traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(fig[k]); }
  const sc = document.createElement("canvas"); sc.width = sc.height = 128; const c = sc.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,.38)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  fig.shadow = mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }), [0, 0.002, 0], [0.8, 0.8, 0.8], [-90, 0, 0]);
  scene.add(fig.shadow);
  // Piso: solo recibe la sombra; se desvanece hacia el borde para fundirse con la tarjeta.
  fig.floor = mesh(new T.CircleGeometry(2.6, 48), new T.ShadowMaterial({ opacity: 0.5, color: 0x000000 }), [0, 0.001, 0], [1, 1, 1], [-90, 0, 0]); fig.floor.receiveShadow = true; fig.floor.userData.nofit = true; scene.add(fig.floor);
}

/* ---------- Pose ---------- */
const QI = () => new T.Quaternion();
function qOf(name, ang) {
  const j = meta.joints[name], q = QI(), t = QI();
  if (!j || !ang) return q;
  for (const [d, ax] of Object.entries(j.dof)) { const a = ang[d]; if (a) q.multiply(t.setFromAxisAngle(new T.Vector3(...ax).normalize(), a * D)); }
  return q;
}
const r = (x, dr) => Math.min(Math.max((x - dr.from) * dr.share, 0), dr.limit);
function setPose(P) {
  for (const b of Object.values(bones)) { b.quaternion.identity(); b.position.copy(b.userData.rest); }
  for (const [j, ang] of Object.entries(P)) if (bones[j] && !j.startsWith("scapula_") && !j.startsWith("upper_arm_")) bones[j].quaternion.copy(qOf(j, ang));
  // Ritmo escapular y clavícula (reglas del modelo).
  const dr = meta.drivers.shoulder_rhythm, fol = meta.drivers.follow[0];
  for (const s of ["r", "l"]) {
    const J = n => v3(meta.joints[n + "_" + s].pos), qa = qOf("upper_arm_" + s, P["upper_arm_" + s]);
    const d0 = J("forearm").sub(J("upper_arm")).normalize(), d = d0.clone().applyQuaternion(qa);
    const a = Math.acos(Math.min(1, Math.max(-1, d0.dot(d)))) / D, b = Math.asin(Math.min(1, Math.max(-1, -d.z))) / D;
    const sc = { ...(P["scapula_" + s] || {}) }; sc.upward = Math.min(60, Math.max(-10, (sc.upward || 0) + r(a, dr) - 2 * r(b, dr)));
    const qs = qOf("scapula_" + s, sc);
    bones["scapula_" + s].quaternion.copy(qs);
    bones["upper_arm_" + s].quaternion.copy(qs.clone().invert().multiply(qa));
    const p0 = v3(fol.point); if (s === "l") p0.x *= -1;
    const S = J("scapula"), C = J("clavicle"), p1 = p0.clone().sub(S).applyQuaternion(qs).add(S);
    bones["clavicle_" + s]?.quaternion.setFromUnitVectors(p0.sub(C).normalize(), p1.sub(C).normalize());
  }
  easeJoints();
}
const world = n => { const v = new T.Vector3(); bones[n].getWorldPosition(v); return v; };
const gripMid = () => world("middle_01_r").add(world("middle_01_l")).multiplyScalar(0.5);
function minY() {
  let m = 1e9; for (const o of meshes) { if (!o.isSkinnedMesh) continue; o.skeleton.update(); o.computeBoundingBox(); m = Math.min(m, o.boundingBox.min.y); } return m;
}
// Pone al maniquí en la fase k (0 = A, 1 = B) y lo ancla.
const anchorCache = {};
function poseAt(key, ex, k) {
  const A = expand({ ...ex.base, ...ex.A, root: ex.A.root ?? ex.root }), B = expand({ ...ex.base, ...ex.B, root: ex.B.root ?? ex.root });
  setPose(mixPose(A, B, k));
  const at = lerp3(ex.A.at ?? ex.at, ex.B.at ?? ex.at, k);
  const root = bones.root;
  figure.updateMatrixWorld(true);
  if (at) { const p = world("pelvis"); root.position.add(new T.Vector3(...at).sub(p)); }
  else if (ex.grip) { const g = gripMid(); root.position.add(new T.Vector3(0, ex.grip[0] - g.y, ex.grip[1] - g.z)); }
  else {
    const p = world("pelvis"); root.position.x -= p.x; root.position.z -= p.z - (ex.z || 0);
    const c = anchorCache[key] || (anchorCache[key] = []), i = Math.round(k * 12);
    if (c[i] == null) { figure.updateMatrixWorld(true); c[i] = (ex.floor || 0) - minY(); }
    root.position.y += c[i];
  }
  figure.updateMatrixWorld(true);
}
const UP = () => new T.Vector3(0, 1, 0);
const link = (o, a, b) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(1, Math.max(a.distanceTo(b), 1e-3), 1); o.quaternion.setFromUnitVectors(UP(), b.clone().sub(a).normalize()); };
// Lleva cada mano a un punto (CCD sobre hombro y codo), para que siempre agarre la barra.
function reach(side, target) {
  const q = QI(), pq = QI();
  for (let it = 0; it < 14; it++) for (const n of ["forearm_", "upper_arm_"]) {
    const b = bones[n + side], o = world(n + side), e = world("middle_01_" + side); if (e.distanceTo(target) < 0.004) return;
    q.setFromUnitVectors(e.sub(o).normalize(), target.clone().sub(o).normalize()); b.parent.getWorldQuaternion(pq);
    b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); b.updateMatrixWorld(true);
  }
}
function easeJoints() { for (const [n, j] of Object.entries(meta.joints)) if (j.ease && bones[n]) bones[n].quaternion.copy(QI().slerp(bones[j.ease.of].quaternion, j.ease.share)); }
function props(ex) {
  for (const g of Object.values(eqCache)) g.visible = false;
  let pulley = null;
  for (const k of ex.eq) { const g = equipment(k); g.visible = true; if (g.userData.pulley) pulley = g.userData.pulley; }
  const h = ex.hold;
  fig.dbr.visible = fig.dbl.visible = h === "db";
  fig.bar.visible = ["bar", "backbar", "hipbar"].includes(h); fig.handle.visible = h === "handles"; fig.rope.visible = h === "rope"; fig.cbar.visible = h === "cbar"; fig.lbar.visible = h === "lbar";
  const a = world("middle_01_l"), b = world("middle_01_r"), mid = a.clone().add(b).multiplyScalar(0.5);
  if (h === "backbar") { const s = world("spine_05"), n = world("neck_01"); mid.copy(s.lerp(n, 0.6)); const back = new T.Vector3(0, 0, -0.11).applyQuaternion(bones.spine_05.getWorldQuaternion(QI())); mid.add(back); }
  if (h === "hipbar") { const p = world("pelvis"); mid.copy(p.add(new T.Vector3(0, 0, 0.16).applyQuaternion(bones.pelvis.getWorldQuaternion(QI())))); }
  if (h === "backbar" || h === "hipbar") { const w = h === "backbar" ? 0.4 : 0.36; for (const [s, k] of [["l", 1], ["r", -1]]) reach(s, mid.clone().add(new T.Vector3(w * k * Math.sign(a.x - b.x || 1), 0.012, h === "backbar" ? -0.01 : 0))); easeJoints(); figure.updateMatrixWorld(true); }
  if (ex.leg) { const g = eqCache.legpad, kn = world("shin_r").add(world("shin_l")).multiplyScalar(0.5), an = world("foot_r").add(world("foot_l")).multiplyScalar(0.5), d = an.sub(kn).normalize(); g.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d); g.position.copy(kn).add(new T.Vector3(0, -d.z, d.y).multiplyScalar(-0.088 * ex.leg)); }
  fig.fly.visible = h === "fly";
  if (h === "fly") [b, a].forEach((p, i) => { const o = fig.flyP[i], sx = Math.sign(p.x) || 1, top = new T.Vector3(0.2 * sx, 1.78, -0.16), el = p.clone().add(new T.Vector3(0, 0.24, 0)); el.y = Math.max(el.y, 1.62); link(o.a, top, el); link(o.b, el, p.clone().add(new T.Vector3(0, -0.06, 0))); o.j.position.copy(el); o.g.position.copy(p); });
  if (h === "rope" && pulley) { const p = new T.Vector3(...pulley), kn = mid.clone().add(p.clone().sub(mid).normalize().multiplyScalar(Math.max(0.12, a.distanceTo(b) * 0.3))); [a, b].forEach((q, i) => { const o = fig.ropeP[i], end = q.clone().add(q.clone().sub(kn).normalize().multiplyScalar(0.05)); link(o.s, kn, end); o.k.position.copy(end); }); fig.ropeRing.position.copy(kn); mid.copy(kn); }
  for (const o of [fig.bar, fig.handle, fig.cbar, fig.lbar]) { o.position.copy(mid); o.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x) + Math.PI, 0); }
  fig.cable.visible = fig.cable2.visible = !!pulley;
  if (pulley) {
    const p = new T.Vector3(...pulley), set = (o, q) => { o.position.copy(p).add(q).multiplyScalar(0.5); o.scale.set(1, p.distanceTo(q), 1); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()); };
    if (h === "handles" && ex.eq.some(e => e.startsWith("cableTop"))) { set(fig.cable, a); set(fig.cable2, b); } else { set(fig.cable, mid); fig.cable2.visible = false; }
  }
  const pv = world("pelvis"); fig.shadow.position.set(pv.x, 0.002, pv.z);
}

/* ---------- Encuadre ---------- */
const CAMS = { back: [[2.5, 1.55, -2.5], [0, 0.95, 0]], map: [[0, 1.05, 3.6], [0, 0.95, 0]], side: [[3.4, 1.05, 0.9], [0, 0.78, -0.05]], front: [[1.5, 1.25, 3.3], [0, 0.95, 0]], three: [[2.3, 1.3, 2.7], [0, 0.95, 0]] };
const boxes = {}, fits = {}; let rim, rim2;
function boxOf(key, ex) {
  if (boxes[key]) return boxes[key];
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], v = new T.Vector3();
  const add = (x, y, z) => { [x, y, z].forEach((c, a) => { if (c < mn[a]) mn[a] = c; if (c > mx[a]) mx[a] = c; }); };
  const visit = o => {
    if (!o.visible || o === fig.shadow || o.userData.nofit || o === figure || o === fig.cable || o === fig.cable2) return;
    if (o.isMesh) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld); add(v.x, v.y, v.z); } }
    o.children.forEach(visit);
  };
  for (const t of [0, 0.5, 1]) {
    poseAt(key, ex, t); props(ex); scene.updateMatrixWorld(true); visit(scene);
    for (const o of meshes) if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); const b = o.boundingBox; add(b.min.x, b.min.y, b.min.z); add(b.max.x, b.max.y, b.max.z); }
  }
  mn[1] = Math.min(mn[1], 0);
  return boxes[key] = { mn, mx };
}
function fit(key, ex, aspect, yaw = 0, zoom = 1) {
  const id = key + "|" + aspect.toFixed(2);
  if (!fits[id]) {
    const { mn, mx } = boxOf(key, ex), c = mn.map((m, i) => (m + mx[i]) / 2), [pos, look] = CAMS[ex.cam] || CAMS.side;
    const dir = new T.Vector3(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]).normalize(), fov = 32, d0 = 6;
    camera.fov = fov; camera.aspect = aspect; camera.position.set(c[0] + dir.x * d0, c[1] + dir.y * d0, c[2] + dir.z * d0); camera.lookAt(c[0], c[1], c[2]); camera.updateMatrixWorld();
    const tv = Math.tan(fov / 2 * D) * 1.0, th = tv * aspect, v = new T.Vector3(); let need = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]).applyMatrix4(camera.matrixWorldInverse);
      need = Math.max(need, Math.abs(v.x) / th + v.z, Math.abs(v.y) / tv + v.z);
    }
    const dist = d0 + need;
    fits[id] = { p: [c[0] + dir.x * dist, c[1] + dir.y * dist, c[2] + dir.z * dist], c };
  }
  const f = fits[id];
  camera.fov = 32; camera.aspect = aspect;
  const q = new T.Vector3(...f.p).sub(v3(f.c)).applyAxisAngle(new T.Vector3(0, 1, 0), yaw).multiplyScalar(1 / zoom).add(v3(f.c)); q.y = Math.max(q.y, 0.12);
  camera.position.copy(q); camera.lookAt(...f.c); camera.updateProjectionMatrix();
}
// Principal = primer músculo del ejercicio; los demás son secundarios.
const levelsOf = (ex, ids) => ids?.length ? ids.map((m, i) => [MUSC3D[m] || [], i ? 0.34 : 1]) : ex.musc.map((g, i) => [[g], i ? 0.34 : 1]);
function frame(key, t, w, h, muscIds, o = {}) {
  const ex = EX[key]; if (!ex || !figure) return false;
  const period = (ex.period || 2.6) * 1000, ph = (t % period) / period, k = ease(ph < 0.5 ? ph * 2 : 2 - ph * 2);
  if (!boxes[key]) { setQuality(false); boxOf(key, ex); }
  setQuality(!!o.hq);
  poseAt(key, ex, k); props(ex);
  highlight(o.heat ? Object.entries(o.heat).map(([m, v]) => [MUSC3D[m] || [], v]) : levelsOf(ex, muscIds));
  mats.skin.emissiveIntensity = o.heat ? 0.35 : 0.42 + 0.22 * (0.5 + 0.5 * Math.sin(t / 380));
  fit(key, ex, w / h, o.yaw || 0, o.zoom || 1);
  // En el mapa corporal las luces giran con la cámara y son neutras: así la espalda se ve tan clara como el frente y el morado solo significa trabajo.
  const y = o.heat ? o.yaw || 0 : 0, c = Math.cos(y), n = Math.sin(y), luz = (l, X, Y, Z) => l.position.set(X * c + Z * n, Y, Z * c - X * n);
  luz(keyLight, 2.2, 4.2, 2.8); luz(rim, -3, 2.8, -3); luz(rim2, 3, 2, -3.5); rim.color.set(o.heat ? 0xffffff : 0xB9A2FF); rim.intensity = o.heat ? 1 : 2.6;
  if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
  renderer.render(scene, camera);
  return true;
}
/* ---------- Reproductor: un renderer para todos los lienzos visibles ---------- */
// En computador todas las tarjetas usan la malla completa; en el celular, solo la ficha y el mapa corporal.
const HQ = typeof matchMedia !== "undefined" && matchMedia("(hover: hover) and (min-width: 900px)").matches && (navigator.hardwareConcurrency || 4) >= 6;
// Girar con el dedo o el mouse (ficha y mapa corporal). Con el teclado: flechas izquierda y derecha.
function orbit(cv, o) {
  let x0 = null, last = 0; cv.style.touchAction = "pan-y";
  cv.addEventListener("pointerdown", e => { x0 = e.clientX; o.spin = 0; cv.setPointerCapture(e.pointerId); cv.classList.add("grab"); });
  cv.addEventListener("pointermove", e => { if (x0 == null) return; last = -(e.clientX - x0) * 0.011; x0 = e.clientX; o.yaw += last; yaws[cv.dataset.orbit] = o.yaw; o.drawn = false; cv.closest(".gfig")?.classList.add("turned"); });
  const up = () => { if (x0 == null) return; x0 = null; o.spin = Math.abs(last) > 0.02 ? last : 0; last = 0; o.drawn = false; cv.classList.remove("grab"); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("keydown", e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); o.yaw += d * 0.35; o.drawn = false; } });
}
const yaws = {}; // último giro de cada vista, para no perderlo al redibujar
const live = new Map(); let raf = 0, io = null, last = 0;
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function loop(now) {
  raf = requestAnimationFrame(loop);
  if (now - last < 1000 / 24) return; last = now;
  for (const [cv, o] of live) {
    if (!cv.isConnected) { live.delete(cv); io?.unobserve(cv); continue; }
    if (!o.visible) continue;
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75), w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; o.drawn = false; }
    if (o.drawn && (o.still || reduce())) continue;
    if (o.spin && !reduce()) { o.yaw += o.spin; o.spin *= 0.92; if (Math.abs(o.spin) < 1e-3) o.spin = 0; }
    const t = reduce() || o.still ? 900 : now + o.offset;
    if (frame(o.fig, t, w, h, o.musc, { hq: o.hq || HQ, yaw: o.yaw, zoom: o.zoom, heat: o.heat })) { const c = cv.getContext("2d"); c.clearRect(0, 0, w, h); c.drawImage(renderer.domElement, 0, 0); o.drawn = !o.spin; }
  }
  if (!live.size) { cancelAnimationFrame(raf); raf = 0; }
}
let fullReady = null;
export async function gym3dReady() {
  if (!ready) ready = (async () => {
    const [m, j] = await Promise.all([import("../vendor/three-gym.min.js" + VER), fetch("/models/rig.json" + VER).then(r => r.json())]);
    meta = j; init(m);
    const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
    build(await loader.loadAsync("/models/human-muscle-rig.lite.meshopt.glb" + VER));
    fullReady = loadFull(loader).then(() => { for (const o of live.values()) o.drawn = false; }).catch(e => console.warn("Malla completa no disponible", e));
    return true;
  })().catch(e => { console.warn("3D no disponible", e); return false; });
  return ready;
}

export async function _frame(key, t, w, h) { await gym3dReady(); frame(key, t, w, h); return renderer.domElement.toDataURL("image/png"); }
export const has3d = key => !!EX[key];
// Engancha todos los <canvas data-g3d="fig"> de la página. Se llama después de cada render.
export async function attach3d(root = document) {
  const cvs = [...root.querySelectorAll("canvas[data-g3d]")].filter(c => !live.has(c)); if (!cvs.length) return;
  if (!(await gym3dReady())) return;
  io = io || new IntersectionObserver(es => es.forEach(e => { const o = live.get(e.target); if (o) o.visible = e.isIntersecting; }), { rootMargin: "80px" });
  cvs.forEach((cv, i) => { live.set(cv, { fig: cv.dataset.g3d, musc: (cv.dataset.musc || "").split(",").filter(Boolean), offset: i * 430, visible: true, still: cv.dataset.still === "1", hq: cv.dataset.hq === "1", yaw: yaws[cv.dataset.orbit] ?? (+cv.dataset.yaw || 0) * D, zoom: +cv.dataset.zoom || 1, spin: 0, heat: cv.dataset.heat ? JSON.parse(cv.dataset.heat) : null }); if (cv.dataset.orbit) orbit(cv, live.get(cv)); io.observe(cv); cv.closest(".gfig")?.classList.add("g3d-on"); });
  if (!raf) raf = requestAnimationFrame(loop);
}
// Para generar imágenes fijas (widget): pose en el punto medio del movimiento.
export async function snapshot(key, w, h, k = 0.55, musc, o = {}) {
  if (!(await gym3dReady())) return null;
  await fullReady;
  const ex = EX[key]; if (!ex) return null;
  const period = (ex.period || 2.6) * 1000;
  frame(key, k * period / 2, w, h, musc, { hq: true, ...o });
  return renderer.domElement.toDataURL("image/png");
}
