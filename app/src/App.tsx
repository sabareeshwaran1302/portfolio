import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { NAV_ITEMS } from "./data/content";
import { useActiveSection } from "./hooks/useActiveSection";
import { ToastProvider } from "./components/Toast";
import SceneBoundary from "./components/SceneBoundary";
import Preloader from "./components/Preloader";
import Cursor from "./components/Cursor";
import ScrollProgress from "./components/ScrollProgress";
import Navbar from "./components/Navbar";
import CommandPalette from "./components/CommandPalette";
import Hotspots from "./components/Hotspots";
import Hero from "./components/Hero";
import About from "./components/About";
import Projects from "./components/Projects";
import Lab from "./components/Lab";
import OpenSource from "./components/OpenSource";
import Skills from "./components/Skills";
import Academics from "./components/Academics";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import BackToTop from "./components/BackToTop";

const HeroScene = lazy(() => import("./three/HeroScene"));
const SECTION_IDS = NAV_ITEMS.map((item) => item.id);

function Portfolio() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection(SECTION_IDS);

  const finishLoading = useCallback(() => setLoading(false), []);
  const toggleTheme = useCallback(
    () => setTheme((prev) => (prev === "dark" ? "light" : "dark")),
    []
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* storage is optional */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#04060c" : "#eef2f9");
  }, [theme]);

  useEffect(() => {
    document.body.classList.toggle("is-locked", loading || paletteOpen || menuOpen);
    return () => {
      document.body.classList.remove("is-locked");
    };
  }, [loading, paletteOpen, menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        setMenuOpen(false);
      } else if (event.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      root.style.setProperty("--scroll-p", progress.toFixed(4));
      const vh = Math.max(1, window.innerHeight);
      const fade = Math.min(1, Math.max(0, (window.scrollY / vh - 0.35) / 0.5));
      root.style.setProperty("--scene-op", (1 - fade * 0.62).toFixed(2));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [loading]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="backdrop" aria-hidden="true" />
      <div className="scene-layer" aria-hidden="true">
        <SceneBoundary fallback={<div className="scene-fallback" />}>
          <Suspense fallback={null}>
            <HeroScene theme={theme} />
          </Suspense>
        </SceneBoundary>
      </div>

      <ScrollProgress />
      <Cursor />
      <Hotspots />

      <Navbar
        active={active}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPalette={() => setPaletteOpen(true)}
        menuOpen={menuOpen}
        onMenuChange={setMenuOpen}
      />

      <main id="main">
        <Hero ready={!loading} />
        <About />
        <Projects />
        <Lab />
        <OpenSource />
        <Skills />
        <Academics />
        <Contact />
      </main>

      <Footer />
      <BackToTop />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <AnimatePresence>{loading && <Preloader onDone={finishLoading} />}</AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Portfolio />
    </ToastProvider>
  );
}
