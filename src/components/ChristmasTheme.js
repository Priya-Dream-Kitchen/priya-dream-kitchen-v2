'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useOfferActive } from '../lib/offer';

const noopSubscribe = () => () => {};

// The Christmas look runs from 1 to 25 December (visitor's local time) and
// switches itself off on the 26th, with no redeploy needed.
// Add ?christmas to the URL to preview it on any other day.
function isChristmasSeason() {
  if (new URLSearchParams(window.location.search).has('christmas')) return true;
  const now = new Date();
  return now.getMonth() === 11 && now.getDate() <= 25;
}

const BULB_COLOURS = ['#B81D2C', '#EFAE4A', '#1F7A4D', '#F8F0E2'];

// ---------- Realistic snow ----------
// Flakes live at different depths: far ones are tiny, faint and slow; near ones are
// larger, softer and faster, and a few of the nearest are real six-armed crystals that
// tumble as they fall. A slowly changing wind pushes the whole snowfall in gusts.

const SPRITE = 64; // flake images are drawn once at this size, then scaled

// A soft, glowing flake: bright core fading out, with a faint shadow so it reads on cream
function makeSoftSprite(blur) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE;
  const g = c.getContext('2d');
  const mid = SPRITE / 2;

  const shadow = g.createRadialGradient(mid, mid + 1, 0, mid, mid + 1, mid);
  shadow.addColorStop(0, 'rgba(80,55,40,0.22)');
  shadow.addColorStop(1, 'rgba(80,55,40,0)');
  g.fillStyle = shadow;
  g.fillRect(0, 0, SPRITE, SPRITE);

  const core = g.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.8);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(blur ? 0.15 : 0.45, 'rgba(255,255,255,0.95)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core;
  g.fillRect(0, 0, SPRITE, SPRITE);
  return c;
}

// A six-armed ice crystal with side branches, each one slightly different
function makeCrystalSprite(seed) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE;
  const g = c.getContext('2d');
  const mid = SPRITE / 2;
  const arm = SPRITE * 0.42;
  const branches = 2 + (seed % 2);
  const branchAngle = 0.5 + (seed % 3) * 0.12;

  g.translate(mid, mid);
  g.lineCap = 'round';

  const drawArms = (colour, width) => {
    g.strokeStyle = colour;
    g.lineWidth = width;
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((Math.PI / 3) * i);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -arm);
      for (let b = 1; b <= branches; b++) {
        const at = -arm * (b / (branches + 1)) - arm * 0.1;
        const len = arm * (0.38 - b * 0.07);
        g.moveTo(0, at);
        g.lineTo(-Math.sin(branchAngle) * len, at - Math.cos(branchAngle) * len);
        g.moveTo(0, at);
        g.lineTo(Math.sin(branchAngle) * len, at - Math.cos(branchAngle) * len);
      }
      g.stroke();
      g.restore();
    }
  };

  drawArms('rgba(80,55,40,0.25)', 4.5); // soft outline for contrast on the light page
  drawArms('rgba(255,255,255,0.97)', 2.2);

  const hub = g.createRadialGradient(0, 0, 0, 0, 0, 6);
  hub.addColorStop(0, 'rgba(255,255,255,1)');
  hub.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hub;
  g.beginPath();
  g.arc(0, 0, 6, 0, Math.PI * 2);
  g.fill();
  return c;
}

