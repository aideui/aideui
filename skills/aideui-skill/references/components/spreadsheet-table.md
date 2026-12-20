# spreadsheet-table

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/spreadsheet-table.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## SpreadsheetTable (value)

```ts
({ title, headers, defaultRows, onChange, renderCell, locale }: SpreadsheetTableProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `headers` | 是 | `readonly string[]` | Keep the column order fixed for this sheet. |
| `defaultRows` | 是 | `readonly (readonly string[])[]` | Initial text values, one array per row. Remount to replace the dataset. |
| `onChange` | 否 | `((rows: string[][]) => void) \| undefined` |  |
| `renderCell` | 否 | `((value: string, column: number) => ReactNode) \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |

## SpreadsheetTableProps (type)

```ts
export type SpreadsheetTableProps = {
  title: string;
  /** Keep the column order fixed for this sheet. */
  headers: readonly string[];
  /** Initial text values, one array per row. Remount to replace the dataset. */
  defaultRows: readonly (readonly string[])[];
  onChange?: (rows: string[][]) => void;
  renderCell?: (value: string, column: number) => ReactNode;
  locale?: "zh" | "en";
};
```
