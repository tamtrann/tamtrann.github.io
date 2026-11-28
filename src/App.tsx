import { useEffect, useRef, useState } from 'react';
import { BASE_TINT, links, operatingPrinciple, projects } from './content/site';
import type { LetterScene } from './scene/LetterScene';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<LetterScene | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const tintRef = useRef(BASE_TINT);

  // One persistent 3D scene behind the whole page.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const root = document.documentElement;
    const sections = [...document.querySelectorAll<HTMLElement>('[data-formation]')];
    if (window.matchMedia('(hover: none)').matches) root.classList.add('has-touch');
    // Content renders after load, so honour a #section link once it exists.
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView();

    // three.js loads in its own chunk so the text paints first.
    let disposed = false;
    let scene: LetterScene | null = null;
    import('./scene/LetterScene')
      .then(({ LetterScene }) => {
        if (disposed) return;
        scene = new LetterScene(canvas, sections, reducedMotion());
        sceneRef.current = scene;
        scene.setTint(tintRef.current);
        root.classList.add('has-3d');
      })
      .catch((error) => {
        console.warn('3D letters unavailable, showing the text title.', error);
        root.classList.add('no-3d');
      });
    return () => {
      disposed = true;
      scene?.dispose();
      sceneRef.current = null;
      root.classList.remove('has-3d');
    };
  }, []);

  // Smooth scrolling, skipped when the visitor prefers reduced motion.
  useEffect(() => {
    if (reducedMotion()) return;
    let destroyed = false;
    let lenis: { destroy(): void } | undefined;
    import('lenis').then(({ default: Lenis }) => {
      if (!destroyed) lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 });
    });
    return () => {
      destroyed = true;
      lenis?.destroy();
    };
  }, []);

  // The project crossing the middle of the viewport tints the letters and its own title.
  useEffect(() => {
    const rows = [...document.querySelectorAll<HTMLElement>('[data-project]')];
    const visible = new Set<number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = Number((entry.target as HTMLElement).dataset.project);
          if (entry.isIntersecting) visible.add(index);
          else visible.delete(index);
        }
        setActive(visible.size ? Math.min(...visible) : null);
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const tint = active === null ? BASE_TINT : projects[active].tint;
    tintRef.current = tint;
    sceneRef.current?.setTint(tint);
    document.documentElement.style.setProperty('--active', tint);
  }, [active]);

  return (
    <>
      <canvas ref={canvasRef} className="stage" aria-hidden="true" />
      <a className="skip-link" href="#work">Skip to work</a>

      <header className="site-header">
        <a className="wordmark" href="#top">Tam Tran</a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main>
        <section className="hero" id="top" data-formation="hero" aria-labelledby="hero-title">
          <h1 id="hero-title" className="hero-title">Tam Tran</h1>
          <div className="hero-foot">
            <p className="lead">
              Frontend lead in Ho Chi Minh City. I build interfaces, lead a team, and make short videos about the web.
            </p>
            <p className="hint" aria-hidden="true">
              <span className="hint-mouse">Push the letters</span>
              <span className="hint-touch">Tap the letters</span>
            </p>
          </div>
        </section>

        <section className="work" id="work" data-formation="work" aria-labelledby="work-title">
          <h2 id="work-title" className="display">Work</h2>
          <ol className="projects">
            {projects.map((project, index) => {
              const expanded = open === index;
              return (
                <li
                  key={project.slug}
                  className="project"
                  data-project={index}
                  data-active={active === index || undefined}
                  style={{ '--tint': project.tint } as React.CSSProperties}
                >
                  <button
                    className="project-head"
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`${project.slug}-panel`}
                    onClick={() => setOpen(expanded ? null : index)}
                  >
                    <span className="project-title">{project.title}</span>
                    <span className="project-meta">
                      {project.kind} · {project.year}
                    </span>
                  </button>
                  <div className="project-panel" id={`${project.slug}-panel`} data-open={expanded || undefined}>
                    <div className="project-panel-inner" inert={!expanded}>
                      <p>{project.summary}</p>
                      <ul className="project-links">
                        {project.links.map((link) => (
                          <li key={link.href}>
                            <a href={link.href} target="_blank" rel="noreferrer">
                              {link.label}
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="about" id="about" data-formation="about" aria-labelledby="about-title">
          <h2 id="about-title" className="sr-only">About</h2>
          <p className="statement">
            I’m Tam
            <img
              className="statement-portrait"
              src="/portrait-400.webp"
              srcSet="/portrait-400.webp 400w, /portrait-800.webp 800w"
              sizes="12vw"
              width="400"
              height="410"
              alt="Tam Tran, smiling, wearing glasses and a cream T-shirt."
              loading="lazy"
              decoding="async"
            />
            , a frontend lead who cares how things move, and how teams work.
          </p>
          <div className="about-notes">
            <div>
              <h3>Now</h3>
              <p>Making What the Frontend: one web experiment per Short, each one free to try and read.</p>
            </div>
            <div>
              <h3>Thinking about</h3>
              <p>Building software thoughtfully, leading a team, working with AI, and the books and films that stay with me.</p>
            </div>
          </div>
          <figure className="principle" aria-labelledby="principle-title">
            <h3 id="principle-title">Operating principle</h3>
            <blockquote>
              {operatingPrinciple.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </blockquote>
          </figure>
        </section>

        <section className="contact" id="contact" data-formation="contact" aria-labelledby="contact-title">
          <h2 id="contact-title" className="display">Say hello</h2>
          <ul className="contact-links">
            <li>
              <a className="contact-link" href={links.linkedin} target="_blank" rel="noreferrer">
                LinkedIn<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a className="contact-link" href={links.facebook} target="_blank" rel="noreferrer">
                Facebook<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a className="contact-link" href={links.github} target="_blank" rel="noreferrer">
                GitHub<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a className="contact-link" href={links.tiktok} target="_blank" rel="noreferrer">
                TikTok<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>
          <footer className="site-footer">
            <span>© 2026 Tam Tran</span>
            <span>Ho Chi Minh City</span>
          </footer>
        </section>
      </main>
    </>
  );
}
