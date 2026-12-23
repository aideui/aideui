# stat-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/stat-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## StatCard (value)

```ts
({ title, value, animateValue, locale, numberFormat, motion, trend, trendDirection, lowerIsBetter, chart, chartPosition, layout, href, subtitle, theme, size, icon, badgeVariant, action, onKebabClick, density, width, className, }: { title: string; value: ReactNode; animateValue?: boolean; locale?: string; numberFormat?: Intl.NumberFormatOptions; motion?: MotionPreference; trend?: string; trendDirection?: TrendDirection; lowerIsBetter?: boolean; chart?: ReactNode; chartPosition?: "below" | "beside"; layout?: "default" | "usage"; href?: string; subtitle?: string; theme?: StatCardTheme; size?: StatCardSize; icon?: ReactNode; badgeVariant?: CardBadgeVariant; action?: ReactNode; onKebabClick?: () => void; density?: CardDensity; width?: CardWidth; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `value` | 是 | `ReactNode` |  |
| `animateValue` | 否 | `boolean \| undefined` | Roll numeric values when they change. Strings and custom content stay unchanged. |
| `locale` | 否 | `string \| undefined` | Locale for numeric values when animation or numberFormat is enabled. |
| `numberFormat` | 否 | `Intl.NumberFormatOptions \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `trend` | 否 | `string \| undefined` |  |
| `trendDirection` | 否 | `TrendDirection \| undefined` |  |
| `lowerIsBetter` | 否 | `boolean \| undefined` | Invert the trend colors without changing the direction arrow. |
| `chart` | 否 | `ReactNode` |  |
| `chartPosition` | 否 | `"below" \| "beside" \| undefined` |  |
| `layout` | 否 | `"default" \| "usage" \| undefined` | Use a closely grouped value, comparison and sparkline for usage metrics. |
| `href` | 否 | `string \| undefined` | Link the card title and surface to the metric detail. |
| `subtitle` | 否 | `string \| undefined` |  |
| `theme` | 否 | `StatCardTheme \| undefined` |  |
| `size` | 否 | `"lg" \| "sm" \| "wide" \| undefined` |  |
| `icon` | 否 | `ReactNode` |  |
| `badgeVariant` | 否 | `CardBadgeVariant \| undefined` | Badge style for the icon chip. Defaults to the theme's iconChipBg in sm/lg, and to "opacity" (themed 10% bg + colored icon) in wide. |
| `action` | 否 | `ReactNode` | Custom action slot (e.g. button). Takes priority over onKebabClick. |
| `onKebabClick` | 否 | `(() => void) \| undefined` | If set, renders the built-in kebab-menu button. |
| `density` | 否 | `CardDensity \| undefined` | Use compact inside dense dashboards while preserving the default Figma showcase scale. |
| `width` | 否 | `CardWidth \| undefined` | Use full to fill dashboard/grid columns. Use fixed only for Figma-size showcases. |
| `className` | 否 | `string \| undefined` |  |

## StatCardProps (type)

```ts
export type StatCardProps = Parameters<typeof StatCard>[0];
```

## 选型

- Dashboard 首页的主要指标 → `size="sm"`，多张排网格，默认填满列宽
- 重点强调的单指标 → `size="lg"` + `theme` 品牌色 + icon
- 需要强视觉横向锚点 → `size="wide"`
- 需要右上菜单 → `onKebabClick`，或传 `action` 自定义
- 需要图表的指标 → 用 `ProgressStatCard` / `LineChartStatCard` 等变体

## 看板密度

看板使用 `density="compact"`，不要复制私有 `!important` 覆盖。省略 density 保持默认外观；完整九类卡片对照见 `/cases/dashboard-kit`。公开类型 `CardDensity` 与对应 `*Props` 可从 core 导入。

## 用量趋势

- lowerIsBetter 翻转趋势颜色，方向仍表示实际变化。自定义图表可传 chart，chartPosition 可设为 beside，href 可链接至明细。
- Agent 用量面板使用 `layout="usage"`，紧凑排列指标名、数值、变化幅度与迷你图。默认布局保持原有尺寸和趋势样式。
- 支出和令牌用量按天累计，延迟和错误率示例展示日均值。切换 7 天或 30 天，可在指标详情切换图表位置。
