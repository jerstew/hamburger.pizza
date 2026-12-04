import { useEffect, useRef } from "react";
import styles from "../styles/Home.module.css";

type Burger = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  hue: number;
  squash: number; // 0..1, decays after a wall hit
  trail: { x: number; y: number }[];
  lastHitX: number;
  lastHitY: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  life: number; // seconds remaining
  size: number;
  hue: number;
};

const MAX_BURGERS = 12;
const TRAIL_LENGTH = 7;
const TRAIL_EVERY = 0.045; // seconds between trail samples
const CORNER_WINDOW = 0.09; // seconds: both walls hit within this = corner
const STORAGE_KEY = "hamburger.pizza:corners";

export default function Bouncer({ src }: { src: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const speedScale = reduceMotion ? 0.35 : 1;

    const img = new Image();
    img.src = src;

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const b of burgers) {
        b.x = Math.min(Math.max(b.x, 0), Math.max(0, width - b.size));
        b.y = Math.min(Math.max(b.y, 0), Math.max(0, height - b.size));
      }
    };

    const burgers: Burger[] = [];
    const particles: Particle[] = [];

    const spawn = (x?: number, y?: number) => {
      const size = Math.round(
        Math.min(140, Math.max(72, Math.min(width, height) * 0.16)) *
          (burgers.length ? 0.55 + Math.random() * 0.35 : 1)
      );
      const angle = Math.PI / 4 + (Math.random() - 0.5) * 0.5;
      const speed = (140 + Math.random() * 60) * speedScale;
      burgers.push({
        x: Math.min(Math.max((x ?? width / 2) - size / 2, 0), width - size),
        y: Math.min(Math.max((y ?? height / 3) - size / 2, 0), height - size),
        vx: speed * Math.cos(angle) * (Math.random() < 0.5 ? -1 : 1),
        vy: speed * Math.sin(angle) * (Math.random() < 0.5 ? -1 : 1),
        size,
        hue: Math.floor(Math.random() * 360),
        squash: 0,
        trail: [],
        lastHitX: -1,
        lastHitY: -1,
      });
    };

    let corners = 0;
    try {
      corners = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) || 0;
    } catch {
      /* storage unavailable; count for this visit only */
    }
    const showCount = () => {
      if (counterRef.current) {
        counterRef.current.textContent = corners
          ? `corners witnessed: ${corners}`
          : "";
      }
    };
    showCount();

    let bannerTimer: number | undefined;
    const celebrate = (b: Burger) => {
      corners += 1;
      try {
        localStorage.setItem(STORAGE_KEY, String(corners));
      } catch {
        /* ignore */
      }
      showCount();
      const cx = b.x + b.size / 2;
      const cy = b.y + b.size / 2;
      const count = reduceMotion ? 8 : 28;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 120 + Math.random() * 320;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 120,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
          life: 1.4 + Math.random() * 0.8,
          size: 14 + Math.random() * 22,
          hue: Math.floor(Math.random() * 360),
        });
      }
      const banner = bannerRef.current;
      if (banner) {
        banner.classList.remove(styles.bannerShow);
        void banner.offsetWidth; // restart the CSS animation
        banner.classList.add(styles.bannerShow);
        window.clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(
          () => banner.classList.remove(styles.bannerShow),
          2200
        );
      }
    };

    const drawBurger = (
      x: number,
      y: number,
      size: number,
      hue: number,
      alpha: number,
      squashX = 1,
      squashY = 1,
      rot = 0
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.filter = hue ? `hue-rotate(${hue}deg)` : "none";
      ctx.translate(x + size / 2, y + size / 2);
      if (rot) ctx.rotate(rot);
      ctx.scale(squashX, squashY);
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
    };

    let last = performance.now();
    let clock = 0;
    let trailClock = 0;
    let raf = 0;

    const frame = (now: number) => {
      // Clamp dt so a backgrounded tab doesn't teleport everything.
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      trailClock += dt;
      const sampleTrail = trailClock >= TRAIL_EVERY;
      if (sampleTrail) trailClock = 0;

      ctx.clearRect(0, 0, width, height);

      for (const b of burgers) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        let hit = false;

        if (b.x <= 0 || b.x + b.size >= width) {
          b.x = b.x <= 0 ? 0 : width - b.size;
          b.vx = b.x === 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
          b.lastHitX = clock;
          hit = true;
        }
        if (b.y <= 0 || b.y + b.size >= height) {
          b.y = b.y <= 0 ? 0 : height - b.size;
          b.vy = b.y === 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
          b.lastHitY = clock;
          hit = true;
        }
        if (hit) {
          b.hue = (b.hue + 47 + Math.random() * 90) % 360;
          b.squash = 1;
          if (
            b.lastHitX >= 0 &&
            b.lastHitY >= 0 &&
            Math.abs(b.lastHitX - b.lastHitY) <= CORNER_WINDOW
          ) {
            b.lastHitX = b.lastHitY = -1;
            celebrate(b);
          }
        }
        b.squash = Math.max(0, b.squash - dt * 6);

        if (sampleTrail && !reduceMotion) {
          b.trail.unshift({ x: b.x, y: b.y });
          if (b.trail.length > TRAIL_LENGTH) b.trail.pop();
        }
      }

      if (img.complete && img.naturalWidth) {
        // Ghost trails first, so the live burgers sit on top.
        for (const b of burgers) {
          b.trail.forEach((p, i) => {
            const t = 1 - (i + 1) / (TRAIL_LENGTH + 1);
            drawBurger(p.x, p.y, b.size, b.hue, 0.09 * t);
          });
        }
        for (const b of burgers) {
          const s = b.squash * 0.14;
          drawBurger(b.x, b.y, b.size, b.hue, 0.9, 1 + s, 1 - s);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.vy += 520 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          drawBurger(
            p.x - p.size / 2,
            p.y - p.size / 2,
            p.size,
            p.hue,
            Math.min(1, p.life),
            1,
            1,
            p.rot
          );
        }
      }

      raf = requestAnimationFrame(frame);
    };

    const onPointer = (e: PointerEvent) => {
      if (burgers.length >= MAX_BURGERS) burgers.splice(1, 1);
      spawn(e.clientX, e.clientY);
    };

    resize();
    spawn();
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onPointer);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(bannerTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [src]);

  return (
    <>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div ref={bannerRef} className={styles.banner} aria-hidden="true">
        CORNER!
      </div>
      <footer className={styles.footer}>
        <span>hamburger.pizza</span>
        <span ref={counterRef} className={styles.counter} />
      </footer>
    </>
  );
}
