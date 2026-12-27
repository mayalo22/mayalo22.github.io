// החדר של מעיין: תמונה אחת שמקבלת עומק ותנועה. כל התוכן מגיע מאותו data.json,
// והחלונות מציגים את אותם רכיבים של האתר הרגיל. הסבר ב־README שבתיקייה.
const $ = (s, r = document) => r.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-motion");
const IW = 1672, IH = 941; // כל המיקומים כאן הם בפיקסלים של התמונה המקורית

/* ---------- what is where in the photo ---------- */
// חפץ: [מרכז x, מרכז y, רוחב, גובה, x של הכוכב, y של הכוכב]
const PLACES = {
  coffee: [968, 562, 84, 84, 966, 522], chocolate: [929, 592, 84, 44, 926, 578], keys: [1013, 597, 74, 40, 1012, 584], necklace: [1161, 420, 96, 120, 1161, 380],
  apron: [1402, 345, 130, 400, 1404, 262], painting: [1560, 492, 214, 334, 1580, 352], ravioli: [529, 786, 176, 90, 529, 756],
  tracks: [235, 478, 330, 130, 120, 462], macarons: [1208, 306, 150, 96, 1208, 282], scissors: [1084, 597, 72, 40, 1086, 584], cardigan: [172, 690, 250, 310, 188, 600],
  starfish: [552, 592, 70, 40, 552, 578],
  tree: [262, 165, 126, 260, 256, 90], nightsky: [369, 150, 84, 150, 369, 120],
  ceiling: [891, 40, 640, 90, 891, 34], porsche: [328, 412, 180, 90, 330, 380], tubes: [1252, 430, 96, 96, 1252, 394], coat: [1508, 312, 130, 320, 1512, 210]
};
const SHELF = [[585.5, 670], [707.5, 794.5], [830, 918.5], [955, 1043.5]].map(([a, b]) => [a, 204.5, b, 337.5]).reverse(); // הספר הראשון שיצא מימין
const MONITOR = [702, 389.5, 917.5, 515];
const TABLET = [[593.5, 501.5], [672.5, 495.5], [691, 577], [610.5, 587]];
const CANVAS = [[1496, 340], [1664.7, 326.3], [1630.7, 657.5], [1456, 632.7]];
const STARS = [[512, 13], [565, 9], [583, 28], [677, 17], [697, 6], [752, 16], [806, 28], [837, 8], [891, 19], [970, 16], [1030, 14], [1108, 18], [1172, 8], [1247, 27], [1294, 8], [1379, 14], [1423, 23], [1448, 12], [1520, 15], [1576, 16]];

/* ---------- time of day ---------- */
function moodNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", month: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const h = +p.hour + p.minute / 60, sunset = 18.2 + 1.6 * Math.cos((+p.month - 6.5) / 12 * Math.PI * 2);
  return h < 6 || h > sunset + .3 ? "night" : "day";
}

/* ---------- drawings that go into the photo ---------- */
function makeCanvas(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
  draw(g, w, h); return c;
}
const font = (weight, size) => `${weight} ${size}px Heebo, sans-serif`;

function gradient(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}

function pill(g, x, y, w, h, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); }

function fitText(g, text, x, y, max, weight, size) {
  do { g.font = font(weight, size); size -= 2; } while (g.measureText(text).width > max && size > 12);
  g.fillText(text, x, y);
}

function drawMonitor(g, w, h, direct, covers) {
  g.fillStyle = gradient(g, 0, 0, w, h, ["#fff8fc", "#f3e6fb"]); g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, 58);
  ["#ff6b8f", "#ffc65c", "#6fd39a"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(34 + i * 30, 29, 9, 0, 7); g.fill(); });
  pill(g, w / 2, 29, w * .5, 34, "#f4eaf8"); g.fillStyle = "#5d4a70"; g.font = font(500, 20); g.fillText("החנות של מעיין", w / 2, 31);
  g.fillStyle = "#2a1240"; g.font = font(900, 62); g.fillText("עותק חתום, ישירות ממני", w / 2, 122);
  const n = covers.length, cw = Math.min(150, (w - 160) / n - 24), ch = cw * 1.58, step = cw + 26;
  covers.forEach((img, i) => {
    const x = w / 2 + ((n - 1) / 2 - i) * step - cw / 2;
    g.shadowColor = "rgba(60,20,90,.35)"; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.drawImage(img, x, 180, cw, ch); g.shadowColor = "transparent"; g.shadowOffsetY = 0;
  });
  pill(g, w / 2, h - 76, 430, 84, gradient(g, w / 2 - 215, 0, w / 2 + 215, 0, ["#7743de", "#cf2c7e"]));
  g.fillStyle = "#fff"; g.font = font(800, 38); g.fillText(`להזמנה · ${direct.price} ₪ לספר`, w / 2, h - 74);
}

function drawBack(g, w, h, book) {
  g.fillStyle = gradient(g, 0, 0, w, h, ["#5a2a86", "#b0226a"]); g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; fitText(g, book.title, w / 2, h * .16, w * .84, 900, 60);
  g.font = font(400, 25); g.textAlign = "center";
  let line = "", y = h * .28;
  for (const word of book.description.split(" ")) {
    if (g.measureText(`${line} ${word}`).width > w * .82) { g.fillText(line, w / 2, y); line = word; y += 38; } else line = line ? `${line} ${word}` : word;
  }
  g.fillText(line, w / 2, y);
  g.font = font(700, 28); g.fillText("מעיין גלעד", w / 2, h * .93);
}

function drawGuardian(g, w, h) {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.fillStyle = "#0b1f22"; g.fillRect(0, 0, w, h);
  const leaf = (x, y, l, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .24, l, 0); g.quadraticCurveTo(l * .5, l * .24, 0, 0); g.fill(); g.strokeStyle = "rgba(210,255,220,.16)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
  for (let i = 0; i < 330; i++) leaf(r() * w, r() * h, 50 + r() * 120, r() * 6.3, `hsl(${145 + r() * 45} ${32 + r() * 30}% ${11 + r() * 21}%)`);
  [w * .29, w * .71].forEach((x, k) => {
    const y = h * .45, ew = w * .19, eh = h * .085;
    const eye = new Path2D(`M${x - ew} ${y} Q${x} ${y - eh * 2} ${x + ew} ${y} Q${x} ${y + eh * 1.7} ${x - ew} ${y}Z`);
    g.save(); g.clip(eye); g.fillStyle = "#dcebf6"; g.fillRect(0, 0, w, h);
    const ir = g.createRadialGradient(x, y, 6, x, y, eh * 1.05); ir.addColorStop(0, "#c8f1ff"); ir.addColorStop(.45, "#3a9be8"); ir.addColorStop(1, "#0e3c8c"); g.fillStyle = ir; g.beginPath(); g.arc(x, y - 3, eh * 1.05, 0, 7); g.fill();
    g.fillStyle = "#050b20"; g.beginPath(); g.arc(x, y - 3, eh * .46, 0, 7); g.fill();
    g.fillStyle = "#fffbe0"; g.shadowColor = "#fff3a8"; g.shadowBlur = 22; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? eh * .12 : eh * .36; g.lineTo(x + Math.cos(a) * q, y - 3 + Math.sin(a) * q); } g.fill(); g.restore();
    g.strokeStyle = "#071416"; g.lineWidth = 9; g.stroke(eye);
    for (let i = 0; i < 16; i++) leaf(x - ew * 1.2 + r() * ew * 2.4, y + (i % 2 ? eh * 1.35 : -eh * 1.5) + r() * 16, 50 + r() * 50, (k ? 2.6 : .3) + r() * .7, `hsl(${150 + r() * 25} 42% ${17 + r() * 14}%)`);
  });
  g.fillStyle = "rgba(170,225,175,.3)"; g.font = `900 ${w * .2}px Heebo`; ["מ", "ל", "א", "ך"].forEach((c, i) => { g.save(); g.translate(w * (.82 - i * .21), h * (.75 + (i % 2) * .06)); g.rotate((i - 1.5) * .12); g.fillText(c, 0, 0); g.restore(); });
  for (let i = 0; i < 36; i++) leaf(r() * w, h * (.66 + r() * .3), 34 + r() * 46, r() * 6.3, `hsl(${150 + r() * 25} 42% ${15 + r() * 14}%)`);
}

