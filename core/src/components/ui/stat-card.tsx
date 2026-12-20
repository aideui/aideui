import type { CardDensity } from "./card-utils";
import { type ReactNode } from "react";
import { AnimatedNumber } from "../../internal/animated-number";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";
import {
  cardThemes,
  statCardSizes,
  statThemeForDensity,
  CardGlow,
  CardTrend,
  CardIconChip,
  CardKebabButton,
  resolveCardTheme,
  resolveCardWidthClass,
  type CardTheme,
  type CardBadgeVariant,
  type CardWidth,
  type TrendDirection,
  type StatCardSize,
} from "./card-utils";

// ============================================================
// StatCard — Figma "Regular Statistic Card" (node 657:107046)
// Variants:
//   size: sm (258×152) | lg (360×264) | wide (column-filling)
//   theme: 8 colors via card-utils
//   action: none | button | kebab (lg only — Figma "Action=Button / Kebab Menu")
//   icon (optional) — renders colored circle chip next to title (sm/lg)
//                     or in the top-right (wide)
// ============================================================

type LegacyTheme = "dark" | "orange";
type StatCardTheme = CardTheme | LegacyTheme;

export function StatCard({
  title,
  value,
  animateValue = false,
  locale = "zh-CN",
  numberFormat,
  motion = "auto",
  trend,
  trendDirection = "up",
  lowerIsBetter = false,
  chart,
  chartPosition = "below",
  href,
  subtitle,
  theme = "white",
  size = "sm",
  icon,
  badgeVariant,
  action,
  onKebabClick,
  density = "default",
  width,
  className,
}: {
  title: string;
  value: ReactNode;
  /** Roll numeric values when they change. Strings and custom content stay unchanged. */
  animateValue?: boolean;
  /** Locale for numeric values when animation or numberFormat is enabled. */
  locale?: string;
  numberFormat?: Intl.NumberFormatOptions;
  motion?: MotionPreference;
  trend?: string;
  trendDirection?: TrendDirection;
  /** Invert the trend colors without changing the direction arrow. */
  lowerIsBetter?: boolean;
  chart?: ReactNode;
  chartPosition?: "below" | "beside";
  /** Link the card title and surface to the metric detail. */
  href?: string;
  subtitle?: string;
  theme?: StatCardTheme;
  size?: StatCardSize;
  icon?: ReactNode;
  /** Badge style for the icon chip. Defaults to the theme's iconChipBg in
   * sm/lg, and to "opacity" (themed 10% bg + colored icon) in wide. */
  badgeVariant?: CardBadgeVariant;
  /** Custom action slot (e.g. button). Takes priority over onKebabClick. */
  action?: ReactNode;
  /** If set, renders the built-in kebab-menu button. */
  onKebabClick?: () => void;
  /** Use compact inside dense dashboards while preserving the default Figma showcase scale. */
  density?: CardDensity;
  /** Use full to fill dashboard/grid columns. Use fixed only for Figma-size showcases. */
  width?: CardWidth;
  className?: string;
}) {
  const themeKey = resolveCardTheme(theme);
  const cfg = statThemeForDensity(cardThemes[themeKey], density);
  const sz = statCardSizes[size];
  const isWide = size === "wide";
  const isCompact = density === "compact";
  const iconSize = size === "lg" ? 48 : 40;
  const renderedValue = typeof value === "number" && (animateValue || numberFormat)
    ? <AnimatedNumber value={value} locale={locale} formatOptions={numberFormat} motion={animateValue ? motion : "none"} />
    : value;

  const trendTheme = lowerIsBetter && cfg.trendDownColor
    ? { ...cfg, trendColor: cfg.trendDownColor, trendDownColor: cfg.trendColor } : cfg;
  const controls = action ?? (onKebabClick ? <CardKebabButton theme={cfg} onClick={onKebabClick} /> : null);

  const actionNode = chart && chartPosition === "beside"
    ? <div className="flex items-center gap-1">{chart}{controls}</div> : controls;

  return (
    <div
      className={cn(
        "rounded-card flex-col justify-start items-start overflow-hidden relative",
        isCompact ? "gap-3 p-4" : cn("gap-4", sz.wrapper),
        resolveCardWidthClass(isWide ? "full" : width, sz.fixedWidth),
        cfg.bg,
        className,
      )}
    >
      <CardGlow theme={cfg} />

      {isWide ? (
        <>
          <div className="self-stretch inline-flex justify-between items-center gap-2 relative z-10">
            <span className={cn("flex-1 text-sm font-medium leading-5 tracking-fg", isCompact ? "min-w-0 wrap-anywhere" : "truncate", cfg.titleColor)}>
              {href && controls ? <a href={href}>{title}</a> : title}
            </span>
            {icon && (
              <CardIconChip
                icon={icon}
                theme={cfg}
                themeKey={themeKey}
                variant={badgeVariant ?? "opacity"}
                size={iconSize}
              />
            )}
            {actionNode ? (
              <div className="shrink-0">{actionNode}</div>
            ) : null}
          </div>
          <div className={cn("self-stretch font-semibold tracking-fg relative z-10", isCompact ? "mt-auto min-w-0 text-2xl leading-8 tabular-nums wrap-anywhere" : sz.value, cfg.valueColor)}>
            {renderedValue}
          </div>
        </>
      ) : (
        <div className={cn("self-stretch inline-flex justify-start items-start gap-2 relative z-10", isCompact && "grow")}>
          <div className={cn("flex-1 inline-flex flex-col justify-start items-start min-w-0", isCompact ? "self-stretch gap-3" : "gap-4")}>
            <div className="self-stretch inline-flex justify-start items-center gap-2">
              {icon && <CardIconChip icon={icon} theme={cfg} themeKey={themeKey} variant={badgeVariant} size={iconSize} />}
              <span className={cn("flex-1 text-sm font-medium leading-5 tracking-fg", isCompact ? "min-w-0 wrap-anywhere" : "truncate", cfg.titleColor)}>
                {href && controls ? <a href={href}>{title}</a> : title}
              </span>
            </div>
            <div className={cn("self-stretch font-semibold tracking-fg", isCompact && size !== "lg" ? "text-2xl leading-8" : sz.value, isCompact && "mt-auto min-w-0 tabular-nums wrap-anywhere", cfg.valueColor)}>
              {renderedValue}
            </div>
          </div>
          {actionNode && <div className="shrink-0">{actionNode}</div>}
        </div>
      )}

      <CardTrend trend={trend} direction={trendDirection} subtitle={subtitle} theme={trendTheme} />
      {chart && chartPosition === "below" && <div className="relative z-10 self-stretch">{chart}</div>}
      {href && !controls && <a href={href} aria-label={title} className="absolute inset-0 z-20 rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2" />}
    </div>
  );
}

export type StatCardProps = Parameters<typeof StatCard>[0];
