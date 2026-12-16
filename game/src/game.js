// game.js — Postcards from the Twin Moons: Second Mailing.
// Gallery of twelve procedural postcards; each opens a two-panel
// spot-the-difference hunt with hints, a magnifier, keyboard play,
// scoring, stars, WebAudio feedback and localStorage progress.

import { SCENES, TOTAL_DIFFS } from "./scenes.js";
import { paintScene, diffsOf, W, H } from "./paint.js";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "twin-moons-second-mailing-v1";

const state = {
  view: "gallery",
  sceneIndex: 0,
  diffs: [],
  found: new Set(),
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  startedAt: 0,
  elapsed: 0,
  timerId: null,
  finished: false,
  hintPulse: null,       // {diff, until}
  marks: [],             // transient wrong-tap marks {x,y,until,panel}
  cursor: { x: W / 2, y: H / 2, panel: 0, visible: false },
  magnifier: false,
  sound: true,
  progress: loadProgress(),
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode etc. */ }
  return {};
}
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state.progress)); } catch { /* ignore */ }
}

// ---------- sound (WebAudio, no assets) ----------
let audioCtx = null;
function beep(freq, dur = 0.12, type = "sine", gain = 0.08, when = 0) {
  if (!state.sound) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio unavailable */ }
}
const sfx = {
  found: () => { beep(880, 0.12); beep(1318, 0.16, "sine", 0.07, 0.09); },
  wrong: () => beep(196, 0.2, "triangle", 0.09),
  hint: () => { beep(659, 0.1); beep(988, 0.14, "sine", 0.06, 0.08); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, "sine", 0.08, i * 0.13)),
  click: () => beep(440, 0.05, "sine", 0.04),
};

// ---------- gallery ----------
function starRow(n) {
  let html = "";
  for (let i = 0; i < 3; i++) html += i < n ? "★" : '<span class="dim">★</span>';
  return html;
}
function totalStars() {
  return SCENES.reduce((sum, s) => sum + (state.progress[s.id]?.stars || 0), 0);
}
function solvedCount() {
  return SCENES.filter((s) => state.progress[s.id]?.stars > 0).length;
}

