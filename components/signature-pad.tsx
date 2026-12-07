"use client";

import { useEffect, useRef } from "react";

export function SignaturePad({ onChange }: { onChange: (path: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const path = useRef("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.scale(ratio, ratio);
      context.lineWidth = 2;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--ink") || "#141716";
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function start(event: React.PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    const { x, y } = point(event);
    path.current = `${path.current}${path.current ? " " : ""}M ${x.toFixed(1)} ${y.toFixed(1)}`;
    const context = event.currentTarget.getContext("2d");
    context?.beginPath();
    context?.moveTo(x, y);
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const { x, y } = point(event);
    path.current += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    const context = event.currentTarget.getContext("2d");
    context?.lineTo(x, y);
    context?.stroke();
    onChange(path.current);
  }

  function end() {
    drawing.current = false;
    onChange(path.current);
  }

  function clear() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    context?.clearRect(0, 0, canvas.width, canvas.height);
    path.current = "";
    onChange("");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <canvas
        ref={canvasRef}
        aria-label="Signature pad: draw your signature"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        style={{ width: "100%", height: 120, border: "1px dashed var(--line-strong)", borderRadius: 6, background: "var(--surface)", touchAction: "none" }}
      />
      <button type="button" className="btn-quiet" onClick={clear} style={{ alignSelf: "flex-start" }}>
        Clear signature
      </button>
    </div>
  );
}
