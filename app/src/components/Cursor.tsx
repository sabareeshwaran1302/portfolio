import { useEffect, useRef, useState } from "react";

export default function Cursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  const [label, setLabel] = useState("");

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;

    const root = document.documentElement;
    root.classList.add("has-cursor");

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let frame = 0;

    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      if (rootRef.current) {
        rootRef.current.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${(x - rx).toFixed(2)}px, ${(y - ry).toFixed(2)}px, 0)`;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      root.classList.add("cursor-active");
    };

    const onOver = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const el = target?.closest(
        "[data-cursor], a, button, input, textarea, select, [role='button']"
      ) as HTMLElement | null;
      if (!el) {
        setActive(false);
        setLabel("");
        return;
      }
      const explicit = el.getAttribute("data-cursor");
      if (explicit) {
        setActive(true);
        setLabel(explicit);
        return;
      }
      if (el.matches("input, textarea, select")) {
        setActive(false);
        setLabel("");
        return;
      }
      const text = (el.getAttribute("aria-label") || el.textContent || "").toLowerCase();
      if (el.tagName === "A" && (text.includes("github") || text.includes("linkedin"))) {
        setActive(true);
        setLabel("OPEN");
        return;
      }
      setActive(true);
      setLabel(el.tagName === "A" ? "OPEN" : "CLICK");
    };

    const onDown = () => rootRef.current?.classList.add("is-down");
    const onUp = () => rootRef.current?.classList.remove("is-down");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    return () => {
      root.classList.remove("has-cursor", "cursor-active");
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <div ref={rootRef} className={`cursor ${active ? "is-active" : ""}`} aria-hidden="true">
      <span className="cursor-ring">
        <span className="cursor-label">{label}</span>
      </span>
      <span ref={dotRef} className="cursor-dot" />
    </div>
  );
}
