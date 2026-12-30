"use client";

import { useEffect, useRef } from "react";

/**
 * Full-bleed, frameless interactive liquid-chrome hero experience.
 * Renders procedural 3D-projected metallic ribbons, orbital chrome geometry,
 * dynamic cursor-driven specular lighting, and silver ambient particles directly
 * onto the pure black canvas with zero rectangular container.
 */
export default function MetallicHeroVisual({ intensity = "full" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isReduced = reducedMotionQuery.matches || intensity === "reduced";
    const speedFactor = intensity === "subtle" ? 0.45 : isReduced ? 0 : 1;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;

    const pointer = { x: 0.68, y: 0.48, tx: 0.68, ty: 0.48, active: false };

    const particles = Array.from({ length: intensity === "subtle" ? 32 : 58 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: ((i * 0.381966) + 0.17) % 1,
      vx: (Math.sin(i * 12.7) * 0.00018),
      vy: (Math.cos(i * 7.3) * 0.00014),
      size: 0.6 + (i % 4) * 0.45,
      alpha: 0.15 + (i % 5) * 0.09,
    }));

    const orbs = [
      { cx: 0.72, cy: 0.47, r: 0.105, depth: 1.0, phase: 0.0 },
      { cx: 0.86, cy: 0.28, r: 0.042, depth: 1.4, phase: 1.7 },
      { cx: 0.56, cy: 0.74, r: 0.032, depth: 0.75, phase: 3.1 },
    ];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth || window.innerWidth;
      height = parent.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawChromeOrb = (x, y, radius, lightX, lightY) => {
      const grad = ctx.createRadialGradient(
        x - radius * (0.32 - lightX * 0.18),
        y - radius * (0.34 - lightY * 0.18),
        radius * 0.06,
        x,
        y,
        radius
      );
      grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      grad.addColorStop(0.18, "rgba(218, 222, 230, 0.82)");
      grad.addColorStop(0.45, "rgba(68, 72, 80, 0.78)");
      grad.addColorStop(0.76, "rgba(18, 19, 23, 0.96)");
      grad.addColorStop(1, "rgba(5, 5, 6, 0.1)");

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Rim specular arc
      const rim = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
      rim.addColorStop(0, "rgba(255,255,255,0.65)");
      rim.addColorStop(0.4, "rgba(255,255,255,0.06)");
      rim.addColorStop(0.75, "rgba(200,205,215,0.32)");
      rim.addColorStop(1, "rgba(255,255,255,0.02)");
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = rim;
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      const lx = (pointer.x - 0.5) * 2;
      const ly = (pointer.y - 0.5) * 2;

      const isMobile = width < 768;
      const focalX = isMobile ? width * 0.55 : width * (0.69 + lx * 0.03);
      const focalY = isMobile ? height * 0.34 : height * (0.5 + ly * 0.03);
      const baseScale = Math.min(width, height);

      // Subtle atmospheric specular wash behind the sculpture
      const aura = ctx.createRadialGradient(
        focalX,
        focalY,
        baseScale * 0.02,
        focalX,
        focalY,
        baseScale * (isMobile ? 0.72 : 0.62)
      );
      aura.addColorStop(0, "rgba(255, 255, 255, 0.11)");
      aura.addColorStop(0.35, "rgba(180, 186, 198, 0.05)");
      aura.addColorStop(0.7, "rgba(30, 32, 38, 0.02)");
      aura.addColorStop(1, "rgba(5, 5, 6, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Orbital architectural rings tilted in pseudo-3D
      ctx.save();
      ctx.translate(focalX, focalY);
      const ringCount = 3;
      for (let i = 0; i < ringCount; i += 1) {
        const rx = baseScale * (0.24 + i * 0.095);
        const ry = rx * (0.36 + Math.sin(time * 0.28 + i) * 0.04 + ly * 0.03);
        const angle = -0.34 + i * 0.22 + lx * 0.09 + time * (0.045 - i * 0.01);

        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        const ringGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
        ringGrad.addColorStop(0, "rgba(255,255,255,0.02)");
        ringGrad.addColorStop(0.3, `rgba(235,238,244,${0.26 - i * 0.05})`);
        ringGrad.addColorStop(0.6, "rgba(120,126,136,0.06)");
        ringGrad.addColorStop(0.9, `rgba(255,255,255,${0.22 - i * 0.04})`);
        ringGrad.addColorStop(1, "rgba(255,255,255,0.02)");
        ctx.strokeStyle = ringGrad;
        ctx.lineWidth = i === 0 ? 1.25 : 0.85;
        if (i === 2) ctx.setLineDash([4, 9]);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Procedural flowing liquid-chrome wave ribbons
      const ribbonCount = isMobile ? 16 : 24;
      const segments = isMobile ? 48 : 80;
      const waveSpanStart = isMobile ? -width * 0.15 : width * 0.12;
      const waveSpanEnd = width * 1.12;

      for (let r = 0; r < ribbonCount; r += 1) {
        const norm = r / (ribbonCount - 1);
        const centerDist = Math.abs(norm - 0.5) * 2;
        const opacity = (0.07 + (1 - centerDist) * 0.42).toFixed(3);
        const strokeWidth = 0.65 + (1 - centerDist) * 1.45;

        ctx.beginPath();
        for (let s = 0; s <= segments; s += 1) {
          const t = s / segments;
          const x = waveSpanStart + (waveSpanEnd - waveSpanStart) * t;
          const envelope = Math.sin(t * Math.PI);
          const wave1 = Math.sin(t * 5.2 + time * 0.85 + norm * 3.1) * baseScale * 0.14;
          const wave2 = Math.cos(t * 3.1 - time * 0.58 + norm * 4.4) * baseScale * 0.075;
          const spread = (norm - 0.5) * baseScale * (0.28 + envelope * 0.18);
          const tilt = (t - 0.5) * (isMobile ? -height * 0.16 : -height * 0.24);
          const parallax = (lx * 18 + ly * 14) * (norm - 0.5) * envelope;

          const y = focalY + wave1 * envelope + wave2 * envelope + spread + tilt + parallax;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const rGrad = ctx.createLinearGradient(waveSpanStart, 0, waveSpanEnd, height);
        rGrad.addColorStop(0, "rgba(255,255,255,0)");
        rGrad.addColorStop(0.24, `rgba(195,200,210,${(opacity * 0.55).toFixed(3)})`);
        rGrad.addColorStop(0.55, `rgba(255,255,255,${opacity})`);
        rGrad.addColorStop(0.82, `rgba(155,160,170,${(opacity * 0.5).toFixed(3)})`);
        rGrad.addColorStop(1, "rgba(255,255,255,0)");

        ctx.strokeStyle = rGrad;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
      }

      // Floating metallic spheres with subtle depth parallax
      orbs.forEach((orb) => {
        const ox =
          (isMobile ? 0.52 + (orb.cx - 0.72) * 0.9 : orb.cx) * width +
          Math.sin(time * 0.5 + orb.phase) * 8 +
          lx * 18 * orb.depth;
        const oy =
          (isMobile ? 0.34 + (orb.cy - 0.47) * 0.65 : orb.cy) * height +
          Math.cos(time * 0.65 + orb.phase) * 9 +
          ly * 14 * orb.depth;
        const radius = baseScale * orb.r * (isMobile ? 0.72 : 1);
        drawChromeOrb(ox, oy, radius, lx, ly);
      });

      // Ambient silver dust & micro light trails
      particles.forEach((p) => {
        if (speedFactor > 0) {
          p.x = (p.x + p.vx * speedFactor + 1) % 1;
          p.y = (p.y + p.vy * speedFactor + 1) % 1;
        }
        const px = p.x * width + lx * 8 * p.size;
        const py = p.y * height + ly * 6 * p.size;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 238, 245, ${p.alpha})`;
        ctx.fill();
      });

      // Seamless edge fade into background so left text always stays razor sharp
      const leftFade = ctx.createLinearGradient(0, 0, width * (isMobile ? 0.15 : 0.48), 0);
      leftFade.addColorStop(0, "rgba(5, 5, 6, 0.78)");
      leftFade.addColorStop(1, "rgba(5, 5, 6, 0)");
      ctx.fillStyle = leftFade;
      ctx.fillRect(0, 0, width * 0.5, height);

      if (speedFactor > 0) {
        time += 0.016 * speedFactor;
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handlePointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.tx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      pointer.ty = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.tx = 0.68;
      pointer.ty = 0.48;
      pointer.active = false;
    };

    resize();
    renderFrame();

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [intensity]);

  return (
    <div className="hero-canvas-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="hero-canvas" />
    </div>
  );
}