function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const sharp = makeSoftSprite(false);
    const blurry = makeSoftSprite(true);
    const crystals = [0, 1, 2, 3].map(makeCrystalSprite);

    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = performance.now();
    let time = 0;

    // depth 0 = far away, 1 = right in front of the viewer
    const makeFlake = (startAnywhere) => {
      const depth = Math.pow(Math.random(), 1.6);
      const isCrystal = depth > 0.55 && Math.random() < 0.45;
      const size = isCrystal ? 12 + depth * 18 : 1.5 + depth * 9;
      return {
        depth,
        size,
        x: Math.random() * (width + 200) - 100,
        y: startAnywhere ? Math.random() * height : -size * 2,
        fall: 18 + depth * 55 + Math.random() * 12, // px per second
        swayAmp: 8 + Math.random() * 22 * (0.4 + depth),
        swayFreq: 0.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.6,
        angle: Math.random() * Math.PI * 2,
        tumble: Math.random() * Math.PI * 2,
        alpha: 0.35 + depth * 0.6,
        sprite: isCrystal
          ? crystals[Math.floor(Math.random() * crystals.length)]
          : depth > 0.85
            ? blurry
            : sharp,
        isCrystal,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(220, (width * height) / 6500));
      flakes = Array.from({ length: count }, () => makeFlake(true));
      // Far flakes first so nearer ones are painted on top
      flakes.sort((a, b) => a.depth - b.depth);
    };

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;

      // Gusty wind: a few slow waves layered together, mostly drifting one way
      const wind =
        14 + Math.sin(time * 0.13) * 22 + Math.sin(time * 0.37 + 1.3) * 10 + Math.sin(time * 0.9) * 4;

      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.phase += f.swayFreq * dt;
        f.y += f.fall * dt;
        f.x += (wind * (0.3 + f.depth) + Math.cos(f.phase) * f.swayAmp * 0.6) * dt;

        if (f.y > height + f.size * 2 || f.x > width + 120 || f.x < -120) {
          const depth = f.depth;
          Object.assign(f, makeFlake(false), { depth });
        }

        const sway = Math.sin(f.phase) * f.swayAmp * 0.35;
        ctx.globalAlpha = f.alpha;

        if (f.isCrystal) {
          f.angle += f.spin * dt;
          f.tumble += dt * 1.2;
          // Squash one axis as the crystal turns, so it looks like it flips in 3D
          const flip = 0.35 + Math.abs(Math.cos(f.tumble)) * 0.65;
          ctx.save();
          ctx.translate(f.x + sway, f.y);
          ctx.rotate(f.angle);
          ctx.scale(1, flip);
          ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        } else {
          const s = f.size * 2.2; // the soft glow extends beyond the flake itself
          ctx.drawImage(f.sprite, f.x + sway - s / 2, f.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    // Pause while the tab is hidden to save battery
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[45] w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}

function FestiveLights() {
  const bulbs = Array.from({ length: 40 }, (_, i) => i);
  return (
    <div className="xmas-lights fixed top-0 inset-x-0 z-[60] h-7 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg className="absolute top-0 left-0 w-full h-4" viewBox="0 0 100 4" preserveAspectRatio="none">
        <path d="M0 0 Q1.25 3 2.5 0 T5 0 T7.5 0 T10 0 T12.5 0 T15 0 T17.5 0 T20 0 T22.5 0 T25 0 T27.5 0 T30 0 T32.5 0 T35 0 T37.5 0 T40 0 T42.5 0 T45 0 T47.5 0 T50 0 T52.5 0 T55 0 T57.5 0 T60 0 T62.5 0 T65 0 T67.5 0 T70 0 T72.5 0 T75 0 T77.5 0 T80 0 T82.5 0 T85 0 T87.5 0 T90 0 T92.5 0 T95 0 T97.5 0 T100 0" fill="none" stroke="#2A1A12" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-around">
        {bulbs.map((i) => (
          <span
            key={i}
            className={`xmas-bulb ${i > 19 ? 'hidden md:block' : ''}`}
            style={{
              '--bulb': BULB_COLOURS[i % BULB_COLOURS.length],
              animationDelay: `${(i % 4) * 0.45}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Greeting() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('xmas-greeting-closed')) return;
    // Appear once the visitor scrolls past the hero, so it never covers the hero buttons
    const onScroll = () => {
      if (window.scrollY > 600) {
        setOpen(true);
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => {
    setOpen(false);
    sessionStorage.setItem('xmas-greeting-closed', '1');
  };

  return (
    <div
      role="status"
      className={`fixed left-4 bottom-4 sm:left-5 sm:bottom-5 z-40 max-w-[calc(100vw-7rem)] sm:max-w-xs bg-accent text-cream rounded-2xl pl-4 pr-10 py-3 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)] border-2 border-marigold/60 transition-all duration-500 ${
        open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
      }`}
    >
      <p className="font-serif text-lg leading-tight">
        <span aria-hidden="true">🎄 </span>Merry Christmas!
      </p>
      <p className="text-sm text-cream/85 mt-0.5">
        Cook a festive Sri Lankan feast with Priya this season.{' '}
        <a href="#booking" onClick={close} className="underline font-semibold text-marigold">
          Book a class
        </a>
      </p>
      <button
        type="button"
        onClick={close}
        tabIndex={open ? 0 : -1}
        aria-label="Close Christmas greeting"
        className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full flex items-center justify-center text-cream/80 hover:text-cream hover:bg-white/10"
      >
        ✕
      </button>
    </div>
  );
}

export default function ChristmasTheme() {
  // Read in the browser so the static site follows today's date, not the build date
  // (the server snapshot is always "off", so the prerendered HTML stays theme-free)
  const active = useSyncExternalStore(noopSubscribe, isChristmasSeason, () => false);

  const offerActive = useOfferActive();

  if (!active) return null;

  return (
    <>
      <FestiveLights />
      <Snowfall />
      {/* The offer pop-up takes the greeting's place while it runs */}
      {!offerActive && <Greeting />}
    </>
  );
}
