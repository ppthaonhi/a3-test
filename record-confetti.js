"use strict";

// An achievement is announced by the score itself. This layer is purely decorative.
function celebrateSpeedRecord() {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = () => !motion.matches && !document.hidden && document.body.dataset.page === "speed";
  if (!visible() || document.getElementById("speed-confetti")) return;
  const readout = document.getElementById("speed-bpm")?.getBoundingClientRect();
  if (!readout?.width) return;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = innerWidth, h = innerHeight;
  const scale = Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.id = "speed-confetti";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90";
  document.body.append(canvas);

  const theme = getComputedStyle(canvas);
  const colors = ["--galaxy-blue", "--moonlite-mauve", "--aqua", "--cosmic-sky", "--mauve-deep"]
    .map(name => theme.getPropertyValue(name).trim());
  const random = (low, high) => low + Math.random() * (high - low);
  const originY = readout.top + readout.height * 0.55;
  const pieces = Array.from({length:w < 600 ? 50 : 88}, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const x = side > 0 ? readout.right : readout.left;
    const reach = Math.min(520, side > 0 ? w - x : x);
    return {
      x, spread:side * reach * random(-0.13, 0.94),
      lift:random(0.55, 1.45) * Math.min(h, originY * 3.6),
      delay:random(0, 0.095), size:random(6, 13),
      phase:random(0, 2 * Math.PI), spin:side * random(4, 10),
      color:colors[i % colors.length]
    };
  });

  let frame;
  function clear() {
    cancelAnimationFrame(frame);
    canvas.remove();
    document.removeEventListener("visibilitychange", clear);
    window.removeEventListener("pagehide", clear);
    window.removeEventListener("resize", clear);
  }

  const start = performance.now();
  function draw(now) {
    const elapsed = (now - start) / 1000;
    if (!visible() || elapsed >= 2.15) return clear();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = Math.min(1, (2.15 - elapsed) / 0.4);
    for (const p of pieces) {
      const t = elapsed - p.delay;
      if (t < 0) continue;
      // Linear drag slows the burst and lets gravity pull each strip into a gentle fall.
      const drag = 1 - Math.exp(-2 * t);
      const angle = p.phase + p.spin * t;
      const x = p.x + drag * (p.spread + Math.sin(angle) * 12);
      const y = originY + 0.95 * h * t - (p.lift + 0.95 * h) * drag / 2;
      ctx.setTransform(scale, 0, 0, scale, x * scale, y * scale);
      ctx.rotate(angle);
      const thickness = p.size * (0.1 + 0.36 * Math.abs(Math.cos(angle * 1.6)));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -thickness / 2, p.size, thickness);
    }
    frame = requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange", clear);
  window.addEventListener("pagehide", clear);
  window.addEventListener("resize", clear);
  frame = requestAnimationFrame(draw);
}
