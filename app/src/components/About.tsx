import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FACTS, INTERESTS, STATS, profile } from "../data/content";
import Reveal from "./Reveal";
import SystemMap from "./SystemMap";

gsap.registerPlugin(ScrollTrigger);

function StatNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      el.textContent = value.toFixed(decimals);
      return;
    }
    el.textContent = (0).toFixed(decimals);
    const counter = { v: 0 };
    const tween = gsap.to(counter, {
      v: value,
      duration: 1.5,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
      onUpdate: () => {
        el.textContent = counter.v.toFixed(decimals);
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [value, decimals]);

  return <span ref={ref}>{value.toFixed(decimals)}</span>;
}

export default function About() {
  return (
    <section className="section section-tinted" id="about" aria-labelledby="about-title">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="kicker">02 / About</span>
            <h2 className="section-title" id="about-title">
              A second-year engineer who cares about the <em>parts that keep systems alive.</em>
            </h2>
            <p className="section-lead">{profile.shortBio}</p>
          </div>
        </Reveal>

        <div className="about-grid">
          <Reveal className="about-main">
            <p className="about-lead">{profile.bio}</p>

            <ul className="about-interests" aria-label="Professional interests">
              {INTERESTS.map((interest) => (
                <li key={interest} className="tag">
                  {interest}
                </li>
              ))}
            </ul>

            <dl className="about-facts">
              {FACTS.map((fact) => (
                <div key={fact.key} className="about-fact">
                  <dt className="mono">{fact.key}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal className="about-visual" delay={0.12}>
            <SystemMap />
          </Reveal>
        </div>

        <div className="stats-grid">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 0.08} className="stat-card">
              <strong className="stat-value mono">
                <StatNumber value={stat.value} decimals={stat.decimals ?? 0} />
                {stat.suffix}
              </strong>
              <span className="stat-label">{stat.label}</span>
              <span className="stat-note">{stat.note}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
