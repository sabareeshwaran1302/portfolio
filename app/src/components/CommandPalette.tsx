import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Copy,
  FolderGit2,
  Hash,
  Mail,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { NAV_ITEMS, PROJECTS, profile } from "../data/content";
import { copyText } from "../lib/utils";
import { requestProject } from "../lib/bus";
import { useToast } from "./Toast";
import { EASE } from "./Reveal";

type Cmd = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  keywords?: string;
  run: () => void;
};

type PaletteProps = {
  open: boolean;
  onClose: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
};

export default function CommandPalette({ open, onClose, theme, onToggleTheme }: PaletteProps) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();
  const notify = useToast();

  const go = useCallback(
    (id: string) => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    },
    [reduce]
  );

  const commands = useMemo<Cmd[]>(() => {
    return [
      ...NAV_ITEMS.map((item) => ({
        id: `nav-${item.id}`,
        group: "Navigate",
        label: item.label,
        hint: item.index,
        icon: <Hash aria-hidden="true" />,
        keywords: `section ${item.id} go to`,
        run: () => go(item.id),
      })),
      ...PROJECTS.map((project) => ({
        id: `project-${project.id}`,
        group: "Projects",
        label: `Open ${project.name}`,
        hint: project.categoryLabel,
        icon: <FolderGit2 aria-hidden="true" />,
        keywords: `${project.name} ${project.tags.join(" ")}`,
        run: () => requestProject(project.id),
      })),
      {
        id: "action-github",
        group: "Actions",
        label: "Open GitHub profile",
        hint: "github.com",
        icon: <ArrowUpRight aria-hidden="true" />,
        keywords: "source code repositories",
        run: () => window.open(profile.github, "_blank", "noopener,noreferrer"),
      },
      {
        id: "action-linkedin",
        group: "Actions",
        label: "Open LinkedIn profile",
        hint: "linkedin.com",
        icon: <ArrowUpRight aria-hidden="true" />,
        keywords: "connect network",
        run: () => window.open(profile.linkedin, "_blank", "noopener,noreferrer"),
      },
      {
        id: "action-email",
        group: "Actions",
        label: "Copy email address",
        hint: profile.email,
        icon: <Copy aria-hidden="true" />,
        keywords: "mail clipboard contact",
        run: () => {
          void copyText(profile.email).then((ok) => {
            notify(ok ? `Copied ${profile.email}` : profile.email);
          });
        },
      },
      {
        id: "action-theme",
        group: "Actions",
        label: `Switch to ${theme === "dark" ? "light" : "dark"} theme`,
        hint: "Theme",
        icon: theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />,
        keywords: "theme colour color dark light",
        run: onToggleTheme,
      },
      {
        id: "action-contact",
        group: "Actions",
        label: "Go to contact section",
        hint: "Message",
        icon: <Mail aria-hidden="true" />,
        keywords: "contact email message",
        run: () => go("contact"),
      },
    ];
  }, [go, notify, onToggleTheme, theme]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return commands;
    return commands.filter((cmd) =>
      `${cmd.label} ${cmd.group} ${cmd.hint ?? ""} ${cmd.keywords ?? ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open || !filtered[index]) return;
    document.getElementById(`cmd-${filtered[index].id}`)?.scrollIntoView({ block: "nearest" });
  }, [filtered, index, open]);

  const execute = useCallback(
    (cmd: Cmd) => {
      cmd.run();
      onClose();
    },
    [onClose]
  );

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIndex((current) => (filtered.length ? (current + 1) % filtered.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setIndex((current) =>
        filtered.length ? (current - 1 + filtered.length) % filtered.length : 0
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (filtered[index]) execute(filtered[index]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="palette-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            className="palette"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="palette-input-row">
              <Search aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Jump to a section, open a project, copy email…"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={
                  filtered[index] ? `cmd-${filtered[index].id}` : undefined
                }
                aria-label="Search commands"
                autoComplete="off"
                spellCheck={false}
              />
              <kbd>ESC</kbd>
            </div>
            <div className="palette-list" id="palette-list" role="listbox">
              {filtered.length === 0 && (
                <div className="palette-empty">No command matches “{query}”.</div>
              )}
              {filtered.map((cmd, i) => (
                <Fragment key={cmd.id}>
                  {(i === 0 || filtered[i - 1].group !== cmd.group) && (
                    <div className="palette-group">{cmd.group}</div>
                  )}
                  <button
                    id={`cmd-${cmd.id}`}
                    type="button"
                    role="option"
                    aria-selected={i === index}
                    className={`palette-item ${i === index ? "active" : ""}`}
                    onMouseEnter={() => setIndex(i)}
                    onClick={() => execute(cmd)}
                  >
                    {cmd.icon}
                    <span>{cmd.label}</span>
                    {cmd.hint && <span className="hint">{cmd.hint}</span>}
                  </button>
                </Fragment>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
