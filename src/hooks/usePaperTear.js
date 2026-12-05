import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { useMediaQuery } from "react-responsive";

const DEFAULT_VIDEO_SRC = "/images/pex2.mp4";

/* ------------------------------------------------------------------ */
/* Tunables                                                            */
/* ------------------------------------------------------------------ */
const POINTER_SMOOTHING = 20; // higher = snappier cursor follow, lower = silkier
const TRAIL_FADE = 0.045; // per-frame (60fps) erase while moving -> comet-like trail
const TRAIL_FADE_IDLE = 0.075; // per-frame erase once the cursor stops
const MAX_SCRAPS = 70;

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;

const pseudoNoise = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/* ------------------------------------------------------------------ */
/* Shared video decoder                                                */
/* ------------------------------------------------------------------ */
const videoCache = new Map();

const acquireVideo = (src) => {
  let entry = videoCache.get(src);
  if (!entry) {
    const vid = document.createElement("video");
    vid.src = src;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.preload = "auto";
    vid.crossOrigin = "anonymous";
    vid.load();
    entry = { vid, users: 0 };
    videoCache.set(src, entry);
  }
  entry.users += 1;
  return entry.vid;
};

const releaseVideo = (src) => {
  const entry = videoCache.get(src);
  if (!entry) return;
  entry.users = Math.max(0, entry.users - 1);
  if (entry.users === 0) entry.vid.pause();
};

/* ------------------------------------------------------------------ */
/* Audio engine                                                        */
/*                                                                     */
/* Old approach: many short, overlapping noise bursts rate-limited to  */
/* 42ms -> sounded like a ratchet/machine gun and needed a lot of      */
/* retriggering.                                                       */
/*                                                                     */
/* New approach: ONE looping, seamless paper-noise source that runs    */
/* silently; cursor speed only modulates its gain, filter frequency    */
/* and playback rate (smoothly, via setTargetAtTime). Tiny "fibre      */
/* snap" ticks are layered on top for crispness.                       */
/*                                                                     */
/* The AudioContext is only created inside a real user gesture, which  */
/* is the only way browsers (esp. Safari/iOS) allow sound. pointermove */
/* is NOT a gesture, so the first click/tap/key must happen once.      */
/* ------------------------------------------------------------------ */
const audio = {
  ctx: null,
  master: null,
  noiseBuffer: null,
  tearSource: null,
  tearFilter: null,
  tearGain: null,
  bodyGain: null,
  level: 0,
  owner: null, // which hook instance currently drives the shared tear sound
  lastSnap: 0,
  visibilityBound: false,
};

let unlockListenersAttached = false;

// DEBUG: lets you inspect the audio state from the browser console
// (e.g. __paperAudio.ctx.state). Remove once sound works in production.
if (typeof window !== "undefined") window.__paperAudio = audio;

const buildNoiseBuffer = (ctx) => {
  const size = Math.floor(ctx.sampleRate * 2);
  const fade = Math.floor(ctx.sampleRate * 0.05);
  const raw = new Float32Array(size);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let snap = 0;
  for (let i = 0; i < size; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    if (Math.random() < 0.0012) snap = (Math.random() * 2 - 1) * 1.6;
    snap *= 0.86; // short decaying crackle instead of a 1-sample click
    raw[i] = clamp((b0 + b1 + b2 + white * 0.25 + snap) * 0.45, -1, 1);
  }

  // Cross-fade the tail into the head so the loop has no audible seam
  const len = size - fade;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    out[i] =
      i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i];
  }
  return buffer;
};

