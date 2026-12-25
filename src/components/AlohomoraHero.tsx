import { useEffect, useRef } from "react";

export type LandingTimeMode = "day" | "night";

interface Star {
  x: number;
  y: number;
  r: number;
  p: number;
  z: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  z: number;
}

interface Candle {
  x: number;
  y: number;
  z: number;
  p: number;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  p: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  r: number;
}

interface Tower {
  x: number;
  w: number;
  h: number;
}

/**
 * Full-screen interactive Day/Night canvas backdrop for the logged-out landing page.
 * Keeps one stable RAF loop and listener set across mode switches to prevent duplication.
 */
export function LandingMagicCanvas({
  mode,
}: {
  mode: LandingTimeMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<LandingTimeMode>(mode);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    modeRef.current = mode;
    redrawRef.current?.();
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const targetHost = canvas?.parentElement ?? null;
    if (!canvas || !targetHost) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const still =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let raf = 0;
    let last = 0;
    let stars: Star[] = [];
    let clouds: Cloud[] = [];
    let candles: Candle[] = [];
    let flies: Firefly[] = [];
    let sparks: Spark[] = [];
    let towers: Tower[] = [];

    const m = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, active: false };
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);

    function glow(x: number, y: number, r: number, rgb: string, a: number) {
      if (!ctx || r <= 0 || a <= 0) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function resize() {
      if (!ctx || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth || targetHost!.clientWidth;
      H = window.innerHeight || targetHost!.clientHeight;
      if (W <= 0 || H <= 0) return;

      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const small = W < 700;
      stars = Array.from({ length: small ? 110 : 240 }, () => ({
        x: rnd(0, W),
        y: rnd(0, H * 0.75),
        r: rnd(0.3, 1.6),
        p: rnd(0, Math.PI * 2),
        z: rnd(0.2, 1),
      }));

      clouds = Array.from({ length: small ? 5 : 9 }, (_, i) => ({
        x: ((i + rnd(0.1, 0.9)) / (small ? 5 : 9)) * W,
        y: rnd(H * 0.08, H * 0.44),
        scale: rnd(small ? 0.65 : 0.85, small ? 1.05 : 1.55),
        speed: rnd(6, 14),
        z: rnd(0.25, 0.7),
      }));

      const candleCount = small ? 8 : 20;
      candles = Array.from({ length: candleCount }, (_, i) => {
        const x = ((i + rnd(0.2, 0.8)) / candleCount) * W;
        const mid = small || Math.abs(x - W / 2) < W * 0.28;
        return {
          x,
          y: rnd(H * 0.05, H * (mid ? 0.16 : 0.36)),
          z: rnd(0.5, small ? 0.8 : 1.2),
          p: rnd(0, Math.PI * 2),
        };
      });

      flies = Array.from({ length: small ? 20 : 45 }, () => ({
        x: rnd(0, W),
        y: rnd(H * 0.55, H),
        vx: 0,
        vy: 0,
        p: rnd(0, Math.PI * 2),
      }));

      const u = Math.min(W, 900) / 900;
      const cx = W * 0.5;
      const towerSpecs: Array<[number, number, number]> = [
        [-330, 150, 46],
        [-270, 215, 34],
        [-205, 130, 70],
        [-125, 250, 44],
        [-60, 180, 90],
        [40, 290, 50],
        [105, 195, 80],
        [190, 240, 36],
        [250, 140, 75],
        [320, 185, 40],
      ];
      towers = towerSpecs.map(([dx, h, w]) => ({
        x: cx + dx * u * 1.15,
        w: w * u,
        h: h * Math.min(u + 0.25, 1) * Math.min(H / 800, 1),
      }));

      if (m.sx === 0 && m.sy === 0) {
        m.sx = W / 2;
        m.sy = H / 2;
      }

      draw(performance.now());
    }

    function drawHills(base: number, amp: number, color: string, shift: number, seed: number) {
      if (!ctx) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-60, H);
      for (let x = -60; x <= W + 60; x += 20) {
        ctx.lineTo(
          x + shift,
          base + Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2) * amp * 0.4,
        );
      }
      ctx.lineTo(W + 60, H);
      ctx.closePath();
      ctx.fill();
    }

    function drawCloud(x: number, y: number, s: number) {
      if (!ctx) return;
      ctx.save();
      ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
      ctx.beginPath();
      ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
      ctx.arc(x + 22 * s, y - 8 * s, 26 * s, 0, Math.PI * 2);
      ctx.arc(x + 48 * s, y - 2 * s, 20 * s, 0, Math.PI * 2);
      ctx.arc(x + 64 * s, y + 6 * s, 14 * s, 0, Math.PI * 2);
      ctx.arc(x - 18 * s, y + 6 * s, 15 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawCastle(shift: number, t: number, isNight: boolean) {
      if (!ctx) return;
      const base = H * 0.86;
      const castleFill = isNight ? "#0b0d20" : "#251c48"; // Solid deep blue-purple in day, dark indigo at night

      towers.forEach((o, i) => {
        const x = o.x + shift - o.w / 2;
        const top = base - o.h;

        ctx.fillStyle = castleFill;
        ctx.fillRect(x, top, o.w, o.h + 40);
        ctx.beginPath();
        ctx.moveTo(x - 4, top);
        ctx.lineTo(x + o.w / 2, top - o.w * 1.3);
        ctx.lineTo(x + o.w + 4, top);
        ctx.closePath();
        ctx.fill();

        for (let k = 0; k < 3; k++) {
          const wx = x + o.w * (0.25 + 0.25 * ((i + k) % 3));
          const wy = top + 16 + k * Math.max(o.h / 4, 18);
          const near = Math.max(0, 1 - Math.hypot(wx - m.sx, wy - m.sy) / 220);
          const a = 0.35 + near * 0.65 + Math.sin(t * 2 + i + k) * 0.08;
          glow(wx, wy + 3, 9 + near * 10, isNight ? "255,180,70" : "255,140,10", a * 0.55);
          ctx.fillStyle = isNight
            ? `rgba(255,205,110,${a})`
            : `rgba(255,172,38,${Math.min(1, a + 0.15)})`;
          ctx.fillRect(wx - 1.5, wy, 3, 7);
        }
      });
    }

    function burst(x: number, y: number, n: number, speed: number) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2);
        const s = rnd(0.2, speed);
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 1,
          r: rnd(0.8, 2.4),
        });
      }
      if (sparks.length > 400) sparks.splice(0, sparks.length - 400);
    }

    function draw(ms: number) {
      if (!ctx) return;
      const isNight = modeRef.current === "night";
      const t = ms / 1000;
      const k = Math.max(0, Math.min((ms - last) / 16.7, 3)) || 1;
      last = ms;

      if (!m.active) {
        m.x = W * (0.5 + Math.sin(t * 0.35) * 0.3);
        m.y = H * (0.45 + Math.sin(t * 0.6) * 0.15);
      }
      m.sx += (m.x - m.sx) * 0.09 * k;
      m.sy += (m.y - m.sy) * 0.09 * k;
      const ox = m.sx / W - 0.5 || 0;
      const oy = m.sy / H - 0.5 || 0;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (isNight) {
        sky.addColorStop(0, "#05061a");
        sky.addColorStop(0.6, "#151a45");
        sky.addColorStop(1, "#2b2350");
      } else {
        // Warm sunlit parchment sky (no blue sky)
        sky.addColorStop(0, "#fffdf8");
        sky.addColorStop(0.55, "#faf3e4");
        sky.addColorStop(1, "#f2e2c6");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (isNight) {
        // Twinkling white stars + moon
        stars.forEach((s) => {
          ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * s.z + s.p));
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(s.x - ox * 30 * s.z, s.y - oy * 20 * s.z, s.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;

        const mx = W * 0.82 - ox * 18;
        const my = H * 0.18 - oy * 12;
        const mr = Math.min(W, H) * 0.06;
        glow(mx, my, mr * 4, "190,200,255", 0.28);
        ctx.fillStyle = "#eef0ff";
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sun + soft white clouds in Day mode
        const sx = W * 0.82 - ox * 18;
        const sy = H * 0.18 - oy * 12;
        const sr = Math.min(W, H) * 0.06;
        glow(sx, sy, sr * 4.2, "255,196,82", 0.42);
        glow(sx, sy, sr * 2.1, "255,228,132", 0.55);
        ctx.fillStyle = "#fff2b2";
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();

        clouds.forEach((c) => {
          const cx = ((c.x + (still ? 0 : t * c.speed) - ox * 24 * c.z) % (W + 240)) - 120;
          const cy = c.y - oy * 14 * c.z;
          drawCloud(cx, cy, c.scale);
        });
      }

      // Layered hills + castle silhouette
      drawHills(H * 0.74, 38, isNight ? "#191c40" : "#382f68", -ox * 25, 1);
      drawCastle(-ox * 45, t, isNight);
      drawHills(H * 0.87, 22, isNight ? "#080a19" : "#1c153a", -ox * 65, 4);

      for (let i = 0; i < 3; i++) {
        const fx = ((t * (8 + i * 5) + i * W * 0.4) % (W * 1.6)) - W * 0.3;
        glow(
          fx,
          H * (0.84 + i * 0.05),
          Math.max(W * 0.22, 160),
          isNight ? "150,160,220" : "255,214,176",
          isNight ? 0.09 : 0.16,
        );
      }

      // Candles
      candles.forEach((c) => {
        let x = c.x - ox * 60 * c.z;
        let y = c.y + Math.sin(t * 1.2 + c.p) * 9 * c.z - oy * 35 * c.z;
        const dx = x - m.sx;
        const dy = y - m.sy;
        const d = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - d / 160) * 45;
        x += (dx / d) * push;
        y += (dy / d) * push;

        const h = 26 * c.z;
        const f = Math.sin(t * 9 + c.p) * 1.2;

        if (isNight) {
          glow(x, y - 6, 32 * c.z, "255,170,60", 0.38);
          ctx.fillStyle = "#e8dcc0";
          ctx.fillRect(x - 3 * c.z, y, 6 * c.z, h);
          ctx.fillStyle = "#ffd27a";
          ctx.beginPath();
          ctx.ellipse(x + f * 0.4, y - 6 * c.z, 2.8 * c.z, (7 + f) * c.z, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          glow(x, y - 6, 26 * c.z, "230,115,0", 0.28);
          ctx.fillStyle = "#f2c679";
          ctx.strokeStyle = "#6e3500";
          ctx.lineWidth = 1.2;
          ctx.fillRect(x - 3 * c.z, y, 6 * c.z, h);
          ctx.strokeRect(x - 3 * c.z, y, 6 * c.z, h);

          ctx.fillStyle = "#ff8400";
          ctx.strokeStyle = "#7a3200";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(x + f * 0.4, y - 6 * c.z, 3 * c.z, (7.2 + f) * c.z, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      // Fireflies
      flies.forEach((f) => {
        const dx = m.sx - f.x;
        const dy = m.sy - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const pull = m.active && d < 230 ? 0.05 : 0;
        f.vx = (f.vx + ((dx / d) * pull + Math.sin(t + f.p) * 0.015) * k) * 0.97;
        f.vy = (f.vy + ((dy / d) * pull + Math.cos(t * 0.8 + f.p) * 0.015) * k) * 0.97;
        f.x = (f.x + f.vx * k + W) % W;
        f.y = (f.y + f.vy * k + H) % H;
        const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 2 + f.p));

        if (isNight) {
          glow(f.x, f.y, 8, "255,230,140", a);
        } else {
          glow(f.x, f.y, 9, "230,115,0", a * 0.55);
          ctx.fillStyle = `rgba(255,145,0,${Math.min(1, a + 0.25)})`;
          ctx.strokeStyle = `rgba(110,45,0,${Math.min(1, a + 0.2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(f.x, f.y, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      if (!still && m.active && Math.hypot(m.x - m.px, m.y - m.py) > 4) {
        burst(m.sx, m.sy, 2, 1.2);
        m.px = m.x;
        m.py = m.y;
      }

      // Wand trail & spell burst: 'lighter' in Night mode, 'source-over' with darker edge in Day mode
      ctx.globalCompositeOperation = isNight ? "lighter" : "source-over";
      sparks = sparks.filter((s) => s.life > 0);
      sparks.forEach((s) => {
        s.x += s.vx * k;
        s.y += s.vy * k;
        s.vy += 0.03 * k;
        s.life -= 0.018 * k;
        const life = Math.max(s.life, 0);
        if (isNight) {
          glow(s.x, s.y, s.r * 3.5, "255,215,130", life);
        } else {
          glow(s.x, s.y, s.r * 3.2, "235,120,0", life * 0.45);
          ctx.fillStyle = `rgba(255,148,12,${life})`;
          ctx.strokeStyle = `rgba(107,45,0,${life * 0.9})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(s.x, s.y, Math.max(1.4, s.r), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      if (isNight) {
        glow(m.sx, m.sy, 110, "255,215,140", 0.22);
        glow(m.sx, m.sy, 14, "255,250,220", 0.95);
      } else if (m.active) {
        glow(m.sx, m.sy, 72, "245,140,12", 0.24);
        ctx.fillStyle = "#ff9d00";
        ctx.strokeStyle = "#6e3200";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(m.sx, m.sy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";

      if (!still) raf = window.requestAnimationFrame(draw);
    }

    function handleMove(e: PointerEvent) {
      if (still) return;
      m.x = e.clientX;
      m.y = e.clientY;
      m.active = true;
    }

    function handleDown(e: PointerEvent) {
      if (still) return;
      handleMove(e);
      burst(m.x, m.y, 70, 5);
    }

    function handleLeave() {
      m.active = false;
    }

    function handleVisibility() {
      window.cancelAnimationFrame(raf);
      if (!document.hidden && !still) {
        last = 0;
        raf = window.requestAnimationFrame(draw);
      }
    }

    redrawRef.current = () => {
      if (still) draw(performance.now());
    };

    targetHost.addEventListener("pointermove", handleMove);
    targetHost.addEventListener("pointerdown", handleDown);
    targetHost.addEventListener("pointerleave", handleLeave);

    window.addEventListener("resize", resize);
    const ro = new ResizeObserver(resize);
    ro.observe(targetHost);
    document.addEventListener("visibilitychange", handleVisibility);

    resize();
    handleVisibility();

    return () => {
      redrawRef.current = null;
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      targetHost.removeEventListener("pointermove", handleMove);
      targetHost.removeEventListener("pointerdown", handleDown);
      targetHost.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 block h-full w-full"
    />
  );
}

export default LandingMagicCanvas;
