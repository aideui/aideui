"use client";

import { useState, type PointerEvent } from "react";
import { useInheritedDisabled } from "../../internal/disabled-scope";
import { cn } from "../../lib/utils";
import { Popover } from "./popover";

type Color = { h: number; s: number; v: number; a: number };
export interface ColorPopoverProps {
  label: string;
  value?: string;
  defaultValue?: string;
  alpha?: boolean;
  presets?: readonly { label: string; color: string }[];
  /** Called while editing, with #RRGGBB or #RRGGBBAA. */
  onPreview?: (color: string) => void;
  /** Called on close if a different valid color was chosen. */
  onChange?: (color: string) => void;
  disabled?: boolean;
  locale?: "zh" | "en";
  className?: string;
}

const names = {
  zh: ["天蓝", "蓝色", "青色", "草绿", "黄色", "橙色", "玫红", "紫色"],
  en: ["Sky", "Blue", "Teal", "Lime", "Yellow", "Orange", "Pink", "Purple"],
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const byte = (n: number) => Math.round(clamp(n) * 255).toString(16).padStart(2, "0").toUpperCase();

function parseColor(input: string, alpha: boolean): Color | null {
  const text = input.trim();
  const hex = /^#?([a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.exec(text)?.[1];
  let rgb: number[];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map(c => c + c).join("") : hex;
    rgb = full.match(/../g)!.map(c => parseInt(c, 16) / 255);
  } else {
    const match = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(text);
    if (!match) return null;
    rgb = match.slice(1).map(c => Number(c) / 255);
    if (rgb.some(c => c > 1)) return null;
  }
  const [r, g, b, opacity = 1] = rgb;
  const v = Math.max(r, g, b);
  const delta = v - Math.min(r, g, b);
  const sector = delta === 0 ? 0 : v === r ? (g - b) / delta : v === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  return { h: ((sector + 6) % 6) * 60, s: v === 0 ? 0 : delta / v, v, a: alpha ? opacity : 1 };
}

function formatColor({ h, s, v, a }: Color, alpha: boolean) {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6;
    return byte(v * (1 - s * clamp(Math.min(k, 4 - k))));
  };
  return "#" + channel(5) + channel(3) + channel(1) + (alpha ? byte(a) : "");
}

// Presets are samples from the same HSV space used by the editing plane.
const defaults = [196, 225, 170, 90, 48, 22, 330, 270].map(h =>
  formatColor({ h, s: 0.65, v: 0.96, a: 1 }, false));

