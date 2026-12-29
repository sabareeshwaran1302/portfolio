import { useState, type FormEvent } from "react";
import { ArrowUpRight, Clock, Copy, MapPin, Send } from "lucide-react";
import { profile } from "../data/content";
import { copyText } from "../lib/utils";
import { useToast } from "./Toast";
import { useISTClock } from "../hooks/useClock";
import Reveal from "./Reveal";
import Magnetic from "./Magnetic";

export default function Contact() {
  const notify = useToast();
  const time = useISTClock();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const copy = async () => {
    const ok = await copyText(profile.email);
    notify(ok ? `Copied ${profile.email}` : profile.email);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = encodeURIComponent(`Portfolio inquiry from ${name || "a visitor"}`);
    const body = encodeURIComponent(`${message}\n\n— ${name}${email ? ` (${email})` : ""}`);
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
    notify("Opening your email app with the draft");
  };

  return (
    <section className="section section-contact section-tinted" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <Reveal>
          <div className="contact-head">
            <span className="kicker">08 / Contact</span>
            <h2 className="contact-title" id="contact-title">
              Let&apos;s build something <em>meaningful.</em>
            </h2>
            <p className="contact-sub">
              Interested in software engineering, backend systems, developer tools and interesting
              technical challenges? Let&apos;s connect.
            </p>
          </div>
        </Reveal>

        <div className="contact-grid">
          <Reveal className="contact-info">
            <div className="contact-email-row">
              <a className="contact-email" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
              <button
                type="button"
                className="copy-btn mono"
                onClick={copy}
                aria-label="Copy email address"
                data-cursor="COPY"
              >
                <Copy aria-hidden="true" /> Copy
              </button>
            </div>

            <div className="contact-status">
              <span className="status-dot" aria-hidden="true" />
              <span>{profile.status}</span>
            </div>

            <ul className="contact-links">
              <li>
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN"
                >
                  <span className="mono cl-key">GitHub</span>
                  <span className="cl-val">
                    {profile.githubHandle} <ArrowUpRight aria-hidden="true" />
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN"
                >
                  <span className="mono cl-key">LinkedIn</span>
                  <span className="cl-val">
                    {profile.linkedinHandle} <ArrowUpRight aria-hidden="true" />
                  </span>
                </a>
              </li>
              <li>
                <a href={profile.phoneHref}>
                  <span className="mono cl-key">Phone</span>
                  <span className="cl-val">{profile.phone}</span>
                </a>
              </li>
              <li>
                <span className="contact-static">
                  <span className="mono cl-key">Location</span>
                  <span className="cl-val">
                    <MapPin aria-hidden="true" /> {profile.location}
                  </span>
                </span>
              </li>
              <li>
                <span className="contact-static">
                  <span className="mono cl-key">Local time</span>
                  <span className="cl-val">
                    <Clock aria-hidden="true" /> {time}
                  </span>
                </span>
              </li>
            </ul>
          </Reveal>

          <Reveal className="contact-form-wrap" delay={0.1}>
            <form className="contact-form" onSubmit={onSubmit}>
              <div className="form-head">
                <h3>Send a message</h3>
                <span className="mono">opens your email app</span>
              </div>
              <label className="field">
                <span>Your name</span>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Name"
                  autoComplete="name"
                />
              </label>
              <label className="field">
                <span>Your email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>
              <label className="field">
                <span>Message</span>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Tell me about the role, project or question."
                />
              </label>
              <div className="form-foot">
                <p className="form-note">
                  This form prepares a message in your own email app. Nothing is sent from this page.
                </p>
                <Magnetic>
                  <button className="btn btn-primary" type="submit" data-cursor="COMPOSE">
                    Open email draft <Send aria-hidden="true" />
                  </button>
                </Magnetic>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
