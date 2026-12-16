// paint.js — procedural postcard painter for "Postcards from the Twin Moons: Second Mailing".
// Every scene is painted twice from the same code: variant 0 (original postcard)
// and variant 1 (the misprinted twin). A prop carrying a `diff` renders its
// `alt` overrides in variant 1, which is exactly where the two panels differ.
// All decoration uses a seeded PRNG reset per paint, so both variants are
// byte-identical outside the ten difference spots.

export const W = 800;
export const H = 600;

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function tri(c, x1, y1, x2, y2, x3, y3) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
}
function fill(c, col) { c.fillStyle = col; c.fill(); }
function shadow(c, x, y, rx) {
  c.save(); c.globalAlpha = 0.18; ell(c, x, y, rx, rx * 0.22); fill(c, "#1b1430"); c.restore();
}
function outline(c, col = "rgba(27,20,48,0.35)", w = 2) {
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
}

// ---------- shared sky furniture ----------
function twinMoons(c, x, y, s, tint = "#f6ead2") {
  circ(c, x, y, 34 * s); fill(c, tint); outline(c);
  circ(c, x - 11 * s, y - 6 * s, 7 * s); fill(c, "rgba(180,160,120,0.45)");
  circ(c, x + 13 * s, y + 10 * s, 5 * s); fill(c, "rgba(180,160,120,0.4)");
  circ(c, x + 52 * s, y + 26 * s, 19 * s); fill(c, "#e8d9f2"); outline(c);
  circ(c, x + 46 * s, y + 21 * s, 4 * s); fill(c, "rgba(150,130,180,0.45)");
}
function stars(c, rand, n, ymax = 300) {
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * ymax, r = 1 + rand() * 2.2;
    c.save(); c.globalAlpha = 0.35 + rand() * 0.6;
    circ(c, x, y, r); fill(c, "#fff7e0"); c.restore();
  }
}
function cloud(c, x, y, s, col = "rgba(255,250,240,0.92)") {
  ell(c, x, y, 46 * s, 17 * s); fill(c, col);
  ell(c, x - 30 * s, y + 6 * s, 30 * s, 13 * s); fill(c, col);
  ell(c, x + 32 * s, y + 6 * s, 32 * s, 14 * s); fill(c, col);
  ell(c, x + 2 * s, y - 12 * s, 30 * s, 16 * s); fill(c, col);
}
function hills(c, col, base, amp, seedOff) {
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) {
    c.lineTo(x, base - Math.abs(Math.sin((x + seedOff) * 0.008)) * amp);
  }
  c.lineTo(W, H); c.closePath(); fill(c, col);
}
function speckles(c, rand, n, y0, y1, cols, rMax = 3) {
  for (let i = 0; i < n; i++) {
    c.save(); c.globalAlpha = 0.25 + rand() * 0.5;
    circ(c, rand() * W, y0 + rand() * (y1 - y0), 1 + rand() * rMax);
    fill(c, cols[(rand() * cols.length) | 0]); c.restore();
  }
}
function skyGrad(c, top, mid, bot) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