const initAudio = () => {
  if (audio.ctx) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  // iOS 17+: let Web Audio play even when the phone's silent switch is on
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch {
    // not supported
  }

  const ctx = new AudioContextClass();

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 24;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.12;

  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(compressor);
  compressor.connect(ctx.destination);

  const noiseBuffer = buildNoiseBuffer(ctx);

  const tearSource = ctx.createBufferSource();
  tearSource.buffer = noiseBuffer;
  tearSource.loop = true;

  // Bright "rip" layer
  const tearFilter = ctx.createBiquadFilter();
  tearFilter.type = "bandpass";
  tearFilter.frequency.value = 2000;
  tearFilter.Q.value = 0.9;

  const shelf = ctx.createBiquadFilter();
  shelf.type = "highshelf";
  shelf.frequency.value = 3500;
  shelf.gain.value = 5;

  const tearGain = ctx.createGain();
  tearGain.gain.value = 0;

  tearSource.connect(tearFilter);
  tearFilter.connect(shelf);
  shelf.connect(tearGain);
  tearGain.connect(master);

  // Soft low "body" layer, gives the tear some weight
  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = "lowpass";
  bodyFilter.frequency.value = 650;
  const bodyGain = ctx.createGain();
  bodyGain.gain.value = 0;

  tearSource.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(master);

  tearSource.start();

  Object.assign(audio, {
    ctx,
    master,
    noiseBuffer,
    tearSource,
    tearFilter,
    tearGain,
    bodyGain,
  });

  if (!audio.visibilityBound) {
    audio.visibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!audio.ctx) return;
      if (document.hidden) audio.ctx.suspend().catch(() => {});
      else audio.ctx.resume().catch(() => {});
    });
  }
};

const isAudioRunning = () => !!audio.ctx && audio.ctx.state === "running";

export const unlockGlobalAudio = () => {
  initAudio();
  if (!audio.ctx) return;

  if (audio.ctx.state === "suspended") {
    audio.ctx.resume().catch(() => {});
  }

  // 1-sample silent buffer forces Safari/iOS to unlock output immediately
  try {
    const silent = audio.ctx.createBuffer(1, 1, 22050);
    const src = audio.ctx.createBufferSource();
    src.buffer = silent;
    src.connect(audio.ctx.destination);
    src.start(0);
  } catch {
    // already unlocked
  }
};

const attachGlobalUnlockListeners = () => {
  if (unlockListenersAttached || typeof window === "undefined") return;
  unlockListenersAttached = true;

  // iOS Safari only treats touchend / click as valid activation,
  // touchstart / pointermove are NOT enough.
  const events = ["pointerdown", "pointerup", "touchend", "click", "keydown"];

  const onGesture = () => {
    unlockGlobalAudio();
    if (isAudioRunning()) {
      events.forEach((e) => window.removeEventListener(e, onGesture));
      unlockListenersAttached = false;
    }
  };

  events.forEach((e) =>
    window.addEventListener(e, onGesture, { passive: true })
  );
};

/** level 0..1, driven every frame from the cursor speed */
const setTearLevel = (level, owner) => {
  if (!isAudioRunning()) return;

  // The audio engine is global but the hook is used in several sections.
  // Only the instance that is actually tearing may drive it; an idle
  // instance must not push the level back to 0 every frame.
  if (level > 0) audio.owner = owner;
  else if (audio.owner !== owner) return;

  if (Math.abs(level - audio.level) < 0.015 && level !== 0) return;

  const t = audio.ctx.currentTime;
  const attack = level > audio.level ? 0.03 : 0.07;

  audio.tearGain.gain.setTargetAtTime(level * 0.22, t, attack);
  audio.bodyGain.gain.setTargetAtTime(level * 0.13, t, attack * 1.4);
  audio.tearFilter.frequency.setTargetAtTime(1500 + level * 2700, t, 0.05);
  audio.tearSource.playbackRate.setTargetAtTime(0.85 + level * 0.45, t, 0.06);
  audio.level = level;
};

/** tiny crisp fibre "tick" layered on top of the continuous tear */
const playFiberSnap = (intensity = 0.5) => {
  if (!isAudioRunning()) return;
  const now = audio.ctx.currentTime;
  if (now - audio.lastSnap < 0.045) return;
  audio.lastSnap = now;

  const dur = 0.02 + Math.random() * 0.02;

  const src = audio.ctx.createBufferSource();
  src.buffer = audio.noiseBuffer;

  const hp = audio.ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2600 + Math.random() * 2200;

  const g = audio.ctx.createGain();
  const peak = 0.05 + intensity * 0.09;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(hp);
  hp.connect(g);
  g.connect(audio.master);
  src.start(now, Math.random() * (audio.noiseBuffer.duration - 0.2), dur + 0.01);
};

const playResealRustle = () => {
  if (!isAudioRunning()) return;
  const now = audio.ctx.currentTime;
  const duration = 0.5;

  const source = audio.ctx.createBufferSource();
  source.buffer = audio.noiseBuffer;

  const filter = audio.ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(900, now + duration);
  filter.Q.value = 1.3;

  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.085, now + duration * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(now, Math.random() * 0.8, duration);
};

