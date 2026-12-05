import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { useMediaQuery } from "react-responsive";

const DEFAULT_VIDEO_SRC = "/images/pex2.mp4";

const pseudoNoise = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// Shared video decoder across all sections using the same source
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
  if (entry.users === 0) {
    entry.vid.pause();
  }
};

// Single global Web Audio synthesizer unlocked on first click/tap/keypress
let globalAudioCtx = null;
let globalNoiseBuffer = null;
let lastBurstTime = 0;
let unlockListenersAttached = false;

const ensureAudioInitialized = () => {
  if (globalAudioCtx) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  globalAudioCtx = new AudioContextClass();

  const bufferSize = globalAudioCtx.sampleRate * 1.5;
  globalNoiseBuffer = globalAudioCtx.createBuffer(
    1,
    bufferSize,
    globalAudioCtx.sampleRate
  );
  const data = globalNoiseBuffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const snap = Math.random() > 0.985 ? (Math.random() * 2 - 1) * 1.4 : 0;
    data[i] = (b0 + b1 + b2 + white * 0.25 + snap) * 0.45;
  }
};

const unlockGlobalAudio = () => {
  ensureAudioInitialized();
  if (!globalAudioCtx) return;

  if (globalAudioCtx.state === "suspended") {
    globalAudioCtx.resume().catch(() => {});
  }

  // 1-sample silent buffer forces Safari & Chrome to unlock audio output immediately
  try {
    const silent = globalAudioCtx.createBuffer(1, 1, 22050);
    const src = globalAudioCtx.createBufferSource();
    src.buffer = silent;
    src.connect(globalAudioCtx.destination);
    src.start(0);
  } catch {
    // Ignore if already unlocked
  }
};

const attachGlobalUnlockListeners = () => {
  if (unlockListenersAttached || typeof window === "undefined") return;
  unlockListenersAttached = true;

  const onGesture = () => {
    unlockGlobalAudio();
    if (globalAudioCtx && globalAudioCtx.state === "running") {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("touchstart", onGesture);
      window.removeEventListener("keydown", onGesture);
      unlockListenersAttached = false;
    }
  };

  window.addEventListener("pointerdown", onGesture, { passive: true });
  window.addEventListener("touchstart", onGesture, { passive: true });
  window.addEventListener("keydown", onGesture, { passive: true });
};

const playTearBurst = (speed = 20) => {
  ensureAudioInitialized();
  if (!globalAudioCtx || !globalNoiseBuffer) return;

  if (globalAudioCtx.state === "suspended") {
    globalAudioCtx.resume().catch(() => {});
    return;
  }

  const now = globalAudioCtx.currentTime;
  if (now - lastBurstTime < 0.042) return;
  lastBurstTime = now;

  const intensity = Math.min(Math.max(speed / 45, 0.25), 1);
  const duration = 0.055 + intensity * 0.05;

  const source = globalAudioCtx.createBufferSource();
  source.buffer = globalNoiseBuffer;
  const maxOffset = Math.max(0.1, globalNoiseBuffer.duration - duration - 0.05);
  source.start(now, Math.random() * maxOffset, duration);

  const filter = globalAudioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(
    1700 + intensity * 1400 + (Math.random() - 0.5) * 400,
    now
  );
  filter.Q.setValueAtTime(1.8 + Math.random() * 1.2, now);

  const highShelf = globalAudioCtx.createBiquadFilter();
  highShelf.type = "highshelf";
  highShelf.frequency.setValueAtTime(3200, now);
  highShelf.gain.setValueAtTime(6, now);

  const gain = globalAudioCtx.createGain();
  const peakGain = 0.14 + intensity * 0.18;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  source.connect(filter);
  filter.connect(highShelf);
  highShelf.connect(gain);
  gain.connect(globalAudioCtx.destination);
};

const playResealRustle = () => {
  if (!globalAudioCtx || !globalNoiseBuffer || globalAudioCtx.state !== "running")
    return;

  const now = globalAudioCtx.currentTime;
  const duration = 0.45;

  const source = globalAudioCtx.createBufferSource();
  source.buffer = globalNoiseBuffer;
  source.start(now, Math.random() * 0.8, duration);

  const filter = globalAudioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(950, now + duration);
  filter.Q.setValueAtTime(1.4, now);

  const gain = globalAudioCtx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.085, now + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(globalAudioCtx.destination);
};