/* ---------- drawers and the things inside them ---------- */
const DRAWERS = { notebook: [526.5, 637, 112.5, 59.5], ticket: [1010, 637.5, 115, 59.5], heart: [1010, 707.5, 115, 70.5], note: [1010, 788.5, 115, 68.5] };
const WOOD = [1016, 642, 34, 48];
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function starPath(g, x, y, r, a = 0) { g.beginPath(); for (let i = 0; i < 10; i++) { const t = a - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); }
// מדבקה זוהרת: פלסטיק חלבי ביום, ירוק־צהוב רך בחושך
function sticker(g, x, y, r, a, dark, squash = 1) {
  g.save(); g.translate(x, y); g.scale(1, squash); g.lineJoin = "round"; g.lineWidth = r * .22;
  if (dark) { const h = g.createRadialGradient(0, 0, r * .3, 0, 0, r * 3.2); h.addColorStop(0, "rgba(150,255,130,.34)"); h.addColorStop(.4, "rgba(110,235,120,.10)"); h.addColorStop(1, "rgba(90,220,120,0)"); g.fillStyle = h; g.fillRect(-r * 3.2, -r * 3.2, r * 6.4, r * 6.4); }
  else { g.shadowColor = "rgba(60,40,50,.4)"; g.shadowBlur = r * .16; g.shadowOffsetY = r * .07; }
  const f = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.5); f.addColorStop(0, dark ? "#e9ffc4" : "#f4f8dc"); f.addColorStop(1, dark ? "#a6f58e" : "#dbe7b4");
  g.fillStyle = g.strokeStyle = f; starPath(g, 0, 0, r, a); g.stroke(); g.shadowColor = "transparent"; g.fill();
  if (!dark) { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = r * .04; starPath(g, 0, 0, r * .98, a); g.stroke(); } g.restore();
}
function drawSky(g, w, h, rgb) {
  const [r, gg, b] = rgb, k = (m) => `rgb(${r * m},${gg * m},${b * m})`, bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, k(.5)); bg.addColorStop(.55, k(.72)); bg.addColorStop(1, k(.9)); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const R = rnd(77); for (let i = 0; i < 9000; i++) { g.fillStyle = R() > .5 ? "rgba(255,240,255,.018)" : "rgba(0,0,0,.05)"; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
  const put = []; for (let i = 0; i < 900 && put.length < 74; i++) { const y = Math.pow(R(), .8) * h * .97, near = 1 - y / h, s = (.5 + near * 1.1) * (R() > .86 ? 25 : R() > .45 ? 15 : 9), x = R() * w; if (put.every(p => Math.hypot(p[0] - x, (p[1] - y) * 1.2) > (p[2] + s) * 2.1)) put.push([x, y, s, near]); }
  put.forEach(([x, y, s, near]) => sticker(g, x, y, s, R() * 6.3, true, .5 + near * .42));
  return put;
}
const paper = (g, w, h, tone = "#fffdf6") => { g.fillStyle = tone; g.fillRect(0, 0, w, h); const R = rnd(5); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,95,70,${R() * .05})`; g.fillRect(R() * w, R() * h, 1 + R() * 4, 1); } const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, "rgba(255,255,255,.35)"); s.addColorStop(1, "rgba(90,60,40,.16)"); g.fillStyle = s; g.fillRect(0, 0, w, h); };
const ITEMS3D = {
  notebook: { size: [700, 520], draw(g, w, h) {
    paper(g, w, h); g.strokeStyle = "rgba(90,130,190,.38)"; g.lineWidth = 2; for (let y = 86; y < h; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "rgba(215,90,110,.5)"; g.beginPath(); g.moveTo(w - 78, 0); g.lineTo(w - 78, h); g.stroke();
    for (let y = 26; y < h; y += 37) { g.fillStyle = "#4a3038"; g.beginPath(); g.arc(24, y, 7, 0, 7); g.fill(); g.strokeStyle = "#b9b4bd"; g.lineWidth = 5; g.beginPath(); g.arc(8, y - 3, 17, -.9, 1.2); g.stroke(); }
    g.lineCap = g.lineJoin = "round"; const pen = (wd, ...pts) => { g.lineWidth = wd; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts.at(-1)); g.stroke(); };
    g.strokeStyle = "#27367f";
    // "גיא" בכתב יד
    pen(9, [428, 194], [440, 188], [454, 196], [456, 236], [462, 312]); pen(9, [458, 268], [440, 290], [418, 314]); pen(9, [376, 190], [392, 194], [388, 212], [380, 236]);
    pen(9, [262, 190], [290, 238], [334, 314]); pen(9, [328, 188], [326, 218], [302, 252]); pen(9, [286, 238], [266, 262], [262, 314]);
    const heart = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(0, 28); g.bezierCurveTo(-46, -4, -26, -40, 0, -15); g.bezierCurveTo(27, -42, 45, -4, 0, 28); g.lineWidth = 5 / s; g.stroke(); g.restore(); };
    g.strokeStyle = "#c22a55"; heart(170, 160, 1.15, -.25); heart(540, 150, 1.4, .2); heart(520, 372, 1.05, -.1); heart(180, 368, 1.5, .16); heart(350, 118, .75, .1); heart(368, 418, .85, -.2); heart(96, 262, .7, .2); heart(590, 262, .7, -.2);
    g.strokeStyle = "rgba(39,54,127,.8)"; for (let j = 0; j < 2; j++) { const p = []; for (let i = 0; i < 24; i++) p.push([j ? 560 - i * 5 : 100 + i * 7, (j ? 462 : 462) + (i % 2 ? -13 : 13) + i * .4]); pen(3, ...p); }
    g.strokeStyle = "rgba(39,54,127,.75)"; const sp = []; for (let i = 0; i < 46; i++) sp.push([420 - i * 3.4 + Math.cos(i * .9) * 13, 60 + Math.sin(i * .9) * 14]); pen(2.6, ...sp);
  } },
  ticket: { size: [760, 330], draw(g, w, h) {
    paper(g, w, h, "#fdfbff"); g.direction = "ltr"; const G = g.createLinearGradient(0, 0, w, 0); G.addColorStop(0, "#41307d"); G.addColorStop(1, "#8b3f9d"); g.fillStyle = G; g.fillRect(0, 0, w, 62);
    g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "800 29px Heebo"; g.fillText("BOARDING PASS", 28, 33); g.textAlign = "right"; g.fillText("✈", w - 230, 33);
    const t = (s, x, y, f, c = "#2b1b46") => { g.textAlign = "left"; g.fillStyle = c; g.font = f; g.fillText(s, x, y); }, sm = "600 17px Heebo", mu = "#8a7a9c";
    t("FROM", 28, 98, sm, mu); t("LONDON", 28, 134, "900 44px Heebo"); t("TO", 300, 98, sm, mu); t("TEL AVIV", 300, 134, "900 44px Heebo"); t("→", 238, 134, "700 38px Heebo", "#a3195f");
    t("PASSENGER", 28, 200, sm, mu); t("EDEN", 28, 230, "800 31px Heebo"); t("ONE WAY", 300, 230, "800 31px Heebo", "#a3195f");
    g.strokeStyle = "rgba(80,60,100,.45)"; g.setLineDash([7, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(560, 0); g.lineTo(560, h); g.stroke(); g.setLineDash([]);
    t("EDEN", 586, 98, "800 25px Heebo"); t("TEL AVIV", 586, 132, "800 25px Heebo"); const R = rnd(31); g.fillStyle = "#1d1430"; for (let x = 586; x < 735;) { const a = 2 + R() * 6; g.fillRect(x, 165, a, 128); x += a + 2 + R() * 5; } for (let x = 28; x < 500;) { const a = 2 + R() * 6; g.fillRect(x, 266, a, 40); x += a + 2 + R() * 6; }
  } },
  heart: { size: [560, 500], draw(g, w, h) {
    const rr = (x, y, W, H, r) => { g.beginPath(); g.roundRect(x, y, W, H, r); }; let f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#4b2b63"); f.addColorStop(1, "#27153a"); g.fillStyle = f; rr(0, 0, w, h, 26); g.fill();
    f = g.createRadialGradient(w * .4, h * .3, 20, w / 2, h / 2, w * .62); f.addColorStop(0, "#fbf3f4"); f.addColorStop(1, "#cdb6c2"); g.fillStyle = f; rr(30, 30, w - 60, h - 60, 16); g.fill(); const R = rnd(9); for (let i = 0; i < 9000; i++) { g.fillStyle = R() > .5 ? "rgba(255,255,255,.12)" : "rgba(110,70,95,.08)"; g.fillRect(32 + R() * (w - 64), 32 + R() * (h - 64), 2, 2); }
    // שרשרת כסף: חוליות קטנות עם צל
    const P = t => { const m = Math.abs(t), k = Math.max(0, (m - 1.5) / (Math.PI - 1.5)), s = Math.sign(t); return [w / 2 + s * (m < 1.5 ? 150 * Math.sin(m) : 150 * (1 - k) ** 1.12), m < 1.5 ? 160 - Math.cos(m) * 92 : 153 + k * 172]; };
    for (const sh of [1, 0]) for (let t = -Math.PI; t < Math.PI; t += .03) { const [x, y] = P(t), [X, Y] = P(t + .01), a = Math.atan2(Y - y, X - x); g.save(); g.translate(x + sh * 4, y + sh * 7); g.rotate(a); if (sh) { g.fillStyle = "rgba(70,35,60,.13)"; g.beginPath(); g.ellipse(0, 0, 6, 4, 0, 0, 7); g.fill(); } else { g.strokeStyle = Math.round(t / .03) % 2 ? "#f6f7fb" : "#8d90a0"; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 4.4, Math.round(t / .03) % 2 ? 2.8 : 1, 0, 0, 7); g.stroke(); } g.restore(); }
    const H = (s, dy = 0, dx = 0) => { g.beginPath(); g.moveTo(w / 2 + dx, 420 + dy - (1 - s) * 55); g.bezierCurveTo(w / 2 + dx - 118 * s, 345 + dy, w / 2 + dx - 74 * s, 372 + dy - 100 * s, w / 2 + dx, 370 + dy - 36 * s); g.bezierCurveTo(w / 2 + dx + 74 * s, 372 + dy - 100 * s, w / 2 + dx + 118 * s, 345 + dy, w / 2 + dx, 420 + dy - (1 - s) * 55); };
    g.save(); g.filter = "blur(7px)"; g.fillStyle = "rgba(70,35,60,.5)"; H(1, 10, 6); g.fill(); g.restore();
    f = g.createLinearGradient(w / 2 - 70, 290, w / 2 + 70, 420); f.addColorStop(0, "#fff"); f.addColorStop(.35, "#aeb2c2"); f.addColorStop(.6, "#f3f4f9"); f.addColorStop(1, "#7f8496"); g.fillStyle = f; H(1); g.fill();
    g.save(); H(.86); g.clip(); g.fillStyle = "#c9cede"; g.fillRect(0, 0, w, h); for (let y = 306; y < 420; y += 13) for (let x = w / 2 - 78 + (y % 2 ? 0 : 6.5); x < w / 2 + 80; x += 13) { const c = g.createRadialGradient(x - 2, y - 2, 0, x, y, 7); c.addColorStop(0, "#fff"); c.addColorStop(.45, R() > .5 ? "#dfe9ff" : "#f6e6ff"); c.addColorStop(1, "#80879e"); g.fillStyle = c; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.restore();
    g.fillStyle = "#fff"; for (const [x, y, s] of [[w / 2 - 40, 326, 13], [w / 2 + 34, 350, 9]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? s * .16 : s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  } },
  note: { size: [520, 480], glow: true, draw(g, w, h, dark) {
    paper(g, w, h); let f = g.createLinearGradient(0, h * .48, 0, h * .54); f.addColorStop(0, "rgba(120,90,70,0)"); f.addColorStop(.5, "rgba(120,90,70,.24)"); f.addColorStop(.52, "rgba(255,255,255,.7)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(0, h * .48, w, h * .06);
    if (dark) { g.fillStyle = "rgba(34,20,48,.62)"; g.fillRect(0, 0, w, h); }
    sticker(g, w * .5, h * .5, 118, .16, dark);
  } }
};

function drawTablet(g, w, h, series, when, logo, brand) {
  g.fillStyle = gradient(g, 0, 0, w, h, ["#4a1a6e", "#1b0b34", "#3a1560"]); g.fillRect(0, 0, w, h);
  const glow = g.createRadialGradient(w / 2, h * .42, 10, w / 2, h * .42, w * .7);
  glow.addColorStop(0, "rgba(255,95,168,.55)"); glow.addColorStop(1, "rgba(255,95,168,0)"); g.fillStyle = glow; g.fillRect(0, 0, w, h);
  if (logo) { g.save(); g.beginPath(); g.roundRect(w / 2 - 56, 70, 112, 112, 26); g.clip(); g.drawImage(logo, w / 2 - 56, 70, 112, 112); g.restore(); }
  g.fillStyle = "#fff"; if (brand) { const bw = w * .88, bh = bw * brand.height / brand.width; g.drawImage(brand, (w - bw) / 2, h * .41 - bh / 2, bw, bh); g.direction = "rtl"; } else fitText(g, series.title, w / 2, h * .42, w * .86, 900, 132);
  g.fillStyle = "#ffc6e0"; g.font = font(500, 38); g.fillText("סדרת דרמה חדשה", w / 2, h * .575);
  pill(g, w / 2, h * .69, w * .74, 88, gradient(g, w * .13, 0, w * .87, 0, ["#7743de", "#cf2c7e"]));
  g.fillStyle = "#fff"; fitText(g, `${when.when} ב־${series.platform}`, w / 2, h * .692, w * .66, 800, 46);
  g.font = font(700, 38); g.fillStyle = "#fff";
  g.fillText(when.live ? "▶ לפרק הראשון" : when.days > 1 ? `עוד ${when.days} ימים` : when.days === 1 ? "מחר!" : "", w / 2, h * .82);
}

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const loadImage = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });

// ציור תמונה לתוך מרובע בפרספקטיבה (טאבלט, קנבס)
function drawQuad(g, img, q, S, n = 14) {
  const [p0, p1, p2, p3] = q, iw = img.width, ih = img.height;
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], sx = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], sy = p0[1] - p1[1] + p2[1] - p3[1];
  const den = dx1 * dy2 - dx2 * dy1, a = (sx * dy2 - dx2 * sy) / den, b = (dx1 * sy - sx * dy1) / den;
  const at = (u, v) => { const w = a * u + b * v + 1; return [((p1[0] - p0[0] + a * p1[0]) * u + (p3[0] - p0[0] + b * p3[0]) * v + p0[0]) / w * S, ((p1[1] - p0[1] + a * p1[1]) * u + (p3[1] - p0[1] + b * p3[1]) * v + p0[1]) / w * S]; };
  const tri = (A, B, C, a0, b0, c0) => {
    const mx = (A[0] + B[0] + C[0]) / 3, my = (A[1] + B[1] + C[1]) / 3, grow = P => { const x = P[0] - mx, y = P[1] - my, l = Math.hypot(x, y) || 1; return [P[0] + x / l * .8, P[1] + y / l * .8]; };
    g.save(); g.beginPath(); [A, B, C].map(grow).forEach((P, i) => g[i ? "lineTo" : "moveTo"](...P)); g.closePath(); g.clip();
    const D = (b0[0] - a0[0]) * (c0[1] - a0[1]) - (c0[0] - a0[0]) * (b0[1] - a0[1]);
    const m = k => [((B[k] - A[k]) * (c0[1] - a0[1]) - (C[k] - A[k]) * (b0[1] - a0[1])) / D, ((C[k] - A[k]) * (b0[0] - a0[0]) - (B[k] - A[k]) * (c0[0] - a0[0])) / D];
    const [xa, xc] = m(0), [ya, yc] = m(1);
    g.transform(xa, ya, xc, yc, A[0] - xa * a0[0] - xc * a0[1], A[1] - ya * a0[0] - yc * a0[1]); g.drawImage(img, 0, 0); g.restore();
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = i / n, v = j / n, U = (i + 1) / n, Vv = (j + 1) / n, A = at(u, v), B = at(U, v), C = at(U, Vv), D = at(u, Vv);
    tri(A, B, C, [u * iw, v * ih], [U * iw, v * ih], [U * iw, Vv * ih]); tri(A, C, D, [u * iw, v * ih], [U * iw, Vv * ih], [u * iw, Vv * ih]);
  }
}

// מפת עומק: אדום = כמה קרוב, ירוק = זכוכית החלון, כחול = מסך מואר
function drawDepth(g, w) {
  const k = w / IW, c = (d, gl = 0, sc = 0) => `rgb(${d * 255},${gl * 255},${sc * 255})`;
  g.scale(k, k); g.lineJoin = g.lineCap = "round"; g.fillStyle = c(.15); g.fillRect(0, 0, IW, IH);
  const grad = (x0, y0, x1, y1, a, b) => { const r = g.createLinearGradient(x0, y0, x1, y1); r.addColorStop(0, c(a)); r.addColorStop(1, c(b)); return r; };
  const poly = (f, ...p) => { g.fillStyle = typeof f === "number" ? c(f) : f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  const line = (d, t, ...p) => { g.strokeStyle = c(d); g.lineWidth = t; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const oval = (d, x, y, rx, ry) => { g.fillStyle = c(d); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  poly(grad(0, 45, 0, 0, .15, .28), 400, 0, IW, 0, IW, 20, 1630, 48, 530, 45);
  poly(grad(0, 800, 0, IH, .16, .55), 480, 800, IW, 800, IW, IH, 0, IH);
  poly(grad(1625, 0, IW, 0, .15, .28), 1625, 40, IW, 0, IW, 830, 1625, 790);
  poly(grad(512, 0, 0, 0, .15, .55), 0, 0, 512, 30, 512, 800, 0, IH);
  // window panes: outside is far away
  const out = c(.03, 1); poly(out, 92, 0, 156, 0, 156, 150, 90, 138); poly(out, 89, 150, 156, 160, 157, 292, 82, 288); poly(out, 80, 306, 158, 310, 158, 550, 52, 622);
  poly(out, 196, 0, 262, 0, 418, 98, 418, 308, 196, 299); poly(out, 196, 312, 418, 318, 418, 540, 196, 600);
  poly(.3, 448, 36, 506, 48, 514, 600, 455, 600); poly(.5, 0, 0, 92, 0, 60, 560, 100, IH, 0, IH);
  // back wall
  poly(.23, 552, 165, 1074, 165, 1074, 348, 552, 348); poly(.2, 562, 172, 1064, 172, 1064, 336, 562, 336); SHELF.forEach(([a, y, b, z]) => poly(.23, a, y, b, y, b, z, a, z));
  poly(.23, 888, 78, 1056, 78, 1056, 162, 888, 162); oval(.24, 777, 136, 30, 28); oval(.24, 848, 136, 28, 28);
  line(.27, 34, 600, 100, 660, 80, 740, 90); line(.27, 34, 545, 110, 520, 190, 530, 290, 500, 380); poly(.25, 605, 105, 670, 105, 662, 162, 612, 162);
  poly(.27, 1086, 118, 1332, 118, 1326, 816, 1086, 816); poly(.23, 1108, 135, 1308, 135, 1308, 780, 1108, 780); [250, 352, 477, 585, 690].forEach(y => line(.27, 6, 1108, y, 1308, y));
  oval(.28, 1215, 88, 70, 30); line(.28, 26, 1280, 100, 1292, 220); poly(.27, 1138, 264, 1280, 264, 1280, 350, 1138, 350); poly(.26, 1120, 366, 1202, 366, 1202, 474, 1120, 474); poly(.27, 1208, 392, 1296, 392, 1296, 470, 1208, 470);
  poly(.2, 1385, 160, 1422, 160, 1462, 525, 1342, 535); poly(.2, 1480, 160, 1530, 160, 1574, 330, 1530, 470, 1450, 468, 1440, 350);
  // desk
  poly(grad(0, 556, 0, 625, .22, .42), 540, 556, 1098, 556, 1160, 612, 1160, 626, 488, 626, 488, 612); poly(.42, 498, 625, 1150, 625, 1146, 888, 505, 888); poly(.3, 660, 662, 992, 662, 985, 840, 672, 840);
  line(.3, 60, 440, 510, 470, 510); oval(.31, 447, 512, 58, 36); poly(.31, 422, 540, 466, 540, 462, 608, 426, 608);
  oval(.29, 573, 420, 62, 48); poly(.29, 548, 470, 594, 470, 592, 572, 550, 572);
  poly(.3, 694, 383, 925, 383, 925, 548, 840, 548, 845, 576, 776, 576, 782, 548, 694, 548); const [mx, my, mX, mY] = MONITOR; poly(c(.3, 0, 1), mx, my, mX, my, mX, mY, mx, mY);
  poly(.33, 590, 500, 674, 492, 696, 582, 600, 594); poly(c(.33, 0, 1), ...TABLET.flat()); poly(.36, 752, 582, 880, 582, 882, 598, 750, 598);
  line(.29, 9, 1075, 560, 1068, 410, 1000, 366, 982, 380); oval(.31, 977, 407, 42, 20); oval(.29, 1074, 563, 26, 9); poly(.3, 990, 482, 1048, 482, 1048, 571, 990, 571);
  oval(.35, 964, 566, 25, 22); oval(.35, 988, 566, 9, 13); oval(.38, 928, 595, 34, 11); oval(.38, 1012, 597, 32, 9); oval(.38, 1086, 597, 28, 9);
  // chair
  line(.6, 20, 708, 645, 725, 636, 905, 636, 920, 645); poly(.6, 702, 640, 926, 640, 918, 690, 710, 690); line(.6, 16, 706, 650, 735, 800); line(.6, 16, 920, 650, 896, 800); line(.58, 9, 768, 690, 778, 800); line(.58, 9, 855, 690, 848, 800);
  oval(.6, 822, 768, 104, 42); line(.6, 18, 738, 820, 732, IH); line(.6, 18, 890, 820, 904, IH); line(.58, 14, 755, 830, 770, IH);
  // easel
  line(.4, 22, 1628, 165, 1590, 330); poly(.42, 1494, 338, 1671, 324, 1637, 660, 1454, 634); line(.42, 14, 1448, 638, 1640, 662); line(.43, 20, 1482, 655, 1425, 885); line(.4, 18, 1556, 665, 1546, 870); line(.44, 24, 1618, 668, 1628, IH); line(.38, 18, 1655, 560, 1672, 800); line(.42, 18, 1465, 755, 1610, 795);
  // armchair, cardigan, side table
  poly(.62, 95, 600, 240, 572, 400, 568, 440, 590, 442, 700, 560, 730, 614, 760, 620, IH, 128, IH, 100, 800); poly(.68, 52, 640, 110, 560, 200, 548, 245, 580, 284, 700, 284, 795, 180, 815, 165, 866, 122, 860, 118, 780, 62, 775);
  oval(.78, 492, 838, 132, 48); poly(.78, 486, 870, 512, 870, 512, IH, 486, IH); oval(.84, 529, 786, 80, 34); poly(.82, 366, 806, 420, 796, 498, 834, 430, 856);
}

const VERT = `attribute vec2 a; varying vec2 v; void main(){ v = a; gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `precision highp float; varying vec2 v;
uniform sampler2D photo, map; uniform vec2 res, c, off; uniform float z, piv, dolly, t, night, hovA; uniform vec4 hov; uniform vec2 star[${STARS.length}];
const vec2 I = vec2(${IW}., ${IH}.);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+7.)*.3 + noise(p*4.3+3.)*.15; }
float depth(vec2 q){ return texture2D(map, q / I).r; }
vec2 back(vec2 p, float d){ float e = d - piv; return c + (p - off * e) / (1. + dolly * e); }
float soft(vec2 q, vec2 m, vec2 r){ vec2 d = (q - m) / r; return exp(-dot(d, d) * 2.); }
float steam(vec2 q, vec2 b, vec2 s, float k){ vec2 r = vec2(q.x - b.x, b.y - q.y) / s; if (r.y < 0. || r.y > 1. || abs(r.x) > 1.) return 0.;
  r.x += (noise(vec2(r.y * 2.6 - t * .55, k)) - .5) * 1.1 * r.y; float w = .22 + r.y * .45;
  return smoothstep(w, 0., abs(r.x)) * smoothstep(.25, .75, fbm(vec2(r.x * 3. + k, r.y * 2.6 - t * .5))) * smoothstep(0., .15, r.y) * smoothstep(1., .35, r.y); }
// שמי הלילה: שלוש שכבות של כוכבים, כל אחד מנצנץ בקצב שלו
vec3 stars(vec2 q){ vec3 s = vec3(0.);
  for (int k = 0; k < 3; k++) { float f = float(k), z = k == 0 ? 5.5 : k == 1 ? 10. : 26.; vec2 g = q / z + f * 17.3, i = floor(g); float h = hash(i + f), h2 = hash(i + 31.7 + f);
    vec2 e = (fract(g) - .5 - (vec2(h, h2) - .5) * .6) * z; float r = k == 0 ? .7 : k == 1 ? 1.05 : 1.7, l = length(e);
    float b = exp(-l * l / (r * r)) + (k == 2 ? .22 * exp(-l * .42) + .55 * (exp(-abs(e.x) * 2.6 - abs(e.y) * .42) + exp(-abs(e.y) * 2.6 - abs(e.x) * .42)) : .0);
    float tw = .5 + .5 * sin(t * (1.1 + h2 * 2.8) + h * 60.); s += b * step(k == 2 ? .35 : .2, h) * mix(.25, 1.25, tw * tw) * mix(vec3(.72, .84, 1.), vec3(1., .93, .8), h2); }
  return s; }
void main(){
  vec2 p = vec2(v.x, -v.y) * res * .5 / z, q = back(p, 1.); float d = 1., step_ = 1. / 28.;
  for (int i = 0; i < 28; i++) { q = back(p, d); if (depth(q) >= d) break; d -= step_; }
  float lo = d, hi = d + step_; for (int i = 0; i < 5; i++) { float m = (lo + hi) * .5; if (depth(back(p, m)) >= m) lo = m; else hi = m; } q = back(p, lo);
  vec4 m = texture2D(map, q / I);
  // plants, curtains and steam that is already in the photo
  float leaf = soft(q, vec2(600, 95), vec2(170, 70)) + soft(q, vec2(525, 270), vec2(45, 150)) + soft(q, vec2(575, 415), vec2(75, 60)) + soft(q, vec2(447, 510), vec2(65, 40)) + soft(q, vec2(1225, 100), vec2(95, 45)) + soft(q, vec2(1290, 180), vec2(25, 70));
  vec2 w = vec2(sin(t * .9 + q.y * .03) + .5 * sin(t * 1.7 + q.x * .05), .5 * sin(t * 1.1 + q.x * .04)) * min(leaf, 1.) * 1.3;
  w.x += sin(t * .5 + q.y * .012 + q.x * .02) * 1.6 * smoothstep(95., 40., q.x) * smoothstep(60., 300., q.y);
  float sm = soft(q, vec2(962, 512), vec2(16, 34)) + soft(q, vec2(515, 690), vec2(48, 74)); w += (vec2(noise(vec2(q.y * .05 + t * .9, 1.)), noise(vec2(q.x * .05, q.y * .03 + t * .7))) - .5) * vec2(9., 5.) * min(sm, 1.);
  // rain on the glass
  float wet = 0.; if (m.g > .5 && night < .99) { for (int k = 0; k < 2; k++) { float s = k == 0 ? 17. : 9.; vec2 g = vec2(q.x / s, q.y / (s * 5.)); float col = hash(vec2(floor(g.x), float(k) + 2.)); g.y -= t * (.10 + col * .22) + col * 9.; vec2 f = fract(g) - .5; float on = step(.62, hash(floor(g) + 3.)); float drop = smoothstep(.16, .0, length(f * vec2(1., 3.2) - vec2(0., .6))) + .35 * smoothstep(.07, 0., abs(f.x)) * smoothstep(-.5, .2, f.y) * step(f.y, .2); wet += drop * on; } wet *= 1. - night; w += vec2(0., -wet * 7.); }
  vec3 col = texture2D(photo, (q + w) / I).rgb;
  float lamp = soft(q, vec2(985, 470), vec2(150, 170)), candle = soft(q, vec2(777, 132), vec2(80, 62)), fl = .5 + .5 * noise(vec2(t * 3.2, 4.)), glow = 0., tk = 1.;
  float green = q.y < 42. ? smoothstep(.06, .3, col.g - max(col.r, col.b)) : 0.;
  for (int i = 0; i < ${STARS.length}; i++) { float r = i == 8 ? 26. : 13.; vec2 e = (q - star[i]) / vec2(r, r * .7); float f = float(i), g = exp(-dot(e, e)), a = .5 + .5 * sin(t * (.9 + fract(f * .37) * .9) + f * 2.4); a *= a; glow += g * (.7 + .75 * a); tk += g * (a * .8 - .3); }
  vec3 dayc = col * (1. + lamp * .05 * (fl - .5)) + vec3(1., .72, .4) * candle * .16 * fl + wet * .10;
  float lum = dot(col, vec3(.3, .59, .11));
  vec3 n = mix(vec3(lum), col, .8) * vec3(.37, .30, .47);
  n += col * vec3(1.05, .68, .36) * (lamp * (.98 + .04 * fl) + soft(q, vec2(985, 520), vec2(460, 330)) * .30 + candle * (.55 + .5 * fl) + soft(q, vec2(777, 160), vec2(230, 120)) * .16);
  n += col * vec3(.75, .62, 1.) * soft(q, vec2(810, 480), vec2(330, 230)) * .22;
  if (m.g > .5) { n = mix(vec3(lum), col, .45) * vec3(.10, .13, .30) + vec3(.015, .02, .07);
    float sky = smoothstep(.3, .52, col.b) * smoothstep(330., 270., q.y); n = mix(n, mix(vec3(.10, .13, .34), vec3(.03, .045, .17), smoothstep(290., 0., q.y)), sky * .75); n += stars(q) * sky; }
  float tab = step(q.x, 697.), roll = fract(q.y / 260. - t * mix(.10, .14, tab) + tab * .4), flick = (noise(vec2(t * 11., 3. + tab * 9.)) - .5) * .09 + (noise(vec2(t * 2.3, 7. + tab * 5.)) - .5) * .07;
  float scr = 1. + flick + .07 * exp(-pow((roll - .5) * 9., 2.)) + .007 * sin(q.y * 2.6 + t * 5.);
  dayc *= mix(1., scr, m.b); n += col * vec3(.75, .62, 1.) * soft(q, vec2(740, 560), vec2(260, 120)) * flick * 1.6;
  n = mix(n, col * .95 * scr, m.b); n += vec3(.55, 1., .35) * green * .75 * tk + vec3(.35, .8, .25) * glow * .42 * step(q.y, 60.);
  dayc = mix(dayc, vec3(.88, .91, .76) * (.72 + .25 * col.g), green * .85); col = mix(dayc, n, night);
  col *= 1. + hovA * (.26 + .5 * night) * soft(q, hov.xy, hov.zw * .72);
  float st = (steam(q, vec2(963, 550), vec2(30, 104), 1.) * .42 + steam(q, vec2(957, 550), vec2(20, 80), 11.) * .22) * (.8 + .4 * noise(vec2(t * .5, 2.))) + (steam(q, vec2(512, 772), vec2(62, 178), 5.) * .40 + steam(q, vec2(545, 776), vec2(48, 140), 8.) * .28) * (.8 + .4 * noise(vec2(t * .4, 6.))); col += st * mix(vec3(1.), vec3(.75, .6, .62), night);
  // dust in the light, vignette
  vec2 dp = q / 46. + vec2(t * .05, -t * .035); vec2 di = floor(dp), df = fract(dp) - .5; float h = hash(di); df -= (vec2(h, hash(di + 9.)) - .5) * .7;
  col += vec3(1., .85, .65) * smoothstep(.035, .0, length(df)) * step(.80, h) * (.25 + .25 * sin(t * 1.2 + h * 40.)) * (soft(q, vec2(480, 380), vec2(420, 330)) + .5 * lamp);
  col *= 1. - .22 * dot(v * .75, v * .75);
  gl_FragColor = vec4(col, 1.);
}`;

/* ================================================================== */
export async function startRoom({ data, seriesWhen }) {
  const { books, series, directSales: direct } = data, when = seriesWhen(series);
  const [photo, ...covers] = await Promise.all([loadImage("room/room.webp"), ...books.map(b => loadImage(b.cover))]);
  const logo = series.platformLogo ? await loadImage(series.platformLogo).catch(() => null) : null;
  const brand = series.logo ? await loadImage(series.logo).catch(() => null) : null;
  const starfish = await loadImage("room/starfish.webp").catch(() => null);
  const guardian = data.room?.painting ? await loadImage(data.room.painting).catch(() => null) : null;
  await Promise.all(["400", "500", "700", "800", "900"].map(w => document.fonts.load(`${w} 40px Heebo`, "אב"))).catch(() => {});

  /* ---------- page shell ---------- */
  const root = document.createElement("div");
  root.id = "room";
  root.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <div class="room-book" aria-hidden="true" hidden><div class="room-book-3d"><img class="b-front" alt=""><canvas class="b-back" width="500" height="790"></canvas><i class="b-spine"></i><i class="b-pages"></i><i class="b-top"></i></div></div>
    <canvas class="room-sky" aria-hidden="true"></canvas>
    <div class="room-drawer" aria-hidden="true" hidden><i class="d-shadow"></i><div class="d-view"><i class="d-hole"></i><div class="d-box"><i class="d-back"></i><i class="d-floor"></i><i class="d-side is-l"></i><i class="d-side is-r"></i><canvas class="d-item"></canvas><i class="d-lip"></i><canvas class="d-front"></canvas></div></div></div>
    <header class="room-bar">
      <h1>החדר של מעיין גלעד</h1>
      <div class="room-tools">
        <button type="button" class="room-btn" id="room-mood"></button>
        <button type="button" class="room-btn" id="room-exit">לאתר הרגיל</button>
      </div>
    </header>
    <button type="button" class="room-look is-right" aria-label="להסתכל ימינה"><span dir="ltr">›</span></button>
    <button type="button" class="room-look is-left" aria-label="להסתכל שמאלה"><span dir="ltr">‹</span></button>
    <nav class="room-spots" aria-label="מה יש בחדר"></nav>
    <p class="room-hint" aria-hidden="true">אפשר לגעת בכל דבר בחדר, וגם לפתוח מגירות</p>
    <dialog class="room-panel" aria-labelledby="room-panel-title">
      <div class="room-panel-head">
        <h2 id="room-panel-title" tabindex="-1"></h2>
        <button type="button" class="dialog-close" aria-label="סגירה וחזרה לחדר">×</button>
      </div>
      <div class="room-panel-body"></div>
      <div class="room-panel-nav" hidden>
        <button type="button" class="room-btn" data-step="-1">→ הקודם</button>
        <button type="button" class="room-btn" data-step="1">הבא ←</button>
      </div>
    </dialog>`;
  document.body.append(root);
  const canvas = $("canvas", root), spotsEl = $(".room-spots", root), panel = $(".room-panel", root), body = $(".room-panel-body", root), bookEl = $(".room-book", root), drawerEl = $(".room-drawer", root), book3d = $(".room-book-3d", root);

  /* ---------- the photo, with the real covers and screens ---------- */
  const S = 2;
  const scene = makeCanvas(IW * S, IH * S, g => {
    g.imageSmoothingQuality = "high"; g.drawImage(photo, 0, 0, IW * S, IH * S);
    g.globalCompositeOperation = "multiply";
    books.slice(0, SHELF.length).forEach((b, i) => { const [x, y, X, Y] = SHELF[i]; g.drawImage(covers[i], x * S, y * S, (X - x) * S, (Y - y) * S); });
    g.drawImage(makeCanvas(IW * S, IH * S, q => drawQuad(q, guardian || makeCanvas(620, 1150, drawGuardian), CANVAS, S)), 0, 0);
    g.globalCompositeOperation = "source-over";
    // כוכב הים על השולחן: צל רך מתחתיו, ואז הוא עצמו
    if (starfish) { const [cx, cy] = PLACES.starfish, w = 64 * S, h = w * starfish.height / starfish.width, x = cx * S - w / 2, y = cy * S - h / 2;
      for (const [dx, dy, blur, a] of [[-5, 5, 7, .42], [-1, 2, 2, .5]]) { g.save(); g.shadowColor = `rgba(38,14,8,${a})`; g.shadowBlur = blur * S; g.shadowOffsetX = dx * S + 9000; g.shadowOffsetY = dy * S; g.drawImage(starfish, x - 9000, y, w, h); g.restore(); }
      g.drawImage(starfish, x, y, w, h); }
    // קו השדרה של הכריכה
    SHELF.slice(0, books.length).forEach(([x, y, , Y]) => { const r = g.createLinearGradient(x * S, 0, (x + 7) * S, 0); r.addColorStop(0, "rgba(255,255,255,.28)"); r.addColorStop(.5, "rgba(0,0,0,.28)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(x * S, y * S, 7 * S, (Y - y) * S); });
    const [x, y, X, Y] = MONITOR; g.drawImage(makeCanvas(1064, 620, (c, w, h) => drawMonitor(c, w, h, direct, covers)), x * S, y * S, (X - x) * S, (Y - y) * S);
    drawQuad(g, makeCanvas(740, 800, (c, w, h) => drawTablet(c, w, h, series, when, logo, brand)), TABLET, S);
  });
  const depthMap = makeCanvas(IW / 2, Math.round(IH / 2), (g, w) => drawDepth(g, w)), depthPx = depthMap.getContext("2d").getImageData(0, 0, depthMap.width, depthMap.height);
  const depthAt = (x, y) => depthPx.data[(clamp(Math.round(y / 2), 0, depthPx.height - 1) * depthPx.width + clamp(Math.round(x / 2), 0, depthPx.width - 1)) * 4] / 255;

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl");
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([k, src]) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); });
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(prog, k) });
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE), small = maxTex < IW * S ? makeCanvas(IW, IH, (g, w, h) => g.drawImage(scene, 0, 0, w, h)) : scene;
  [small, depthMap].forEach((img, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); });
  gl.uniform1i(U.photo, 0); gl.uniform1i(U.map, 1); gl.uniform2fv(gl.getUniformLocation(prog, "star[0]"), STARS.flat());

  /* ---------- everything you can open ---------- */
  const items = [];
  books.slice(0, SHELF.length).forEach((b, i) => { const [x, y, X, Y] = SHELF[i]; items.push({ key: `book-${b.id}`, kind: "book", book: b, i, label: b.title, box: [(x + X) / 2, (y + Y) / 2, X - x, Y - y], at: [(x + X) / 2, Y] }); });
  items.push({ key: "series", kind: "series", label: series.title, box: [642, 542, 108, 104], at: [634, 490] }, { key: "shop", kind: "shop", label: "הזמנת ספרים", box: [810, 465, 240, 170], at: [810, 380] });
  if (series.themeSong) items.push({ key: "song", kind: "song", label: "שיר הנושא", box: [1019, 526, 64, 94], at: [1022, 478] });
  for (const s of data.room?.secrets || []) { const w = DRAWERS[s.id], p = w ? [w[0] + w[2] / 2, w[1] + w[3] / 2, w[2], w[3], w[0] + w[2] / 2, w[1] + 8] : PLACES[s.id]; if (p) items.push({ key: s.id, kind: "secret", label: s.label, text: s, dark: s.id === "ceiling", night: s.id === "nightsky", drawer: w, box: p.slice(0, 4), at: p.slice(4) }); }
  for (const it of items) { it.d = depthAt(it.box[0], it.box[1]); it.ad = depthAt(...it.at); }

  /* ---------- camera ---------- */
  let W = 1, H = 1, focus = null, tween = null, hover = null, mood = moodNow(), night = mood === "night" ? 1 : 0, spin = 0, spinNow = 0;
  const view = { pan: 0, tilt: 0, mx: 0, my: 0 }, cur = { x: IW / 2, y: IH / 2, z: 1, piv: .3, k: 0, low: 0 }, par = { x: 0, y: 0 };
  let breath = 1;
  const compact = () => W / H < 1.1, cover = () => Math.max(W / IW, H / IH) * 1.055;
  function fit(p) { const far = 1 / (1 - Math.max(0, p.k || 0) * (p.piv || 0)), hw = (W / 2 / p.z + 12) * far, hh = (H / 2 / p.z + 8) * far; p.x = clamp(p.x, Math.min(hw, IW / 2), Math.max(IW - hw, IW / 2)); p.y = clamp(p.y, Math.min(hh, IH / 2), Math.max(IH - hh, IH / 2) + (p.low || 0)); return p; }
  const homeX = () => compact() ? 812 : IW / 2;
  function homePose() { return fit({ x: homeX() + view.pan, y: IH / 2 - 40 + view.tilt, z: cover() * breath, piv: .3, k: 0, low: 0 }); }
  const panelRight = it => W > 820 && it.box[0] < IW / 2;
  function space(it) { return W > 820 ? { w: Math.min(520, W * .46), h: 0 } : { w: 0, h: H * (it.kind === "secret" ? .44 : .6) }; }
  function focusPose(it) {
    const s = space(it), fw = W - s.w, fh = H - s.h, [x, y, w, h] = it.box, z0 = cover();
    if (it.dark) return fit({ x: homeX(), y: 0, z: z0, piv: .3, k: 0, low: 0 });
    if (it.drawer) { const z = clamp(Math.min(fw / (w * 1.65), fh / (h * 3.5)), z0 * 1.3, 3.6); return fit({ x: x + (panelRight(it) ? 1 : -1) * s.w / 2 / z, y: y + h * 1.05 + s.h / 2 / z, z, piv: it.d, k: .12, low: s.h / z }); }
    const z = clamp(Math.min(fw / w, fh / h) * .56, z0 * 1.12, Math.max(z0 * 1.3, Math.min(3.1, z0 * 3.4)));
    return fit({ x: x + (panelRight(it) ? 1 : -1) * s.w / 2 / z, y: y + s.h / 2 / z, z: z * breath, piv: Math.max(it.d, .2), k: Math.log(z / z0) * .1, low: s.h / z });
  }
  function moveTo(target, ms, done) { tween = { from: { ...cur }, target, ms: calm() ? 1 : ms, t0: performance.now(), done }; wake(); }
  // הנקודה בתמונה -> הנקודה על המסך
  function project(x, y, d) { const e = d - cur.piv, k = 1 + cur.k * e; return [W / 2 + ((x - cur.x) * k + par.x * e) * cur.z, H / 2 + ((y - cur.y) * k + par.y * e) * cur.z]; }

  /* ---------- drawing ---------- */
  const lamp = { box: [0, 0, 1, 1], a: 0 };
  let skyArt = null, skyEnd = 0, skyFull = 0; // התקרה: עד מתי לצייר אותה, וממתי היא מכסה את כל המסך
  let raf = 0, last = 0, slow = 0, ratio = 1, tick = 0;
  function wake() { if (!raf && !root.hidden && !document.hidden) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0; const dt = Math.min(now - last, 100); last = now;
    // מכשיר איטי: מורידים רזולוציה במקום לגמגם
    if (dt > 40 && dt < 100) { if (++slow > 40 && ratio > .8) { slow = 0; ratio *= .75; size(); } } else if (slow) slow -= .5;
    const s = calm() ? 1 : 1 - Math.pow(.004, dt / 1000), T = calm() ? 3 : now / 1000 % 3600; let busy = false; breath = calm() ? 1 : 1.014 + .014 * Math.sin(T * .42);
    if (tween) {
      const k = clamp((now - tween.t0) / tween.ms, 0, 1), e = ease(k), to = tween.target(), f = tween.from;
      for (const p in cur) cur[p] = p === "z" ? f.z * Math.pow(to.z / f.z, e) : mix(f[p], to[p], e);
      fit(cur); busy = true; if (k === 1) { const d = tween.done; tween = null; d?.(); }
    } else { const to = focus ? focusPose(focus) : homePose(); for (const p in cur) { busy ||= Math.abs(to[p] - cur[p]) > .001; cur[p] = mix(cur[p], to[p], s); } }
    const amp = focus ? 22 : 44, px = calm() ? 0 : -view.mx * amp + (Math.sin(T * .37) + .35 * Math.sin(T * .83 + 2)) * amp * .34, py = calm() ? 0 : -view.my * amp * .5 + (Math.sin(T * .29 + 1) + .3 * Math.sin(T * .71)) * amp * .2;
    par.x = mix(par.x, px, s * .6); par.y = mix(par.y, py, s * .6);
    const nt = mood === "night" ? 1 : 0; busy ||= Math.abs(night - nt) > .002; night = mix(night, nt, s * .6);
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.c, cur.x, cur.y); gl.uniform2f(U.off, par.x, par.y); gl.uniform1f(U.z, cur.z); gl.uniform1f(U.piv, cur.piv); gl.uniform1f(U.dolly, cur.k); gl.uniform1f(U.t, T); gl.uniform1f(U.night, night);
    const lit = !focus && hover ? 1 : 0; if (lit) lamp.box = hover.box; busy ||= Math.abs(lamp.a - lit) > .01; lamp.a = mix(lamp.a, lit, s); gl.uniform4f(U.hov, ...lamp.box); gl.uniform1f(U.hovA, lamp.a);
    if (!(skyFull && now > skyFull)) gl.drawArrays(gl.TRIANGLES, 0, 3);
    placeSpots(); if (skyArt && now < skyEnd) paintSky(T);
    if (!drawerEl.hidden) placeDrawer();
    if (!bookEl.hidden) { spinNow = mix(spinNow, spin, s); busy ||= Math.abs(spinNow - spin) > .05; book3d.style.transform = `rotateX(4deg) rotateY(${spinNow.toFixed(2)}deg)`; }
    if (busy || !calm()) wake();
  }

  /* ---------- labels on the objects: real buttons, so keyboard and screen readers work ---------- */
  items.forEach(it => {
    const b = document.createElement("button"); b.type = "button"; b.className = `room-spot is-${it.kind}`;
    b.innerHTML = "<span></span>"; b.lastChild.textContent = it.drawer ? "לפתוח את המגירה" : it.label; if (it.drawer) b.setAttribute("aria-label", `מגירה: ${it.label}`);
    if (it.kind === "book") b.setAttribute("aria-label", `הספר ${it.label}`);
    b.addEventListener("click", () => open(it)); b.addEventListener("focus", () => { hover = it; if (!focus && b.matches(":focus-visible")) { view.pan = it.box[0] - homeX(); trimPan(); } wake(); }); b.addEventListener("blur", () => { hover = null; wake(); });
    b.addEventListener("pointerenter", () => { hover = it; wake(); }); b.addEventListener("pointerleave", () => { hover = null; wake(); });
    it.spot = b; spotsEl.append(b);
  });
  function trimPan() { const p = fit({ x: homeX() + view.pan, y: IH / 2 - 40 + view.tilt, z: cover() }); view.pan = p.x - homeX(); view.tilt = p.y - IH / 2 + 40; }
  function look(dir) { view.pan += dir * W / cover() * .62; trimPan(); $(".room-hint", root).classList.add("gone"); wake(); }
  function placeSpots() {
    if (focus) return;
    for (const it of items) {
      const [x, y] = project(...it.at, it.ad);
      it.spot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      it.spot.classList.toggle("is-hover", hover === it); it.spot.classList.toggle("is-off", x < 8 || x > W - 8 || y < 0 || y > H);
    }
    const p = homePose(), hw = W / 2 / p.z + 14; $(".is-right", root).hidden = p.x > IW - hw - 30; $(".is-left", root).hidden = p.x < hw + 30;
  }

  /* ---------- open / close ---------- */
  let restore = null;
  const CONTENT = {
    book: it => ({ title: "מהספרייה שלי", cls: "books", nodes: [document.getElementById(`book-${it.book.id}`)] }),
    series: () => ({ title: `${series.title} ב־${series.platform}`, cls: "series", nodes: [$(".series-inner")] }),
    shop: () => ({ title: "החנות של מעיין", cls: "shop", nodes: [$(".shop-copy"), $("#direct-shop-books")] }),
    secret: it => { const b = books.find(x => x.id === it.text.bookId), n = document.createElement("div"); n.className = "room-secret";
      n.innerHTML = `<blockquote>${it.text.teaser ? esc(it.text.quote) : `״${esc(it.text.quote)}״`}</blockquote>${b ? `<p>מתוך <strong>${esc(b.title)}</strong></p>` : ""}${b ? `<button type="button" class="btn btn-gold" data-to-book="${esc(b.id)}">לספר הזה</button>` : ""}${it.key === "painting" && guardian ? `<img class="room-painting" src="${esc(data.room.painting)}" alt="הציור השומר: עיניים כחולות עם אישונים בצורת כוכבים, מוקפות עלים, פרחים ואותיות בעברית">` : ""}`;
      return { title: it.label, cls: "", nodes: [n] }; },
    song: () => ({ title: "שיר הנושא", cls: "series", nodes: [$("#theme-song")] })
  };
  function fill(it) {
    restore?.();
    const c = CONTENT[it.kind](it), marks = c.nodes.map(n => { const m = document.createComment(""); if (n.parentNode) n.before(m); return m; });
    c.nodes.forEach(n => n.classList.add("visible"));
    body.className = `room-panel-body ${c.cls} is-${it.kind}`; body.replaceChildren(...c.nodes); body.scrollTop = 0;
    if (it.kind === "series" && when.days > 0) { const p = document.createElement("p"); p.className = "room-countdown"; p.textContent = when.days === 1 ? "מחר זה עולה!" : `עוד ${when.days} ימים וזה עולה`; body.prepend(p); }
    body.classList.toggle("no-episodes", !(series.episodes || []).some(e => e.url));
    $("#room-panel-title", root).textContent = c.title;
    $(".room-panel-nav", root).hidden = !["book", "secret"].includes(it.kind) || items.filter(i => i.kind === it.kind).length < 2;
    panel.classList.toggle("is-short", it.kind === "secret"); panel.classList.toggle("is-right", panelRight(it));
    restore = () => { marks.forEach((m, i) => { if (m.parentNode) m.replaceWith(c.nodes[i]); }); body.replaceChildren(); restore = null; };
  }
  // הספר יוצא מהמדף: גוף תלת־ממדי אמיתי שאפשר לסובב
  function showBook(it) {
    const s = space(it), fw = W - s.w, fh = H - s.h, h = Math.min(fh * .76, fw * .6 * 1.52, 620), w = h * covers[it.i].width / covers[it.i].height;
    const cx = panelRight(it) ? fw / 2 : s.w + fw / 2, cy = fh / 2, [x, y] = project(it.box[0], it.box[1], it.d);
    $(".b-front", bookEl).src = it.book.cover; const g = $(".b-back", bookEl).getContext("2d"); g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle"; drawBack(g, 500, 790, it.book);
    bookEl.style.cssText = `--w:${w}px;--h:${h}px;--t:${w * .11}px;--spine:${["#8c5aa8", "#a02858", "#33306e", "#b0487e"][it.i % 4]};left:${cx - w / 2}px;top:${cy - h / 2}px`;
    bookEl.hidden = false; spinNow = 0; spin = panelRight(it) ? 24 : -24;
    if (!calm()) bookEl.animate([{ transform: `translate(${x - cx}px, ${y - cy}px) scale(${it.box[3] * cur.z / h})`, opacity: .2 }, { opacity: 1, offset: .25 }, { transform: "none", opacity: 1 }], { duration: 950, easing: "cubic-bezier(.3,.7,.2,1)" });
  }
  // המגירה: החזית נחתכת מהתמונה עצמה, ומאחוריה תיבה תלת־ממדית שנמשכת החוצה
  const wood = makeCanvas(WOOD[2] * 4, WOOD[3] * 4, (g, w, h) => g.drawImage(scene, WOOD[0] * S, WOOD[1] * S, WOOD[2] * S, WOOD[3] * S, 0, 0, w, h)).toDataURL("image/jpeg", .85);
  drawerEl.style.setProperty("--wood", `url(${wood})`);
  let drawerOf = null, drawerZ = 1, drawerTimer = 0;
  function drawItem(it) { const o = ITEMS3D[it.key], c = $(".d-item", drawerEl); [c.width, c.height] = o.size; const g = c.getContext("2d"); g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle"; o.draw(g, ...o.size, mood === "night"); c.style.setProperty("--ratio", o.size[1] / o.size[0]); c.classList.toggle("is-glow", !!o.glow); }
  function placeDrawer() { const [px, py] = project(drawerOf.drawer[0], drawerOf.drawer[1], drawerOf.d); drawerEl.style.transform = `translate(${px}px, ${py}px) scale(${cur.z / drawerZ})`; }
  function showDrawer(it) {
    clearTimeout(drawerTimer); const [x, y, w, h] = it.drawer; drawerOf = it; drawerZ = focusPose(it).z;
    drawerEl.style.setProperty("--w", w * drawerZ + "px"); drawerEl.style.setProperty("--h", h * drawerZ + "px");
    const c = $(".d-front", drawerEl); c.width = w * S * 2; c.height = h * S * 2; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(scene, x * S, y * S, w * S, h * S, 0, 0, c.width, c.height);
    drawItem(it); drawerEl.classList.remove("is-open"); drawerEl.hidden = false; placeDrawer(); drawerTimer = setTimeout(() => drawerEl.classList.add("is-open"), calm() ? 0 : 650);
  }
  function hideDrawer() { clearTimeout(drawerTimer); if (drawerEl.hidden) return; drawerEl.classList.remove("is-open"); drawerTimer = setTimeout(() => { drawerEl.hidden = true; }, calm() ? 0 : 700); }
  // מסתכלות למעלה: תקרה מלאה במדבקות כוכבים שזוהרות בחושך
  const sky = $(".room-sky", root);
  function lookUp(on) {
    if (on && !sky.dataset.ready) { sky.dataset.ready = 1; const tall = compact(); sky.width = tall ? 900 : 1920; sky.height = tall ? 1500 : 1080; const px = makeCanvas(1, 1, g => g.drawImage(photo, 700, 2, 150, 4, 0, 0, 1, 1)).getContext("2d").getImageData(0, 0, 1, 1).data, l = px[0] * .3 + px[1] * .59 + px[2] * .11; 
      let stars; const rgb = [.37, .30, .47].map((k, i) => (l * .2 + px[i] * .8) * k), base = makeCanvas(sky.width, sky.height, (g, w, h) => { stars = drawSky(g, w, h, rgb); });
      const spark = makeCanvas(128, 128, g => { g.translate(64, 64); const h = g.createRadialGradient(0, 0, 0, 0, 0, 62); h.addColorStop(0, "rgba(240,255,205,.95)"); h.addColorStop(.16, "rgba(190,255,150,.42)"); h.addColorStop(.5, "rgba(120,240,120,.10)"); h.addColorStop(1, "rgba(90,220,120,0)"); g.fillStyle = h; g.fillRect(-64, -64, 128, 128);
        g.fillStyle = "rgba(245,255,220,.34)"; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-2.4, 0); g.lineTo(0, -40); g.lineTo(2.4, 0); g.fill(); } });
      skyArt = { base, spark, stars }; }
    const now = performance.now(); skyEnd = on ? Infinity : now + 1500; skyFull = on && !compact() ? now + 1500 : 0; if (skyArt) paintSky(3);
    root.classList.toggle("is-up", on);
  }
  // התקרה זזה לאט, והמדבקות מנצנצות אחת־אחת
  function paintSky(T) {
    const g = sky.getContext("2d"), w = sky.width, h = sky.height, { base, spark, stars } = skyArt, z = 1.05 * breath, dx = clamp(par.x * w / 1500, -w * .022, w * .022), dy = clamp(par.y * w / 1500, -h * .022, h * .022);
    g.setTransform(z, 0, 0, z, w / 2 * (1 - z) + dx, h / 2 * (1 - z) + dy); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(base, 0, 0);
    if (!calm()) { g.globalCompositeOperation = "lighter"; stars.forEach(([x, y, r], i) => { const a = Math.pow(.5 + .5 * Math.sin(T * (.7 + i * .37 % 1 * .9) + i * 2.4), 5); if (a < .03) return; const R = r * (2.1 + a * 1.5); g.globalAlpha = a * .75; g.drawImage(spark, x - R, y - R * .8, R * 2, R * 1.6); }); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  let darkFrom = null; // כוכבי התקרה נראים רק בחושך: מכבים את האור כשמסתכלים עליהם, ומחזירים אחר כך
  function lights() { if (darkFrom) { const m = darkFrom; darkFrom = null; setMood(m); } }
  function open(it) {
    const first = !focus; focus = it; hover = null;
    root.classList.add("is-focused"); root.classList.toggle("has-book", it.kind === "book"); spotsEl.inert = true; $(".room-bar", root).inert = true; $(".room-hint", root).classList.add("gone");
    const dim = it.dark || it.night; if (dim && !darkFrom) { darkFrom = mood; setMood("night"); } else if (!dim) lights();
    fill(it); if (first) panel.show();
    if (it.kind === "book") showBook(it); else bookEl.hidden = true;
    if (it.drawer) showDrawer(it); else hideDrawer(); lookUp(!!it.dark);
    $("#room-panel-title", root).focus({ preventScroll: true });
    moveTo(() => focusPose(it), 1300);
  }
  function close() {
    if (!focus) return;
    lights(); const it = focus; focus = null; restore?.(); panel.close(); bookEl.hidden = true; hideDrawer(); lookUp(false);
    root.classList.remove("is-focused", "has-book"); spotsEl.inert = false; $(".room-bar", root).inert = false;
    moveTo(homePose, 1000); it.spot.focus({ preventScroll: true }); hover = null;
  }
  $(".dialog-close", panel).addEventListener("click", close);
  panel.addEventListener("click", e => {
    const step = e.target.closest("[data-step]")?.dataset.step;
    if (step) { const list = items.filter(i => i.kind === focus.kind); open(list[(list.indexOf(focus) + +step + list.length) % list.length]); }
    const to = e.target.closest("[data-to-book]")?.dataset.toBook; if (to) open(items.find(i => i.key === `book-${to}`));
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && focus && !$("#direct-order-dialog").open) { e.preventDefault(); close(); } });

  /* ---------- pointer: move to look around, tap to open ---------- */
  function pick(e) {
    return items.filter(it => { const [x, y] = project(it.box[0], it.box[1], it.d), m = e.pointerType === "mouse" ? 4 : 12; return Math.abs(e.clientX - x) < it.box[2] / 2 * cur.z + m && Math.abs(e.clientY - y) < it.box[3] / 2 * cur.z + m; }).sort((a, b) => a.box[2] * a.box[3] - b.box[2] * b.box[3])[0] || null;
  }
  let drag = null;
  const grab = el => {
    el.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, pan: view.pan, tilt: view.tilt, spin, moved: false }; try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener("pointermove", e => {
      if (e.pointerType === "mouse") { view.mx = e.clientX / W * 2 - 1; view.my = e.clientY / H * 2 - 1; }
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 7) { drag.moved = true; $(".room-hint", root).classList.add("gone"); }
        if (focus?.kind === "book") spin = drag.spin + dx * .6;
        else if (!focus) { view.pan = drag.pan - dx / cur.z; view.tilt = drag.tilt - dy / cur.z; trimPan(); }
      } else if (e.pointerType === "mouse" && !focus) { hover = pick(e); canvas.style.cursor = hover ? "pointer" : "grab"; }
      wake();
    });
    el.addEventListener("pointerup", e => { const d = drag; drag = null; if (!d || d.moved || el !== canvas) return; if (focus) { close(); return; } const it = pick(e); if (it) open(it); });
    el.addEventListener("pointercancel", () => { drag = null; });
  };
  grab(canvas); grab(bookEl);

  /* ---------- regular site <-> room ---------- */
  function setMood(name) {
    mood = name; const b = $("#room-mood", root), next = name === "night" ? "יום" : "לילה";
    b.textContent = name === "night" ? "☾" : "☀"; b.setAttribute("aria-label", `מעבר ל${next}`); b.title = `מעבר ל${next}`; root.classList.toggle("is-night", name === "night"); if (drawerOf && !drawerEl.hidden) drawItem(drawerOf); wake();
  }
  const back = document.createElement("button"); back.type = "button"; back.className = "room-return"; back.textContent = "חזרה לחדר"; back.hidden = true; document.body.append(back);
  const toggle = on => {
    close(); document.documentElement.classList.toggle("room-on", on); root.hidden = !on; back.hidden = on;
    history.replaceState(null, "", on ? location.pathname : "?site");
    if (on) { resize(); wake(); $("#room-exit", root).focus(); } else { scrollTo(0, 0); $(".brand").focus({ preventScroll: true }); }
  };
  $("#room-exit", root).addEventListener("click", () => toggle(false)); back.addEventListener("click", () => toggle(true));
  // קישור ישיר לחלק באתר (כמו #direct-shop) שנפתח מתוך החדר
  addEventListener("hashchange", () => { const el = document.getElementById(location.hash.slice(1)); if (el && !root.hidden) { toggle(false); el.scrollIntoView({ behavior: "instant" }); } });
  $(".is-right", root).addEventListener("click", () => look(1)); $(".is-left", root).addEventListener("click", () => look(-1));
  $("#room-mood", root).addEventListener("click", () => setMood(mood === "night" ? "day" : "night"));
  function size() { const r = Math.min(devicePixelRatio, 2) * ratio; canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); gl.viewport(0, 0, canvas.width, canvas.height); }
  function resize() {
    W = innerWidth; H = innerHeight; if (!W || !H) return;
    size(); trimPan(); if (focus?.kind === "book") showBook(focus); if (focus?.drawer) showDrawer(focus);
    if (!tween) Object.assign(cur, focus ? focusPose(focus) : homePose()); wake();
  }
  addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); toggle(false); back.hidden = true; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });

  resize(); setMood(mood);
  // כניסה: מתחילים מול הגשם בחלון, והמצלמה נסוגה ומגלה את החדר
  if (!calm()) { Object.assign(cur, fit({ x: 300, y: 330, z: cover() * 2.1, piv: .2, k: .1 })); moveTo(homePose, 3000); }
  document.documentElement.classList.add("room-ready");
}