// ---------- backdrops (one per postcard) ----------
const BACKDROPS = {
  harbor(c, s, rand) {
    skyGrad(c, "#2c3e70", "#7d6ba8", "#f2b880");
    stars(c, rand, 60, 220); twinMoons(c, 660, 84, 1);
    cloud(c, 150, 80, 1); cloud(c, 420, 56, 0.7);
    hills(c, "#4a4470", 330, 60, 120);
    // sea
    const g = c.createLinearGradient(0, 330, 0, 500);
    g.addColorStop(0, "#3d7ea6"); g.addColorStop(1, "#27567e");
    c.fillStyle = g; c.fillRect(0, 330, W, 170);
    c.strokeStyle = "rgba(255,240,210,0.5)"; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const y = 345 + rand() * 140, x = rand() * W, len = 18 + rand() * 40;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
    }
    // moon glitter path
    c.save(); c.globalAlpha = 0.35; fill(c, "#f6ead2");
    c.beginPath(); c.moveTo(630, 330); c.lineTo(700, 330); c.lineTo(740, 500); c.lineTo(590, 500); c.closePath(); c.fill(); c.restore();
    // quay
    c.fillStyle = "#8a6a52"; c.fillRect(0, 500, W, 100);
    c.fillStyle = "#75573f";
    for (let x = 0; x < W; x += 64) c.fillRect(x, 500, 3, 100);
    c.fillRect(0, 528, W, 3); c.fillRect(0, 562, W, 3);
    speckles(c, rand, 40, 505, 595, ["#a07a5c", "#64482f"]);
  },
  market(c, s, rand) {
    skyGrad(c, "#f7c873", "#f9e2ae", "#fdf3d8");
    circ(c, 110, 92, 40); fill(c, "#ffdf8e"); outline(c, "rgba(200,140,40,0.5)");
    twinMoons(c, 690, 70, 0.62, "#fff3d9");
    cloud(c, 330, 74, 0.9); cloud(c, 560, 110, 0.65);
    hills(c, "#d9a05b", 360, 46, 40);
    c.fillStyle = "#e8c188"; c.fillRect(0, 400, W, 200);
    // plaza tiles
    c.strokeStyle = "rgba(160,110,60,0.35)"; c.lineWidth = 2;
    for (let x = 0; x <= W; x += 80) { c.beginPath(); c.moveTo(x, 400); c.lineTo(x - 60, 600); c.stroke(); }
    for (let y = 430; y <= 600; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    speckles(c, rand, 50, 410, 595, ["#c99a5e", "#f4d9a8"]);
  },
  observatory(c, s, rand) {
    skyGrad(c, "#141a3d", "#2c2a5e", "#5b4a86");
    stars(c, rand, 150, 380); twinMoons(c, 130, 96, 1.15);
    // milky band
    c.save(); c.globalAlpha = 0.16; c.translate(400, 150); c.rotate(-0.5);
    ell(c, 0, 0, 520, 55); fill(c, "#cfd8ff"); c.restore();
    hills(c, "#33305e", 420, 90, 300);
    hills(c, "#262450", 480, 60, 60);
    c.fillStyle = "#1e1c42"; c.fillRect(0, 520, W, 80);
    speckles(c, rand, 70, 470, 595, ["#4a4680", "#8f8ac0", "#ffd98e"], 2.4);
    // winding path
    c.strokeStyle = "#574f8a"; c.lineWidth = 26; c.lineCap = "round";
    c.beginPath(); c.moveTo(400, 600); c.quadraticCurveTo(330, 520, 430, 470); c.stroke();
  },
  mushroom(c, s, rand) {
    skyGrad(c, "#1d3a34", "#2e5c4a", "#79a97e");
    stars(c, rand, 40, 200); twinMoons(c, 680, 78, 0.8, "#eaf6da");
    // giant background caps
    for (const [x, y, r, col] of [[90, 300, 120, "#3f7d5c"], [720, 280, 140, "#35704f"], [400, 240, 90, "#478a66"]]) {
      c.fillStyle = "#cfe3c0"; c.fillRect(x - 16, y, 32, 190);
      c.beginPath(); c.arc(x, y + 10, r, Math.PI, 0); c.closePath(); fill(c, col);
      speckles(c, rand, 8, y - r * 0.7, y, ["#eaf6da"], 6);
    }
    c.fillStyle = "#2c5c40"; c.fillRect(0, 440, W, 160);
    ell(c, 400, 640, 560, 150); fill(c, "#35704c");
    speckles(c, rand, 90, 450, 595, ["#79a97e", "#b7dd9a", "#ffd98e"], 2.6);
    // fireflies
    for (let i = 0; i < 24; i++) {
      c.save(); c.globalAlpha = 0.5 + rand() * 0.5;
      circ(c, rand() * W, 260 + rand() * 260, 2.4); fill(c, "#ffe98a"); c.restore();
    }
  },
  oasis(c, s, rand) {
    skyGrad(c, "#f9a86a", "#fbd9a0", "#fdf0d0");
    circ(c, 690, 96, 44); fill(c, "#ffe9a8"); outline(c, "rgba(220,150,60,0.5)");
    twinMoons(c, 120, 70, 0.55, "#fff3d9");
    cloud(c, 360, 70, 0.8, "rgba(255,244,220,0.9)");
    hills(c, "#e8b877", 380, 70, 200);
    hills(c, "#dc9f56", 450, 50, 520);
    c.fillStyle = "#f0cd92"; c.fillRect(0, 480, W, 120);
    // pool
    ell(c, 400, 520, 230, 52); fill(c, "#57b8c4"); outline(c, "rgba(40,120,140,0.5)", 3);
    ell(c, 400, 512, 190, 38); fill(c, "#7fd0d8");
    c.strokeStyle = "rgba(255,255,255,0.65)"; c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const x = 240 + rand() * 320, y = 495 + rand() * 45;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22 + rand() * 26, y); c.stroke();
    }
    speckles(c, rand, 60, 440, 595, ["#d9a860", "#fbe3ae"]);
  },
  snow(c, s, rand) {
    skyGrad(c, "#8fb6d9", "#c3d9ec", "#eef5fb");
    twinMoons(c, 120, 84, 0.9, "#ffffff");
    cloud(c, 420, 70, 1.1, "rgba(255,255,255,0.95)"); cloud(c, 660, 120, 0.8, "rgba(255,255,255,0.9)");
    hills(c, "#dcebf7", 400, 80, 90);
    c.fillStyle = "#f4f9fd"; c.fillRect(0, 450, W, 150);
    ell(c, 150, 610, 340, 90); fill(c, "#e6f0f9");
    ell(c, 680, 620, 360, 100); fill(c, "#eaf3fb");
    // frozen pond
    ell(c, 560, 545, 150, 34); fill(c, "#bcd9ee"); outline(c, "rgba(120,160,200,0.6)", 3);
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(470, 540); c.lineTo(560, 528); c.lineTo(630, 548); c.stroke();
    speckles(c, rand, 80, 60, 580, ["#ffffff"], 2.6);
  },
  skyislands(c, s, rand) {
    skyGrad(c, "#7ec8e8", "#bfe6f5", "#fdf3d8");
    circ(c, 110, 88, 38); fill(c, "#fff3b0"); outline(c, "rgba(220,180,60,0.5)");
    twinMoons(c, 685, 76, 0.7, "#fff8e2");
    cloud(c, 300, 120, 1); cloud(c, 560, 70, 0.75); cloud(c, 140, 250, 0.8); cloud(c, 680, 260, 0.9);
    // distant islets
    for (const [x, y, w] of [[120, 360, 150], [660, 390, 180], [400, 300, 110]]) {
      ell(c, x, y, w / 2, 20); fill(c, "#8fce7a");
      tri(c, x - w / 2 + 14, y + 8, x + w / 2 - 14, y + 8, x, y + 74); fill(c, "#a97a56");
    }
    // main island
    ell(c, 400, 500, 400, 92); fill(c, "#7cc46a");
    ell(c, 400, 486, 400, 84); fill(c, "#93d67e");
    tri(c, 70, 540, 730, 540, 400, 640); fill(c, "#b0835c");
    speckles(c, rand, 70, 430, 570, ["#5da34c", "#c9f0ae", "#ffd98e"], 2.6);
    cloud(c, 90, 560, 1.1); cloud(c, 720, 575, 1.2);
  },
  station(c, s, rand) {
    skyGrad(c, "#5a4a7a", "#c97b6a", "#f7c873");
    stars(c, rand, 30, 160); twinMoons(c, 690, 80, 0.85);
    cloud(c, 200, 84, 0.9, "rgba(255,226,200,0.9)");
    hills(c, "#6a5570", 360, 55, 180);
    c.fillStyle = "#7a6a72"; c.fillRect(0, 420, W, 180);
    // platform
    c.fillStyle = "#9a8a90"; c.fillRect(0, 430, W, 70);
    c.fillStyle = "#f7e8c8"; c.fillRect(0, 492, W, 6);
    // rails + sleepers
    c.fillStyle = "#4a3a44"; c.fillRect(0, 505, W, 95);
    c.fillStyle = "#6a4a3a";
    for (let x = 8; x < W; x += 46) c.fillRect(x, 528, 30, 52);
    c.fillStyle = "#c8ccd4"; c.fillRect(0, 524, W, 6); c.fillRect(0, 574, W, 6);
    speckles(c, rand, 40, 435, 490, ["#7d6d75", "#b3a0a6"]);
  },
  garden(c, s, rand) {
    skyGrad(c, "#a8dcb0", "#d8f2c8", "#fdf6d8");
    circ(c, 700, 84, 38); fill(c, "#fff3b0"); outline(c, "rgba(220,180,60,0.5)");
    twinMoons(c, 105, 66, 0.55, "#fffbe8");
    cloud(c, 340, 76, 0.9); cloud(c, 540, 118, 0.65);
    hills(c, "#8fce7a", 400, 60, 260);
    c.fillStyle = "#7cc46a"; c.fillRect(0, 440, W, 160);
    // checker lawn
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
      if ((i + j) % 2 === 0) { c.fillStyle = "rgba(255,255,255,0.10)"; c.fillRect(i * 80, 440 + j * 54, 80, 54); }
    }
    speckles(c, rand, 90, 445, 595, ["#5da34c", "#ffd1e8", "#fff3b0", "#ffffff"], 2.6);
  },
  lighthouse(c, s, rand) {
    skyGrad(c, "#1c2a52", "#3a4a7a", "#7d7ba8");
    stars(c, rand, 110, 320); twinMoons(c, 120, 92, 1.05);
    cloud(c, 430, 80, 0.9, "rgba(220,225,245,0.85)");
    const g = c.createLinearGradient(0, 380, 0, 600);
    g.addColorStop(0, "#2c5c86"); g.addColorStop(1, "#1c3d63");
    c.fillStyle = g; c.fillRect(0, 380, W, 220);
    c.strokeStyle = "rgba(220,235,255,0.55)"; c.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      const y = 395 + rand() * 185, x = rand() * W;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + rand() * 34, y); c.stroke();
    }
    // rocky shore left
    c.beginPath(); c.moveTo(0, 600); c.lineTo(0, 470); c.lineTo(150, 430);
    c.lineTo(280, 500); c.lineTo(320, 600); c.closePath(); fill(c, "#4a4a68");
    speckles(c, rand, 40, 450, 595, ["#63638a", "#33334e"], 4);
  },
  festival(c, s, rand) {
    skyGrad(c, "#3a2a63", "#7a4a86", "#e88a6a");
    stars(c, rand, 70, 240); twinMoons(c, 672, 84, 0.95);
    cloud(c, 160, 78, 0.85, "rgba(255,220,215,0.9)");
    hills(c, "#4a3568", 390, 50, 420);
    c.fillStyle = "#5c4278"; c.fillRect(0, 430, W, 170);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
      if ((i + j) % 2 === 0) { c.fillStyle = "rgba(255,255,255,0.07)"; c.fillRect(i * 80, 430 + j * 57, 80, 57); }
    }
    speckles(c, rand, 70, 440, 595, ["#ffd98e", "#ff9ec4", "#9ad8ff"], 2.4);
  },
  library(c, s, rand) {
    c.fillStyle = "#5c4033"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#6e4f3d"; c.fillRect(0, 0, W, 430);
    // tall arched window with twin moons
    rr(c, 330, 36, 140, 250, 70); fill(c, "#2c2a5e"); outline(c, "#8a6a4a", 6);
    stars(c, rand, 26, 260); twinMoons(c, 378, 110, 0.62);
    c.strokeStyle = "#8a6a4a"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(400, 40); c.lineTo(400, 286); c.stroke();
    c.beginPath(); c.moveTo(334, 170); c.lineTo(466, 170); c.stroke();
    // bookcase walls
    for (const bx of [18, 512]) {
      c.fillStyle = "#4a3226"; c.fillRect(bx, 30, 270, 400);
      for (let shelf = 0; shelf < 5; shelf++) {
        const y = 58 + shelf * 76;
        let x = bx + 12;
        while (x < bx + 248) {
          const bw = 13 + rand() * 15, bh = 44 + rand() * 16;
          const cols = ["#b84a4a", "#4a7ab8", "#57a05a", "#e0a83e", "#8a5aa8", "#4ab8a8", "#d97b4f"];
          c.fillStyle = cols[(rand() * cols.length) | 0];
          c.fillRect(x, y + 58 - bh, bw, bh);
          c.fillStyle = "rgba(255,240,210,0.75)"; c.fillRect(x + 2, y + 58 - bh + 6, bw - 4, 3);
          x += bw + 3;
        }
        c.fillStyle = "#6e4f3d"; c.fillRect(bx + 4, y + 58, 262, 9);
      }
    }
    // floor + rug
    c.fillStyle = "#7a5a40"; c.fillRect(0, 430, W, 170);
    c.strokeStyle = "rgba(60,40,26,0.5)"; c.lineWidth = 2;
    for (let x = 0; x <= W; x += 90) { c.beginPath(); c.moveTo(x, 430); c.lineTo(x - 40, 600); c.stroke(); }
    ell(c, 400, 540, 250, 48); fill(c, "#8a3a4a"); outline(c, "#e0a83e", 4);
    ell(c, 400, 540, 205, 36); fill(c, "#a34a58");
  },
};

