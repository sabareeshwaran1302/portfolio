import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowDown, ArrowRight, MapPin } from "lucide-react";
import { profile } from "../data/content";
import Magnetic from "./Magnetic";
import { EASE } from "./Reveal";

const TITLE_LINES = ["SABAREESH", "WARAN V."];

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
};

export default function Hero({ ready }: { ready: boolean }) {
  const reduce = useReducedMotion();
  const state = ready || reduce ? "show" : "hidden";

  return (
    <section className="hero" id="home" aria-label="Introduction">
      <div className="wrap hero-inner">
        <motion.div className="hero-copy" variants={container} initial="hidden" animate={state}>
          <motion.span className="hero-eyebrow mono" variants={rise}>
            <span className="status-dot" aria-hidden="true" />
            B.E. CSE · MIT, Anna University · 2025–2029
          </motion.span>

          <h1 className="hero-title" aria-label={profile.name}>
            {TITLE_LINES.map((line, i) => (
              <span className="hero-line" key={line} aria-hidden="true">
                {line.split("").map((ch, j) => (
                  <motion.span
                    key={`${i}-${j}`}
                    className={`hero-char ${ch === " " ? "space" : ""}`}
                    variants={{
                      hidden: { opacity: 0, y: "0.4em", rotateX: 55 },
                      show: {
                        opacity: 1,
                        y: 0,
                        rotateX: 0,
                        transition: {
                          duration: 0.8,
                          ease: EASE,
                          delay: 0.1 + (i * 9 + j) * 0.026,
                        },
                      },
                    }}
                  >
                    {ch === " " ? "\u00A0" : ch}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>

          <motion.p className="hero-role" variants={rise}>
            Computer Science Engineer <span aria-hidden="true">|</span> Software Developer{" "}
            <span aria-hidden="true">|</span> Systems Enthusiast
          </motion.p>

          <motion.p className="hero-tagline" variants={rise}>
            {profile.tagline}
          </motion.p>

          <motion.div className="hero-cta" variants={rise}>
            <Magnetic>
              <a className="btn btn-primary" href="#projects" data-cursor="EXPLORE">
                Explore My Work <ArrowDown aria-hidden="true" />
              </a>
            </Magnetic>
            <Magnetic>
              <a className="btn btn-ghost" href="#contact" data-cursor="CONNECT">
                Let&apos;s Connect <ArrowRight aria-hidden="true" />
              </a>
            </Magnetic>
          </motion.div>

          <motion.div className="hero-meta" variants={rise}>
            <span className="mono">
              <MapPin aria-hidden="true" /> Chennai, India
            </span>
            <span className="hero-meta-sep" aria-hidden="true">
              /
            </span>
            <span className="mono">Open to internships &amp; open source</span>
          </motion.div>
        </motion.div>
      </div>

      <div className="wrap hero-bottom">
        <a className="scroll-cue mono" href="#about" aria-label="Scroll to About">
          <span className="scroll-cue-track" aria-hidden="true">
            <span className="scroll-cue-dot" />
          </span>
          Scroll to explore
        </a>
        <span className="hero-hint mono">DRAG THE SCULPTURE · CLICK TO PULSE</span>
      </div>
    </section>
  );
}