const createPaperGrainPattern = (targetCtx) => {
  const tile = document.createElement("canvas");
  const size = 180;
  tile.width = size;
  tile.height = size;
  const tCtx = tile.getContext("2d");

  tCtx.fillStyle = "#f7f5f0";
  tCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 820; i++) {
    const x = pseudoNoise(i * 1.13) * size;
    const y = pseudoNoise(i * 2.71) * size;
    const r = 0.35 + pseudoNoise(i * 3.91) * 1.35;
    const variant = pseudoNoise(i * 5.17);

    if (variant > 0.55) {
      tCtx.fillStyle = "rgba(255, 255, 255, 0.65)";
    } else if (variant > 0.12) {
      tCtx.fillStyle = "rgba(188, 180, 168, 0.36)";
    } else {
      tCtx.fillStyle = "rgba(95, 90, 82, 0.22)";
    }

    tCtx.beginPath();
    tCtx.arc(x, y, r, 0, Math.PI * 2);
    tCtx.fill();
  }

  tCtx.lineWidth = 0.7;
  for (let i = 0; i < 180; i++) {
    const x1 = pseudoNoise(i * 7.3) * size;
    const y1 = pseudoNoise(i * 11.1) * size;
    const angle = pseudoNoise(i * 13.7) * Math.PI * 2;
    const len = 4 + pseudoNoise(i * 17.9) * 11;

    tCtx.strokeStyle =
      i % 2 === 0
        ? "rgba(255, 255, 255, 0.72)"
        : "rgba(172, 164, 150, 0.35)";
    tCtx.beginPath();
    tCtx.moveTo(x1, y1);
    tCtx.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len);
    tCtx.stroke();
  }

  return targetCtx.createPattern(tile, "repeat");
};

