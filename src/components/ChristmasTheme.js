'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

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

function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;

    const makeFlake = (startAnywhere) => ({
      x: Math.random() * width,
      y: startAnywhere ? Math.random() * height : -10,
      r: 1.2 + Math.random() * 2.8,
      speed: 0.4 + Math.random() * 1.1,
      drift: Math.random() * Math.PI * 2,
      sway: 0.3 + Math.random() * 0.7,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 640 ? 45 : 90;
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed;
        f.drift += 0.01;
        f.x += Math.sin(f.drift) * f.sway;
        if (f.y > height + 10) Object.assign(f, makeFlake(false));
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fill();
        // A faint warm edge keeps white flakes visible on the cream background
        ctx.strokeStyle = 'rgba(120,60,30,0.22)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      frame = requestAnimationFrame(draw);
    };

    // Pause while the tab is hidden to save battery
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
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

  if (!active) return null;

  return (
    <>
      <FestiveLights />
      <Snowfall />
      <Greeting />
    </>
  );
}
