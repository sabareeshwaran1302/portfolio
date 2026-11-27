import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { profile } from "../data/content";

export default function Preloader({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    let cancelled = false;
    let fontsReady = false;
    const start = performance.now();

    const fonts = document.fonts;
    if (fonts?.ready?.then) {
      fonts.ready.then(
        () => {
          fontsReady = true;
        },
        () => {
          fontsReady = true;
        }
      );
    } else {
      fontsReady = true;
    }

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - start;
      const linear = Math.min(1, elapsed / 1050);
      const eased = 1 - Math.pow(1 - linear, 3);
      let value = 0.08 + eased * 0.92;
      if (linear >= 1 && (fontsReady || elapsed > 1700)) value = 1;
      setProgress(Math.round(value * 100));
      if (value >= 1) {
        window.setTimeout(() => {
          if (!cancelled) onDone();
        }, 260);
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [onDone]);

  return (
    <motion.div
      className="preloader"
      role="status"
      aria-label="Loading portfolio"
      exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="preloader-mark"
        initial={{ opacity: 0, scale: 0.86 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        {profile.initials}
      </motion.div>
      <motion.span
        className="preloader-name"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.4 }}
      >
        {profile.name}
      </motion.span>
      <div className="preloader-bar" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      <span className="preloader-pct" aria-hidden="true">
        {String(progress).padStart(3, "0")}%
      </span>
    </motion.div>
  );
}