function renderGallery() {
  $("gallery-view").hidden = false;
  $("play-view").hidden = true;
  $("total-stars").textContent = `★ ${totalStars()} / ${SCENES.length * 3}`;
  $("gallery-meta").textContent =
    `${solvedCount()} of ${SCENES.length} postcards solved · ${TOTAL_DIFFS} misprints in total · progress saves automatically`;
  const grid = $("gallery-grid");
  grid.innerHTML = "";
  SCENES.forEach((scene, i) => {
    const prog = state.progress[scene.id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "postcard";
    btn.setAttribute("role", "listitem");
    btn.setAttribute("aria-label", `Play postcard ${i + 1}: ${scene.title}`);
    const thumb = document.createElement("canvas");
    thumb.width = 400; thumb.height = 300;
    const tctx = thumb.getContext("2d");
    tctx.scale(0.5, 0.5);
    paintScene(tctx, scene, 0);
    btn.appendChild(thumb);
    const head = document.createElement("div");
    head.className = "pc-head";
    head.innerHTML = `<h3></h3><span class="pc-num">No. ${i + 1} / ${SCENES.length}</span>`;
    head.querySelector("h3").textContent = scene.title;
    btn.appendChild(head);
    const sub = document.createElement("p");
    sub.textContent = scene.subtitle;
    btn.appendChild(sub);
    const foot = document.createElement("div");
    foot.className = "pc-foot";
    foot.innerHTML =
      `<span class="stars">${starRow(prog?.stars || 0)}</span>` +
      `<span class="pc-best">${prog ? `best ${prog.bestScore} pts · ${fmtTime(prog.bestTime)}` : "10 differences"}</span>`;
    btn.appendChild(foot);
    btn.addEventListener("click", () => { sfx.click(); startScene(i); });
    grid.appendChild(btn);
  });
  state.view = "gallery";
  stopTimer();
}

// ---------- play ----------
const canvasA = $("canvas-a");
const canvasB = $("canvas-b");
const ctxA = canvasA.getContext("2d");
const ctxB = canvasB.getContext("2d");

function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
function score() {
  return Math.max(0, 1000 + state.found.size * 100
    - Math.floor(state.elapsed) * 2
    - state.mistakes * 25
    - state.hintsUsed * 75);
}
function starsFor() {
  if (state.elapsed <= 150 && state.mistakes <= 2 && state.hintsUsed === 0) return 3;
  if (state.elapsed <= 300 && state.mistakes <= 6) return 2;
  return 1;
}

function startScene(index, preset = {}) {
  state.sceneIndex = index;
  const scene = SCENES[index];
  state.diffs = diffsOf(scene);
  state.found = new Set(preset.found || []);
  state.mistakes = preset.mistakes || 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.elapsed = preset.elapsed || 0;
  state.startedAt = performance.now() - state.elapsed * 1000;
  state.finished = false;
  state.hintPulse = null;
  state.marks = [];
  state.cursor = { x: W / 2, y: H / 2, panel: 0, visible: false };
  state.view = "play";

  $("gallery-view").hidden = true;
  $("play-view").hidden = false;
  $("win-overlay").hidden = true;
  $("scene-title").textContent = `${index + 1}. ${scene.title}`;
  $("scene-subtitle").textContent = scene.subtitle;
  setStatus(preset.found?.length
    ? "Keep going — tap the remaining differences."
    : "Ten misprints are hiding. Tap one on either postcard!");
  buildDots();
  updateHud();
  drawPanels();
  stopTimer();
  state.timerId = setInterval(tick, 250);
  if (preset.hint) useHint(true);
  if (preset.win) finishScene(true);
}

function buildDots() {
  const wrap = $("found-dots");
  wrap.innerHTML = "";
  state.diffs.forEach((_, i) => {
    const dot = document.createElement("span");
    if (state.found.has(i)) dot.className = "found";
    wrap.appendChild(dot);
  });
}
function updateHud() {
  $("hud-found").textContent = `◎ ${state.found.size} / ${state.diffs.length}`;
  $("hud-time").textContent = `⏱ ${fmtTime(state.elapsed)}`;
  $("hud-score").textContent = `✦ ${score()}`;
  $("hud-mistakes").textContent = `✕ ${state.mistakes}`;
  $("hint-count").textContent = `(${state.hintsLeft} left)`;
  $("hint-btn").disabled = state.hintsLeft <= 0 || state.finished;
  $("progress-fill").style.width = `${(state.found.size / state.diffs.length) * 100}%`;
  [...$("found-dots").children].forEach((dot, i) =>
    dot.classList.toggle("found", state.found.has(i)));
}
function setStatus(msg) { $("status-line").textContent = msg; }

function tick() {
  if (state.finished) return;
  state.elapsed = (performance.now() - state.startedAt) / 1000;
  updateHud();
}
// Smooth animation loop, only while a hint pulse or wrong-tap mark is alive.
let animating = false;
function animate() {
  const now = performance.now();
  const hintAlive = state.hintPulse && now < state.hintPulse.until;
  if (state.hintPulse && !hintAlive) state.hintPulse = null;
  if (hintAlive || state.marks.length) {
    drawPanels();
    requestAnimationFrame(animate);
  } else {
    animating = false;
    drawPanels();
  }
}
function kickAnimation() {
  if (!animating) { animating = true; requestAnimationFrame(animate); }
}
function stopTimer() {
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
}

// ---------- drawing ----------
function drawPanels() {
  const scene = SCENES[state.sceneIndex];
  for (const [ctx, variant, panel] of [[ctxA, 0, 0], [ctxB, 1, 1]]) {
    paintScene(ctx, scene, variant);
    // found rings
    for (const i of state.found) {
      const d = state.diffs[i];
      ctx.save();
      ctx.strokeStyle = "#e0a83e"; ctx.lineWidth = 5;
      ctx.shadowColor = "rgba(43,33,53,0.55)"; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,248,232,0.95)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82 - 5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // hint pulse
    if (state.hintPulse && performance.now() < state.hintPulse.until) {
      const d = state.hintPulse.diff;
      const phase = (performance.now() % 700) / 700;
      ctx.save();
      ctx.strokeStyle = `rgba(87,168,216,${1 - phase * 0.75})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * (0.7 + phase * 0.75), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // wrong-tap marks
    const now = performance.now();
    state.marks = state.marks.filter((m) => m.until > now);
    for (const m of state.marks) {
      if (m.panel !== panel) continue;
      ctx.save();
      ctx.strokeStyle = "#e8574d"; ctx.lineWidth = 6; ctx.lineCap = "round";
      const r = 17;
      ctx.beginPath();
      ctx.moveTo(m.x - r, m.y - r); ctx.lineTo(m.x + r, m.y + r);
      ctx.moveTo(m.x + r, m.y - r); ctx.lineTo(m.x - r, m.y + r);
      ctx.stroke();
      ctx.restore();
    }
    // keyboard cursor
    if (state.cursor.visible && state.cursor.panel === panel) {
      const { x, y } = state.cursor;
      ctx.save();
      ctx.strokeStyle = "#2b2135"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fff8e8"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e8574d";
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

// ---------- interaction ----------
function panelPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function guess(x, y, panel) {
  if (state.finished) return;
  let best = -1, bestDist = Infinity;
  state.diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r * 1.15 && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    state.found.add(best);
    if (state.hintPulse?.index === best) state.hintPulse = null;
    sfx.found();
    const left = state.diffs.length - state.found.size;
    setStatus(left === 0
      ? "That's all ten!"
      : `Found it — ${state.diffs[best].label.toLowerCase()}. ${left} to go.`);
    updateHud();
    drawPanels();
    if (left === 0) finishScene();
  } else {
    state.mistakes += 1;
    state.marks.push({ x, y, panel, until: performance.now() + 650 });
    sfx.wrong();
    const holder = (panel === 0 ? canvasA : canvasB).parentElement;
    holder.classList.remove("shake");
    void holder.offsetWidth;
    holder.classList.add("shake");
    kickAnimation();
    setStatus("No misprint there — the mail office is innocent this time. (−25 pts)");
    updateHud();
    drawPanels();
  }
}

for (const [canvas, panel] of [[canvasA, 0], [canvasB, 1]]) {
  canvas.addEventListener("pointerdown", (event) => {
    const p = panelPoint(event, canvas);
    state.cursor = { ...p, panel, visible: false };
    guess(p.x, p.y, panel);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (state.magnifier) moveMagnifier(event, canvas);
  });
  canvas.addEventListener("pointerleave", () => { $("magnifier").hidden = true; });
}

// magnifier lens: 2.3x zoom of the hovered panel
const mag = $("magnifier");
const magCtx = mag.getContext("2d");
function moveMagnifier(event, canvas) {
  const p = panelPoint(event, canvas);
  const panelsRect = $("panels").getBoundingClientRect();
  mag.hidden = false;
  mag.style.left = `${event.clientX - panelsRect.left - 95}px`;
  mag.style.top = `${event.clientY - panelsRect.top - 95}px`;
  const zoom = 2.3, view = mag.width / zoom;
  magCtx.clearRect(0, 0, mag.width, mag.height);
  magCtx.drawImage(canvas,
    Math.max(0, Math.min(W - view, p.x - view / 2)),
    Math.max(0, Math.min(H - view, p.y - view / 2)),
    view, view, 0, 0, mag.width, mag.height);
  magCtx.strokeStyle = "rgba(224,168,62,0.9)"; magCtx.lineWidth = 2;
  magCtx.beginPath();
  magCtx.moveTo(mag.width / 2 - 14, mag.height / 2);
  magCtx.lineTo(mag.width / 2 + 14, mag.height / 2);
  magCtx.moveTo(mag.width / 2, mag.height / 2 - 14);
  magCtx.lineTo(mag.width / 2, mag.height / 2 + 14);
  magCtx.stroke();
}

function useHint(free = false) {
  if (state.finished || state.hintsLeft <= 0) return;
  const remaining = state.diffs
    .map((d, i) => ({ d, i }))
    .filter(({ i }) => !state.found.has(i));
  if (!remaining.length) return;
  const pick = remaining[Math.floor(Math.random() * remaining.length)];
  if (!free) {
    state.hintsLeft -= 1;
    state.hintsUsed += 1;
    sfx.hint();
    setStatus("The blue rings are circling something suspicious… (−75 pts)");
  }
  state.hintPulse = { diff: pick.d, index: pick.i, until: performance.now() + (free ? 600000 : 4200) };
  updateHud();
  drawPanels();
  kickAnimation();
}

function finishScene(preset = false) {
  state.finished = true;
  state.found = new Set(state.diffs.map((_, i) => i));
  stopTimer();
  const scene = SCENES[state.sceneIndex];
  const stars = preset ? 3 : starsFor();
  const finalScore = preset ? 1650 : score();
  const prev = state.progress[scene.id];
  state.progress[scene.id] = {
    stars: Math.max(prev?.stars || 0, stars),
    bestScore: Math.max(prev?.bestScore || 0, finalScore),
    bestTime: prev ? Math.min(prev.bestTime, Math.round(state.elapsed)) : Math.round(state.elapsed),
  };
  saveProgress();
  updateHud();
  drawPanels();
  if (!preset) sfx.win();
  setStatus("That's all ten — postcard solved!");
  $("win-title").textContent = `${scene.title} — solved! 🎉`;
  $("win-stars").innerHTML = starRow(stars);
  $("win-summary").textContent =
    `All 10 misprints found in ${fmtTime(state.elapsed)} with ` +
    `${state.mistakes} mistake${state.mistakes === 1 ? "" : "s"} and ` +
    `${state.hintsUsed} hint${state.hintsUsed === 1 ? "" : "s"} — ${finalScore} points. ` +
    (stars === 3 ? "A flawless inspection; the mail office is furious."
      : stars === 2 ? "Sharp eyes! A cleaner run earns the third star."
      : "Solved! Replay it faster and cleaner for more stars.");
  const list = $("win-list");
  list.innerHTML = "";
  for (const d of state.diffs) {
    const li = document.createElement("li");
    li.textContent = d.label;
    list.appendChild(li);
  }
  $("win-next-btn").textContent =
    state.sceneIndex < SCENES.length - 1 ? "Next postcard →" : "Back to gallery ✓";
  $("win-overlay").hidden = false;
  $("total-stars").textContent = `★ ${totalStars()} / ${SCENES.length * 3}`;
}

// ---------- controls ----------
$("hint-btn").addEventListener("click", () => useHint());
$("mag-btn").addEventListener("click", () => {
  state.magnifier = !state.magnifier;
  $("mag-btn").setAttribute("aria-pressed", String(state.magnifier));
  if (!state.magnifier) mag.hidden = true;
  setStatus(state.magnifier
    ? "Magnifier on — hover either postcard to zoom in."
    : "Magnifier off.");
});
$("restart-btn").addEventListener("click", () => startScene(state.sceneIndex));
$("back-btn").addEventListener("click", renderGallery);
$("win-gallery-btn").addEventListener("click", () => { $("win-overlay").hidden = true; renderGallery(); });
$("win-replay-btn").addEventListener("click", () => startScene(state.sceneIndex));
$("win-next-btn").addEventListener("click", () => {
  if (state.sceneIndex < SCENES.length - 1) startScene(state.sceneIndex + 1);
  else { $("win-overlay").hidden = true; renderGallery(); }
});
$("how-btn").addEventListener("click", () => { $("how-overlay").hidden = false; });
$("how-close-btn").addEventListener("click", () => { $("how-overlay").hidden = true; });
$("sound-btn").addEventListener("click", () => {
  state.sound = !state.sound;
  $("sound-btn").textContent = state.sound ? "Sound on" : "Sound off";
  $("sound-btn").setAttribute("aria-pressed", String(state.sound));
  if (state.sound) sfx.click();
});

document.addEventListener("keydown", (event) => {
  if (!$("how-overlay").hidden && event.key === "Escape") { $("how-overlay").hidden = true; return; }
  if (state.view !== "play") return;
  const step = event.shiftKey ? 42 : 18;
  const cur = state.cursor;
  switch (event.key) {
    case "ArrowLeft": cur.x = Math.max(0, cur.x - step); break;
    case "ArrowRight": cur.x = Math.min(W, cur.x + step); break;
    case "ArrowUp": cur.y = Math.max(0, cur.y - step); break;
    case "ArrowDown": cur.y = Math.min(H, cur.y + step); break;
    case "Tab":
      cur.panel = cur.panel === 0 ? 1 : 0;
      (cur.panel === 0 ? canvasA : canvasB).focus();
      event.preventDefault();
      break;
    case "Enter": case " ":
      if (cur.visible) { guess(cur.x, cur.y, cur.panel); event.preventDefault(); }
      return;
    case "h": case "H": useHint(); return;
    case "m": case "M": $("mag-btn").click(); return;
    case "Escape":
      if (!$("win-overlay").hidden) { $("win-overlay").hidden = true; renderGallery(); }
      else renderGallery();
      return;
    default: return;
  }
  cur.visible = true;
  event.preventDefault();
  drawPanels();
});

// ---------- boot (URL params double as screenshot/demo hooks) ----------
const params = new URLSearchParams(location.search);
const startAt = Math.min(SCENES.length - 1, Math.max(0, parseInt(params.get("scene") || "0", 10) || 0));
if (params.get("view") === "play" || params.get("view") === "win") {
  const foundCount = Math.min(10, Math.max(0, parseInt(params.get("found") || "0", 10) || 0));
  startScene(startAt, {
    found: Array.from({ length: foundCount }, (_, i) => i),
    elapsed: parseInt(params.get("elapsed") || "74", 10) || 74,
    hint: params.get("hint") === "1",
    win: params.get("view") === "win",
  });
  if (params.get("mag") === "1") {
    state.magnifier = true;
    $("mag-btn").setAttribute("aria-pressed", "true");
    const rect = canvasB.getBoundingClientRect();
    const panelsRect = $("panels").getBoundingClientRect();
    const cx = rect.left + rect.width * 0.42, cy = rect.top + rect.height * 0.55;
    mag.hidden = false;
    mag.style.left = `${cx - panelsRect.left - 95}px`;
    mag.style.top = `${cy - panelsRect.top - 95}px`;
    const view = mag.width / 2.3;
    magCtx.drawImage(canvasB, W * 0.42 - view / 2, H * 0.55 - view / 2,
      view, view, 0, 0, mag.width, mag.height);
  }
} else {
  renderGallery();
}
