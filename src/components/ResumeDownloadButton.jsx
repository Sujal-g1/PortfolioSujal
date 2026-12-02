import { Dot } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

const SPARKLES = [
  { x: "12%", y: "25%", size: 3, delay: "0s" },
  { x: "28%", y: "65%", size: 2, delay: ".4s" },
  { x: "43%", y: "35%", size: 3, delay: ".8s" },
  { x: "61%", y: "75%", size: 2, delay: ".2s" },
  { x: "76%", y: "30%", size: 3, delay: ".6s" },
  { x: "89%", y: "60%", size: 2, delay: "1s" },
  { x: "52%", y: "15%", size: 2, delay: ".5s" },
];

export default function ResumeDownloadButton() {
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [ripples, setRipples] = useState([]);

  const timerRef = useRef(null);
  const timeoutRef = useRef(null);
  const startedRef = useRef(0);
  const statusRef = useRef("idle");
  const rippleId = useRef(0);
  const rippleTimers = useRef([]);

  const handleRipple = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = ++rippleId.current;

    setRipples((prev) => [
      ...prev,
      {
        id,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      },
    ]);

    const timer = setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
      rippleTimers.current = rippleTimers.current.filter((t) => t !== timer);
    }, 1000);

    rippleTimers.current.push(timer);
  };

  const triggerFileDownload = () => {
    const link = document.createElement("a");
    link.href = "/resume.pdf";
    link.download = "Sujal-Garg-Resume.pdf";

    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownload = (e) => {
    e.preventDefault();
    handleRipple(e);

    if (statusRef.current === "downloading") return;

    statusRef.current = "downloading";
    setStatus("downloading");
    setProgress(0);

    const duration = 2200;
    startedRef.current = performance.now();

    const updateProgress = () => {
      const elapsed = performance.now() - startedRef.current;
      const t = Math.min(elapsed / duration, 1);

      const eased = 1 - Math.pow(1 - t, 2);
      const pct = Math.round(eased * 100);

      setProgress(pct);

      if (t < 1) {
        timerRef.current = requestAnimationFrame(updateProgress);
      } else {
        statusRef.current = "done";
        setStatus("done");

        triggerFileDownload();

        timeoutRef.current = setTimeout(() => {
          statusRef.current = "idle";
          setStatus("idle");
          setProgress(0);
        }, 2000);
      }
    };

    timerRef.current = requestAnimationFrame(updateProgress);
  };

  useEffect(() => {
    return () => {
      cancelAnimationFrame(timerRef.current);
      clearTimeout(timeoutRef.current);
      rippleTimers.current.forEach(clearTimeout);
    };
  }, []);

  return (
    <a
      href="/resume.pdf"
      onClick={handleDownload}
      aria-label={
        status === "downloading"
          ? `Downloading resume ${progress}%`
          : status === "done"
            ? "Resume downloaded"
            : "Download resume"
      }
      aria-busy={status === "downloading"}
      className={`
        resume-btn
        relative overflow-hidden inline-flex
        items-center justify-center gap-3
        px-6 py-3 mt-2 min-w-[200px]
        text-[11px] tracking-widest uppercase
        border border-white/30 rounded-full
        transition-all duration-300
        select-none cursor-pointer
        ${status === "idle"
          ? "is-idle hover:border-white hover:bg-white/10 hover:text-white"
          : "border-white/50"}
        ${status === "done" ? "is-done" : ""}
      `}
    >
      {/* HOVER WATER EFFECT */}
      {status === "idle" && (
        <span className="water-hover-effect" aria-hidden="true">
          <span className="water-ring ring-one" />
          <span className="water-ring ring-two" />
          <span className="water-ring ring-three" />
          <span className="water-ring ring-four" />
          <span className="water-shimmer" />
        </span>
      )}

      {/* CLICK RIPPLE */}
      <span className="click-ripple-container" aria-hidden="true">
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            className="click-ripple"
            style={{
              left: ripple.x,
              top: ripple.y,
            }}
          />
        ))}
      </span>

      {/* LIQUID DOWNLOAD ANIMATION */}
      {status !== "idle" && (
        <span className="liquid-container" aria-hidden="true">
          <span
            className="water-liquid"
            style={{ height: `${progress}%` }}
          >
            {status === "downloading" && (
              <>
                <span className="wave-layer wave-one" />
                <span className="wave-layer wave-two" />
                <span className="wave-layer wave-three" />
              </>
            )}

            <span className="water-reflection" />

            {progress > 5 && (
              <span className="sparkle-container">
                {SPARKLES.map((sparkle, index) => (
                  <span
                    key={index}
                    className="gold-sparkle"
                    style={{
                      left: sparkle.x,
                      top: sparkle.y,
                      width: sparkle.size,
                      height: sparkle.size,
                      animationDelay: sparkle.delay,
                    }}
                  />
                ))}
              </span>
            )}
          </span>
        </span>
      )}

      {/* BUTTON TEXT */}
      <span className="relative z-10 flex items-center gap-2.5 font-medium">
        {status === "idle" && (
          <>
            Download Resume
            <span className="text-base leading-none download-icon">
              ↓
            </span>
          </>
        )}

        {status === "downloading" && (
          <>
            Downloading
            <span className="progress-number">{progress}%</span>
          </>
        )}

        {status === "done" && (
          <>
            Downloaded
            <span className="success-icon">
                <Dot />
            </span>
          </>
        )}
      </span>
    </a>
  );
}