/* ------------------------------------------------------------------ */
/* Paper grain pattern (rim texture)                                   */
/* ------------------------------------------------------------------ */
const createPaperGrainPattern = (targetCtx) => {
  const tile = document.createElement("canvas");
  const size = 256;
  tile.width = size;
  tile.height = size;
  const tCtx = tile.getContext("2d");

  tCtx.fillStyle = "#f7f5f0";
  tCtx.fillRect(0, 0, size, size);

  // soft tonal clouds so the paper isn't flat
  for (let i = 0; i < 26; i++) {
    const x = pseudoNoise(i * 9.1) * size;
    const y = pseudoNoise(i * 6.3) * size;
    const r = 22 + pseudoNoise(i * 4.7) * 46;
    const g = tCtx.createRadialGradient(x, y, 0, x, y, r);
    const warm = pseudoNoise(i * 2.2) > 0.5;
    g.addColorStop(
      0,
      warm ? "rgba(214, 200, 172, 0.16)" : "rgba(255, 255, 255, 0.22)"
    );
    g.addColorStop(1, "rgba(255,255,255,0)");
    tCtx.fillStyle = g;
    tCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // grain specks
  for (let i = 0; i < 1500; i++) {
    const x = pseudoNoise(i * 1.13) * size;
    const y = pseudoNoise(i * 2.71) * size;
    const r = 0.3 + pseudoNoise(i * 3.91) * 1.3;
    const variant = pseudoNoise(i * 5.17);

    if (variant > 0.55) tCtx.fillStyle = "rgba(255, 255, 255, 0.65)";
    else if (variant > 0.12) tCtx.fillStyle = "rgba(188, 180, 168, 0.34)";
    else tCtx.fillStyle = "rgba(95, 90, 82, 0.2)";

    tCtx.beginPath();
    tCtx.arc(x, y, r, 0, Math.PI * 2);
    tCtx.fill();
  }

  // embedded fibres
  tCtx.lineWidth = 0.7;
  for (let i = 0; i < 300; i++) {
    const x1 = pseudoNoise(i * 7.3) * size;
    const y1 = pseudoNoise(i * 11.1) * size;
    const angle = pseudoNoise(i * 13.7) * Math.PI * 2;
    const len = 4 + pseudoNoise(i * 17.9) * 14;

    tCtx.strokeStyle =
      i % 2 === 0 ? "rgba(255, 255, 255, 0.72)" : "rgba(172, 164, 150, 0.32)";
    tCtx.beginPath();
    tCtx.moveTo(x1, y1);
    tCtx.quadraticCurveTo(
      x1 + Math.cos(angle + 0.9) * len * 0.5,
      y1 + Math.sin(angle + 0.9) * len * 0.5,
      x1 + Math.cos(angle) * len,
      y1 + Math.sin(angle) * len
    );
    tCtx.stroke();
  }

  return targetCtx.createPattern(tile, "repeat");
};

/* ------------------------------------------------------------------ */
/* Torn-edge drawing                                                   */
/* ------------------------------------------------------------------ */

/**
 * Border texture pass. Everything is batched into a handful of strokes
 * (one beginPath per pass) instead of one stroke per fibre, which is both
 * faster and lets us afford more detail.
 */
const drawEdgeTexture = (ctx, pts, angle, seed, speedFactor, style) => {
  ctx.save();
  ctx.lineCap = "round";

  // 1) long curved fibres
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = style.fiber;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const v = pts[i];
    const n = pseudoNoise(i * 3.1 + seed);
    if (n <= 0.3) continue;
    const fa = v.a + angle + (n - 0.5) * 0.95;
    const len = 3.5 + n * (9 + speedFactor * 6);
    const bend = (pseudoNoise(i * 8.3 + seed) - 0.5) * 6;
    const ex = v.x + Math.cos(fa) * len;
    const ey = v.y + Math.sin(fa) * len;
    ctx.moveTo(v.x, v.y);
    ctx.quadraticCurveTo(
      v.x + Math.cos(fa) * len * 0.5 - Math.sin(fa) * bend,
      v.y + Math.sin(fa) * len * 0.5 + Math.cos(fa) * bend,
      ex,
      ey
    );
  }
  ctx.stroke();

  // 2) hair-thin wisps that reach further out, semi transparent
  ctx.lineWidth = 0.5;
  ctx.strokeStyle = style.hair;
  ctx.beginPath();
  for (let i = 1; i < pts.length; i += 3) {
    const v = pts[i];
    const n = pseudoNoise(i * 5.9 + seed * 1.7);
    if (n <= 0.55) continue;
    const fa = v.a + angle + (n - 0.5) * 1.4;
    const len = 10 + n * (12 + speedFactor * 8);
    const bend = (pseudoNoise(i * 2.3 + seed) - 0.5) * 12;
    ctx.moveTo(v.x, v.y);
    ctx.quadraticCurveTo(
      v.x + Math.cos(fa) * len * 0.55 - Math.sin(fa) * bend,
      v.y + Math.sin(fa) * len * 0.55 + Math.cos(fa) * bend,
      v.x + Math.cos(fa) * len,
      v.y + Math.sin(fa) * len
    );
  }
  ctx.stroke();

  // 3) darker "fibre shadow" strands (only visible on layers with real colour)
  if (style.tan) {
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = style.tan;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 5) {
      const v = pts[i];
      const n = pseudoNoise(i * 4.4 + seed * 0.7);
      if (n <= 0.4) continue;
      const fa = v.a + angle + (n - 0.5) * 0.6;
      const len = 2.5 + n * 7;
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(v.x + Math.cos(fa) * len, v.y + Math.sin(fa) * len);
    }
    ctx.stroke();
  }

  // 4) paper crumbs: round flecks + tiny triangular chips
  for (let i = 0; i < pts.length; i += 4) {
    const v = pts[i];
    const n = pseudoNoise(i * 6.7 + seed);
    if (n <= 0.42) continue;
    const out = v.a + angle;
    const dist = 3 + n * 12;
    const gx = v.x + Math.cos(out) * dist;
    const gy = v.y + Math.sin(out) * dist;
    ctx.beginPath();
    if (n > 0.78) {
      const s = 1.6 + (n - 0.78) * 9;
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + s * 1.8, gy + s * 0.7);
      ctx.lineTo(gx + s * 0.6, gy + s * 1.9);
      ctx.closePath();
    } else {
      ctx.arc(gx, gy, 0.7 + (n - 0.42) * 2.2, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  ctx.restore();
};

/**
 * Organic blob. Vertices are connected through midpoints with quadratic
 * curves, so the outline is smooth, not faceted. The "tooth" detail now
 * comes from the fibre/crumb pass instead of lumpy geometry.
 */
const drawTornBlob = (
  targetCtx,
  cx,
  cy,
  rx,
  ry,
  angle,
  seedOffset,
  extraRim = 0,
  textureStyle = null,
  speedFactor = 0
) => {
  const segments = 96;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const pts = new Array(segments);

  const p1 = pseudoNoise(seedOffset * 1.31) * Math.PI * 2;
  const p2 = pseudoNoise(seedOffset * 2.87) * Math.PI * 2;
  const p3 = pseudoNoise(seedOffset * 4.19) * Math.PI * 2;

  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;

    const asymmetricFlap =
      Math.sin(a + p1) * (0.22 + speedFactor * 0.14) +
      Math.cos(a * 2 + p2) * (0.18 + speedFactor * 0.12) +
      Math.sin(a * 3 + p3) * 0.14;

    const c = Math.cos(a - Math.PI);
    const trailPull = c > 0 ? c * c * (0.15 + speedFactor * 0.35) : 0;

    const microTooth = (pseudoNoise(i * 1.7 + seedOffset) - 0.5) * 0.12;
    const fineFiber = (pseudoNoise(i * 4.3 + seedOffset * 2) - 0.5) * 0.07;

    const radiusScale = Math.max(
      0.42,
      1 + asymmetricFlap + trailPull + microTooth + fineFiber
    );

    const unevenRim =
      extraRim > 0
        ? extraRim * (0.45 + 0.85 * (0.5 + 0.5 * Math.sin(a + p2)))
        : 0;

    const px = Math.cos(a) * (rx * radiusScale + unevenRim);
    const py = Math.sin(a) * (ry * radiusScale + unevenRim);

    pts[i] = {
      x: cx + px * cosA - py * sinA,
      y: cy + px * sinA + py * cosA,
      a,
    };
  }

  targetCtx.beginPath();
  const last = pts[segments - 1];
  const first = pts[0];
  targetCtx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  for (let i = 0; i < segments; i++) {
    const p = pts[i];
    const n = pts[(i + 1) % segments];
    targetCtx.quadraticCurveTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
  }
  targetCtx.closePath();
  targetCtx.fill();

  if (textureStyle) {
    drawEdgeTexture(targetCtx, pts, angle, seedOffset, speedFactor, textureStyle);
  }
};

