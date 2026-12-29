import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Moon, Sun, Terminal, X } from "lucide-react";
import { NAV_ITEMS, profile } from "../data/content";
import { EASE } from "./Reveal";

type NavbarProps = {
  active: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onOpenPalette: () => void;
  menuOpen: boolean;
  onMenuChange: (open: boolean) => void;
};

export default function Navbar({
  active,
  theme,
  onToggleTheme,
  onOpenPalette,
  menuOpen,
  onMenuChange,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onMenuChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, onMenuChange]);

  return (
    <>
      <header
        className={`site-nav ${scrolled ? "scrolled" : ""} ${menuOpen ? "menu-open" : ""}`}
      >
        <div className="nav-inner">
          <a className="brand" href="#home" aria-label="Sabareeshwaran V — Home">
            <span className="brand-mark">{profile.initials}</span>
            <span className="brand-name">
              sabareeshwaran<em>.dev</em>
            </span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={active === item.id ? "active" : ""}
                aria-current={active === item.id ? "true" : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <button
              className="icon-btn"
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
            <button
              className="cmd-trigger"
              type="button"
              onClick={onOpenPalette}
              aria-label="Open command palette"
            >
              <Terminal aria-hidden="true" />
              <span>Ctrl K</span>
              <kbd>⌘K</kbd>
            </button>
            <button
              className="nav-toggle"
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => onMenuChange(!menuOpen)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <nav aria-label="Mobile">
              {NAV_ITEMS.map((item, index) => (
                <motion.a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => onMenuChange(false)}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * index, duration: 0.35, ease: EASE }}
                >
                  <span>{item.index}</span>
                  {item.label}
                </motion.a>
              ))}
            </nav>
            <div className="mobile-menu-foot">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  onMenuChange(false);
                  onOpenPalette();
                }}
              >
                <Terminal aria-hidden="true" /> Command palette
              </button>
              <button className="btn btn-ghost" type="button" onClick={onToggleTheme}>
                {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
                {theme === "dark" ? "Light theme" : "Dark theme"}
              </button>
              <a className="btn btn-ghost" href={`mailto:${profile.email}`}>
                Email me
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
