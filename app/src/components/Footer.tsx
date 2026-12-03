import { profile } from "../data/content";
import { useISTClock } from "../hooks/useClock";

export default function Footer() {
  const time = useISTClock();

  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <span>
          © {new Date().getFullYear()} {profile.name} · Chennai, India
        </span>
        <span className="footer-clock" aria-label={`Current time in India: ${time}`}>
          {time}
        </span>
        <div className="footer-links">
          <a href={profile.github} target="_blank" rel="noopener noreferrer">
            GitHub ↗
          </a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn ↗
          </a>
          <a href={`mailto:${profile.email}`}>Email</a>
          <span className="mono footer-stack">React · Three.js · TypeScript</span>
        </div>
      </div>
    </footer>
  );
}