// Layer styles. The outer layer is later recoloured with the paper pattern
// (source-in), so only its ALPHA matters. The deckle layer keeps real colour.
const OUTER_TEXTURE = {
  fiber: "rgba(255,255,255,1)",
  hair: "rgba(255,255,255,0.55)",
  tan: null,
};
const DECKLE_TEXTURE = {
  fiber: "rgba(250,247,240,0.85)",
  hair: "rgba(244,239,228,0.5)",
  tan: "rgba(170,152,122,0.45)",
};

/* ------------------------------------------------------------------ */
/* Falling paper scraps                                                */
/* ------------------------------------------------------------------ */
const spawnScrap = (drawing, x, y, dirX, dirY, speedFactor) => {
  if (drawing.scraps.length >= MAX_SCRAPS) drawing.scraps.shift();
  const a = Math.random() * Math.PI * 2;
  const s = 1.4 + Math.random() * 2.4;
  const life = 40 + Math.random() * 50;
  drawing.scraps.push({
    x,
    y,
    vx: Math.cos(a) * (0.6 + Math.random() * 1.4) + dirX * 0.15 * speedFactor,
    vy: Math.sin(a) * (0.6 + Math.random() * 1.4) + dirY * 0.15 * speedFactor - 0.6,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.28,
    life,
    max: life,
    pts: [
      [-s * (0.6 + Math.random() * 0.5), -s * (0.3 + Math.random() * 0.4)],
      [s * (0.6 + Math.random() * 0.6), -s * (0.2 + Math.random() * 0.4)],
      [s * (0.1 + Math.random() * 0.4), s * (0.7 + Math.random() * 0.6)],
    ],
  });
};

