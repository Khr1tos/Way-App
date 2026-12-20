// Maniquí 3D animado para el Gimnasio (Three.js, MIT, empaquetado en /vendor/three-gym.min.js).
// Un solo renderer WebGL dibuja todas las tarjetas: en cada cuadro pone al maniquí en la pose del ejercicio,
// muestra su equipo, renderiza y copia la imagen al <canvas> 2D de esa tarjeta. Así no se gastan contextos WebGL.
// Músculos: cada grupo es un volumen sobre el cuerpo; los que trabaja el ejercicio se pintan en púrpura con brillo.
// Convenciones de las poses (grados): el maniquí mira a +Z, Y arriba.
//   brazo x<0 adelante, z>0 abre el izquierdo (z<0 el derecho), y gira el brazo horizontalmente; tw rota el brazo sobre su eje.
//   codo x<0 flexiona; cadera x<0 flexiona; rodilla x>0 flexiona; tobillo x>0 punta abajo; tronco x>0 inclina adelante.
let T = null;
const D = Math.PI / 180;

/* ---------- Ejercicios ---------- */
const STAND = 0.93, SIT = 0.55;
const seatLegs = { lh: [-90, 0, 4], rh: [-90, 0, -4], lk: [90, 0, 0], rk: [90, 0, 0] };
const EX = {
  press_inclinado: { cam: "side", eq: ["incline:35"], hold: "db", root: [0, 0.52, 0, -55, 0, 0],
    base: { lh: [-35, 0, 6], rh: [-35, 0, -6], lk: [95, 0, 0], rk: [95, 0, 0] },
    A: { ls: [-10, 0, 72], rs: [-10, 0, -72], le: [-95, 0, 0], re: [-95, 0, 0] }, B: { ls: [-88, 0, 12], rs: [-88, 0, -12], le: [-5, 0, 0], re: [-5, 0, 0] }, musc: ["pecs", "delts", "triceps"] },
  press_banca: { cam: "side", eq: ["bench"], hold: "bar", root: [0, 0.56, 0.2, -90, 0, 0],
    base: { lh: [35, 0, 8], rh: [35, 0, -8], lk: [85, 0, 0], rk: [85, 0, 0], la: [-20, 0, 0], ra: [-20, 0, 0] },
    A: { ls: [-12, 0, 74], rs: [-12, 0, -74], le: [-92, 0, 0], re: [-92, 0, 0] }, B: { ls: [-88, 0, 14], rs: [-88, 0, -14], le: [-4, 0, 0], re: [-4, 0, 0] }, musc: ["pecs", "triceps", "delts"] },
  peck_deck: { cam: "front", eq: ["seat"], hold: "handles", root: [0, SIT, 0, 0, 0, 0], base: { ...seatLegs },
    A: { ls: [0, 0, 82], rs: [0, 0, -82], le: [-25, 0, 0], re: [-25, 0, 0] }, B: { ls: [0, -78, 82], rs: [0, 78, -82], le: [-25, 0, 0], re: [-25, 0, 0] }, musc: ["pecs"] },
  ext_overhead: { cam: "side", eq: ["cableLow:0,0.3,-0.7"], hold: "rope", root: [0, STAND, 0, 12, 0, 0], base: { lh: [-14, 0, 3], rh: [10, 0, -3], lk: [8, 0, 0], rk: [5, 0, 0] },
    A: { ls: [-165, 0, 8], rs: [-165, 0, -8], le: [-115, 0, 0], re: [-115, 0, 0] }, B: { ls: [-160, 0, 8], rs: [-160, 0, -8], le: [-8, 0, 0], re: [-8, 0, 0] }, musc: ["triceps"] },
  pushdown: { cam: "side", eq: ["cableTop:0,2.15,0.45"], hold: "cbar", root: [0, STAND, 0, 8, 0, 0], base: { lk: [6, 0, 0], rk: [6, 0, 0] },
    A: { ls: [-18, 0, 6], rs: [-18, 0, -6], le: [-105, 0, 0], re: [-105, 0, 0] }, B: { ls: [-8, 0, 6], rs: [-8, 0, -6], le: [-4, 0, 0], re: [-4, 0, 0] }, musc: ["triceps"] },
  fondos: { cam: "side", eq: ["dipbars"], hold: "none", root: [0, 1.08, 0, 14, 0, 0], base: { lh: [-25, 0, 2], rh: [-15, 0, -2], lk: [80, 0, 0], rk: [75, 0, 0] },
    A: { ls: [62, 0, 12], rs: [62, 0, -12], le: [-78, 0, 0], re: [-78, 0, 0], root: [0, 1.08, 0] }, B: { ls: [8, 0, 12], rs: [8, 0, -12], le: [-6, 0, 0], re: [-6, 0, 0], root: [0, 1.3, 0] }, musc: ["triceps", "pecs"] },
  caminadora: { cam: "side", eq: ["treadmill"], hold: "none", root: [0, 0.98, 0, 6, 0, 0], period: 0.9,
    A: { lh: [-32, 0, 0], rh: [22, 0, 0], lk: [20, 0, 0], rk: [55, 0, 0], ls: [30, 0, 6], rs: [-30, 0, -6], le: [-75, 0, 0], re: [-85, 0, 0], la: [-10, 0, 0], ra: [25, 0, 0], root: [0, 1.0, 0] },
    B: { lh: [22, 0, 0], rh: [-32, 0, 0], lk: [55, 0, 0], rk: [20, 0, 0], ls: [-30, 0, 6], rs: [30, 0, -6], le: [-85, 0, 0], re: [-75, 0, 0], la: [25, 0, 0], ra: [-10, 0, 0], root: [0, 1.0, 0] }, musc: ["quads", "calves", "glutes"] },
  jalon: { cam: "front", eq: ["seat", "cableTop:0,2.3,0"], hold: "lbar", root: [0, SIT, 0, -8, 0, 0], base: { ...seatLegs },
    A: { ls: [0, 0, 160], rs: [0, 0, -160], le: [0, 0, 0], re: [0, 0, 0], ltw: 90, rtw: -90 }, B: { ls: [0, 0, 80], rs: [0, 0, -80], le: [-105, 0, 0], re: [-105, 0, 0], ltw: 90, rtw: -90 }, musc: ["lats", "biceps"] },
  remo_polea: { cam: "side", eq: ["floorseat", "cableLow:0,0.45,1.15"], hold: "handles", root: [0, 0.48, 0, 0, 0, 0], base: { lh: [-82, 0, 6], rh: [-82, 0, -6], lk: [25, 0, 0], rk: [25, 0, 0], la: [-10, 0, 0], ra: [-10, 0, 0] },
    A: { sp: [22, 0, 0], ls: [-80, 0, 8], rs: [-80, 0, -8], le: [-4, 0, 0], re: [-4, 0, 0] }, B: { sp: [-6, 0, 0], ls: [28, 0, 10], rs: [28, 0, -10], le: [-100, 0, 0], re: [-100, 0, 0] }, musc: ["lats", "traps", "biceps"] },
  pullover_polea: { cam: "side", eq: ["cableTop:0,2.2,0.75"], hold: "cbar", root: [0, STAND, 0, 22, 0, 0], base: { lh: [-18, 0, 3], rh: [-18, 0, -3], lk: [14, 0, 0], rk: [14, 0, 0] },
    A: { ls: [-150, 0, 10], rs: [-150, 0, -10], le: [-10, 0, 0], re: [-10, 0, 0] }, B: { ls: [-18, 0, 10], rs: [-18, 0, -10], le: [-8, 0, 0], re: [-8, 0, 0] }, musc: ["lats"] },
  curl_inclinado: { cam: "side", eq: ["incline:45"], hold: "db", root: [0, 0.52, 0, -45, 0, 0], base: { lh: [-45, 0, 6], rh: [-45, 0, -6], lk: [95, 0, 0], rk: [95, 0, 0] },
    A: { ls: [40, 0, 10], rs: [40, 0, -10], le: [-4, 0, 0], re: [-4, 0, 0] }, B: { ls: [40, 0, 10], rs: [40, 0, -10], le: [-125, 0, 0], re: [-125, 0, 0] }, musc: ["biceps"] },
  curl_predicador: { cam: "side", eq: ["seat", "preacher"], hold: "cbar", root: [0, SIT, 0, 12, 0, 0], base: { ...seatLegs },
    A: { ls: [-52, 0, 10], rs: [-52, 0, -10], le: [-18, 0, 0], re: [-18, 0, 0] }, B: { ls: [-52, 0, 10], rs: [-52, 0, -10], le: [-118, 0, 0], re: [-118, 0, 0] }, musc: ["biceps"] },
  curl_martillo: { cam: "three", eq: [], hold: "dbv", root: [0, STAND, 0, 0, 0, 0],
    A: { ls: [0, 0, 6], rs: [0, 0, -6], le: [-6, 0, 0], re: [-6, 0, 0], ltw: 90, rtw: -90 }, B: { ls: [-8, 0, 6], rs: [-8, 0, -6], le: [-128, 0, 0], re: [-128, 0, 0], ltw: 90, rtw: -90 }, musc: ["biceps", "forearm"] },
  sentadilla: { cam: "three", eq: [], hold: "backbar", root: [0, STAND, 0, 0, 0, 0], base: { ls: [25, 0, 72], rs: [25, 0, -72], le: [-115, 0, 0], re: [-115, 0, 0] },
    A: { root: [0, STAND, 0, 0, 0, 0] }, B: { root: [0, 0.5, -0.24, 32, 0, 0], lh: [-122, 0, 8], rh: [-122, 0, -8], lk: [118, 0, 0], rk: [118, 0, 0], la: [-28, 0, 0], ra: [-28, 0, 0] }, musc: ["quads", "glutes"] },
  rumano: { cam: "side", eq: [], hold: "bar", root: [0, STAND, 0, 0, 0, 0],
    A: { root: [0, STAND, 0, 0, 0, 0], ls: [0, 0, 8], rs: [0, 0, -8] }, B: { root: [0, 0.9, -0.08, 72, 0, 0], lh: [-68, 0, 0], rh: [-68, 0, 0], lk: [14, 0, 0], rk: [14, 0, 0], la: [-12, 0, 0], ra: [-12, 0, 0], ls: [-70, 0, 8], rs: [-70, 0, -8] }, musc: ["hams", "glutes"] },
  hip_thrust: { cam: "side", eq: ["benchside"], hold: "hipbar", root: [0, 0.48, 0, -90, 0, 0], base: { ls: [-28, 0, 24], rs: [-28, 0, -24], le: [-35, 0, 0], re: [-35, 0, 0] },
    A: { root: [0, 0.24, 0.05, -62, 0, 0], lh: [-55, 0, 6], rh: [-55, 0, -6], lk: [80, 0, 0], rk: [80, 0, 0], la: [-10, 0, 0], ra: [-10, 0, 0] },
    B: { root: [0, 0.5, 0, -88, 0, 0], lh: [-4, 0, 6], rh: [-4, 0, -6], lk: [92, 0, 0], rk: [92, 0, 0], la: [0, 0, 0], ra: [0, 0, 0] }, musc: ["glutes", "hams"] },
  extension_cuad: { cam: "side", eq: ["seat", "legpad"], hold: "none", root: [0, SIT, 0, -6, 0, 0], base: { lh: [-84, 0, 4], rh: [-84, 0, -4], ls: [10, 0, 14], rs: [10, 0, -14], le: [-30, 0, 0], re: [-30, 0, 0] },
    A: { lk: [88, 0, 0], rk: [88, 0, 0] }, B: { lk: [6, 0, 0], rk: [6, 0, 0] }, musc: ["quads"] },
  curl_femoral: { cam: "side", eq: ["seat", "legpad"], hold: "none", root: [0, SIT, 0, -6, 0, 0], base: { lh: [-84, 0, 4], rh: [-84, 0, -4], ls: [10, 0, 14], rs: [10, 0, -14], le: [-30, 0, 0], re: [-30, 0, 0] },
    A: { lk: [6, 0, 0], rk: [6, 0, 0] }, B: { lk: [100, 0, 0], rk: [100, 0, 0] }, musc: ["hams", "calves"] },
  gemelos: { cam: "side", eq: ["step"], hold: "db", root: [0, STAND + 0.1, 0, 0, 0, 0], base: { ls: [0, 0, 8], rs: [0, 0, -8] },
    A: { root: [0, STAND + 0.08, 0], la: [-18, 0, 0], ra: [-18, 0, 0] }, B: { root: [0, STAND + 0.2, 0], la: [38, 0, 0], ra: [38, 0, 0] }, musc: ["calves"] },
  press_militar: { cam: "front", eq: ["seat"], hold: "db", root: [0, SIT, 0, 0, 0, 0], base: { ...seatLegs, ltw: 90, rtw: -90 },
    A: { ls: [0, 0, 84], rs: [0, 0, -84], le: [-95, 0, 0], re: [-95, 0, 0] }, B: { ls: [0, 0, 165], rs: [0, 0, -165], le: [-8, 0, 0], re: [-8, 0, 0] }, musc: ["delts", "triceps"] },
  laterales: { cam: "front", eq: [], hold: "db", root: [0, STAND, 0, 4, 0, 0],
    A: { ls: [0, 0, 12], rs: [0, 0, -12], le: [-12, 0, 0], re: [-12, 0, 0] }, B: { ls: [0, 0, 86], rs: [0, 0, -86], le: [-12, 0, 0], re: [-12, 0, 0] }, musc: ["delts"] },
  face_pull: { cam: "three", eq: ["cableTop:0,1.65,1.1"], hold: "rope", root: [0, STAND, 0, -4, 0, 0], base: { lh: [-12, 0, 3], rh: [10, 0, -3], lk: [8, 0, 0], rk: [4, 0, 0] },
    A: { ls: [-85, 0, 10], rs: [-85, 0, -10], le: [-6, 0, 0], re: [-6, 0, 0] }, B: { ls: [0, 32, 88], rs: [0, -32, -88], le: [-95, 0, 0], re: [-95, 0, 0], ltw: 90, rtw: -90 }, musc: ["delts", "traps"] },
  encogimientos: { cam: "front", eq: [], hold: "db", root: [0, STAND, 0, 0, 0, 0], base: { ls: [0, 0, 7], rs: [0, 0, -7] },
    A: { sh: 0 }, B: { sh: 0.055 }, musc: ["traps"] },
  curl_muneca: { cam: "side", eq: ["seat"], hold: "db", root: [0, SIT, 0, 20, 0, 0], base: { ...seatLegs, ls: [-30, 0, 8], rs: [-30, 0, -8], le: [-70, 0, 0], re: [-70, 0, 0] },
    A: { lw: [40, 0, 0], rw: [40, 0, 0] }, B: { lw: [-45, 0, 0], rw: [-45, 0, 0] }, musc: ["forearm"] },
  curl_muneca_inv: { cam: "side", eq: ["seat"], hold: "db", root: [0, SIT, 0, 20, 0, 0], base: { ...seatLegs, ls: [-30, 0, 8], rs: [-30, 0, -8], le: [-70, 0, 0], re: [-70, 0, 0] },
    A: { lw: [-40, 0, 0], rw: [-40, 0, 0] }, B: { lw: [45, 0, 0], rw: [45, 0, 0] }, musc: ["forearm"] },
  curl_inverso: { cam: "three", eq: [], hold: "bar", root: [0, STAND, 0, 0, 0, 0],
    A: { ls: [0, 0, 8], rs: [0, 0, -8], le: [-6, 0, 0], re: [-6, 0, 0] }, B: { ls: [-10, 0, 8], rs: [-10, 0, -8], le: [-125, 0, 0], re: [-125, 0, 0] }, musc: ["forearm", "biceps"] },
  crunch_declinado: { cam: "side", eq: ["decline:20", "roller:0,0.76,0.78"], hold: "none", root: [0, 0.58, 0.1, -110, 0, 0], base: { lh: [-40, 0, 6], rh: [-40, 0, -6], lk: [100, 0, 0], rk: [100, 0, 0], ls: [-150, 0, 40], rs: [-150, 0, -40], le: [-130, 0, 0], re: [-130, 0, 0] },
    A: { sp: [0, 0, 0], ch: [0, 0, 0] }, B: { sp: [32, 0, 0], ch: [26, 0, 0], nk: [15, 0, 0] }, musc: ["abs"] },
  elev_piernas_banco: { cam: "side", eq: ["bench"], hold: "none", root: [0, 0.56, -0.15, -90, 0, 0], base: { ls: [-175, 0, 20], rs: [-175, 0, -20], le: [-40, 0, 0], re: [-40, 0, 0] },
    A: { lh: [8, 0, 3], rh: [8, 0, -3], lk: [6, 0, 0], rk: [6, 0, 0] }, B: { lh: [-88, 0, 3], rh: [-88, 0, -3], lk: [10, 0, 0], rk: [10, 0, 0] }, musc: ["abs"] },
  elev_piernas: { cam: "three", eq: ["pullup"], hold: "none", root: [0, 1.06, 0, 0, 0, 0], base: { ls: [-178, 0, 12], rs: [-178, 0, -12], le: [0, 0, 0], re: [0, 0, 0] },
    A: { lh: [-4, 0, 3], rh: [-4, 0, -3], lk: [8, 0, 0], rk: [8, 0, 0] }, B: { lh: [-95, 0, 3], rh: [-95, 0, -3], lk: [60, 0, 0], rk: [60, 0, 0] }, musc: ["abs"] },
};
// Músculos de la app (gym-data.js) → volúmenes del maniquí.
const MUSC3D = { pecho: ["pecs"], pecho_sup: ["pecs"], triceps: ["triceps"], biceps: ["biceps"], hombro_ant: ["delts"], hombro_lat: ["delts"], hombro_post: ["delts"],
  dorsal: ["lats"], trapecio: ["traps"], braquial: ["biceps"], antebrazo: ["forearm"], cuadriceps: ["quads"], isquios: ["hams"], gluteos: ["glutes"], gemelos: ["calves"],
  abdomen: ["abs"], cardio: ["quads", "calves"] };

