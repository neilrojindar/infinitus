import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Menu, MoveUpRight, X } from "lucide-react";
import { InfinityRibbon } from "./components/InfinityRibbon";

// Self-hosted from public/. Was hotlinked off an AI-video tool's per-user CDN bucket
// at 14MB/9.4Mbps; re-encoded to 2MB (CRF 26, SSIM 0.987) and served from our own
// origin so the hero can't break when someone else's bucket changes.
const VIDEO_URL = "/hero.mp4";
const STARS = Array.from({ length: 110 }, (_, index) => ({ left: `${(index * 47.3) % 100}%`, top: `${(index * 71.7) % 100}%`, size: 1 + ((index * 13) % 8) / 4, delay: `${(index * 0.19) % 4}s` }));

function StarField() { return <div className="star-field" aria-hidden="true">{STARS.map((star, index) => <span key={index} className="star" style={{ left: star.left, top: star.top, width: star.size, height: star.size, animationDelay: star.delay }} />)}</div>; }

function OrbitCaption() {
  const caption = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let queued = false;
    const update = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        if (caption.current) caption.current.style.opacity = String(Math.min(1, progress * 5));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <div ref={caption} className="orbit-caption"><span>∞</span> still becoming</div>;
}

function GlassButton({ children, href = "#work", large = false }: { children: React.ReactNode; href?: string; large?: boolean }) { return <a href={href} className={`glass-button ${large ? "glass-button-large" : ""}`}>{children}<ArrowUpRight size={large ? 19 : 15} strokeWidth={1.5} /></a>; }

function Nav() {
  const [open, setOpen] = useState(false); const links = [["Origin", "#about"], ["Orbit", "#work"], ["Signal", "#journal"], ["Reach", "#contact"]];
  return <header className="nav-shell"><nav className="nav-bar" aria-label="Primary navigation"><a href="#home" className="wordmark">infinitus<span>✳</span></a><div className="nav-links">{links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}</div><div className="nav-action"><GlassButton href="#contact">Enter the orbit</GlassButton></div><button className="menu-toggle" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X size={24} /> : <Menu size={24} />}</button></nav><div className={`mobile-menu ${open ? "is-open" : ""}`}>{links.map(([label, href]) => <a key={label} href={href} onClick={() => setOpen(false)}>{label}<ArrowUpRight size={18} /></a>)}<GlassButton href="#contact" large>Enter the orbit</GlassButton></div></header>;
}

function PlaceholderSection({ id, eyebrow, title, body, children }: { id: string; eyebrow: string; title: string; body: string; children?: React.ReactNode }) { return <section id={id} className="content-section"><div className="section-copy"><p className="section-eyebrow">{eyebrow}</p><h2>{title}</h2><p className="section-body">{body}</p></div>{children}</section>; }

export default function App() {
  const [loaded, setLoaded] = useState(false); const reduceMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  return <main className="site-shell"><StarField /><div className="hero-media" aria-hidden="true"><video autoPlay muted loop playsInline preload="auto" onCanPlay={() => setLoaded(true)} className={loaded ? "is-loaded" : ""}><source src={VIDEO_URL} type="video/mp4" /></video><div className="hero-shade" /></div><InfinityRibbon reduceMotion={reduceMotion} /><OrbitCaption /><Nav /><section id="home" className="hero-section"><div className="hero-content"><p className="hero-kicker">A portfolio in continuous motion <span>·</span> BITS Pilani, Goa</p><h1 className="hero-title">Curiosity <em>Made</em> the Cat<span>.</span></h1><p className="hero-subtitle">I’m a curious Electronics &amp; Instrumentation Engineering student exploring the space where artificial intelligence, machine learning, finance, and electronics core meet.</p><GlassButton href="#about" large>Enter the orbit</GlassButton></div><div className="hero-foot"><span>Scroll to explore</span><ArrowDownRight size={18} /><span className="hero-line" /></div></section><div className="content-world"><PlaceholderSection id="about" eyebrow="Origin" title="A mind in constant orbit." body="I’m building a life around questions: how systems behave, how ideas compound, and how technology can make the impossible feel close. Infinitus is the living record of that curiosity." /><PlaceholderSection id="work" eyebrow="Orbit" title="Experiments, signals, and things in progress." body="A growing collection of projects across AI, machine learning, finance, and electronic systems. The work is still forming; the direction is intentionally open."><div className="orbit-list"><span>AI / ML</span><span>Finance</span><span>Electronics</span><span>Research</span></div></PlaceholderSection><PlaceholderSection id="journal" eyebrow="Signal" title="Notes from the edge of understanding." body="Thoughts, field notes, and unfinished ideas—kept here as a way to notice patterns before they become plans."><div className="note-placeholder"><span>Journal opens as the years accumulate.</span><ArrowUpRight size={20} /></div></PlaceholderSection><PlaceholderSection id="experience" eyebrow="Trajectory" title="The path is still being drawn." body="Experience and milestones will appear here as they happen. For now, this is a deliberate pause between where I am and where I’m going." /><section id="contact" className="contact-section"><p className="section-eyebrow">Reach</p><h2>Let’s follow the thread.</h2><p>Have a question, a strange idea, or a problem worth circling? Send a signal.</p><a className="contact-link" href="mailto:neilrojindar@gmail.com">neilrojindar@gmail.com <MoveUpRight size={20} /></a></section><footer className="site-footer"><span>infinitus✳</span><span>Curiosity, without end.</span><span>© 2026</span></footer></div></main>;
}
