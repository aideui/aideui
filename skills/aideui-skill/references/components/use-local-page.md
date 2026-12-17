# use-local-page

自动生成；请勿编辑 API 部分。来源：`core/src/lib/use-local-page.ts`；core **0.15.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## useLocalPage (value)

```ts
<T>(items: readonly T[], pageSize: number) => { rows: T[]; currentPage: number; totalPages: number; firstRow: number; lastRow: number; onPageChange(next: number): void; }
```