export function ColorPopover({ label, value, defaultValue, alpha = false, presets, onPreview, onChange,
  disabled: ownDisabled, locale = "zh", className }: ColorPopoverProps) {
  const disabled = useInheritedDisabled(ownDisabled);
  const en = locale === "en";
  const [inner, setInner] = useState(defaultValue ?? defaults[7]);
  const saved = parseColor(value ?? inner, alpha) ?? parseColor(defaults[7], alpha)!;
  const [draft, setDraft] = useState(saved);
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const current = open ? draft : saved;
  const hex = formatColor(current, alpha);
  const opaque = formatColor(current, false);
  const invalid = text !== null && !parseColor(text, alpha);
  const palette = presets ?? defaults.map((color, i) => ({ label: names[locale][i], color }));
  function update(next: Color, raw: string | null = null) {
    if (disabled) return;
    setDraft(next);
    setText(raw);
    onPreview?.(formatColor(next, alpha));
  }
  function point(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    update({ ...draft, s: clamp((event.clientX - rect.left) / rect.width), v: 1 - clamp((event.clientY - rect.top) / rect.height) });
  }
  const swatch = <span aria-hidden className="forge-color-grid inline-flex size-5 shrink-0 overflow-hidden rounded-md">
    <span className="size-full" style={{ backgroundColor: hex }} />
  </span>;
  return <Popover title={label} width="268px" align="end" open={open && !disabled} onOpenChange={next => {
    setOpen(next);
    setText(null);
    if (next) setDraft(saved);
    else if (invalid) onPreview?.(formatColor(saved, alpha));
    else if (!disabled && hex !== formatColor(saved, alpha)) {
      if (value === undefined) setInner(hex);
      onChange?.(hex);
    }
  }} trigger={<button type="button" disabled={disabled} aria-label={label + " " + hex}
    className={cn("inline-flex cursor-pointer items-center gap-2 rounded-lg border border-fg-grey-200 bg-background px-2 py-1.5 font-mono text-xs text-fg-black disabled:opacity-50", className)}>
    {swatch}{hex}
  </button>}>
    <div className="relative h-36 touch-none cursor-crosshair rounded-lg focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-fg-blue"
      style={{ background: "linear-gradient(transparent, black), linear-gradient(to right, white, hsl(" + draft.h + " 100% 50%))" }}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Pointer already released. */ }
        point(event);
      }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) point(event); }}>
      <input className="sr-only" type="range" aria-label={en ? "Saturation" : "饱和度"} value={Math.round(draft.s * 100)}
        onChange={event => update({ ...draft, s: event.target.valueAsNumber / 100 })} />
      <input className="sr-only" type="range" aria-label={en ? "Brightness" : "亮度"} value={Math.round(draft.v * 100)}
        onChange={event => update({ ...draft, v: event.target.valueAsNumber / 100 })} />
      <span aria-hidden className="pointer-events-none absolute size-3 -translate-1/2 rounded-full border-2 border-white shadow-md outline outline-black/30"
        style={{ left: draft.s * 100 + "%", top: (1 - draft.v) * 100 + "%", backgroundColor: opaque }} />
    </div>
    <input type="range" aria-label={en ? "Hue" : "色相"} max={360} value={Math.round(draft.h)}
      className="forge-color-range" style={{ background: "linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red)" }}
      onChange={event => update({ ...draft, h: event.target.valueAsNumber })} />
    {alpha && <div className="forge-color-grid flex rounded-full">
      <input type="range" aria-label={en ? "Opacity" : "不透明度"} value={Math.round(draft.a * 100)}
        className="forge-color-range" style={{ background: "linear-gradient(to right,transparent," + opaque + ")" }}
        onChange={event => update({ ...draft, a: event.target.valueAsNumber / 100 })} />
    </div>}
    <label className="flex items-center gap-2">{swatch}
      <input aria-label={en ? "Hex or RGB" : "十六进制或 RGB"} aria-invalid={invalid} spellCheck={false}
        className="min-w-0 flex-1 rounded-lg border border-fg-grey-200 px-2 py-1.5 font-mono text-sm text-fg-black aria-invalid:border-fg-red"
        value={text ?? hex} onChange={event => {
          const raw = event.target.value;
          const parsed = parseColor(raw, alpha);
          if (parsed) update(parsed, raw);
          else setText(raw);
        }}
        onBlur={() => { if (!invalid) setText(null); }}
        onKeyDown={event => {
          if (event.key === "Enter") {
            event.preventDefault();
            if (!invalid) setText(null);
          }
        }} />
    </label>
    {invalid && <p role="alert" className="text-xs text-(--status-red-fg)">{en ? "Enter a hex or RGB color" : "请输入有效的十六进制或 RGB 颜色"}</p>}
    <div className="flex flex-wrap justify-between gap-1.5">
      {palette.map(item => {
        const parsed = parseColor(item.color, alpha);
        if (!parsed) return null;
        const color = formatColor(parsed, alpha);
        return <button key={item.label} type="button" aria-label={item.label} title={item.label} aria-pressed={color === hex}
          className="size-6 cursor-pointer rounded-full border border-black/10 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-fg-black"
          style={{ backgroundColor: color }} onClick={() => update(parsed)} />;
      })}
    </div>
  </Popover>;
}
