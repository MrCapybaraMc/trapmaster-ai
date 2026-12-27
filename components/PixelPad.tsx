"use client";

import { useEffect, useRef, useState } from "react";

const COLORS = ["#000000", "#ffffff", "#8a8a8a", "#7d1a10", "#e0301c", "#ff8a3c", "#ffd34d", "#5fbf52", "#1f6f3a", "#2bbfb3", "#2f7fe0", "#1b2a6b", "#7a3fc0", "#e07bff", "#c0448f", "#6b3f22", "#c99058", "#f1d7b8"];
const TOOLS = [["pen", "Pisak"], ["erase", "Gumka"], ["fill", "Wiadro"], ["pick", "Pipeta"]] as const;

// A small drawing board. Gives back a PNG after every stroke; what was not drawn stays transparent.
export default function PixelPad({ w, h, value, onChange }: { w: number; h: number; value: string; onChange: (picture: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const undo = useRef<ImageData[]>([]);
  const mine = useRef("");
  const last = useRef<[number, number] | null>(null);
  const [tool, setTool] = useState<(typeof TOOLS)[number][0]>("pen");
  const [color, setColor] = useState("#e0301c");
  const [size, setSize] = useState(1);

  useEffect(() => {
    const pen = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!pen || (value && value === mine.current)) return;
    pen.clearRect(0, 0, w, h);
    mine.current = value;
    if (!value) return;
    const image = new Image();
    image.onload = () => { pen.clearRect(0, 0, w, h); pen.imageSmoothingEnabled = false; pen.drawImage(image, 0, 0, w, h); };
    image.src = value;
  }, [value, w, h]);

  const pen = () => canvas.current!.getContext("2d", { willReadFrequently: true })!;
  function done() { mine.current = canvas.current!.toDataURL("image/png"); onChange(mine.current); }
  function remember() { undo.current = [...undo.current.slice(-24), pen().getImageData(0, 0, w, h)]; }

  function dot(x: number, y: number) {
    const from = Math.floor(size / 2);
    if (tool === "erase") pen().clearRect(x - from, y - from, size, size);
    else { pen().fillStyle = color; pen().fillRect(x - from, y - from, size, size); }
  }
  function pour(x: number, y: number) {
    const image = pen().getImageData(0, 0, w, h);
    const cells = new Uint32Array(image.data.buffer);
    const ink = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    const next = new Uint32Array(new Uint8ClampedArray([...ink, 255]).buffer)[0];
    const old = cells[y * w + x];
    if (old === next) return;
    const todo = [[x, y]];
    while (todo.length) {
      const [a, b] = todo.pop()!;
      if (a < 0 || b < 0 || a >= w || b >= h || cells[b * w + a] !== old) continue;
      cells[b * w + a] = next;
      todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    pen().putImageData(image, 0, 0);
  }
  function at(event: React.PointerEvent): [number, number] {
    const box = canvas.current!.getBoundingClientRect();
    return [Math.floor(((event.clientX - box.left) / box.width) * w), Math.floor(((event.clientY - box.top) / box.height) * h)];
  }
  function down(event: React.PointerEvent) {
    const [x, y] = at(event);
    if (tool === "pick") {
      const [r, g, b, a] = pen().getImageData(x, y, 1, 1).data;
      if (a) setColor("#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join(""));
      setTool("pen");
      return;
    }
    remember();
    if (tool === "fill") { pour(x, y); done(); return; }
    canvas.current!.setPointerCapture(event.pointerId);
    last.current = [x, y];
    dot(x, y);
  }
  function move(event: React.PointerEvent) {
    if (!last.current) return;
    const [x, y] = at(event), [a, b] = last.current;
    // A fast stroke has no holes.
    const steps = Math.max(Math.abs(x - a), Math.abs(y - b), 1);
    for (let i = 1; i <= steps; i++) dot(Math.round(a + ((x - a) * i) / steps), Math.round(b + ((y - b) * i) / steps));
    last.current = [x, y];
  }
  function up() { if (last.current) { last.current = null; done(); } }
  function back() { const image = undo.current.pop(); if (image) { pen().putImageData(image, 0, 0); done(); } }
  async function load(file: File | undefined) {
    if (!file) return;
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) return;
    remember();
    const scale = Math.max(w / image.width, h / image.height);
    pen().imageSmoothingEnabled = true;
    pen().clearRect(0, 0, w, h);
    pen().drawImage(image, (w - image.width * scale) / 2, (h - image.height * scale) / 2, image.width * scale, image.height * scale);
    done();
  }

  return (
    <div className="grid gap-3">
      <canvas ref={canvas} width={w} height={h} role="img" aria-label="Tablica do rysowania" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="tm-pad w-full" style={{ aspectRatio: `${w}/${h}`, maxWidth: Math.min(640, 380 * (w / h)) }} />
      <div className="flex flex-wrap gap-1">
        {TOOLS.map(([key, label]) => <button key={key} type="button" className="tm-chip" aria-pressed={tool === key} onClick={() => setTool(key)}>{label}</button>)}
        {[1, 2, 4].map((n) => <button key={n} type="button" className="tm-chip" data-noedit aria-pressed={size === n} onClick={() => setSize(n)}>{n}×{n}</button>)}
        <button type="button" className="tm-chip" onClick={back}>Cofnij</button>
        <button type="button" className="tm-chip" onClick={() => { remember(); pen().clearRect(0, 0, w, h); mine.current = ""; onChange(""); }}>Wyczyść</button>
        <label className="tm-chip cursor-pointer"><span>Wczytaj obrazek</span><input type="file" accept="image/*" className="sr-only" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {COLORS.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => { setColor(c); if (tool === "erase") setTool("pen"); }} className="h-7 w-7 rounded border-2 border-white/25 aria-pressed:border-white" style={{ background: c }} />)}
        <input type="color" aria-label="Własny kolor" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 cursor-pointer bg-transparent" />
      </div>
    </div>
  );
}