/* ---------- Construcción ---------- */
let renderer, scene, camera, fig, mats, eqCache = {}, ready = null;
function limb(len, r1, r2, n = 18) {
  const pts = [];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new T.Vector2(Math.sin(a) * r1 + 1e-4, Math.cos(a) * r1)); }
  for (let i = 1; i < 8; i++) { const t = i / 8, r = r1 + (r2 - r1) * t + Math.sin(t * Math.PI) * (r1 * 0.12); pts.push(new T.Vector2(r, -len * t)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r2 + 1e-4, -len - Math.sin(a) * r2)); }
  return new T.LatheGeometry(pts.reverse().map(p => p).reverse(), n);
}
const mesh = (g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(r[0] * D, r[1] * D, r[2] * D); return o; };
const grp = (parent, p = [0, 0, 0], order = "XYZ") => { const g = new T.Group(); g.position.set(...p); g.rotation.order = order; parent?.add(g); return g; };
function build() {
  const body = new T.MeshStandardMaterial({ color: 0xC9C8D0, roughness: 0.42, metalness: 0.04 });
  const muscle = new T.MeshStandardMaterial({ color: 0xBEBDC6, roughness: 0.38, metalness: 0.04 });
  const glow = new T.MeshStandardMaterial({ color: 0xB794FF, emissive: 0x7C4DFF, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0 });
  const halo = new T.MeshBasicMaterial({ color: 0x9B6BFF, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide });
  const metal = new T.MeshStandardMaterial({ color: 0x8E8D97, roughness: 0.25, metalness: 0.85 });
  const dark = new T.MeshStandardMaterial({ color: 0x3A3942, roughness: 0.6, metalness: 0.3 });
  const pad = new T.MeshStandardMaterial({ color: 0x24232A, roughness: 0.75, metalness: 0.05 });
  const cable = new T.LineBasicMaterial({ color: 0xBFBEC8 });
  mats = { body, muscle, glow, halo, metal, dark, pad, cable };
  const sph = new T.SphereGeometry(1, 28, 20);
  const f = { muscles: {} };
  const addM = (name, parent, p, s, r) => { const m = mesh(sph, muscle, p, s, r); parent.add(m); const h = mesh(sph, halo, p, s.map(v => v * 1.32), r); h.visible = false; parent.add(h); (f.muscles[name] = f.muscles[name] || []).push([m, h]); };
  f.root = grp(null, [0, STAND, 0], "XYZ");
  // Pelvis y tronco
  f.pelvis = grp(f.root);
  f.pelvis.add(mesh(sph, body, [0, -0.02, 0], [0.155, 0.11, 0.1]));
  f.spine = grp(f.pelvis, [0, 0.06, 0]);
  f.spine.add(mesh(limb(0.16, 0.125, 0.135), body, [0, 0.17, 0], [1, 1, 0.72], [180, 0, 0]));
  f.chest = grp(f.spine, [0, 0.19, 0]);
  f.chest.add(mesh(sph, body, [0, 0.12, 0], [0.175, 0.16, 0.115]));
  f.chest.add(mesh(sph, body, [0, 0.22, -0.01], [0.2, 0.06, 0.1]));
  f.neck = grp(f.chest, [0, 0.27, 0]);
  f.neck.add(mesh(limb(0.07, 0.045, 0.05), body, [0, 0.07, 0], [1, 1, 1], [180, 0, 0]));
  f.head = grp(f.neck, [0, 0.1, 0]);
  f.head.add(mesh(sph, body, [0, 0.07, 0.01], [0.088, 0.112, 0.1]));
  addM("pecs", f.chest, [0.07, 0.15, 0.085], [0.078, 0.06, 0.035], [0, 10, -8]); addM("pecs", f.chest, [-0.07, 0.15, 0.085], [0.078, 0.06, 0.035], [0, -10, 8]);
  addM("abs", f.spine, [0, 0.09, 0.08], [0.075, 0.12, 0.03]);
  addM("lats", f.chest, [0.12, 0.08, -0.03], [0.05, 0.12, 0.07], [0, 0, 10]); addM("lats", f.chest, [-0.12, 0.08, -0.03], [0.05, 0.12, 0.07], [0, 0, -10]);
  addM("traps", f.chest, [0, 0.25, -0.05], [0.13, 0.045, 0.06]);
  addM("glutes", f.pelvis, [0.065, -0.05, -0.07], [0.07, 0.075, 0.05]); addM("glutes", f.pelvis, [-0.065, -0.05, -0.07], [0.07, 0.075, 0.05]);
  // Brazos
  for (const s of [1, -1]) {
    const k = s > 0 ? "l" : "r";
    const lift = grp(f.chest, [0, 0, 0]); f[k + "lift"] = lift;
    const sh = grp(lift, [0.205 * s, 0.22, -0.01], "YZX"); f[k + "s"] = sh;
    const tw = grp(sh); f[k + "tw"] = tw;
    tw.add(mesh(limb(0.27, 0.05, 0.04), body));
    addM("delts", tw, [0.005 * s, -0.035, 0], [0.065, 0.075, 0.068]);
    addM("biceps", tw, [0, -0.14, 0.028], [0.04, 0.085, 0.04]);
    addM("triceps", tw, [0, -0.13, -0.03], [0.043, 0.095, 0.04]);
    const el = grp(tw, [0, -0.28, 0]); f[k + "e"] = el;
    el.add(mesh(limb(0.25, 0.04, 0.03), body));
    addM("forearm", el, [0, -0.08, 0.005], [0.043, 0.095, 0.042]);
    const wr = grp(el, [0, -0.26, 0]); f[k + "w"] = wr;
    wr.add(mesh(sph, body, [0, -0.045, 0.005], [0.032, 0.055, 0.022]));
    f[k + "hand"] = grp(wr, [0, -0.06, 0.012]);
    // Piernas
    const hip = grp(f.pelvis, [0.09 * s, -0.07, 0]); f[k + "h"] = hip;
    hip.add(mesh(limb(0.43, 0.075, 0.05), body));
    addM("quads", hip, [0, -0.2, 0.035], [0.068, 0.17, 0.05]);
    addM("hams", hip, [0, -0.22, -0.035], [0.06, 0.16, 0.048]);
    const kn = grp(hip, [0, -0.44, 0]); f[k + "k"] = kn;
    kn.add(mesh(limb(0.41, 0.05, 0.035), body));
    addM("calves", kn, [0, -0.12, -0.03], [0.045, 0.1, 0.045]);
    const an = grp(kn, [0, -0.43, 0]); f[k + "a"] = an;
    an.add(mesh(sph, body, [0, -0.025, 0.06], [0.045, 0.03, 0.11]));
  }
  // Equipo de mano
  const dbGeo = () => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.2, 12), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90])); for (const x of [-0.085, 0.085]) g.add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 20), dark, [x, 0, 0], [1, 1, 1], [0, 0, 90])); return g; };
  f.dbL = dbGeo(); f.dbR = dbGeo(); f.lhand.add(f.dbL); f.rhand.add(f.dbR);
  f.bar = new T.Group(); f.bar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 1.5, 12), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90]));
  for (const x of [-0.62, 0.62]) f.bar.add(mesh(new T.CylinderGeometry(0.17, 0.17, 0.05, 28), dark, [x, 0, 0], [1, 1, 1], [0, 0, 90]));
  f.handle = new T.Group(); f.handle.add(mesh(new T.CylinderGeometry(0.012, 0.012, 0.6, 10), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90]));
  f.cbar = new T.Group(); f.cbar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.62, 12), metal, [0, 0, 0], [1, 1, 1], [0, 0, 90]));
  for (const x of [-0.31, 0.31]) f.cbar.add(mesh(new T.SphereGeometry(0.02, 10, 8), dark, [x, 0, 0]));
  f.lbar = new T.Group(); for (const s of [-1, 1]) { f.lbar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.36, 12), metal, [0.2 * s, 0, 0], [1, 1, 1], [0, 0, 90])); f.lbar.add(mesh(new T.CylinderGeometry(0.014, 0.014, 0.22, 12), metal, [0.46 * s, -0.035, 0], [1, 1, 1], [0, 0, 90 - 18 * s])); f.lbar.add(mesh(new T.CylinderGeometry(0.02, 0.02, 0.12, 12), pad, [0.52 * s, -0.055, 0], [1, 1, 1], [0, 0, 90 - 18 * s])); }
  f.rope = new T.Group(); for (const x of [-0.06, 0.06]) f.rope.add(mesh(new T.CylinderGeometry(0.016, 0.016, 0.22, 10), pad, [x, -0.05, 0], [1, 1, 1], [0, 0, x > 0 ? 20 : -20]));
  const lineGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 1, 0)]);
  f.cable = new T.Line(lineGeo, cable); f.cable2 = new T.Line(lineGeo.clone(), cable);
  return f;
}
// Máquinas y bancos (en coordenadas del mundo, piso en y = 0).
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
  renderer.setPixelRatio(1); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = T.SRGBColorSpace;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(30, 1.2, 0.1, 30);
  scene.add(new T.HemisphereLight(0xffffff, 0x2a2833, 0.9));
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(2.5, 4, 3); scene.add(key);
  const rim = new T.DirectionalLight(0xC7B5FF, 2.4); rim.position.set(-3, 2.5, -3); scene.add(rim);
  const fill = new T.DirectionalLight(0xffffff, 0.5); fill.position.set(-2, 1, 3); scene.add(fill);
  fig = build(); scene.add(fig.root);
  // Sombra suave en el piso
  const sc = document.createElement("canvas"); sc.width = sc.height = 128; const c = sc.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  const shadow = mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }), [0, 0.002, 0], [0.9, 0.9, 0.9], [-90, 0, 0]);
  scene.add(shadow);
  for (const k of ["bar", "cbar", "lbar", "handle", "rope", "cable", "cable2"]) scene.add(fig[k]);
  scene.userData.shadow = shadow;
}