const updateAndDrawScraps = (ctx, scraps, frames) => {
  ctx.save();
  ctx.fillStyle = "#f3f0e9";
  ctx.strokeStyle = "rgba(120,110,95,0.35)";
  ctx.lineWidth = 0.5;

  for (let i = scraps.length - 1; i >= 0; i--) {
    const s = scraps[i];
    s.life -= frames;
    if (s.life <= 0) {
      scraps.splice(i, 1);
      continue;
    }
    s.vy += 0.12 * frames;
    s.vx *= Math.pow(0.985, frames);
    s.x += s.vx * frames;
    s.y += s.vy * frames;
    s.rot += s.vr * frames;

    ctx.globalAlpha = Math.min(1, (s.life / s.max) * 2.2);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.beginPath();
    ctx.moveTo(s.pts[0][0], s.pts[0][1]);
    ctx.lineTo(s.pts[1][0], s.pts[1][1]);
    ctx.lineTo(s.pts[2][0], s.pts[2][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
};

/* ------------------------------------------------------------------ */
/* One tear segment                                                    */
/* ------------------------------------------------------------------ */
const stampTear = (drawing, x, y, previousX, previousY, speed, isSmall) => {
  if (drawing.isHealing) {
    drawing.isHealing = false;
    drawing.healProgress = 0;
  }
  drawing.visible = true;

  const { innerCtx, deckleCtx, outerCtx } = drawing;
  const dx = x - previousX;
  const dy = y - previousY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  const perpX = -Math.sin(angle);
  const perpY = Math.cos(angle);

  const speedFactor = Math.min(speed / 45, 1);
  const baseWidth = isSmall ? 52 : 78;
  const expansion = Math.min(speed * 0.6, 95);
  const innerDeckleRim = isSmall ? 5 : 8;
  const outerRimThickness = isSmall ? 11 : 17;

  // slightly denser stamping than before -> continuous, not beaded, edge
  const steps = Math.max(1, Math.ceil(distance / 10));

  innerCtx.save();
  deckleCtx.save();
  outerCtx.save();

  innerCtx.fillStyle = "white";
  deckleCtx.fillStyle = "#ece8de";
  outerCtx.fillStyle = "white";

  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    drawing.strokeIndex += 1;
    const seed = drawing.strokeIndex * 0.43;

    const widthJitter = 0.78 + pseudoNoise(seed * 2.1) * 0.48;
    const heightJitter = 0.72 + pseudoNoise(seed * 3.7) * 0.55;
    const lateralShift =
      (pseudoNoise(seed * 5.3) - 0.5) * (14 + speedFactor * 18);

    const ix = previousX + dx * t + perpX * lateralShift;
    const iy = previousY + dy * t + perpY * lateralShift;

    const rx = (baseWidth + expansion) * widthJitter;
    const ry = (baseWidth * 0.62 + expansion * 0.25) * heightJitter;
    const stampAngle = angle + (pseudoNoise(seed * 1.9) - 0.5) * 0.55;

    drawTornBlob(innerCtx, ix, iy, rx, ry, stampAngle, seed, 0, null, speedFactor);

    drawTornBlob(
      deckleCtx,
      ix + perpX * 2.5,
      iy + perpY * 2.5,
      rx,
      ry,
      stampAngle + 0.12,
      seed + 0.65,
      innerDeckleRim,
      DECKLE_TEXTURE,
      speedFactor
    );

    drawTornBlob(
      outerCtx,
      ix - perpX * 2,
      iy - perpY * 2,
      rx,
      ry,
      stampAngle - 0.08,
      seed + 1.35,
      outerRimThickness,
      OUTER_TEXTURE,
      speedFactor
    );

    // little paper bits flying off the tear
    if (Math.random() < 0.08 + speedFactor * 0.3) {
      const a = Math.random() * Math.PI * 2;
      spawnScrap(
        drawing,
        ix + Math.cos(a) * rx * 0.85,
        iy + Math.sin(a) * ry * 0.85,
        dx,
        dy,
        speedFactor
      );
    }
  }

  innerCtx.restore();
  deckleCtx.restore();
  outerCtx.restore();

  drawing.lastActive = performance.now();
};

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */
export const usePaperTear = (
  containerRef,
  canvasRef,
  videoSrc = DEFAULT_VIDEO_SRC
) => {
  const isSmallMobile = useMediaQuery({ maxWidth: 639 });
  const smallRef = useRef(isSmallMobile);
  smallRef.current = isSmallMobile;
  const ownerRef = useRef({}); // unique token per hook instance

  const drawingRef = useRef(null);
  const hideTimerRef = useRef(null);
  const healTweenRef = useRef(null);
  const pointerRef = useRef({
    tx: 0,
    ty: 0,
    sx: 0,
    sy: 0,
    speed: 0,
    lastMove: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = containerRef.current;
    if (!canvas || !stage) return;

    attachGlobalUnlockListeners();
    gsap.set(canvas, { opacity: 0 });

    const innerMask = document.createElement("canvas");
    const deckleMask = document.createElement("canvas");
    const outerMask = document.createElement("canvas");
    const rimLayer = document.createElement("canvas");
    const compositeLayer = document.createElement("canvas");
    const bevelLayer = document.createElement("canvas");

    const ctx = canvas.getContext("2d");
    const innerCtx = innerMask.getContext("2d");
    const deckleCtx = deckleMask.getContext("2d");
    const outerCtx = outerMask.getContext("2d");
    const rimCtx = rimLayer.getContext("2d");
    const compCtx = compositeLayer.getContext("2d");
    const bevelCtx = bevelLayer.getContext("2d");

    const paperPattern = createPaperGrainPattern(rimCtx);
    const video = acquireVideo(videoSrc);

    const drawing = {
      innerCtx,
      deckleCtx,
      outerCtx,
      width: 0,
      height: 0,
      dpr: 1,
      video,
      lastActive: 0,
      strokeIndex: 0,
      isHealing: false,
      healProgress: 0,
      visible: false,
      scraps: [],
    };
    drawingRef.current = drawing;

    const layers = [
      canvas,
      innerMask,
      deckleMask,
      outerMask,
      rimLayer,
      compositeLayer,
      bevelLayer,
    ];
    const ctxs = [ctx, innerCtx, deckleCtx, outerCtx, rimCtx, compCtx, bevelCtx];

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      drawing.width = rect.width;
      drawing.height = rect.height;
      drawing.dpr = dpr;

      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));

      layers.forEach((c) => {
        c.width = w;
        c.height = h;
      });
      ctxs.forEach((c) => c.setTransform(dpr, 0, 0, dpr, 0, 0));
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    let rafId;
    let lastTime = performance.now();

    const render = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const frames = dt * 60; // 1 at 60fps, 0.5 at 120fps

      /* ---- 1. smooth the pointer & paint from the rAF loop ---- */
      const p = pointerRef.current;
      if (p.active) {
        const k = 1 - Math.exp(-POINTER_SMOOTHING * dt);
        const nx = lerp(p.sx, p.tx, k);
        const ny = lerp(p.sy, p.ty, k);
        const dist = Math.hypot(nx - p.sx, ny - p.sy);

        if (dist > 1.2) {
          const speed = dist / Math.max(frames, 0.5);
          stampTear(drawing, nx, ny, p.sx, p.sy, speed, smallRef.current);
          p.speed = lerp(p.speed, speed, 0.35);
          p.sx = nx;
          p.sy = ny;
          p.lastMove = now;
        } else {
          p.speed *= 0.85;
        }
      } else {
        p.speed *= 0.85;
      }

      /* ---- 2. drive the sound ---- */
      const moving = p.active && now - p.lastMove < 90;
      const level = moving ? clamp(p.speed / 40, 0.18, 1) : 0;
      setTearLevel(level, ownerRef.current);
      if (moving && p.speed > 7 && Math.random() < 0.08 + level * 0.12) {
        playFiberSnap(level);
      }

      /* ---- 3. draw ---- */
      const { video: vid, width, height } = drawing;

      if (
        drawing.visible &&
        vid.readyState >= 2 &&
        vid.videoWidth > 0 &&
        width > 0 &&
        height > 0
      ) {
        const idle = now - drawing.lastActive;

        // frame-rate independent fade -> the tear trails off like a comet
        const base = drawing.isHealing
          ? 0.08 + drawing.healProgress * 0.18
          : idle > 450
            ? TRAIL_FADE_IDLE
            : TRAIL_FADE;
        const eraseAlpha = 1 - Math.pow(1 - base, frames);

        [innerCtx, deckleCtx, outerCtx].forEach((mCtx) => {
          mCtx.save();
          mCtx.globalCompositeOperation = "destination-out";
          mCtx.fillStyle = `rgba(0, 0, 0, ${eraseAlpha})`;
          mCtx.fillRect(0, 0, width, height);
          mCtx.restore();
        });

        ctx.clearRect(0, 0, width, height);
        rimCtx.clearRect(0, 0, width, height);
        compCtx.clearRect(0, 0, width, height);
        bevelCtx.clearRect(0, 0, width, height);

        const vidRatio = vid.videoWidth / vid.videoHeight;
        const canvasRatio = width / height;
        let drawW = width;
        let drawH = height;
        let offsetX = 0;
        let offsetY = 0;

        if (vidRatio > canvasRatio) {
          drawW = height * vidRatio;
          offsetX = (width - drawW) / 2;
        } else {
          drawH = width / vidRatio;
          offsetY = (height - drawH) / 2;
        }

        // video, masked by the inner hole
        compCtx.globalCompositeOperation = "source-over";
        compCtx.drawImage(vid, offsetX, offsetY, drawW, drawH);
        compCtx.globalCompositeOperation = "destination-in";
        compCtx.drawImage(innerMask, 0, 0, width, height);

        // paper rim = outer mask recoloured with the grain pattern
        rimCtx.globalCompositeOperation = "source-over";
        rimCtx.drawImage(outerMask, 0, 0, width, height);
        rimCtx.globalCompositeOperation = "source-in";
        rimCtx.fillStyle = paperPattern || "#f4f2ed";
        rimCtx.fillRect(0, 0, width, height);

        // bevel: a thin crescent along the top-left inside of the hole,
        // i.e. the shadow the paper edge casts onto the video
        bevelCtx.globalCompositeOperation = "source-over";
        bevelCtx.drawImage(innerMask, 0, 0, width, height);
        bevelCtx.globalCompositeOperation = "destination-out";
        bevelCtx.drawImage(innerMask, 3, 3.5, width, height);
        bevelCtx.globalCompositeOperation = "source-in";
        bevelCtx.fillStyle = "rgba(24, 16, 8, 0.5)";
        bevelCtx.fillRect(0, 0, width, height);

        // outer rim
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.2)";
        ctx.shadowBlur = 7;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2.5;
        ctx.drawImage(rimLayer, 0, 0, width, height);
        ctx.restore();

        // deckle (warm inner paper edge with fibres)
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        ctx.drawImage(deckleMask, 0, 0, width, height);
        ctx.restore();

        // video with deep drop shadow
        ctx.save();
        ctx.shadowColor = "rgba(15, 13, 11, 0.62)";
        ctx.shadowBlur = 13;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(compositeLayer, 0, 0, width, height);
        ctx.restore();

        // edge shadow on top of the video
        ctx.drawImage(bevelLayer, 0, 0, width, height);

        // flying scraps
        updateAndDrawScraps(ctx, drawing.scraps, frames);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      releaseVideo(videoSrc);
      setTearLevel(0, ownerRef.current);
      if (hideTimerRef.current) hideTimerRef.current.kill();
      if (healTweenRef.current) healTweenRef.current.kill();
      gsap.killTweensOf(canvas);
      drawingRef.current = null;
    };
  }, [containerRef, canvasRef, videoSrc]);

  const scheduleHideOverlay = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (hideTimerRef.current) hideTimerRef.current.kill();

    hideTimerRef.current = gsap.delayedCall(1.3, () => {
      const drawing = drawingRef.current;
      if (!drawing) return;

      drawing.isHealing = true;
      drawing.healProgress = 0;

      playResealRustle();

      if (healTweenRef.current) healTweenRef.current.kill();
      healTweenRef.current = gsap.to(drawing, {
        healProgress: 1,
        duration: 0.75,
        ease: "power2.inOut",
      });

      gsap.to(canvas, {
        opacity: 0,
        duration: 0.85,
        ease: "power2.inOut",
        onComplete: () => {
          const d = drawingRef.current;
          if (d) {
            d.innerCtx.clearRect(0, 0, d.width, d.height);
            d.deckleCtx.clearRect(0, 0, d.width, d.height);
            d.outerCtx.clearRect(0, 0, d.width, d.height);
            d.scraps.length = 0;
            d.isHealing = false;
            d.healProgress = 0;
            d.visible = false; // render loop stops doing heavy work
          }
          pointerRef.current.active = false;
        },
      });
    });
  }, [canvasRef]);

  const handlePointerMove = useCallback(
    (e) => {
      const stage = containerRef.current;
      const canvas = canvasRef.current;
      const drawing = drawingRef.current;
      if (!stage || !canvas || !drawing) return;

      if (drawing.video.paused) drawing.video.play().catch(() => {});

      // If the user already clicked once but the context got suspended
      // (tab switch, iOS interruption), try to wake it up again.
      if (audio.ctx && audio.ctx.state !== "running") {
        audio.ctx.resume().catch(() => {});
      }

      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const state = pointerRef.current;

      gsap.to(canvas, {
        opacity: 1,
        duration: 0.22,
        ease: "power2.out",
        overwrite: "auto",
      });

      // The handler only records the target. Painting happens once per
      // frame in the rAF loop, with a smoothed position, so high-polling
      // mice no longer stamp hundreds of blobs per second.
      if (!state.active) {
        state.sx = x;
        state.sy = y;
        state.speed = 0;
        state.lastMove = performance.now();
        stampTear(drawing, x, y, x, y, 12, smallRef.current);
        playFiberSnap(0.5);
      }

      state.tx = x;
      state.ty = y;
      state.active = true;

      scheduleHideOverlay();
    },
    [containerRef, canvasRef, scheduleHideOverlay]
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
    scheduleHideOverlay();
  }, [scheduleHideOverlay]);

  return {
    handlePointerMove,
    handlePointerLeave,
    unlockAudio: unlockGlobalAudio,
  };
};


// Using a real audio file instead

// If you'd rather use a recorded paper-tear sample, you can replace the generated noise. Put the file in /public/sounds/ and change initAudio like this:

// js
// // replace: const noiseBuffer = buildNoiseBuffer(ctx);
// const res = await fetch("/sounds/tear.mp3");
// const noiseBuffer = await ctx.decodeAudioData(await res.arrayBuffer());