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
const D = Math.PI / 180, VER = "?v=10";

/* ---------- Ejercicios ---------- */
const SEAT = { hip: [88, 4, 0], kn: [88] }, SITAT = [0, 0.565, 0.02];
const EX = {
  press_inclinado: { cam: "side", eq: ["incline:35"], hold: "db", at: [0, 0.56, 0.02], root: [-55], base: { hip: [42, 6, 0], kn: [95], grip: 1 },
    A: { arm: [12, 72, 0, 0], el: 100, sup: -40 }, B: { arm: [86, 14, 0, 0], el: 6, sup: -40 }, musc: ["chest", "shoulders", "triceps"] },
  press_banca: { cam: "side", eq: ["bench"], hold: "bar", at: [0, 0.56, 0.2], root: [-90], base: { hip: [-18, 10, 0], kn: [88], an: 10, grip: 1, sup: -120 },
    A: { arm: [10, 75, 0, 0], el: 95 }, B: { arm: [88, 16, 0, 0], el: 4 }, musc: ["chest", "triceps", "shoulders"] },
  peck_deck: { cam: "front", eq: ["seat"], hold: "handles", at: SITAT, base: { ...SEAT, grip: 1, sup: -80 },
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
  jalon: { cam: "front", eq: ["seat", "cableTop:0,2.3,0.05"], hold: "lbar", at: SITAT, root: [-8], base: { ...SEAT, grip: 1, sup: -150 },
    A: { arm: [0, 162, 0, 0], el: 4 }, B: { arm: [0, 80, 0, 0], el: 105, armR: [0, 80, 0, 0] }, musc: ["lats", "biceps", "upper_back"] },
  remo_polea: { cam: "side", eq: ["floorseat", "cableLow:0,0.45,1.15"], hold: "handles", at: [0, 0.5, 0], base: { hip: [80, 6, 0], kn: [22], an: 5, grip: 1, sup: -80 },
    A: { sp: 30, pv: 12, arm: [80, 8, 0, 0], el: 4 }, B: { sp: -6, pv: -6, arm: [-28, 10, 0, 0], el: 100, sc: [-15, 0, 0] }, musc: ["lats", "upper_back", "traps", "biceps"] },
  pullover_polea: { cam: "side", eq: ["cableTop:0,2.2,0.75"], hold: "cbar", floor: 0, base: { pv: 28, hip: [24, 3, 0], kn: [12], grip: 1, sup: -150 },
    A: { arm: [150, 8, 0, 0], el: 10 }, B: { arm: [12, 8, 0, 0], el: 8 }, musc: ["lats"] },
  curl_inclinado: { cam: "side", eq: ["incline:45"], hold: "db", at: [0, 0.56, 0.02], root: [-45], base: { hip: [45, 6, 0], kn: [92], grip: 1, sup: 0 },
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
  extension_cuad: { cam: "side", eq: ["seat", "legpad"], hold: "none", at: SITAT, base: { hip: [86, 4, 0], arm: [-10, 18, 0, 0], el: 30, grip: 0.8, sup: -80 },
    A: { kn: [88] }, B: { kn: [6] }, musc: ["quads"] },
  curl_femoral: { cam: "side", eq: ["seat", "legpad"], hold: "none", at: SITAT, base: { hip: [86, 4, 0], arm: [-10, 18, 0, 0], el: 30, grip: 0.8, sup: -80 },
    A: { kn: [6] }, B: { kn: [100] }, musc: ["hamstrings", "calves"] },
  gemelos: { cam: "side", eq: ["step"], hold: "db", floor: 0.12, base: { grip: 1, sup: -85, arm: [0, 2, 0, 0] },
    A: { an: 15 }, B: { an: -38 }, musc: ["calves"] },
  press_militar: { cam: "front", eq: ["seat"], hold: "db", at: SITAT, base: { ...SEAT, grip: 1, sup: 0 },
    A: { arm: [0, 84, 0, 90], el: 95 }, B: { arm: [0, 165, 0, 20], el: 8 }, musc: ["shoulders", "triceps"] },
  laterales: { cam: "front", eq: [], hold: "db", floor: 0, base: { grip: 1, sup: -85, pv: 4 },
    A: { arm: [4, 4, 0, 0], el: 12 }, B: { arm: [4, 84, 0, 0], el: 12 }, musc: ["shoulders"] },
  face_pull: { cam: "three", eq: ["cableTop:0,1.62,1.1"], hold: "rope", floor: 0, root: [-4], base: { hipR: [-12, 3, 0], hipL: [10, 3, 0], knL: [6], knR: [4], grip: 1, sup: -85 },
    A: { arm: [85, 8, 0, 0], el: 6 }, B: { arm: [0, 85, -10, 90], el: 100, sc: [-12, 0, 0] }, musc: ["shoulders", "upper_back", "traps"] },
  encogimientos: { cam: "front", eq: [], hold: "db", floor: 0, base: { grip: 1, sup: -85, arm: [0, 3, 0, 0] },
    A: { sc: [0, 0, 0] }, B: { sc: [0, 24, 0] }, musc: ["traps"] },
  curl_muneca: { cam: "side", eq: ["seat"], hold: "db", at: SITAT, base: { ...SEAT, sp: 25, pv: 10, arm: [32, 12, 0, 0], el: 78, sup: 0, grip: 1 },
    A: { wr: [-45, 0] }, B: { wr: [50, 0] }, musc: ["forearm_flexors"] },
  curl_muneca_inv: { cam: "side", eq: ["seat"], hold: "db", at: SITAT, base: { ...SEAT, sp: 25, pv: 10, arm: [32, 12, 0, 0], el: 78, sup: -165, grip: 1 },
    A: { wr: [45, 0] }, B: { wr: [-50, 0] }, musc: ["forearm_extensors"] },
  curl_inverso: { cam: "three", eq: [], hold: "bar", floor: 0, base: { grip: 1, sup: -155, arm: [0, 6, 0, 0] },
    A: { el: 5 }, B: { arm: [8, 6, 0, 0], el: 125 }, musc: ["forearm_extensors", "biceps"] },
  crunch_declinado: { cam: "side", eq: ["decline:20", "roller:0,0.76,0.78"], hold: "none", at: [0, 0.58, 0.1], root: [-110], base: { hip: [42, 6, 0], kn: [100], arm: [150, 40, 0, 0], el: 125, grip: 0.4, sup: -80 },
    A: {}, B: { sp: 60, pv: 22, nk: 20 }, musc: ["abs", "obliques"] },
  elev_piernas_banco: { cam: "side", eq: ["bench"], hold: "none", at: [0, 0.56, -0.15], root: [-90], base: { arm: [172, 20, 0, 0], el: 20, grip: 1, sup: -80 },
    A: { hip: [4, 3, 0], kn: [6] }, B: { hip: [88, 3, 0], kn: [10] }, musc: ["abs", "hip_flexors"] },
  elev_piernas: { cam: "three", eq: ["pullup"], hold: "none", grip: [2.22, 0], base: { arm: [178, 10, 0, 0], el: 0, grip: 1, sup: -150 },
    A: { hip: [4, 3, 0], kn: [8] }, B: { hip: [96, 3, 0], kn: [55] }, musc: ["abs", "hip_flexors"] },
};
// Músculos de la app (gym-data.js) → grupos del modelo.
const MUSC3D = { pecho: ["chest"], pecho_sup: ["chest"], triceps: ["triceps"], biceps: ["biceps"], hombro_ant: ["shoulders"], hombro_lat: ["shoulders"], hombro_post: ["shoulders"],
  dorsal: ["lats", "upper_back"], trapecio: ["traps"], braquial: ["biceps"], antebrazo: ["forearm_flexors", "forearm_extensors"], cuadriceps: ["quads"], isquios: ["hamstrings"],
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
let renderer, scene, camera, meta, bones = {}, meshes = [], figure, mats, pal, emi, eqCache = {}, fig = {}, ready = null;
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
  pal.base = () => { for (let c = 0; c < cells; c++) { pal.paint(c, [204, 204, 211]); emi.paint(c, [0, 0, 0]); } };
}
let lit = "";
function highlight(groups) {
  const key = groups.join(","); if (key === lit) return; lit = key;
  pal.base();
  const on = new Set(groups.flatMap(g => meta.groups[g] || []));
  for (const c of [...on]) (meta.surface[c] || []).forEach(x => on.add(x));
  for (const p of meta.patches) if (p.cells.some(c => on.has(c))) on.add(p.cell);
  for (const c of on) { pal.paint(c, [168, 120, 255]); emi.paint(c, [120, 60, 255]); }
}

function build(gltf) {
  figure = gltf.scene; scene.add(figure);
  figure.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh || o.isMesh) { o.frustumCulled = false; o.material = mats.skin; meshes.push(o); }
  });
  for (const [n, b] of Object.entries(bones)) { b.userData.rest = b.position.clone(); }
  // Mancuernas en las manos (siguen al hueso de la mano).
  const dbGeo = () => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.2, 12), mats.metal, [0, 0, 0], [1, 1, 1], [0, 0, 90])); for (const x of [-0.085, 0.085]) g.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 20), mats.dark, [x, 0, 0], [1, 1, 1], [0, 0, 90])); return g; };
  for (const s of ["r", "l"]) {
    const h = bones["hand_" + s], m = bones["middle_01_" + s], w = meta.joints["hand_" + s].pos, k = meta.joints["middle_01_" + s].pos;
    const d = dbGeo(); d.position.set((k[0] - w[0]) * 0.75 + (s === "r" ? 0.012 : -0.012), (k[1] - w[1]) * 0.75, (k[2] - w[2]) * 0.75 + 0.022); h.add(d); fig["db" + s] = d;
  }
}
function equipment(key) {
  if (eqCache[key]) return eqCache[key];
  const g = new T.Group(), { metal, dark, pad } = mats, box = (w, h, d, p, m = pad, r = [0, 0, 0]) => g.add(mesh(new T.BoxGeometry(w, h, d), m, p, [1, 1, 1], r));
  const post = (x, z, h, p0 = 0) => g.add(mesh(new T.CylinderGeometry(0.025, 0.025, h, 10), dark, [x, p0 + h / 2, z]));
  const [name, arg] = key.split(":");
  if (name === "bench" || name === "benchside") { box(0.3, 0.07, 1.15, [0, 0.42, name === "benchside" ? -0.75 : -0.3]); post(0, name === "benchside" ? -0.45 : 0.15, 0.4); post(0, name === "benchside" ? -1.05 : -0.75, 0.4); }
  if (name === "incline" || name === "decline") {
    const a = +arg * (name === "incline" ? 1 : -1);
    box(0.3, 0.07, 0.4, [0, 0.42, 0.08]);
    const back = new T.Group(); back.position.set(0, 0.45, -0.1); back.rotation.x = -(90 - a) * D;
    back.add(mesh(new T.BoxGeometry(0.3, 0.8, 0.07), pad, [0, 0.42, -0.06])); g.add(back);
    post(0, 0.08, 0.4); post(0, -0.45, 0.3);
  }
  if (name === "seat") { box(0.38, 0.07, 0.38, [0, 0.43, 0.02]); box(0.38, 0.6, 0.07, [0, 0.8, -0.2]); post(0, 0.02, 0.4); }
  if (name === "floorseat") { box(0.3, 0.08, 0.7, [0, 0.36, 0.1]); post(0, 0.1, 0.32); box(0.3, 0.3, 0.05, [0, 0.2, 0.95], dark, [-15, 0, 0]); }
  if (name === "preacher") { box(0.42, 0.05, 0.3, [0, 0.92, 0.32], pad, [40, 0, 0]); post(0, 0.42, 0.8); }
  if (name === "legpad") { g.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.36, 16), pad, [0, 0.12, 0.5], [1, 1, 1], [0, 0, 90])); post(0, 0.32, 0.35); }
  if (name === "dipbars") for (const x of [-0.27, 0.27]) { g.add(mesh(new T.CylinderGeometry(0.022, 0.022, 0.7, 12), metal, [x, 1.13, 0.05], [1, 1, 1], [90, 0, 0])); post(x, -0.28, 1.13); post(x, 0.38, 1.13); }
  if (name === "pullup") { g.add(mesh(new T.CylinderGeometry(0.02, 0.02, 1.2, 12), metal, [0, 2.22, 0], [1, 1, 1], [0, 0, 90])); for (const x of [-0.6, 0.6]) { post(x, -0.4, 2.26); g.add(mesh(new T.BoxGeometry(0.04, 0.04, 0.42), dark, [x, 2.22, -0.2])); } }
  if (name === "roller") { const [x, y, z] = arg.split(",").map(Number); for (const dy of [0.06, -0.06]) g.add(mesh(new T.CylinderGeometry(0.045, 0.045, 0.34, 16), pad, [x, y + dy, z], [1, 1, 1], [0, 0, 90])); post(x, z + 0.06, y); }
  if (name === "rack") { for (const x of [-0.6, 0.6]) post(x, 0.25, 1.8); }
  if (name === "step") box(0.5, 0.12, 0.3, [0, 0.06, 0.02], dark);
  if (name === "treadmill") { box(0.6, 0.1, 1.5, [0, 0.05, -0.05], dark); box(0.5, 0.02, 1.35, [0, 0.11, -0.05], pad); post(-0.32, 0.6, 1.1, 0.1); post(0.32, 0.6, 1.1, 0.1); box(0.7, 0.18, 0.1, [0, 1.25, 0.65], dark, [-30, 0, 0]); }
  if (name === "cableTop" || name === "cableLow") { const [x, y, z] = arg.split(",").map(Number); post(x - 0.0, z + (z > 0 ? 0.12 : -0.12), Math.max(y + 0.15, 2.3)); g.children.at(-1).userData.nofit = true; g.add(mesh(new T.TorusGeometry(0.05, 0.012, 8, 20), metal, [x, y, z], [1, 1, 1], [0, 90, 0])); g.userData.pulley = [x, y, z]; }
  g.visible = false; scene.add(g); eqCache[key] = g; return g;
}

