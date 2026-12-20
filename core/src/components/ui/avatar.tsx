/* eslint-disable @next/next/no-img-element */
"use client";

import { Children, useState, type ReactNode } from "react";

// ============================================================
// Avatar - 头像
// type: image, initials
// size: xl, lg, md, sm, xs
// ============================================================

const avatarSizes = {
  "2xl": "w-28 h-28 text-3xl",
  xl: "w-20 h-20 text-xl",
  lg: "w-12 h-12 text-base",
  md: "w-10 h-10 text-sm",
  sm: "w-8 h-8 text-xs",
  xs: "w-6 h-6 text-2xs",
} as const;

const avatarInitialColors = {
  purple: { bg: "bg-fg-violet-100", text: "text-fg-violet-800" },
  blue: { bg: "bg-fg-blue-50", text: "text-fg-blue" },
  green: { bg: "bg-fg-green-50", text: "text-fg-green-500" },
  orange: { bg: "bg-fg-red-100", text: "text-fg-red" },
  red: { bg: "bg-fg-red-100", text: "text-fg-red-800" },
  yellow: { bg: "bg-fg-yellow-50", text: "text-fg-yellow" },
  cyan: { bg: "bg-fg-cyan-50", text: "text-fg-cyan-500" },
} as const;

export type AvatarSize = keyof typeof avatarSizes;
export type AvatarInitialColor = keyof typeof avatarInitialColors;

// Online status dot — sized relative to avatar
const onlineDotSizes: Record<AvatarSize, string> = {
  "2xl": "w-5 h-5 border-[3px]",
  xl: "w-4 h-4 border-[3px]",
  lg: "w-3 h-3 border-2",
  md: "w-2.5 h-2.5 border-2",
  sm: "w-2 h-2 border",
  xs: "w-1.5 h-1.5 border",
} as const;

export function Avatar({
  src,
  initials,
  size = "md",
  color = "blue",
  alt = "",
  online = false,
  status = online ? "online" : undefined,
  shape = "circle",
  mark,
}: {
  src?: string;
  initials?: string;
  size?: AvatarSize;
  color?: AvatarInitialColor;
  alt?: string;
  online?: boolean;
  status?: "online" | "away" | "busy" | "offline";
  shape?: "circle" | "square";
  /** Nine binary digits for an agent's 3 by 3 fallback mark. */
  mark?: string;
}) {
  const { bg, text } = avatarInitialColors[color];
  const radius = shape === "square" ? "rounded-lg" : "rounded-full";
  const dots = { online: "bg-fg-green-500", away: "bg-fg-yellow-500", busy: "bg-fg-red", offline: "bg-fg-grey-400" };
  const fallbackText = initials ?? alt.trim().slice(0, 1);
  // The <img> renders on the server; if it fails to load, the initials take its place.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const avatarInner = showImage ? (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src ?? null)}
      className={`${avatarSizes[size]} ${radius} object-cover`}
    />
  ) : (
    <div className={`${avatarSizes[size]} ${bg} ${radius} inline-flex justify-center items-center overflow-hidden`} role={alt ? "img" : undefined} aria-label={alt || undefined}>
      {mark && /^[01]{9}$/.test(mark) && mark.includes("1") ? (
        <span aria-hidden="true" className="grid size-3/5 grid-cols-3 gap-px text-fg-blue-800">
          {Array.from(mark, (bit, i) => <span key={i} className={bit === "1" ? "rounded-[1px] bg-current" : undefined} />)}
        </span>
      ) : <span className={`${text} font-semibold leading-8 tracking-fg`} aria-hidden={alt ? true : undefined}>{fallbackText}</span>}
    </div>
  );

  if (!status) return avatarInner;

  return (
    <span className="relative inline-flex">
      {avatarInner}
      <span
        className={`${onlineDotSizes[size]} absolute bottom-0 right-0 rounded-full ${dots[status]} border-background`}
      />
    </span>
  );
}

// ============================================================
// AvatarGroup - 头像组 (堆叠)
// ============================================================

export function AvatarGroup({
  children,
  max,
  overflowCount,
}: {
  children: ReactNode;
  /** Maximum visible avatars, excluding the overflow badge. */
  max?: number;
  /** Additional members not supplied as children. */
  overflowCount?: number;
}) {
  const limit = max != null && Number.isFinite(max) ? Math.max(0, Math.floor(max)) : undefined;
  const items = limit === undefined ? undefined : Children.toArray(children);
  const extra = overflowCount && Number.isFinite(overflowCount) ? Math.max(0, Math.floor(overflowCount)) : 0;
  const hidden = extra + (items && limit !== undefined ? Math.max(0, items.length - limit) : 0);

  return (
    <div className="flex justify-center items-center">
      <div className="peer flex -space-x-2 empty:hidden">{items ? items.slice(0, limit) : children}</div>
      {hidden > 0 && (
        <div className="h-8 min-w-8 shrink-0 px-1 bg-fg-violet-100 rounded-full flex justify-center items-center -ml-2 peer-empty:ml-0 border-2 border-white">
          <span className="text-fg-violet-800 text-xs font-medium leading-4.5 tracking-fg">
            {hidden > 99 ? <><span aria-hidden="true">99+</span><span className="sr-only">+{hidden}</span></> : "+" + hidden}
          </span>
        </div>
      )}
    </div>
  );
}
