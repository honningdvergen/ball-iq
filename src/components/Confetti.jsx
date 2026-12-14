import { useEffect, useRef } from 'react';

// `delay` (ms): wait before the first piece falls. Where confetti stays (rare wins only,
// motion batch E, 14 Dec 2026), a host starts it as its result card lands, not with it.
export function Confetti({ delay = 0 } = {}) {
  const canvasRef = useRef(null);
  useEffect(() => {
    // Honor prefers-reduced-motion (vestibular disorders / migraine): skip the
    // full-viewport confetti animation entirely. (medical, accessibility.)
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    // visualViewport reflects the actual visible area (excludes a collapsed
    // mobile URL bar). innerWidth/Height fall back for older WebViews.
    const W = window.visualViewport?.width ?? window.innerWidth;
    const H = window.visualViewport?.height ?? window.innerHeight;
    // Drawn at the screen's own resolution, in CSS pixels: at 1x it was stretched
    // 3x on an iPhone and blurry (motion audit item 9, 12 Dec 2026). Capped at 3x,
    // which is every phone's screen today.
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pieces = Array.from({length:80}, () => ({
      x: Math.random() * W,
      y: Math.random() * H - H,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      r: Math.random() * Math.PI * 2,
      dr: (Math.random() - 0.5) * 0.2,
      vy: Math.random() * 3 + 2,
      vx: (Math.random() - 0.5) * 2,
      color: ["#58CC02","#FFC800","#FF4B4B","#1CB0F6","#CE82FF","#FF9600"][Math.floor(Math.random()*6)],
    }));
    let alive = true, last = 0, waitId = 0;
    // Moves by elapsed time, as tuned at 60 frames a second: the same fall on a
    // 30, 60 or 120 Hz screen. A stall counts as at most 50 ms, so nothing jumps.
    const draw = (now) => {
      if (!alive) return;
      const k = last ? Math.min(now - last, 50) / 16.667 : 1;
      last = now;
      ctx.clearRect(0, 0, W, H);
      pieces.forEach(p => {
        p.y += p.vy * k; p.x += p.vx * k; p.r += p.dr * k;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, 1 - p.y / H);
        ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
        ctx.restore();
      });
      if (pieces.some(p => p.y < H)) requestAnimationFrame(draw);
    };
    if (delay > 0) waitId = setTimeout(() => requestAnimationFrame(draw), delay);
    else requestAnimationFrame(draw);
    return () => { alive = false; clearTimeout(waitId); };
  }, [delay]);
  return <canvas ref={canvasRef} aria-hidden="true" style={{position:"fixed",top:0,left:0,pointerEvents:"none",zIndex:500,width:"100%",height:"100%"}} />;
}