export const usePaperTear = (
  containerRef,
  canvasRef,
  videoSrc = DEFAULT_VIDEO_SRC
) => {
  const isSmallMobile = useMediaQuery({ maxWidth: 639 });

  const drawingRef = useRef(null);
  const hideTimerRef = useRef(null);
  const healTweenRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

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

    const ctx = canvas.getContext("2d");
    const innerCtx = innerMask.getContext("2d");
    const deckleCtx = deckleMask.getContext("2d");
    const outerCtx = outerMask.getContext("2d");
    const rimCtx = rimLayer.getContext("2d");
    const compCtx = compositeLayer.getContext("2d");

    const paperPattern = createPaperGrainPattern(rimCtx);
    const video = acquireVideo(videoSrc);

    const drawing = {
      innerMask,
      deckleMask,
      outerMask,
      rimLayer,
      compositeLayer,
      innerCtx,
      deckleCtx,
      outerCtx,
      rimCtx,
      compCtx,
      ctx,
      paperPattern,
      width: 0,
      height: 0,
      dpr: 1,
      video,
      lastActive: 0,
      strokeIndex: 0,
      isHealing: false,
      healProgress: 0,
    };

    drawingRef.current = drawing;

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      drawing.width = rect.width;
      drawing.height = rect.height;
      drawing.dpr = dpr;

      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));

      ;[canvas, innerMask, deckleMask, outerMask, rimLayer, compositeLayer].forEach(
        (c) => {
          c.width = w;
          c.height = h;
        }
      );

      ;[ctx, innerCtx, deckleCtx, outerCtx, rimCtx, compCtx].forEach((cCtx) => {
        cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    let rafId;

    const render = (now) => {
      const idle = now - drawing.lastActive;

      if (drawing.isHealing || idle > 450) {
        const eraseAlpha = drawing.isHealing
          ? 0.08 + drawing.healProgress * 0.18
          : 0.022;

        ;[drawing.innerCtx, drawing.deckleCtx, drawing.outerCtx].forEach((mCtx) => {
          mCtx.save();
          mCtx.globalCompositeOperation = "destination-out";
          mCtx.fillStyle = `rgba(0, 0, 0, ${eraseAlpha})`;
          mCtx.fillRect(0, 0, drawing.width, drawing.height);
          mCtx.restore();
        });
      }

      const { video: vid, width, height } = drawing;

      if (
        vid.readyState >= 2 &&
        vid.videoWidth > 0 &&
        width > 0 &&
        height > 0
      ) {
        ctx.clearRect(0, 0, width, height);
        rimCtx.clearRect(0, 0, width, height);
        compCtx.clearRect(0, 0, width, height);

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

        compCtx.globalCompositeOperation = "source-over";
        compCtx.drawImage(vid, offsetX, offsetY, drawW, drawH);
        compCtx.globalCompositeOperation = "destination-in";
        compCtx.drawImage(drawing.innerMask, 0, 0, width, height);

        rimCtx.globalCompositeOperation = "source-over";
        rimCtx.drawImage(drawing.outerMask, 0, 0, width, height);
        rimCtx.globalCompositeOperation = "source-in";
        rimCtx.fillStyle = drawing.paperPattern || "#f4f2ed";
        rimCtx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.shadowColor = "rgba(0, 0, 0, 0.2)";
        ctx.shadowBlur = 7;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2.5;
        ctx.drawImage(drawing.rimLayer, 0, 0, width, height);
        ctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 0.88;
        ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        ctx.drawImage(drawing.deckleMask, 0, 0, width, height);
        ctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = "source-over";
        ctx.shadowColor = "rgba(15, 13, 11, 0.62)";
        ctx.shadowBlur = 13;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(drawing.compositeLayer, 0, 0, width, height);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      releaseVideo(videoSrc);
      if (hideTimerRef.current) hideTimerRef.current.kill();
      if (healTweenRef.current) healTweenRef.current.kill();
      gsap.killTweensOf(canvas);
      drawingRef.current = null;
    };
  }, [containerRef, canvasRef, videoSrc]);

  const drawJaggedPolygon = (
    targetCtx,
    cx,
    cy,
    rx,
    ry,
    angle,
    seedOffset,
    extraRim = 0,
    withBorderGraphics = false,
    speedFactor = 0
  ) => {
    const segments = 128;
    const vertices = [];
    targetCtx.beginPath();

    const p1 = pseudoNoise(seedOffset * 1.31) * Math.PI * 2;
    const p2 = pseudoNoise(seedOffset * 2.87) * Math.PI * 2;
    const p3 = pseudoNoise(seedOffset * 4.19) * Math.PI * 2;

    for (let i = 0; i <= segments; i++) {
      const idx = i % segments;
      const a = (idx / segments) * Math.PI * 2;

      const asymmetricFlap =
        Math.sin(a + p1) * (0.22 + speedFactor * 0.14) +
        Math.cos(a * 2 + p2) * (0.18 + speedFactor * 0.12) +
        Math.sin(a * 3 + p3) * 0.14;

      const trailPull =
        Math.cos(a - Math.PI) > 0
          ? Math.pow(Math.cos(a - Math.PI), 2) * (0.15 + speedFactor * 0.35)
          : 0;

      const microTooth = (pseudoNoise(idx * 1.7 + seedOffset) - 0.5) * 0.21;
      const fineFiber = (pseudoNoise(idx * 4.3 + seedOffset * 2) - 0.5) * 0.12;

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

      const rotatedX = px * Math.cos(angle) - py * Math.sin(angle);
      const rotatedY = px * Math.sin(angle) + py * Math.cos(angle);

      const vx = cx + rotatedX;
      const vy = cy + rotatedY;

      if (i < segments) {
        vertices.push({ x: vx, y: vy, a });
      }

      if (i === 0) {
        targetCtx.moveTo(vx, vy);
      } else {
        targetCtx.lineTo(vx, vy);
      }
    }

    targetCtx.closePath();
    targetCtx.fill();

    if (withBorderGraphics) {
      targetCtx.lineWidth = 0.95;
      targetCtx.strokeStyle = "white";
      for (let i = 0; i < vertices.length; i += 2) {
        const v = vertices[i];
        const n = pseudoNoise(i * 3.1 + seedOffset);
        if (n > 0.3) {
          const fiberAngle = v.a + angle + (n - 0.5) * 0.95;
          const fiberLen = 3.5 + n * (9 + speedFactor * 5);
          targetCtx.beginPath();
          targetCtx.moveTo(v.x, v.y);
          targetCtx.lineTo(
            v.x + Math.cos(fiberAngle) * fiberLen,
            v.y + Math.sin(fiberAngle) * fiberLen
          );
          targetCtx.stroke();
        }
      }

      for (let i = 0; i < vertices.length; i += 6) {
        const v = vertices[i];
        const n = pseudoNoise(i * 6.7 + seedOffset);
        if (n > 0.46) {
          const outAngle = v.a + angle;
          const dist = 3 + n * 10;
          const gx = v.x + Math.cos(outAngle) * dist;
          const gy = v.y + Math.sin(outAngle) * dist;

          targetCtx.beginPath();
          if (n > 0.76) {
            targetCtx.moveTo(gx, gy);
            targetCtx.lineTo(gx + 3.4, gy + 1.5);
            targetCtx.lineTo(gx + 1.2, gy + 3.8);
            targetCtx.closePath();
          } else {
            targetCtx.arc(gx, gy, 0.9 + (n - 0.46) * 2.2, 0, Math.PI * 2);
          }
          targetCtx.fill();
        }
      }
    }
  };

  const paintPaperTear = useCallback(
    (x, y, previousX, previousY, speed) => {
      const drawing = drawingRef.current;
      if (!drawing) return;

      if (drawing.isHealing) {
        drawing.isHealing = false;
        drawing.healProgress = 0;
        if (healTweenRef.current) healTweenRef.current.kill();
      }

      const { innerCtx, deckleCtx, outerCtx } = drawing;
      const dx = x - previousX;
      const dy = y - previousY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);

      const speedFactor = Math.min(speed / 45, 1);
      const baseWidth = isSmallMobile ? 52 : 78;
      const expansion = Math.min(speed * 0.6, 95);

      const innerDeckleRim = isSmallMobile ? 5 : 8;
      const outerRimThickness = isSmallMobile ? 11 : 17;

      const steps = Math.max(1, Math.ceil(distance / 14));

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

        drawJaggedPolygon(
          innerCtx,
          ix,
          iy,
          rx,
          ry,
          stampAngle,
          seed,
          0,
          false,
          speedFactor
        );
        drawJaggedPolygon(
          deckleCtx,
          ix + perpX * 2.5,
          iy + perpY * 2.5,
          rx,
          ry,
          stampAngle + 0.12,
          seed + 0.65,
          innerDeckleRim,
          false,
          speedFactor
        );
        drawJaggedPolygon(
          outerCtx,
          ix - perpX * 2,
          iy - perpY * 2,
          rx,
          ry,
          stampAngle - 0.08,
          seed + 1.35,
          outerRimThickness,
          true,
          speedFactor
        );
      }

      innerCtx.restore();
      deckleCtx.restore();
      outerCtx.restore();

      drawing.lastActive = performance.now();
    },
    [isSmallMobile]
  );

  const scheduleHideOverlay = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (hideTimerRef.current) {
      hideTimerRef.current.kill();
    }

    hideTimerRef.current = gsap.delayedCall(1.3, () => {
      const drawing = drawingRef.current;
      if (!drawing) return;

      drawing.isHealing = true;
      drawing.healProgress = 0;

      playResealRustle();

      if (healTweenRef.current) {
        healTweenRef.current.kill();
      }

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
          if (drawingRef.current) {
            drawingRef.current.innerCtx.clearRect(
              0,
              0,
              drawingRef.current.width,
              drawingRef.current.height
            );
            drawingRef.current.deckleCtx.clearRect(
              0,
              0,
              drawingRef.current.width,
              drawingRef.current.height
            );
            drawingRef.current.outerCtx.clearRect(
              0,
              0,
              drawingRef.current.width,
              drawingRef.current.height
            );
            drawingRef.current.isHealing = false;
            drawingRef.current.healProgress = 0;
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

      if (drawing.video.paused) {
        drawing.video.play().catch(() => {});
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

      if (state.active) {
        const dx = x - state.x;
        const dy = y - state.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 1.5) {
          paintPaperTear(x, y, state.x, state.y, distance);
          playTearBurst(distance);
        }
      } else {
        paintPaperTear(x, y, x, y, 12);
        playTearBurst(18);
      }

      state.x = x;
      state.y = y;
      state.active = true;

      scheduleHideOverlay();
    },
    [containerRef, canvasRef, paintPaperTear, scheduleHideOverlay]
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