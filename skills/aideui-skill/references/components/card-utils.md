# card-utils

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/card-utils.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ALL_CARD_THEMES (value)

```ts
readonly CardTheme[]
```

## CardAvatarGroup (value)

```ts
({ avatars, theme, size, max, }: { avatars: string[]; theme: CardThemeConfig; size?: number; max?: number; }) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `avatars` | 是 | `string[]` |  |
| `theme` | 是 | `CardThemeConfig` |  |
| `size` | 否 | `number \| undefined` |  |
| `max` | 否 | `number \| undefined` | Maximum avatars to show before collapsing into a "+N" chip |

## CardBadgeVariant (type)

```ts
export type CardBadgeVariant = "default" | "greyBg" | "solid" | "opacity" | "white";
```

## CardDensity (type)

```ts
export type CardDensity = "default" | "compact";
```

## CardGlow (value)

```ts
({ theme }: { theme: CardThemeConfig; }) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `theme` | 是 | `CardThemeConfig` |  |

## CardIconChip (value)

```ts
({ icon, theme, themeKey, variant, size, }: { icon: ReactNode; theme: CardThemeConfig; themeKey?: CardTheme; variant?: CardBadgeVariant; size?: number; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `icon` | 是 | `ReactNode` |  |
| `theme` | 是 | `CardThemeConfig` |  |
| `themeKey` | 否 | `CardTheme \| undefined` | The CardTheme key — needed to resolve badge color variants |
| `variant` | 否 | `CardBadgeVariant \| undefined` |  |
| `size` | 否 | `number \| undefined` |  |

## CardKebabButton (value)

```ts
({ theme, onClick, }: { theme: CardThemeConfig; onClick?: () => void; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `theme` | 是 | `CardThemeConfig` |  |
| `onClick` | 否 | `(() => void) \| undefined` |  |

## CardTheme (type)

```ts
export type CardTheme = "white" | "black" | "purple" | "blue" | "green" | "red" | "yellow" | "cyan";
```

## CardThemeConfig (type)

```ts
export interface CardThemeConfig {
  /** Outer wrapper background + outline */
  bg: string;
  /** Primary text (value/number) color */
  valueColor: string;
  /** Title / label color */
  titleColor: string;
  /** Trend text color (badge-like indicator next to subtitle) */
  trendColor: string;
  /** Trend color when the value went down; falls back to trendColor (colored cards keep white). */
  trendDownColor?: string;
  /** Secondary text color (subtitle/helper) */
  subtextColor: string;
  /** Accent background for icon chip (used in Icon variant) */
  iconChipBg: string;
  /** Accent text/stroke for icon chip */
  iconChipText: string;
  /** Avatar border color (should match card bg so stacked avatars
   * have a visual gap in the card's own color) */
  avatarBorder: string;
  /** Decorative glow gradient (bottom-right blob) */
  glowFrom?: string;
  /** Decorative glow gradient (top-left blob) */
  glowTo?: string;
}
```

## cardThemes (value)

```ts
Record<CardTheme, CardThemeConfig>
```

## CardTrend (value)

```ts
({ trend, direction, subtitle, theme, }: { trend?: string; direction?: TrendDirection; subtitle?: string; theme: CardThemeConfig; }) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `trend` | 否 | `string \| undefined` |  |
| `direction` | 否 | `TrendDirection \| undefined` |  |
| `subtitle` | 否 | `string \| undefined` |  |
| `theme` | 是 | `CardThemeConfig` |  |

## CardWidth (type)

```ts
export type CardWidth = "full" | "fixed";
```

## FinancialOrbs (value)

```ts
({ theme, variant, }: { theme: FinancialThemeConfig; variant: FinancialVariant; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `theme` | 是 | `FinancialThemeConfig` |  |
| `variant` | 是 | `FinancialVariant` |  |

## FinancialTheme (type)

```ts
export type FinancialTheme = "dark" | "purple" | "blue" | "yellow" | "cyan" | "green" | "orange" | "red";
```

## FinancialThemeConfig (type)

```ts
export interface FinancialThemeConfig {
  bg: string;
  textColor: string;
  labelColor: string;
  /** Two blurred orb backgrounds — used in "glow" variant */
  glowOrbs: [string, string];
  /** Two gradient orbs — used in "gradient" variant */
  gradientOrbs: [string, string];
}
```

## financialThemes (value)

```ts
Record<FinancialTheme, FinancialThemeConfig>
```

## FinancialVariant (type)

```ts
export type FinancialVariant = "glow" | "gradient" | "flat";
```

## LegacyCardTheme (type)

```ts
export type LegacyCardTheme = "dark" | "orange";
```

## MastercardLogo (value)

```ts
() => JSX.Element
```

## resolveCardTheme (value)

```ts
(t: CardTheme | LegacyCardTheme) => CardTheme
```

## StatCardShell (value)

```ts
({ title, value, trend, trendDirection, subtitle, theme, themeKey, size, icon, iconVariant, action, chartSlot, footerSlot, density, width, className, }: { title: string; value: ReactNode; trend?: string; trendDirection?: TrendDirection; subtitle?: string; theme: CardThemeConfig; themeKey?: CardTheme; size?: StatCardSize; icon?: ReactNode; iconVariant?: CardBadgeVariant; action?: ReactNode; chartSlot?: ReactNode; footerSlot?: ReactNode; density?: CardDensity; width?: CardWidth; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `value` | 是 | `ReactNode` |  |
| `trend` | 否 | `string \| undefined` |  |
| `trendDirection` | 否 | `TrendDirection \| undefined` |  |
| `subtitle` | 否 | `string \| undefined` |  |
| `theme` | 是 | `CardThemeConfig` |  |
| `themeKey` | 否 | `CardTheme \| undefined` | Required when icon is rendered as a colored badge (size="wide" or iconVariant !== "default"). |
| `size` | 否 | `"lg" \| "sm" \| "wide" \| undefined` |  |
| `icon` | 否 | `ReactNode` |  |
| `iconVariant` | 否 | `CardBadgeVariant \| undefined` |  |
| `action` | 否 | `ReactNode` |  |
| `chartSlot` | 否 | `ReactNode` |  |
| `footerSlot` | 否 | `ReactNode` |  |
| `density` | 否 | `CardDensity \| undefined` |  |
| `width` | 否 | `CardWidth \| undefined` | Use full to fill dashboard/grid columns. Use fixed only for Figma-size showcases. |
| `className` | 否 | `string \| undefined` |  |

## StatCardSize (type)

```ts
export type StatCardSize = keyof typeof statCardSizes;
```

## statCardSizes (value)

```ts
{ readonly sm: { readonly wrapper: "p-5"; readonly fixedWidth: "w-64"; readonly value: "text-3xl leading-9"; }; readonly lg: { readonly wrapper: "p-6"; readonly fixedWidth: "w-90"; readonly value: "text-5xl leading-[60px]"; }; readonly wide: { readonly wrapper: "p-6"; readonly fixedWidth: ""; readonly value: "text-3xl leading-9"; }; }
```

## TrendDirection (type)

```ts
export type TrendDirection = "up" | "down";
```

## 何时用

**业务代码里不用**。这些是**扩卡片家族**（比如做一个新业务卡）时的 building block：

```tsx
import { StatCardShell, CardIconChip, CardTrend, cardThemes } from "@aideui/core";

export function MyCustomCard({ theme = "blue" }) {
  const t = cardThemes[theme];
  return (
    <StatCardShell theme={t}>
      <CardIconChip theme={t}><IconX /></CardIconChip>
      <h4>Metric</h4>
      <CardTrend direction="up" value="+12%" />
    </StatCardShell>
  );
}
```

业务直接用 → `StatCard` / `ProgressStatCard` 等封装好的组件。
