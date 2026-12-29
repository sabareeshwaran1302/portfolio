import { useEffect, useRef } from "react";
import { HOTSPOTS } from "../data/content";
import { hotspotScreen } from "../three/hotspotBus";

export default function Hotspots() {
  const wrappers = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      for (const hotspot of HOTSPOTS) {
        const el = wrappers.current[hotspot.id];
        const slot = hotspotScreen[hotspot.id];
        if (!el || !slot) continue;
        el.style.transform = `translate3d(${slot.x.toFixed(1)}px, ${slot.y.toFixed(1)}px, 0)`;
        el.style.opacity = slot.visible ? "1" : "0";
        el.style.pointerEvents = slot.visible ? "auto" : "none";
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="hotspot-layer" aria-label="3D scene hotspots">
      {HOTSPOTS.map((hotspot) => (
        <div
          key={hotspot.id}
          className="hotspot"
          ref={(el) => {
            wrappers.current[hotspot.id] = el;
          }}
        >
          <button
            type="button"
            className="hotspot-dot"
            data-cursor="INFO"
            aria-label={`${hotspot.label}: ${hotspot.title}`}
          >
            <span className="hotspot-ping" aria-hidden="true" />
            <span className="hotspot-tag">{hotspot.label}</span>
          </button>
          <div className="hotspot-card" role="note">
            <strong>{hotspot.title}</strong>
            <p>{hotspot.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