/* ---------- Pose ---------- */
const ease = t => 0.5 - 0.5 * Math.cos(t * Math.PI);
const Z3 = [0, 0, 0];
const mix = (a, b, t, z = 0) => { a = a ?? z; b = b ?? z; return Array.isArray(a) ? a.map((v, i) => v + ((b[i] ?? 0) - v) * t) : a + (b - a) * t; };
const JOINTS = { sp: "spine", ch: "chest", nk: "neck", ls: "ls", rs: "rs", le: "le", re: "re", lw: "lw", rw: "rw", lh: "lh", rh: "rh", lk: "lk", rk: "rk", la: "la", ra: "ra" };
function pose(ex, t) {
  const A = { ...ex.base, ...ex.A }, B = { ...ex.base, ...ex.B };
  for (const j of Object.values(JOINTS)) fig[j].rotation.set(0, 0, 0);
  fig.ltw.rotation.set(0, 0, 0); fig.rtw.rotation.set(0, 0, 0); fig.llift.position.y = 0; fig.rlift.position.y = 0;
  for (const [k, j] of Object.entries(JOINTS)) { if (A[k] == null && B[k] == null) continue; const v = mix(A[k], B[k], t, Z3); fig[j].rotation.set(v[0] * D, v[1] * D, v[2] * D); }
  for (const s of ["l", "r"]) { const v = mix(A[s + "tw"], B[s + "tw"], t); if (v) fig[s + "tw"].rotation.y = v * D; }
  const sh = mix(A.sh, B.sh, t); if (sh) { fig.llift.position.y = sh; fig.rlift.position.y = sh; }
  const full = r => [...r.slice(0, 3), ...(r.length > 3 ? r.slice(3) : ex.root.slice(3))];
  const r = mix(full(A.root ?? ex.root), full(B.root ?? ex.root), t);
  fig.root.position.set(r[0], r[1], r[2]);
  const rr = r.slice(3);
  fig.root.rotation.set(rr[0] * D, rr[1] * D, rr[2] * D);
}
function props(ex) {
  for (const g of Object.values(eqCache)) g.visible = false;
  let pulley = null;
  for (const k of ex.eq) { const g = equipment(k); g.visible = true; if (g.userData.pulley) pulley = g.userData.pulley; }
  const h = ex.hold;
  fig.dbL.visible = fig.dbR.visible = h === "db" || h === "dbv";
  for (const d of [fig.dbL, fig.dbR]) d.rotation.set(0, h === "dbv" ? 90 * D : 0, 0);
  fig.bar.visible = ["bar", "backbar", "hipbar"].includes(h); fig.handle.visible = h === "handles"; fig.rope.visible = h === "rope"; fig.cbar.visible = h === "cbar"; fig.lbar.visible = h === "lbar";
  scene.updateMatrixWorld(true);
  const a = new T.Vector3(), b = new T.Vector3(); fig.lhand.getWorldPosition(a); fig.rhand.getWorldPosition(b);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  if (h === "backbar") { fig.chest.localToWorld(mid.set(0, 0.25, -0.12)); }
  if (h === "hipbar") { fig.pelvis.localToWorld(mid.set(0, 0.02, 0.14)); }
  for (const o of [fig.bar, fig.handle, fig.rope, fig.cbar, fig.lbar]) { o.position.copy(mid); o.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x) + Math.PI, 0); }
  fig.cable.visible = fig.cable2.visible = !!pulley;
  if (pulley) {
    const p = new T.Vector3(...pulley), set = (line, q) => { const pos = line.geometry.attributes.position; pos.setXYZ(0, p.x, p.y, p.z); pos.setXYZ(1, q.x, q.y, q.z); pos.needsUpdate = true; line.geometry.computeBoundingSphere(); };
    if (h === "handles" && ex.eq.some(e => e.startsWith("cableTop"))) { set(fig.cable, a); set(fig.cable2, b); } else { set(fig.cable, mid); fig.cable2.visible = false; }
  }
}
function highlight(list, pulse) {
  for (const [name, parts] of Object.entries(fig.muscles)) {
    const on = list.includes(name);
    for (const [m, h] of parts) { m.material = on ? mats.glow : mats.muscle; h.visible = on; }
  }
  mats.glow.emissiveIntensity = 0.55 + 0.5 * pulse; mats.halo.opacity = 0.16 + 0.18 * pulse;
}
// Encuadre automático: caja del maniquí + equipo en las poses A, media y B; la cámara retrocede hasta que todo cabe.
const boxes = {}, fits = {};
function boxOf(key, ex) {
  if (boxes[key]) return boxes[key];
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], v = new T.Vector3();
  const visit = o => {
    if (!o.visible || o === scene.userData.shadow || o.userData.nofit) return;
    if (o.isMesh && o.material !== mats.halo) {
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld); for (let a = 0; a < 3; a++) { const c = v.getComponent(a); if (c < mn[a]) mn[a] = c; if (c > mx[a]) mx[a] = c; } }
    }
    o.children.forEach(visit);
  };
  for (const t of [0, 0.5, 1]) { pose(ex, t); props(ex); visit(scene); }
  mn[1] = Math.min(mn[1], 0); // siempre se ve el piso
  return boxes[key] = { mn, mx };
}
function fit(key, ex, aspect) {
  const id = key + "|" + aspect.toFixed(2);
  if (!fits[id]) {
    const { mn, mx } = boxOf(key, ex), c = mn.map((m, i) => (m + mx[i]) / 2), [pos, look] = CAMS[ex.cam] || CAMS.side;
    const dir = new T.Vector3(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]).normalize(), fov = 32, d0 = 6;
    camera.fov = fov; camera.aspect = aspect; camera.position.set(c[0] + dir.x * d0, c[1] + dir.y * d0, c[2] + dir.z * d0); camera.lookAt(c[0], c[1], c[2]); camera.updateMatrixWorld();
    const tv = Math.tan(fov / 2 * D) * 0.88, th = tv * aspect, v = new T.Vector3(); let need = -1e9;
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
const CAMS = { side: [[3.4, 1.05, 0.9], [0, 0.78, -0.05]], front: [[1.5, 1.25, 3.3], [0, 0.95, 0]], three: [[2.3, 1.3, 2.7], [0, 0.95, 0]] };
function frame(key, t, w, h, muscIds) {
  const ex = EX[key]; if (!ex) return false;
  const period = (ex.period || 2.6) * 1000, ph = (t % period) / period, k = ease(ph < 0.5 ? ph * 2 : 2 - ph * 2);
  if (!boxes[key]) boxOf(key, ex);
  pose(ex, k); props(ex); scene.userData.shadow.position.set(fig.root.position.x, 0.002, fig.root.position.z);
  const list = muscIds?.length ? [...new Set(muscIds.flatMap(m => MUSC3D[m] || []))] : ex.musc;
  highlight(list, 0.5 + 0.5 * Math.sin(t / 380));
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
  if (now - last < 1000 / 30) return; last = now;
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
  if (!ready) ready = import("../vendor/three-gym.min.js?v=187").then(m => { init(m); return true; }).catch(e => { console.warn("3D no disponible", e); return false; });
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
