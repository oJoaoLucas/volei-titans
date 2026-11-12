"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser } from "@phosphor-icons/react/dist/ssr";

type Point = { x: number; y: number };

const HEIGHT = 180;
/** Largura da imagem exportada (px). Mantém o PNG pequeno, qualquer que seja a tela. */
const EXPORT_WIDTH = 640;

/**
 * Campo de assinatura com o dedo (ou mouse). Desenha com pointer events, guarda os traços e
 * refaz o desenho se a largura mudar. A imagem PNG vai num input hidden (`name`) como data URL.
 */
export function SignaturePad({ name, label, onChange }: { name: string; label: string; onChange?: (signed: boolean) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const current = useRef<Point[] | null>(null);
  const [value, setValue] = useState("");
  const [empty, setEmpty] = useState(true);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = canvas.width / dpr;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, HEIGHT);
    ctx.strokeStyle = "#0a1a4a";
    ctx.fillStyle = "#0a1a4a";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes.current) {
      if (s.length === 1) {
        ctx.beginPath();
        ctx.arc(s[0].x, s[0].y, 1.4, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(s[0].x, s[0].y);
      // curva suave pelos pontos médios
      for (let i = 1; i < s.length - 1; i++) {
        const mx = (s[i].x + s[i + 1].x) / 2;
        const my = (s[i].y + s[i + 1].y) / 2;
        ctx.quadraticCurveTo(s[i].x, s[i].y, mx, my);
      }
      const last = s[s.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }, []);

  // ajusta o canvas à largura da tela e ao devicePixelRatio
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const fit = () => {
      const w = Math.round(wrap.clientWidth);
      if (w === 0) return; // etapa escondida
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width === Math.round(w * dpr) && canvas.height === Math.round(HEIGHT * dpr)) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(HEIGHT * dpr);
      redraw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [redraw]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function exportPng(): string {
    const src = canvasRef.current!;
    const out = document.createElement("canvas");
    out.width = EXPORT_WIDTH;
    out.height = Math.round((EXPORT_WIDTH * src.height) / src.width);
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  }

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    current.current = [pos(e)];
    strokes.current.push(current.current);
    redraw();
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!current.current) return;
    const events = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [];
    const r = e.currentTarget.getBoundingClientRect();
    if (events.length) for (const ev of events) current.current.push({ x: ev.clientX - r.left, y: ev.clientY - r.top });
    else current.current.push(pos(e));
    redraw();
  }

  function up() {
    if (!current.current) return;
    current.current = null;
    setEmpty(false);
    setValue(exportPng());
    onChange?.(true);
  }

  function clear() {
    strokes.current = [];
    current.current = null;
    redraw();
    setEmpty(true);
    setValue("");
    onChange?.(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <div ref={wrapRef} className="relative w-full overflow-hidden rounded-field border border-input bg-white">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={label}
          style={{ touchAction: "none", height: HEIGHT, width: "100%", display: "block" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        />
        {empty && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-neutral-400 select-none">
            Assine aqui com o dedo
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <button type="button" onClick={clear} disabled={empty}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-input px-3.5 text-sm font-semibold disabled:opacity-40">
          <Eraser className="size-4" /> Limpar
        </button>
      </div>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}
