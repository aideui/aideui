import { useEffect, useRef } from "react";

export function TaskOrb({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof CanvasRenderingContext2D === "undefined") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 208 * scale;
    canvas.height = 122 * scale;
    ctx.scale(scale, scale);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Rotate a fixed cloud of points in 3D. The projected rim is denser than the centre.
    let seed = 42;
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const points = Array.from({ length: 4400 }, () => {
      const y = rand() * 2 - 1,
        a = rand() * Math.PI * 2,
        r = Math.sqrt(1 - y * y);
      return { x: r * Math.cos(a), y, z: r * Math.sin(a), size: rand() * 0.85 + 0.42, phase: rand() * 6.28 };
    });
    let id = 0,
      last = -100;
    function draw(now: number) {
      if (!ctx || !canvas) return;
      if (!media.matches) id = requestAnimationFrame(draw);
      if (now - last < 40) return;
      last = now;
      const t = media.matches ? 0 : now / 1000,
        angle = t * (active ? 0.5 : 0.11),
        c = Math.cos(angle),
        s = Math.sin(angle);
      ctx.clearRect(0, 0, 208, 122);
      ctx.fillStyle = getComputedStyle(canvas).color;
      for (const p of points) {
        const x = c * p.x + s * p.z,
          z = c * p.z - s * p.x;
        const radius = 98 + Math.sin(t * 1.6 + p.phase) * (active ? 4 : 0.95);
        ctx.globalAlpha = (0.07 + 0.55 * Math.pow(1 - Math.abs(z), 5)) * (0.74 + 0.26 * Math.cos(t + p.phase));
        ctx.fillRect(104 + x * radius, 105 + p.y * radius, p.size, p.size);
      }
    }
    function restart() {
      cancelAnimationFrame(id);
      last = -100;
      draw(performance.now());
    }
    media.addEventListener("change", restart);
    restart();
    return () => {
      cancelAnimationFrame(id);
      media.removeEventListener("change", restart);
    };
  }, [active]);
  return (
    <canvas ref={ref} aria-hidden className="pointer-events-none mx-auto -mb-1 h-[122px] w-[208px] text-foreground" />
  );
}
