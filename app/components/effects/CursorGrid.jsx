"use client";

import { useEffect, useRef, useState } from "react";

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uCellSize;
uniform float uPresence;
uniform float uGridOpacity;
uniform float uSpotlight;
uniform float uRadius;
out vec4 outColor;

float lineMask(float d) {
  return clamp(1.0 - d, 0.0, 1.0);
}

void main() {
  vec2 pos = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 g = pos / uCellSize;
  vec2 f = fract(g);
  vec2 edge = min(f, 1.0 - f) * uCellSize;
  float mark = max(lineMask(edge.x), lineMask(edge.y));

  vec2 toMouse = pos - uMouse;
  float dist2 = dot(toMouse, toMouse);
  float spot = exp(-dist2 / max(uRadius * uRadius, 1.0) * 1.8) * uSpotlight * uPresence;

  vec2 norm = pos / uResolution;
  float fade = smoothstep(0.0, 0.22, norm.x) * smoothstep(1.0, 0.78, norm.x)
             * smoothstep(0.0, 0.22, norm.y) * smoothstep(1.0, 0.78, norm.y);

  float alpha = mark * (uGridOpacity + spot * 0.22) * fade;
  outColor = vec4(vec3(alpha), alpha);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
  gl.deleteShader(s);
  return null;
}

/**
 * Extremely subtle desktop-only WebGL2 interactive background grid.
 * Automatically disables itself on mobile/touch viewports and reduced-motion.
 */
export default function CursorGrid({
  cellSize = 68,
  gridOpacity = 0.045,
  spotlight = 0.45,
  radius = 180,
}) {
  const canvasRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const isDesktop = window.matchMedia?.("(min-width: 769px) and (hover: hover) and (pointer: fine)").matches;
    const isReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (isDesktop && !isReduced) setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!canvas || !gl) return undefined;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return undefined;

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return undefined;
    }

    const uRes = gl.getUniformLocation(prog, "uResolution");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uCell = gl.getUniformLocation(prog, "uCellSize");
    const uPres = gl.getUniformLocation(prog, "uPresence");
    const uGridOp = gl.getUniformLocation(prog, "uGridOpacity");
    const uSpot = gl.getUniformLocation(prog, "uSpotlight");
    const uRad = gl.getUniformLocation(prog, "uRadius");
    const vao = gl.createVertexArray();

    let w = 1;
    let h = 1;
    let dpr = 1;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, presence: 0, target: 0 };
    let raf = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, pointer.x * dpr, pointer.y * dpr);
      gl.uniform1f(uCell, cellSize * dpr);
      gl.uniform1f(uPres, pointer.presence);
      gl.uniform1f(uGridOp, gridOpacity);
      gl.uniform1f(uSpot, spotlight);
      gl.uniform1f(uRad, radius * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    };

    const tick = () => {
      raf = 0;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      pointer.presence += (pointer.target - pointer.presence) * 0.07;
      draw();
      if (
        Math.abs(pointer.tx - pointer.x) > 0.25 ||
        Math.abs(pointer.ty - pointer.y) > 0.25 ||
        Math.abs(pointer.target - pointer.presence) > 0.004
      ) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!raf) raf = window.requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.target = 1;
      wake();
    };

    const onLeave = () => {
      pointer.target = 0;
      wake();
    };

    resize();
    draw();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, [enabled, cellSize, gridOpacity, spotlight, radius]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} className="cursor-grid-bg" aria-hidden="true" />;
}