function init(THREE) {
  T = THREE;
  const cv = document.createElement("canvas");
  renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = T.SRGBColorSpace;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(30, 1.2, 0.05, 30);
  scene.add(new T.HemisphereLight(0xffffff, 0x2a2833, 1.0));
  const key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(2.5, 4, 3); scene.add(key);
  const rim = new T.DirectionalLight(0xC7B5FF, 2.6); rim.position.set(-3, 2.5, -3); scene.add(rim);
  const fill = new T.DirectionalLight(0xffffff, 0.6); fill.position.set(-2, 1, 3); scene.add(fill);
  palette();
  mats = {
    skin: new T.MeshStandardMaterial({ map: pal, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.5, metalness: 0.05, side: T.DoubleSide }),
    metal: new T.MeshStandardMaterial({ color: 0x8E8D97, roughness: 0.25, metalness: 0.85 }),
    dark: new T.MeshStandardMaterial({ color: 0x3A3942, roughness: 0.6, metalness: 0.3 }),
    pad: new T.MeshStandardMaterial({ color: 0x24232A, roughness: 0.75, metalness: 0.05 }),
    cable: new T.LineBasicMaterial({ color: 0xBFBEC8 }),
  };
  const { metal, dark, pad } = mats;
  fig.bar = new T.Group(); fig.bar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 1.5, 12), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90]));
  for (const x of [-0.62, 0.62]) fig.bar.add(mesh(new T.CylinderGeometry(0.17, 0.17, 0.05, 28), dark, [x, 0, 0], [1, 1, 1], [0, 0, 90]));
  fig.cbar = new T.Group(); fig.cbar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.62, 12), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90]));
  fig.lbar = new T.Group(); for (const s of [-1, 1]) { fig.lbar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.36, 12), metal, [0.2 * s, 0, 0], [1, 1, 1], [0, 0, 90])); fig.lbar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.22, 12), metal, [0.46 * s, -0.035, 0], [1, 1, 1], [0, 0, 90 - 18 * s])); }
  fig.handle = new T.Group(); fig.handle.add(mesh(new T.CylinderGeometry(0.012, 0.012, 0.6, 10), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90]));
  fig.rope = new T.Group(); for (const x of [-0.06, 0.06]) fig.rope.add(mesh(new T.CylinderGeometry(0.016, 0.016, 0.22, 10), pad, [x, -0.05, 0], [1, 1, 1], [0, 0, x > 0 ? 20 : -20]));
  const lineGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 1, 0)]);
  fig.cable = new T.Line(lineGeo, mats.cable); fig.cable2 = new T.Line(lineGeo.clone(), mats.cable);
  for (const k of ["bar", "cbar", "lbar", "handle", "rope", "cable", "cable2"]) scene.add(fig[k]);
  const sc = document.createElement("canvas"); sc.width = sc.height = 128; const c = sc.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  fig.shadow = mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }), [0, 0.002, 0], [0.8, 0.8, 0.8], [-90, 0, 0]);
  scene.add(fig.shadow);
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
  for (const [n, j] of Object.entries(meta.joints)) if (j.ease && bones[n]) bones[n].quaternion.copy(QI().slerp(bones[j.ease.of].quaternion, j.ease.share));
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
  for (const o of [fig.bar, fig.handle, fig.rope, fig.cbar, fig.lbar]) { o.position.copy(mid); o.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x) + Math.PI, 0); }
  fig.cable.visible = fig.cable2.visible = !!pulley;
  if (pulley) {
    const p = new T.Vector3(...pulley), set = (line, q) => { const pos = line.geometry.attributes.position; pos.setXYZ(0, p.x, p.y, p.z); pos.setXYZ(1, q.x, q.y, q.z); pos.needsUpdate = true; line.geometry.computeBoundingSphere(); };
    if (h === "handles" && ex.eq.some(e => e.startsWith("cableTop"))) { set(fig.cable, a); set(fig.cable2, b); } else { set(fig.cable, mid); fig.cable2.visible = false; }
  }
  const pv = world("pelvis"); fig.shadow.position.set(pv.x, 0.002, pv.z);
}