// ---------- props ----------
// Each prop: {kind,x,y,s, c1,c2,text,n,flip, ...}. y is the ground contact.
function face(c, x, y, s, eyeCol = "#2b2135") {
  circ(c, x - 8 * s, y, 2.6 * s); fill(c, eyeCol);
  circ(c, x + 8 * s, y, 2.6 * s); fill(c, eyeCol);
  c.strokeStyle = eyeCol; c.lineWidth = 2 * s; c.lineCap = "round";
  c.beginPath(); c.arc(x, y + 4 * s, 6 * s, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.save(); c.globalAlpha = 0.55;
  ell(c, x - 15 * s, y + 6 * s, 5 * s, 3.4 * s); fill(c, "#ff9ec4");
  ell(c, x + 15 * s, y + 6 * s, 5 * s, 3.4 * s); fill(c, "#ff9ec4");
  c.restore();
}

const PROPS = {
  house(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 62 * s);
    rr(c, x - 52 * s, y - 78 * s, 104 * s, 78 * s, 6 * s); fill(c, p.c1 || "#fdf0d8"); outline(c);
    tri(c, x - 64 * s, y - 74 * s, x + 64 * s, y - 74 * s, x, y - 128 * s); fill(c, p.c2 || "#c4554d"); outline(c);
    if (p.pattern === "stripes") {
      c.save(); tri(c, x - 64 * s, y - 74 * s, x + 64 * s, y - 74 * s, x, y - 128 * s); c.clip();
      c.fillStyle = "rgba(255,255,255,0.55)";
      for (let i = -3; i < 4; i++) c.fillRect(x + i * 20 * s - 5 * s, y - 132 * s, 10 * s, 62 * s);
      c.restore();
    }
    rr(c, x - 13 * s, y - 48 * s, 26 * s, 48 * s, 12 * s); fill(c, p.door || "#7a4a2e"); outline(c);
    circ(c, x + 7 * s, y - 24 * s, 2.6 * s); fill(c, "#ffd98e");
    for (const wx of [-34, 34]) {
      rr(c, x + wx * s - 11 * s, y - 62 * s, 22 * s, 22 * s, 4 * s); fill(c, p.win || "#ffe9a8"); outline(c);
      c.strokeStyle = "rgba(27,20,48,0.4)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x + wx * s, y - 62 * s); c.lineTo(x + wx * s, y - 40 * s); c.stroke();
    }
    if (p.chimney !== false) {
      c.fillStyle = "#9a6a5c"; c.fillRect(x + 30 * s, y - 122 * s, 15 * s, 30 * s); outline(c);
      cloud(c, x + 38 * s, y - 138 * s, 0.34 * s, "rgba(255,255,255,0.85)");
    }
  },
  tower(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 44 * s);
    rr(c, x - 30 * s, y - 170 * s, 60 * s, 170 * s, 8 * s); fill(c, p.c1 || "#e8e2f2"); outline(c);
    if (p.pattern === "bands") {
      c.save(); rr(c, x - 30 * s, y - 170 * s, 60 * s, 170 * s, 8 * s); c.clip();
      c.fillStyle = p.c2 || "#c4554d";
      for (let i = 0; i < 4; i++) c.fillRect(x - 30 * s, y - 150 * s + i * 42 * s, 60 * s, 20 * s);
      c.restore();
    }
    tri(c, x - 40 * s, y - 166 * s, x + 40 * s, y - 166 * s, x, y - 216 * s); fill(c, p.roof || "#4a4a86"); outline(c);
    if (p.flag) {
      c.strokeStyle = "#2b2135"; c.lineWidth = 3 * s;
      c.beginPath(); c.moveTo(x, y - 216 * s); c.lineTo(x, y - 246 * s); c.stroke();
      const d = p.flip ? -1 : 1;
      tri(c, x, y - 246 * s, x, y - 228 * s, x + d * 34 * s, y - 237 * s); fill(c, p.flag); outline(c);
    }
    rr(c, x - 11 * s, y - 140 * s, 22 * s, 30 * s, 11 * s); fill(c, p.win || "#ffe9a8"); outline(c);
    rr(c, x - 12 * s, y - 44 * s, 24 * s, 44 * s, 12 * s); fill(c, p.door || "#5c4033"); outline(c);
    if (p.clock) {
      circ(c, x, y - 96 * s, 17 * s); fill(c, "#fff8e8"); outline(c, "#2b2135", 3);
      c.strokeStyle = "#2b2135"; c.lineWidth = 3 * s; c.lineCap = "round";
      const a1 = (p.clock[0] / 12) * Math.PI * 2 - Math.PI / 2;
      const a2 = (p.clock[1] / 60) * Math.PI * 2 - Math.PI / 2;
      c.beginPath(); c.moveTo(x, y - 96 * s); c.lineTo(x + Math.cos(a1) * 9 * s, y - 96 * s + Math.sin(a1) * 9 * s); c.stroke();
      c.beginPath(); c.moveTo(x, y - 96 * s); c.lineTo(x + Math.cos(a2) * 13 * s, y - 96 * s + Math.sin(a2) * 13 * s); c.stroke();
    }
  },
  tree(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 40 * s);
    c.fillStyle = "#7a5230";
    c.beginPath(); c.moveTo(x - 7 * s, y); c.lineTo(x - 4 * s, y - 52 * s);
    c.lineTo(x + 4 * s, y - 52 * s); c.lineTo(x + 7 * s, y); c.closePath(); c.fill(); outline(c);
    const leaf = p.c1 || "#57a05a", leaf2 = p.c2 || "#6fbc6a";
    circ(c, x, y - 92 * s, 40 * s); fill(c, leaf); outline(c);
    circ(c, x - 32 * s, y - 68 * s, 28 * s); fill(c, leaf2); outline(c);
    circ(c, x + 32 * s, y - 68 * s, 28 * s); fill(c, leaf2); outline(c);
    const n = p.n ?? 6;
    const rand = rng(p.seed || 7);
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, r = 14 + rand() * 30;
      circ(c, x + Math.cos(a) * r * s, y - 84 * s + Math.sin(a) * r * 0.8 * s, 5 * s);
      fill(c, p.fruit || "#e8574d"); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
  },
  pine(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 36 * s);
    c.fillStyle = "#6a4526"; c.fillRect(x - 6 * s, y - 26 * s, 12 * s, 26 * s); outline(c);
    const col = p.c1 || "#2e6b4f";
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 13) * s, yy = y - 22 * s - i * 36 * s;
      tri(c, x - w, yy, x + w, yy, x, yy - 52 * s); fill(c, col); outline(c);
      if (p.snow) { tri(c, x - w * 0.45, yy - 30 * s, x + w * 0.45, yy - 30 * s, x, yy - 52 * s); fill(c, "#ffffff"); }
    }
    const n = p.n ?? 0, rand = rng(p.seed || 11);
    for (let i = 0; i < n; i++) {
      circ(c, x + (rand() - 0.5) * 62 * s, y - 34 * s - rand() * 92 * s, 4.4 * s);
      fill(c, ["#e8574d", "#ffd98e", "#9ad8ff"][i % 3]); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
    if (p.star) {
      c.save(); c.translate(x, y - 138 * s); c.fillStyle = "#ffd94d";
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 6 * s : 14 * s, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        c[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath(); c.fill(); outline(c, "rgba(160,110,0,0.6)", 2); c.restore();
    }
  },
  palm(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    shadow(c, x, y + 3, 38 * s);
    c.strokeStyle = "#9a6a42"; c.lineWidth = 11 * s; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * 8 * s, y - 60 * s, x + d * 30 * s, y - 104 * s); c.stroke();
    const tx = x + d * 30 * s, ty = y - 104 * s;
    c.strokeStyle = p.c1 || "#3f9e57"; c.lineWidth = 7 * s;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.05 + i * 0.18);
      c.beginPath(); c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + Math.cos(a) * 44 * s, ty - Math.sin(a) * 40 * s,
        tx + Math.cos(a) * 68 * s, ty - Math.sin(a) * 34 * s + 22 * s);
      c.stroke();
    }
    const n = p.n ?? 3;
    for (let i = 0; i < n; i++) { circ(c, tx + (i - 1) * 11 * s, ty + 9 * s, 6.5 * s); fill(c, "#7a5230"); outline(c); }
  },
  lamp(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 20 * s);
    c.fillStyle = p.c2 || "#33334e"; c.fillRect(x - 3.5 * s, y - 96 * s, 7 * s, 96 * s);
    ell(c, x, y - 2 * s, 14 * s, 5 * s); fill(c, p.c2 || "#33334e");
    if (p.lit !== false) {
      c.save(); c.globalAlpha = 0.28; circ(c, x, y - 108 * s, 34 * s); fill(c, p.c1 || "#ffd98e"); c.restore();
    }
    rr(c, x - 13 * s, y - 124 * s, 26 * s, 32 * s, 7 * s);
    fill(c, p.lit === false ? "#8a93a8" : (p.c1 || "#ffd98e")); outline(c, "#2b2135", 2.5);
    tri(c, x - 17 * s, y - 122 * s, x + 17 * s, y - 122 * s, x, y - 140 * s); fill(c, p.c2 || "#33334e"); outline(c);
  },
  sign(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 30 * s);
    c.fillStyle = "#7a5230"; c.fillRect(x - 4 * s, y - 62 * s, 8 * s, 62 * s);
    const d = p.flip ? -1 : 1;
    rr(c, x - 52 * s, y - 108 * s, 104 * s, 50 * s, 9 * s); fill(c, p.c1 || "#fdf0d8"); outline(c, "#7a5230", 3.5);
    tri(c, x + d * 52 * s, y - 108 * s, x + d * 52 * s, y - 58 * s, x + d * 72 * s, y - 83 * s);
    fill(c, p.c1 || "#fdf0d8"); outline(c, "#7a5230", 3);
    c.fillStyle = p.c2 || "#4a3226";
    c.font = `700 ${p.font || 21 * s}px Georgia, serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(p.text || "?", x, y - 82 * s);
  },
  creature(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 34 * s);
    // feet
    ell(c, x - 16 * s, y - 3 * s, 11 * s, 6 * s); fill(c, p.c2 || "#e88a6a"); outline(c);
    ell(c, x + 16 * s, y - 3 * s, 11 * s, 6 * s); fill(c, p.c2 || "#e88a6a"); outline(c);
    // ears / horns
    if (p.ears === "long") {
      ell(c, x - 15 * s, y - 88 * s, 8 * s, 26 * s); fill(c, p.c1); outline(c);
      ell(c, x + 15 * s, y - 88 * s, 8 * s, 26 * s); fill(c, p.c1); outline(c);
      ell(c, x - 15 * s, y - 86 * s, 4 * s, 17 * s); fill(c, "#ffc4d8");
      ell(c, x + 15 * s, y - 86 * s, 4 * s, 17 * s); fill(c, "#ffc4d8");
    } else if (p.ears === "horns") {
      c.strokeStyle = "#f2e3c2"; c.lineWidth = 6 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(x - 20 * s, y - 62 * s); c.quadraticCurveTo(x - 36 * s, y - 78 * s, x - 30 * s, y - 94 * s); c.stroke();
      c.beginPath(); c.moveTo(x + 20 * s, y - 62 * s); c.quadraticCurveTo(x + 36 * s, y - 78 * s, x + 30 * s, y - 94 * s); c.stroke();
    } else if (p.ears !== "none") {
      tri(c, x - 26 * s, y - 58 * s, x - 8 * s, y - 66 * s, x - 24 * s, y - 84 * s); fill(c, p.c1); outline(c);
      tri(c, x + 26 * s, y - 58 * s, x + 8 * s, y - 66 * s, x + 24 * s, y - 84 * s); fill(c, p.c1); outline(c);
    }
    ell(c, x, y - 36 * s, 32 * s, 34 * s); fill(c, p.c1 || "#f2a65a"); outline(c);
    ell(c, x, y - 22 * s, 19 * s, 20 * s); fill(c, p.belly || "#fff3e0");
    if (p.pattern === "spots") {
      const rand = rng(p.seed || 5);
      for (let i = 0; i < 6; i++) {
        circ(c, x + (rand() - 0.5) * 46 * s, y - 58 * s + rand() * 40 * s, (3.5 + rand() * 3.5) * s);
        fill(c, p.c2 || "#b85c38");
      }
    }
    if (p.pattern === "stripes") {
      c.save(); ell(c, x, y - 36 * s, 32 * s, 34 * s); c.clip();
      c.fillStyle = p.c2 || "#b85c38";
      for (let i = 0; i < 3; i++) c.fillRect(x - 34 * s, y - (58 - i * 16) * s, 68 * s, 6 * s);
      c.restore();
    }
    face(c, x, y - 44 * s, s);
    if (p.hat) {
      ell(c, x, y - 68 * s, 26 * s, 7 * s); fill(c, p.hat); outline(c);
      rr(c, x - 15 * s, y - 88 * s, 30 * s, 21 * s, 6 * s); fill(c, p.hat); outline(c);
      c.fillStyle = "#fff3e0"; c.fillRect(x - 15 * s, y - 74 * s, 30 * s, 5 * s);
    }
    if (p.scarf) {
      rr(c, x - 20 * s, y - 34 * s, 40 * s, 11 * s, 5 * s); fill(c, p.scarf); outline(c);
      rr(c, x + 8 * s, y - 26 * s, 11 * s, 26 * s, 4 * s); fill(c, p.scarf); outline(c);
    }
    // arms
    c.strokeStyle = p.c1 || "#f2a65a"; c.lineWidth = 9 * s; c.lineCap = "round";
    const wave = p.wave ? -34 : 8;
    c.beginPath(); c.moveTo(x - 28 * s, y - 38 * s); c.lineTo(x - 42 * s, y - 20 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 28 * s, y - 38 * s); c.lineTo(x + 42 * s, y + wave * s); c.stroke();
  },
  bird(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    ell(c, x, y, 22 * s, 16 * s); fill(c, p.c1 || "#57a8d8"); outline(c);
    circ(c, x + d * 18 * s, y - 12 * s, 12 * s); fill(c, p.c1 || "#57a8d8"); outline(c);
    tri(c, x + d * 28 * s, y - 14 * s, x + d * 28 * s, y - 7 * s, x + d * 42 * s, y - 10 * s);
    fill(c, "#f2a63e"); outline(c);
    circ(c, x + d * 21 * s, y - 15 * s, 2.6 * s); fill(c, "#2b2135");
    ell(c, x - d * 3 * s, y + 1 * s, 13 * s, 9 * s); fill(c, p.c2 || "#3d7ea6"); outline(c);
    tri(c, x - d * 20 * s, y - 2 * s, x - d * 20 * s, y + 8 * s, x - d * 38 * s, y + 12 * s);
    fill(c, p.c2 || "#3d7ea6"); outline(c);
    if (p.crest) {
      c.strokeStyle = p.crest; c.lineWidth = 4.5 * s; c.lineCap = "round";
      for (let i = -1; i <= 1; i++) {
        c.beginPath(); c.moveTo(x + d * 16 * s, y - 22 * s);
        c.lineTo(x + d * (12 + i * 6) * s, y - 36 * s); c.stroke();
      }
    }
    if (p.legs) {
      c.strokeStyle = "#f2a63e"; c.lineWidth = 3 * s;
      c.beginPath(); c.moveTo(x - 6 * s, y + 14 * s); c.lineTo(x - 6 * s, y + 26 * s); c.stroke();
      c.beginPath(); c.moveTo(x + 7 * s, y + 14 * s); c.lineTo(x + 7 * s, y + 26 * s); c.stroke();
    }
  },
  boat(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    c.save(); c.globalAlpha = 0.25; ell(c, x, y + 22 * s, 66 * s, 9 * s); fill(c, "#12314e"); c.restore();
    c.beginPath();
    c.moveTo(x - 62 * s, y); c.lineTo(x + 62 * s, y); c.lineTo(x + 44 * s, y + 26 * s);
    c.lineTo(x - 40 * s, y + 26 * s); c.closePath(); fill(c, p.c1 || "#b85c38"); outline(c);
    c.fillStyle = "rgba(255,255,255,0.8)"; c.fillRect(x - 62 * s, y, 124 * s, 6 * s);
    c.strokeStyle = "#6a4526"; c.lineWidth = 5 * s;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 92 * s); c.stroke();
    // sail
    c.beginPath(); c.moveTo(x + d * 4 * s, y - 90 * s); c.lineTo(x + d * 4 * s, y - 10 * s);
    c.lineTo(x + d * 50 * s, y - 12 * s); c.closePath(); fill(c, p.c2 || "#fdf0d8"); outline(c);
    if (p.pattern === "stripes") {
      c.save(); c.beginPath(); c.moveTo(x + d * 4 * s, y - 90 * s); c.lineTo(x + d * 4 * s, y - 10 * s);
      c.lineTo(x + d * 50 * s, y - 12 * s); c.closePath(); c.clip();
      c.fillStyle = p.stripe || "#e8574d";
      for (let i = 0; i < 3; i++) c.fillRect(x - 60 * s, y - (74 - i * 24) * s, 120 * s, 11 * s);
      c.restore();
    }
    c.beginPath(); c.moveTo(x - d * 4 * s, y - 84 * s); c.lineTo(x - d * 4 * s, y - 12 * s);
    c.lineTo(x - d * 36 * s, y - 12 * s); c.closePath(); fill(c, p.c2 || "#fdf0d8"); outline(c);
    if (p.flag) {
      tri(c, x, y - 92 * s, x, y - 78 * s, x + d * 26 * s, y - 85 * s); fill(c, p.flag); outline(c);
    }
    if (p.text) {
      c.fillStyle = "#fff8e8"; c.font = `700 ${17 * s}px Georgia, serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(p.text, x, y + 15 * s);
    }
  },
  balloon(c, p) {
    const { x, y, s } = p;
    ell(c, x, y - 60 * s, 40 * s, 48 * s); fill(c, p.c1 || "#e8574d"); outline(c);
    c.save(); ell(c, x, y - 60 * s, 40 * s, 48 * s); c.clip();
    if (p.pattern === "stripes") {
      c.fillStyle = p.c2 || "#fdf0d8";
      for (const dx of [-26, 0, 26]) { ell(c, x + dx * s, y - 60 * s, 10 * s, 50 * s); c.fill(); }
    } else if (p.pattern === "dots") {
      const rand = rng(p.seed || 3);
      c.fillStyle = p.c2 || "#fdf0d8";
      for (let i = 0; i < 14; i++) { circ(c, x + (rand() - 0.5) * 66 * s, y - 60 * s + (rand() - 0.5) * 80 * s, 5 * s); c.fill(); }
    } else {
      ell(c, x, y - 60 * s, 15 * s, 48 * s); fill(c, p.c2 || "#f2a65a");
    }
    c.restore();
    c.strokeStyle = "rgba(43,33,53,0.7)"; c.lineWidth = 2 * s;
    c.beginPath(); c.moveTo(x - 16 * s, y - 16 * s); c.lineTo(x - 11 * s, y + 8 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 16 * s, y - 16 * s); c.lineTo(x + 11 * s, y + 8 * s); c.stroke();
    rr(c, x - 14 * s, y + 8 * s, 28 * s, 20 * s, 4 * s); fill(c, "#a97a4a"); outline(c);
    c.strokeStyle = "rgba(90,60,30,0.6)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 14 * s, y + 18 * s); c.lineTo(x + 14 * s, y + 18 * s); c.stroke();
  },
  mushroom(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 34 * s);
    rr(c, x - 13 * s, y - 44 * s, 26 * s, 44 * s, 10 * s); fill(c, "#fdf3e0"); outline(c);
    c.beginPath(); c.arc(x, y - 40 * s, 42 * s, Math.PI, 0); c.closePath();
    fill(c, p.c1 || "#e8574d"); outline(c);
    const n = p.n ?? 5, rand = rng(p.seed || 9);
    for (let i = 0; i < n; i++) {
      const a = Math.PI + rand() * Math.PI, r = 12 + rand() * 24;
      circ(c, x + Math.cos(a) * r * s, y - 40 * s + Math.sin(a) * r * 0.82 * s, (4 + rand() * 3.5) * s);
      fill(c, p.c2 || "#fff3e0");
    }
    if (p.door) {
      rr(c, x - 8 * s, y - 26 * s, 16 * s, 26 * s, 8 * s); fill(c, "#7a4a2e"); outline(c);
      circ(c, x + 4 * s, y - 13 * s, 2 * s); fill(c, "#ffd98e");
    }
    if (p.win) { circ(c, x + 16 * s, y - 30 * s, 6 * s); fill(c, "#ffe9a8"); outline(c); }
  },
  crystal(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 30 * s);
    const shards = p.n ?? 3;
    for (let i = 0; i < shards; i++) {
      const dx = (i - (shards - 1) / 2) * 22 * s;
      const hgt = (64 - Math.abs(i - (shards - 1) / 2) * 16) * s;
      c.beginPath();
      c.moveTo(x + dx - 11 * s, y); c.lineTo(x + dx - 7 * s, y - hgt * 0.7);
      c.lineTo(x + dx, y - hgt); c.lineTo(x + dx + 8 * s, y - hgt * 0.66);
      c.lineTo(x + dx + 11 * s, y); c.closePath();
      fill(c, i % 2 ? (p.c2 || "#9ad8ff") : (p.c1 || "#6ab8e8")); outline(c, "rgba(30,60,110,0.5)", 2);
      c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 2.5 * s;
      c.beginPath(); c.moveTo(x + dx - 3 * s, y - hgt * 0.75); c.lineTo(x + dx - 1 * s, y - hgt * 0.3); c.stroke();
    }
  },
  tent(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 58 * s);
    tri(c, x - 58 * s, y, x + 58 * s, y, x, y - 78 * s); fill(c, p.c1 || "#e88a4d"); outline(c);
    if (p.pattern === "stripes") {
      c.save(); tri(c, x - 58 * s, y, x + 58 * s, y, x, y - 78 * s); c.clip();
      c.fillStyle = p.c2 || "#fdf0d8";
      for (let i = -2; i < 3; i++) c.fillRect(x + i * 24 * s - 6 * s, y - 82 * s, 12 * s, 84 * s);
      c.restore();
    }
    tri(c, x - 20 * s, y, x + 20 * s, y, x, y - 52 * s); fill(c, p.door || "#5c3a26"); outline(c);
    if (p.flag) {
      c.strokeStyle = "#2b2135"; c.lineWidth = 3 * s;
      c.beginPath(); c.moveTo(x, y - 78 * s); c.lineTo(x, y - 102 * s); c.stroke();
      tri(c, x, y - 102 * s, x, y - 88 * s, x + 26 * s, y - 95 * s); fill(c, p.flag); outline(c);
    }
  },
  stall(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 64 * s);
    c.fillStyle = "#8a5f3a";
    c.fillRect(x - 56 * s, y - 86 * s, 8 * s, 86 * s);
    c.fillRect(x + 48 * s, y - 86 * s, 8 * s, 86 * s);
    rr(c, x - 58 * s, y - 46 * s, 116 * s, 46 * s, 5 * s); fill(c, p.c2 || "#a97a4a"); outline(c);
    // awning
    c.beginPath();
    c.moveTo(x - 66 * s, y - 82 * s); c.lineTo(x + 66 * s, y - 82 * s);
    c.lineTo(x + 54 * s, y - 112 * s); c.lineTo(x - 54 * s, y - 112 * s); c.closePath();
    fill(c, p.c1 || "#e8574d"); outline(c);
    c.save(); c.beginPath();
    c.moveTo(x - 66 * s, y - 82 * s); c.lineTo(x + 66 * s, y - 82 * s);
    c.lineTo(x + 54 * s, y - 112 * s); c.lineTo(x - 54 * s, y - 112 * s); c.closePath(); c.clip();
    c.fillStyle = p.awning2 || "#fdf0d8";
    for (let i = -3; i < 4; i += 2) c.fillRect(x + i * 19 * s - 9 * s, y - 114 * s, 18 * s, 34 * s);
    c.restore();
    for (let i = 0; i < 7; i++) {
      circ(c, x - 57 * s + i * 19 * s, y - 82 * s, 9.5 * s); fill(c, i % 2 ? (p.awning2 || "#fdf0d8") : (p.c1 || "#e8574d"));
    }
    // goods on counter
    const n = p.n ?? 5, rand = rng(p.seed || 4);
    for (let i = 0; i < n; i++) {
      const gx = x - 44 * s + i * (88 / Math.max(1, n - 1)) * s;
      circ(c, gx, y - 54 * s - rand() * 4 * s, 8.5 * s);
      fill(c, (p.goods || ["#e8574d", "#f2a63e", "#93d67e", "#ffd94d"])[i % 4]); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
    if (p.text) {
      rr(c, x - 40 * s, y - 34 * s, 80 * s, 24 * s, 5 * s); fill(c, "#fdf0d8"); outline(c, "#7a5230", 2.5);
      c.fillStyle = "#4a3226"; c.font = `700 ${16 * s}px Georgia, serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(p.text, x, y - 21 * s);
    }
  },
  cart(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    shadow(c, x, y + 4, 52 * s);
    rr(c, x - 48 * s, y - 52 * s, 96 * s, 34 * s, 6 * s); fill(c, p.c1 || "#a97a4a"); outline(c);
    c.strokeStyle = "rgba(90,60,30,0.55)"; c.lineWidth = 2.5 * s;
    for (const dx of [-24, 0, 24]) {
      c.beginPath(); c.moveTo(x + dx * s, y - 52 * s); c.lineTo(x + dx * s, y - 18 * s); c.stroke();
    }
    const n = p.n ?? 4;
    for (let i = 0; i < n; i++) {
      circ(c, x - 34 * s + i * 22 * s, y - 58 * s, 11 * s);
      fill(c, (p.goods || ["#e8574d", "#f2a63e", "#93d67e", "#b48ae0"])[i % 4]); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
    for (const dx of [-32, 32]) {
      circ(c, x + dx * s, y - 12 * s, 13 * s); fill(c, "#5c4033"); outline(c);
      circ(c, x + dx * s, y - 12 * s, 5 * s); fill(c, "#d9c8a8");
    }
    c.strokeStyle = "#7a5230"; c.lineWidth = 5 * s; c.lineCap = "round";
    c.beginPath(); c.moveTo(x + d * 48 * s, y - 34 * s); c.lineTo(x + d * 76 * s, y - 16 * s); c.stroke();
  },
  well(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 44 * s);
    rr(c, x - 38 * s, y - 38 * s, 76 * s, 38 * s, 6 * s); fill(c, p.c1 || "#9a93a8"); outline(c);
    ell(c, x, y - 38 * s, 38 * s, 10 * s); fill(c, "#3d5a7a"); outline(c);
    c.fillStyle = "#7a5230";
    c.fillRect(x - 40 * s, y - 104 * s, 8 * s, 70 * s);
    c.fillRect(x + 32 * s, y - 104 * s, 8 * s, 70 * s);
    tri(c, x - 50 * s, y - 100 * s, x + 50 * s, y - 100 * s, x, y - 134 * s);
    fill(c, p.c2 || "#c4554d"); outline(c);
    c.strokeStyle = "#5c4033"; c.lineWidth = 3 * s;
    c.beginPath(); c.moveTo(x, y - 100 * s); c.lineTo(x, y - (p.bucketY ?? 62) * s); c.stroke();
    rr(c, x - 10 * s, y - (p.bucketY ?? 62) * s, 20 * s, 16 * s, 3 * s); fill(c, "#a97a4a"); outline(c);
  },
  flowers(c, p) {
    const { x, y, s } = p, rand = rng(p.seed || 6);
    ell(c, x, y - 4 * s, 52 * s, 14 * s); fill(c, p.bed || "#6a4a30"); outline(c, "rgba(27,20,48,0.25)");
    const n = p.n ?? 9;
    for (let i = 0; i < n; i++) {
      const fx = x + (rand() - 0.5) * 88 * s, fy = y - 12 * s - rand() * 26 * s;
      c.strokeStyle = "#3f7d3a"; c.lineWidth = 2.5 * s;
      c.beginPath(); c.moveTo(fx, y - 6 * s); c.lineTo(fx, fy); c.stroke();
      const col = (p.goods || ["#ff9ec4", "#ffd94d", "#ffffff", "#b48ae0"])[i % 4];
      for (let pt = 0; pt < 5; pt++) {
        const a = (pt / 5) * Math.PI * 2;
        circ(c, fx + Math.cos(a) * 5.5 * s, fy + Math.sin(a) * 5.5 * s, 4.6 * s); fill(c, col);
      }
      circ(c, fx, fy, 3.6 * s); fill(c, "#f2a63e");
    }
  },
  bush(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 38 * s);
    circ(c, x - 24 * s, y - 18 * s, 22 * s); fill(c, p.c1 || "#4a8a4f"); outline(c);
    circ(c, x + 24 * s, y - 18 * s, 22 * s); fill(c, p.c1 || "#4a8a4f"); outline(c);
    circ(c, x, y - 32 * s, 27 * s); fill(c, p.c2 || "#5da35f"); outline(c);
    const n = p.n ?? 0, rand = rng(p.seed || 8);
    for (let i = 0; i < n; i++) {
      circ(c, x + (rand() - 0.5) * 64 * s, y - 14 * s - rand() * 34 * s, 4.6 * s);
      fill(c, p.fruit || "#ff9ec4"); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
  },
  rock(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 36 * s);
    c.beginPath();
    c.moveTo(x - 38 * s, y); c.lineTo(x - 26 * s, y - 30 * s); c.lineTo(x - 4 * s, y - 44 * s);
    c.lineTo(x + 24 * s, y - 34 * s); c.lineTo(x + 38 * s, y); c.closePath();
    fill(c, p.c1 || "#8a93a8"); outline(c);
    c.beginPath(); c.moveTo(x - 4 * s, y - 44 * s); c.lineTo(x + 6 * s, y - 16 * s); c.lineTo(x + 38 * s, y);
    c.closePath(); fill(c, p.c2 || "#767f96");
    if (p.snow) {
      c.beginPath(); c.moveTo(x - 26 * s, y - 30 * s); c.lineTo(x - 4 * s, y - 44 * s);
      c.lineTo(x + 24 * s, y - 34 * s); c.lineTo(x + 10 * s, y - 28 * s); c.lineTo(x - 12 * s, y - 26 * s);
      c.closePath(); fill(c, "#ffffff");
    }
  },
  fence(c, p) {
    const { x, y, s } = p, n = p.n ?? 6;
    c.fillStyle = p.c1 || "#a97a4a";
    c.fillRect(x - n * 15 * s, y - 34 * s, n * 30 * s, 6 * s);
    c.fillRect(x - n * 15 * s, y - 16 * s, n * 30 * s, 6 * s);
    for (let i = 0; i < n; i++) {
      const fx = x - n * 15 * s + i * 30 * s + 8 * s;
      rr(c, fx, y - 46 * s, 13 * s, 46 * s, 5 * s); fill(c, p.c1 || "#a97a4a"); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
  },
  barrel(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 26 * s);
    rr(c, x - 22 * s, y - 52 * s, 44 * s, 52 * s, 9 * s); fill(c, p.c1 || "#a97a4a"); outline(c);
    c.fillStyle = p.c2 || "#5c4033";
    c.fillRect(x - 22 * s, y - 44 * s, 44 * s, 6 * s);
    c.fillRect(x - 22 * s, y - 16 * s, 44 * s, 6 * s);
    ell(c, x, y - 52 * s, 22 * s, 6 * s); fill(c, "#c49a68"); outline(c);
    if (p.text) {
      c.fillStyle = "#fff8e8"; c.font = `700 ${18 * s}px Georgia, serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(p.text, x, y - 27 * s);
    }
  },
  crate(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 30 * s);
    rr(c, x - 27 * s, y - 54 * s, 54 * s, 54 * s, 4 * s); fill(c, p.c1 || "#c49a68"); outline(c);
    c.strokeStyle = "rgba(90,60,30,0.65)"; c.lineWidth = 4 * s;
    c.strokeRect(x - 22 * s, y - 49 * s, 44 * s, 44 * s);
    c.beginPath(); c.moveTo(x - 22 * s, y - 49 * s); c.lineTo(x + 22 * s, y - 5 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 22 * s, y - 49 * s); c.lineTo(x - 22 * s, y - 5 * s); c.stroke();
    if (p.text) {
      c.fillStyle = "#4a3226"; c.font = `700 ${19 * s}px Georgia, serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(p.text, x, y - 27 * s);
    }
  },
  umbrella(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 40 * s);
    c.strokeStyle = "#7a5230"; c.lineWidth = 5 * s; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 92 * s); c.stroke();
    c.beginPath(); c.arc(x, y - 88 * s, 58 * s, Math.PI, 0); c.closePath();
    fill(c, p.c1 || "#e8574d"); outline(c);
    c.save(); c.beginPath(); c.arc(x, y - 88 * s, 58 * s, Math.PI, 0); c.closePath(); c.clip();
    c.fillStyle = p.c2 || "#fdf0d8";
    for (const dx of [-38, 0, 38]) { ell(c, x + dx * s, y - 88 * s, 13 * s, 58 * s); c.fill(); }
    c.restore();
    for (let i = 0; i < 6; i++) {
      circ(c, x - 48 * s + i * 19.2 * s, y - 88 * s, 9.6 * s);
      fill(c, i % 2 ? (p.c2 || "#fdf0d8") : (p.c1 || "#e8574d"));
    }
  },
  kite(c, p) {
    const { x, y, s } = p;
    c.strokeStyle = "rgba(43,33,53,0.55)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y + 34 * s);
    c.quadraticCurveTo(x + 26 * s, y + 90 * s, x + 6 * s, y + 150 * s); c.stroke();
    c.beginPath();
    c.moveTo(x, y - 44 * s); c.lineTo(x + 34 * s, y); c.lineTo(x, y + 46 * s); c.lineTo(x - 34 * s, y);
    c.closePath(); fill(c, p.c1 || "#e8574d"); outline(c);
    c.beginPath(); c.moveTo(x, y - 44 * s); c.lineTo(x + 34 * s, y); c.lineTo(x, y); c.closePath();
    fill(c, p.c2 || "#ffd94d");
    c.beginPath(); c.moveTo(x, y + 46 * s); c.lineTo(x - 34 * s, y); c.lineTo(x, y); c.closePath();
    fill(c, p.c2 || "#ffd94d");
    const n = p.n ?? 3;
    for (let i = 0; i < n; i++) {
      const ty = y + 62 * s + i * 30 * s, tx = x + (i % 2 ? 14 : 2) * s;
      tri(c, tx - 10 * s, ty, tx + 10 * s, ty, tx, ty + 12 * s);
      fill(c, ["#57a8d8", "#ff9ec4", "#93d67e"][i % 3]); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
  },
  lantern(c, p) {
    const { x, y, s } = p;
    c.strokeStyle = "rgba(43,33,53,0.6)"; c.lineWidth = 2.5 * s;
    c.beginPath(); c.moveTo(x, y - 66 * s); c.lineTo(x, y - 44 * s); c.stroke();
    if (p.lit !== false) {
      c.save(); c.globalAlpha = 0.3; circ(c, x, y - 16 * s, 36 * s); fill(c, p.c1 || "#ffb84d"); c.restore();
    }
    ell(c, x, y - 16 * s, 24 * s, 28 * s);
    fill(c, p.lit === false ? "#8a93a8" : (p.c1 || "#ffb84d")); outline(c, "rgba(120,60,20,0.6)", 2.5);
    c.strokeStyle = "rgba(120,60,20,0.45)"; c.lineWidth = 2 * s;
    for (const dx of [-13, 0, 13]) {
      c.beginPath(); c.ellipse(x, y - 16 * s, Math.abs(dx) * s + 2, 28 * s, 0, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = "#b84a3a";
    c.fillRect(x - 10 * s, y - 47 * s, 20 * s, 6 * s);
    c.fillRect(x - 10 * s, y + 10 * s, 20 * s, 6 * s);
    c.strokeStyle = "#e8574d"; c.lineWidth = 3 * s;
    c.beginPath(); c.moveTo(x, y + 16 * s); c.lineTo(x, y + 34 * s); c.stroke();
  },
  bunting(c, p) {
    const { x, y, s } = p, n = p.n ?? 7, span = (p.span || 300) * s;
    c.strokeStyle = "rgba(43,33,53,0.65)"; c.lineWidth = 2.5 * s;
    c.beginPath(); c.moveTo(x - span / 2, y);
    c.quadraticCurveTo(x, y + 44 * s, x + span / 2, y); c.stroke();
    const cols = p.goods || ["#e8574d", "#ffd94d", "#57a8d8", "#93d67e", "#ff9ec4"];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const fx = x - span / 2 + span * t;
      const fy = y + 2 * 44 * s * t * (1 - t);
      tri(c, fx - 13 * s, fy, fx + 13 * s, fy, fx, fy + 30 * s);
      fill(c, cols[i % cols.length]); outline(c, "rgba(27,20,48,0.3)", 1.5);
    }
  },
  snowman(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 36 * s);
    circ(c, x, y - 30 * s, 32 * s); fill(c, "#ffffff"); outline(c, "rgba(120,160,200,0.6)");
    circ(c, x, y - 80 * s, 22 * s); fill(c, "#ffffff"); outline(c, "rgba(120,160,200,0.6)");
    const n = p.n ?? 3;
    for (let i = 0; i < n; i++) { circ(c, x, y - (48 - i * 13) * s, 3.2 * s); fill(c, "#2b2135"); }
    circ(c, x - 7 * s, y - 86 * s, 2.8 * s); fill(c, "#2b2135");
    circ(c, x + 7 * s, y - 86 * s, 2.8 * s); fill(c, "#2b2135");
    const d = p.flip ? -1 : 1;
    tri(c, x, y - 82 * s, x, y - 76 * s, x + d * 26 * s, y - 79 * s); fill(c, "#f2762e"); outline(c);
    c.strokeStyle = "#7a5230"; c.lineWidth = 4.5 * s; c.lineCap = "round";
    c.beginPath(); c.moveTo(x - 28 * s, y - 44 * s); c.lineTo(x - 52 * s, y - 66 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 28 * s, y - 44 * s); c.lineTo(x + 52 * s, y - (p.wave ? 78 : 30) * s); c.stroke();
    if (p.hat) {
      ell(c, x, y - 100 * s, 22 * s, 6 * s); fill(c, p.hat); outline(c);
      rr(c, x - 14 * s, y - 126 * s, 28 * s, 27 * s, 4 * s); fill(c, p.hat); outline(c);
    }
    if (p.scarf) {
      rr(c, x - 19 * s, y - 66 * s, 38 * s, 11 * s, 5 * s); fill(c, p.scarf); outline(c);
      rr(c, x + 6 * s, y - 58 * s, 11 * s, 28 * s, 4 * s); fill(c, p.scarf); outline(c);
    }
  },
  cactus(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 3, 28 * s);
    rr(c, x - 14 * s, y - 96 * s, 28 * s, 96 * s, 14 * s); fill(c, p.c1 || "#3f9e57"); outline(c);
    rr(c, x - 40 * s, y - 74 * s, 15 * s, 34 * s, 7 * s); fill(c, p.c1 || "#3f9e57"); outline(c);
    c.fillStyle = p.c1 || "#3f9e57"; c.fillRect(x - 40 * s, y - 48 * s, 28 * s, 13 * s);
    rr(c, x + 25 * s, y - 86 * s, 15 * s, 38 * s, 7 * s); fill(c, p.c1 || "#3f9e57"); outline(c);
    c.fillRect(x + 12 * s, y - 56 * s, 28 * s, 13 * s);
    c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 2.5 * s;
    c.beginPath(); c.moveTo(x - 5 * s, y - 88 * s); c.lineTo(x - 5 * s, y - 10 * s); c.stroke();
    if (p.flower) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        circ(c, x + Math.cos(a) * 8 * s, y - 102 * s + Math.sin(a) * 8 * s, 6.5 * s);
        fill(c, p.flower);
      }
      circ(c, x, y - 102 * s, 5 * s); fill(c, "#ffd94d");
    }
  },
  table(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 56 * s);
    c.fillStyle = "#7a5230";
    c.fillRect(x - 44 * s, y - 42 * s, 8 * s, 42 * s);
    c.fillRect(x + 36 * s, y - 42 * s, 8 * s, 42 * s);
    ell(c, x, y - 46 * s, 62 * s, 15 * s); fill(c, p.c1 || "#fdf0d8"); outline(c);
    ell(c, x, y - 50 * s, 62 * s, 15 * s); fill(c, p.c2 || "#ffffff"); outline(c);
    if (p.pattern === "checks") {
      c.save(); ell(c, x, y - 50 * s, 62 * s, 15 * s); c.clip();
      c.fillStyle = "rgba(232,87,77,0.5)";
      for (let i = -4; i < 5; i++) c.fillRect(x + i * 16 * s, y - 66 * s, 8 * s, 32 * s);
      c.restore();
    }
    const n = p.n ?? 3;
    for (let i = 0; i < n; i++) {
      const gx = x - 36 * s + i * 36 * s;
      rr(c, gx - 9 * s, y - 66 * s, 18 * s, 13 * s, 4 * s);
      fill(c, ["#57a8d8", "#ff9ec4", "#93d67e", "#ffd94d"][i % 4]); outline(c);
      c.strokeStyle = "rgba(120,120,140,0.7)"; c.lineWidth = 2 * s;
      c.beginPath(); c.arc(gx + 11 * s, y - 60 * s, 5 * s, -1.2, 1.2); c.stroke();
    }
    if (p.pot) {
      ell(c, x, y - 72 * s, 17 * s, 14 * s); fill(c, p.pot); outline(c);
      tri(c, x - 15 * s, y - 76 * s, x - 12 * s, y - 66 * s, x - 30 * s, y - 70 * s); fill(c, p.pot); outline(c);
      circ(c, x, y - 87 * s, 4.5 * s); fill(c, p.pot); outline(c);
    }
  },
  telescope(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    shadow(c, x, y + 4, 40 * s);
    c.strokeStyle = "#5c4033"; c.lineWidth = 6 * s; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y - 52 * s); c.lineTo(x - 30 * s, y); c.stroke();
    c.beginPath(); c.moveTo(x, y - 52 * s); c.lineTo(x + 30 * s, y); c.stroke();
    c.beginPath(); c.moveTo(x, y - 52 * s); c.lineTo(x, y); c.stroke();
    c.save(); c.translate(x, y - 66 * s); c.rotate(d * -0.62);
    rr(c, -14 * s, -13 * s, 96 * s, 26 * s, 12 * s); fill(c, p.c1 || "#b8863e"); outline(c);
    rr(c, 66 * s, -16 * s, 20 * s, 32 * s, 8 * s); fill(c, p.c2 || "#8a5f2a"); outline(c);
    ell(c, 86 * s, 0, 5 * s, 13 * s); fill(c, "#9ad8ff"); outline(c);
    rr(c, -30 * s, -7 * s, 18 * s, 14 * s, 6 * s); fill(c, p.c2 || "#8a5f2a"); outline(c);
    c.restore();
  },
  train(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    shadow(c, x, y + 6, 110 * s);
    // carriage
    rr(c, x - d * 168 * s, y - 84 * s, 104 * s, 66 * s, 10 * s); fill(c, p.c2 || "#4a7ab8"); outline(c);
    for (let i = 0; i < 3; i++) {
      rr(c, x - d * 168 * s + (12 + i * 32) * s, y - 72 * s, 24 * s, 26 * s, 5 * s);
      fill(c, "#ffe9a8"); outline(c);
    }
    // engine
    rr(c, x - 56 * s, y - 62 * s, 108 * s, 44 * s, 10 * s); fill(c, p.c1 || "#c4554d"); outline(c);
    rr(c, x - 56 * s, y - 108 * s, 46 * s, 50 * s, 8 * s); fill(c, p.c1 || "#c4554d"); outline(c);
    rr(c, x - 48 * s, y - 100 * s, 30 * s, 28 * s, 5 * s); fill(c, "#ffe9a8"); outline(c);
    c.fillStyle = "#33334e"; c.fillRect(x + 30 * s, y - 96 * s, 18 * s, 36 * s); outline(c);
    ell(c, x + 39 * s, y - 98 * s, 15 * s, 6 * s); fill(c, "#33334e");
    const puffs = p.n ?? 3;
    for (let i = 0; i < puffs; i++) {
      cloud(c, x + (46 + i * 30) * s, y - (122 + i * 22) * s, (0.42 + i * 0.14) * s, "rgba(255,255,255,0.9)");
    }
    circ(c, x + 54 * s, y - 44 * s, 9 * s); fill(c, "#ffd98e"); outline(c);
    for (const dx of [-38, 6, 42]) {
      circ(c, x + dx * s, y - 10 * s, 15 * s); fill(c, "#33334e"); outline(c);
      circ(c, x + dx * s, y - 10 * s, 6 * s); fill(c, "#c8ccd4");
    }
    for (const dx of [-140, -92]) {
      circ(c, x + dx * s, y - 10 * s, 13 * s); fill(c, "#33334e"); outline(c);
      circ(c, x + dx * s, y - 10 * s, 5 * s); fill(c, "#c8ccd4");
    }
    if (p.text) {
      c.fillStyle = "#fff8e8"; c.font = `700 ${19 * s}px Georgia, serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(p.text, x + 14 * s, y - 40 * s);
    }
  },
  shelf(c, p) {
    const { x, y, s } = p, rand = rng(p.seed || 13);
    shadow(c, x, y + 4, 52 * s);
    rr(c, x - 52 * s, y - 128 * s, 104 * s, 128 * s, 6 * s); fill(c, p.c1 || "#6e4f3d"); outline(c);
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = y - 118 * s + shelf * 40 * s;
      let bx = x - 44 * s;
      while (bx < x + 34 * s) {
        const bw = (9 + rand() * 8) * s, bh = (24 + rand() * 9) * s;
        const cols = p.goods || ["#b84a4a", "#4a7ab8", "#57a05a", "#e0a83e", "#8a5aa8"];
        c.fillStyle = cols[(rand() * cols.length) | 0];
        c.fillRect(bx, sy + 34 * s - bh, bw, bh);
        bx += bw + 2.5 * s;
      }
      c.fillStyle = "#8a6a4a"; c.fillRect(x - 48 * s, sy + 34 * s, 96 * s, 6 * s);
    }
  },
  armchair(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 48 * s);
    rr(c, x - 40 * s, y - 96 * s, 80 * s, 72 * s, 18 * s); fill(c, p.c1 || "#8a5aa8"); outline(c);
    rr(c, x - 52 * s, y - 58 * s, 24 * s, 52 * s, 11 * s); fill(c, p.c2 || "#75509a"); outline(c);
    rr(c, x + 28 * s, y - 58 * s, 24 * s, 52 * s, 11 * s); fill(c, p.c2 || "#75509a"); outline(c);
    rr(c, x - 34 * s, y - 40 * s, 68 * s, 30 * s, 10 * s); fill(c, p.c2 || "#75509a"); outline(c);
    if (p.cushion) {
      rr(c, x - 17 * s, y - 62 * s, 34 * s, 30 * s, 8 * s); fill(c, p.cushion); outline(c);
      circ(c, x, y - 47 * s, 4 * s); fill(c, "#fff3e0");
    }
    c.fillStyle = "#5c4033";
    c.fillRect(x - 38 * s, y - 10 * s, 9 * s, 10 * s);
    c.fillRect(x + 29 * s, y - 10 * s, 9 * s, 10 * s);
  },
  globe(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 34 * s);
    c.fillStyle = "#7a5230"; c.fillRect(x - 5 * s, y - 34 * s, 10 * s, 30 * s);
    ell(c, x, y - 3 * s, 26 * s, 7 * s); fill(c, "#7a5230"); outline(c);
    circ(c, x, y - 76 * s, 42 * s); fill(c, p.c1 || "#57a8d8"); outline(c);
    c.save(); circ(c, x, y - 76 * s, 42 * s); c.clip();
    c.fillStyle = p.c2 || "#7cc46a";
    const rand = rng(p.seed || 17);
    const blobs = p.n ?? 5;
    for (let i = 0; i < blobs; i++) {
      ell(c, x + (rand() - 0.5) * 62 * s, y - 76 * s + (rand() - 0.5) * 62 * s,
        (10 + rand() * 13) * s, (8 + rand() * 10) * s);
      c.fill();
    }
    c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 2 * s;
    c.beginPath(); c.ellipse(x, y - 76 * s, 20 * s, 42 * s, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x - 42 * s, y - 76 * s); c.lineTo(x + 42 * s, y - 76 * s); c.stroke();
    c.restore();
    c.strokeStyle = "#b8863e"; c.lineWidth = 4 * s;
    c.beginPath(); c.arc(x, y - 76 * s, 47 * s, -0.4, Math.PI * 0.75); c.stroke();
  },
  ferris(c, p) {
    const { x, y, s } = p;
    shadow(c, x, y + 4, 70 * s);
    c.strokeStyle = "#4a3a63"; c.lineWidth = 8 * s; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y - 128 * s); c.lineTo(x - 52 * s, y); c.stroke();
    c.beginPath(); c.moveTo(x, y - 128 * s); c.lineTo(x + 52 * s, y); c.stroke();
    circ(c, x, y - 128 * s, 92 * s);
    c.strokeStyle = p.c1 || "#e8e2f2"; c.lineWidth = 6 * s; c.stroke();
    circ(c, x, y - 128 * s, 58 * s); c.lineWidth = 3.5 * s; c.stroke();
    const n = p.n ?? 8;
    const cols = p.goods || ["#e8574d", "#ffd94d", "#57a8d8", "#93d67e", "#ff9ec4", "#b48ae0"];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (p.rot || 0);
      const gx = x + Math.cos(a) * 92 * s, gy = y - 128 * s + Math.sin(a) * 92 * s;
      c.strokeStyle = "rgba(232,226,242,0.8)"; c.lineWidth = 3 * s;
      c.beginPath(); c.moveTo(x, y - 128 * s); c.lineTo(gx, gy); c.stroke();
      rr(c, gx - 15 * s, gy - 2 * s, 30 * s, 26 * s, 8 * s);
      fill(c, cols[i % cols.length]); outline(c);
      rr(c, gx - 9 * s, gy + 4 * s, 18 * s, 12 * s, 4 * s); fill(c, "#fff8e8");
    }
    circ(c, x, y - 128 * s, 13 * s); fill(c, "#ffd94d"); outline(c);
  },
  camel(c, p) {
    const { x, y, s } = p, d = p.flip ? -1 : 1;
    shadow(c, x, y + 4, 58 * s);
    c.strokeStyle = "#c49a68"; c.lineWidth = 10 * s; c.lineCap = "round";
    for (const dx of [-38, -24, 28, 42]) {
      c.beginPath(); c.moveTo(x + dx * s, y - 52 * s); c.lineTo(x + dx * s, y - 4 * s); c.stroke();
    }
    ell(c, x, y - 66 * s, 56 * s, 27 * s); fill(c, p.c1 || "#d9ae76"); outline(c);
    ell(c, x - 14 * s, y - 92 * s, 20 * s, 17 * s); fill(c, p.c1 || "#d9ae76"); outline(c);
    ell(c, x + 20 * s, y - 92 * s, 20 * s, 17 * s); fill(c, p.c1 || "#d9ae76"); outline(c);
    if (p.saddle) {
      rr(c, x - 22 * s, y - 104 * s, 46 * s, 26 * s, 7 * s); fill(c, p.saddle); outline(c);
      c.fillStyle = "#fff3e0"; c.fillRect(x - 22 * s, y - 88 * s, 46 * s, 5 * s);
    }
    c.strokeStyle = p.c1 || "#d9ae76"; c.lineWidth = 15 * s;
    c.beginPath(); c.moveTo(x + d * 48 * s, y - 76 * s);
    c.quadraticCurveTo(x + d * 72 * s, y - 96 * s, x + d * 70 * s, y - 122 * s); c.stroke();
    ell(c, x + d * 76 * s, y - 126 * s, 17 * s, 11 * s); fill(c, p.c1 || "#d9ae76"); outline(c);
    circ(c, x + d * 72 * s, y - 130 * s, 2.8 * s); fill(c, "#2b2135");
    tri(c, x + d * 62 * s, y - 134 * s, x + d * 70 * s, y - 134 * s, x + d * 64 * s, y - 146 * s);
    fill(c, p.c1 || "#d9ae76"); outline(c);
    c.strokeStyle = "#b8863e"; c.lineWidth = 5 * s;
    c.beginPath(); c.moveTo(x - d * 54 * s, y - 72 * s);
    c.quadraticCurveTo(x - d * 68 * s, y - 50 * s, x - d * 62 * s, y - 30 * s); c.stroke();
  },
  bridge(c, p) {
    const { x, y, s } = p;
    c.beginPath();
    c.moveTo(x - 130 * s, y); c.quadraticCurveTo(x, y - 74 * s, x + 130 * s, y);
    c.lineTo(x + 130 * s, y + 16 * s); c.quadraticCurveTo(x, y - 52 * s, x - 130 * s, y + 16 * s);
    c.closePath(); fill(c, p.c1 || "#b85c4a"); outline(c);
    c.strokeStyle = p.c2 || "#8a5f3a"; c.lineWidth = 5 * s;
    c.beginPath(); c.moveTo(x - 130 * s, y - 26 * s);
    c.quadraticCurveTo(x, y - 98 * s, x + 130 * s, y - 26 * s); c.stroke();
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, bx = x - 130 * s + 260 * s * t;
      const by = y - 2 * 74 * s * t * (1 - t) * 2 * 0.5 - 0 * s;
      const topY = y - 26 * s - 144 * s * t * (1 - t);
      const botY = y - 148 * s * t * (1 - t);
      c.beginPath(); c.moveTo(bx, topY); c.lineTo(bx, botY); c.stroke();
      void by;
    }
  },
};

export function paintScene(c, scene, variant) {
  const rand = rng(scene.seed);
  BACKDROPS[scene.backdrop](c, scene, rand);
  const sorted = [...scene.props].sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y));
  for (const prop of sorted) {
    let p = prop;
    if (variant === 1 && prop.alt) {
      if (prop.alt.hide) continue;
      p = { ...prop, ...prop.alt };
    }
    if (variant === 0 && prop.onlyAlt) continue;
    const fn = PROPS[p.kind];
    if (fn) fn(c, p);
  }
  // postcard frame + stamp corner
  c.strokeStyle = "rgba(255,248,232,0.9)"; c.lineWidth = 10;
  c.strokeRect(5, 5, W - 10, H - 10);
  c.strokeStyle = "rgba(43,33,53,0.35)"; c.lineWidth = 2;
  c.strokeRect(12, 12, W - 24, H - 24);
}

export function diffsOf(scene) {
  return scene.props
    .filter((p) => p.diff)
    .map((p) => ({
      x: p.diff.x ?? p.x,
      y: p.diff.y ?? p.y - 40 * (p.s || 1),
      r: p.diff.r ?? 46 * (p.s || 1),
      kind: p.diff.kind,
      label: p.diff.label,
    }));
}
