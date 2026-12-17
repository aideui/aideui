# review-item

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/review-item.tsx`；core **0.15.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ReviewItem (value)

```ts
(props: ReviewItemRegular | ReviewItemCard) => JSX.Element
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `variant="regular"（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `variant` | 选填 | `"regular" \| undefined` |  |
| `subtitle` | 选填 | `string \| undefined` |  |
| `avatar` | 必填 | `string` |  |
| `name` | 必填 | `string` |  |
| `date` | 必填 | `string` |  |
| `rating` | 必填 | `number` |  |
| `content` | 必填 | `string` |  |
| `ratingLabel` | 选填 | `string \| undefined` |  |
| `images` | 选填 | `string[] \| undefined` |  |
| `overflowImageCount` | 选填 | `number \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |

### `variant="card"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `variant` | 必填 | `"card"` |  |
| `onMenuClick` | 选填 | `(() => void) \| undefined` |  |
| `menuLabel` | 选填 | `string \| undefined` |  |
| `width` | 选填 | `CardWidth \| undefined` | Use full to fill dashboard/grid columns. Use fixed only for Figma-size showcases. |
| `avatar` | 必填 | `string` |  |
| `name` | 必填 | `string` |  |
| `date` | 必填 | `string` |  |
| `rating` | 必填 | `number` |  |
| `content` | 必填 | `string` |  |
| `ratingLabel` | 选填 | `string \| undefined` |  |
| `images` | 选填 | `string[] \| undefined` |  |
| `overflowImageCount` | 选填 | `number \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |

## 选型

- 产品评论 / 星级打分 → `ReviewItem`
- 纯文字评论 → `CommentItem`
- 简单活动记录 → `ActivityCard`