/* ---------- Encuadre ---------- */
const CAMS = { side: [[3.4, 1.05, 0.9], [0, 0.78, -0.05]], front: [[1.5, 1.25, 3.3], [0, 0.95, 0]], three: [[2.3, 1.3, 2.7], [0, 0.95, 0]] };
const boxes = {}, fits = {};
function boxOf(key, ex) {
  if (boxes[key]) return boxes[key];
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], v = new T.Vector3();
  const add = (x, y, z) => { [x, y, z].forEach((c, a) => { if (c < mn[a]) mn[a] = c; if (c > mx[a]) mx[a] = c; }); };
  const visit = o => {
    if (!o.visible || o === fig.shadow || o.userData.nofit || o === figure) return;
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
function fit(key, ex, aspect) {
  const id = key + "|" + aspect.toFixed(2);
  if (!fits[id]) {
    const { mn, mx } = boxOf(key, ex), c = mn.map((m, i) => (m + mx[i]) / 2), [pos, look] = CAMS[ex.cam] || CAMS.side;
    const dir = new T.Vector3(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]).normalize(), fov = 32, d0 = 6;
    camera.fov = fov; camera.aspect = aspect; camera.position.set(c[0] + dir.x * d0, c[1] + dir.y * d0, c[2] + dir.z * d0); camera.lookAt(c[0], c[1], c[2]); camera.updateMatrixWorld();
    const tv = Math.tan(fov / 2 * D) * 0.9, th = tv * aspect, v = new T.Vector3(); let need = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]).applyMatrix4(camera.matrixWorldInverse);
      need = Math.max(need, Math.abs(v.x) / th + v.z, Math.abs(v.y) / tv + v.z);
    }
    const dist = d0 + need;
    fits[id] = { p: [c[0] + dir.x * dist, c[1] + dir.y * dist, c[2] + dir.z * dist], c };
  }
  const f = fits[id];
  camera.fov = 32; camera.aspect = aspect; camera.position.set(...f.p); camera.lookAt(...f.c); camera.updateProjectionMatrix();
}
function frame(key, t, w, h, muscIds) {
  const ex = EX[key]; if (!ex || !figure) return false;
  const period = (ex.period || 2.6) * 1000, ph = (t % period) / period, k = ease(ph < 0.5 ? ph * 2 : 2 - ph * 2);
  if (!boxes[key]) boxOf(key, ex);
  poseAt(key, ex, k); props(ex);
  const groups = muscIds?.length ? [...new Set(muscIds.flatMap(m => MUSC3D[m] || []))] : ex.musc;
  highlight(groups.length ? groups : ex.musc);
  mats.skin.emissiveIntensity = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t / 380));
  fit(key, ex, w / h);
  if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
  renderer.render(scene, camera);
  return true;
}
/* ---------- Reproductor: un renderer para todos los lienzos visibles ---------- */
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
    const t = reduce() || o.still ? 900 : now + o.offset;
    if (frame(o.fig, t, w, h, o.musc)) { const c = cv.getContext("2d"); c.clearRect(0, 0, w, h); c.drawImage(renderer.domElement, 0, 0); o.drawn = true; }
  }
  if (!live.size) { cancelAnimationFrame(raf); raf = 0; }
}
export async function gym3dReady() {
  if (!ready) ready = (async () => {
    const [m, j] = await Promise.all([import("../vendor/three-gym.min.js" + VER), fetch("/models/rig.json" + VER).then(r => r.json())]);
    meta = j; init(m);
    const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
    build(await loader.loadAsync("/models/human-muscle-rig.lite.meshopt.glb" + VER));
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
  cvs.forEach((cv, i) => { live.set(cv, { fig: cv.dataset.g3d, musc: (cv.dataset.musc || "").split(",").filter(Boolean), offset: i * 430, visible: true, still: cv.dataset.still === "1" }); io.observe(cv); cv.closest(".gfig")?.classList.add("g3d-on"); });
  if (!raf) raf = requestAnimationFrame(loop);
}
// Para generar imágenes fijas (widget): pose en el punto medio del movimiento.
export async function snapshot(key, w, h, k = 0.55, musc) {
  if (!(await gym3dReady())) return null;
  const ex = EX[key]; if (!ex) return null;
  const period = (ex.period || 2.6) * 1000;
  frame(key, k * period / 2, w, h, musc);
  return renderer.domElement.toDataURL("image/png");
}
