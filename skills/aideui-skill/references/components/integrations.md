# integrations

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/integrations.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## IntegrationConfig (type)

```ts
export type IntegrationConfig = { enabled: boolean; site: string; timezone: string };
```

## IntegrationPicker (value)

```ts
({ services, onToggle, onExplore, onNavigate, host, hostIcon, motion, locale, className }: IntegrationPickerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `services` | 是 | `IntegrationService[]` |  |
| `onToggle` | 是 | `(id: string, connected: boolean) => void` |  |
| `onExplore` | 否 | `((id: string) => void) \| undefined` |  |
| `onNavigate` | 否 | `(() => void) \| undefined` | Called when navigating or clearing selection, independently of toggles. |
| `host` | 否 | `string \| undefined` |  |
| `hostIcon` | 否 | `ReactNode` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## IntegrationPickerProps (type)

```ts
export type IntegrationPickerProps = {
  services: IntegrationService[];
  onToggle: (id: string, connected: boolean) => void;
  onExplore?: (id: string) => void;
  /** Called when navigating or clearing selection, independently of toggles. */
  onNavigate?: () => void;
  host?: string;
  hostIcon?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## IntegrationService (type)

```ts
export type IntegrationService = {
  id: string;
  name: string;
  category: string;
  domain?: string;
  icon?: ReactNode;
  connected: boolean;
  description: string;
  features: string[];
};
```

## IntegrationSettings (value)

```ts
({ name, icon, connectedAt, count, saved, timezones, timezoneLabels, onSave, onGenerate, motion, locale, className }: IntegrationSettingsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `name` | 是 | `string` |  |
| `icon` | 否 | `ReactNode` |  |
| `connectedAt` | 是 | `string` |  |
| `count` | 否 | `number \| undefined` |  |
| `saved` | 是 | `IntegrationConfig` |  |
| `timezones` | 是 | `string[]` |  |
| `timezoneLabels` | 否 | `Record<string, string> \| undefined` |  |
| `onSave` | 是 | `(config: IntegrationConfig, replacementKey?: string) => void` |  |
| `onGenerate` | 否 | `(() => string) \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## IntegrationSettingsProps (type)

```ts
export type IntegrationSettingsProps = {
  name: string;
  icon?: ReactNode;
  connectedAt: string;
  count?: number;
  saved: IntegrationConfig;
  timezones: string[];
  timezoneLabels?: Record<string, string>;
  onSave: (config: IntegrationConfig, replacementKey?: string) => void;
  onGenerate?: () => string;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```
