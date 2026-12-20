"use client";
import { NativeInput, NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState, useRef } from "react";
import { Button, cn } from "@aideui/core";
import { customers } from "../../crm-template/_data";
import { AgentScreen, Mark } from "../_screen";
const labels = ["公司", "类别", "联系人", "负责人", "金额（美元）", "阶段", "最近联系"];
const stages = ["新线索", "洽谈中", "待续约", "已签约"];
const views = ["全部公司", "活跃商机", "续约跟进", "已签约"];
const seed = customers.map((c, i) => ({
  id: i,
  fields: [
    c.company,
    ["企业服务", "零售", "软件", "传媒"][i % 4],
    c.name,
    ["张林", "李青", "赵一"][i % 3],
    c.spent.replace(/[$,]/g, ""),
    stages[i % 4],
    ["今天", "昨天", "三天前", "上周"][i % 4],
  ],
}));
type Edit = { id: number; col: number; value: string };
export default function CRM() {
  const [rows, set] = useState(seed),
    [tabs, open] = useState([0, 1, 2]),
    [view, select] = useState(0),
    [query, search] = useState("");
  const [edit, change] = useState<Edit>(),
    [error, warn] = useState("");
  const table = useRef<HTMLDivElement>(null);
  const visible = rows.filter(
    (r) =>
      (!view || r.fields[5] === stages[view]) &&
      r.fields.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  function begin(id: number, col: number, value: string) {
    warn("");
    change({ id, col, value });
  }
  function cancel() {
    change(undefined);
    warn("");
  }
  function commit() {
    if (!edit) return true;
    const value = edit.value.trim();
    if (!value) {
      warn("请填写" + labels[edit.col]);
      return false;
    }
    if (edit.col === 4 && !/^\d{1,10}(\.\d{1,2})?$/.test(value)) {
      warn("金额请输入非负数字，最多两位小数");
      return false;
    }
    set((prev) =>
      prev.map((r) =>
        r.id !== edit.id ? r : { ...r, fields: r.fields.map((v, i) => (i === edit.col ? value : v)) },
      ),
    );
    cancel();
    return true;
  }
  function switchView(i: number) {
    if (!commit()) return;
    if (!tabs.includes(i)) open([...tabs, i]);
    select(i);
  }
  function add() {
    if (!commit()) return;
    const id = rows.length;
    set((prev) => [
      { id, fields: ["新公司 " + (id + 1), "未分类", "待补充", "未分配", "0", stages[view], "今天"] },
      ...prev,
    ]);
    search("");
    begin(id, 0, "新公司 " + (id + 1));
    if (table.current) {
      table.current.scrollTop = 0;
      table.current.scrollLeft = 0;
    }
  }
  return (
    <AgentScreen
      slug="crm"
      tools={
        <>
          <NativeInput
            aria-label="搜索公司"
            type="search"
            className="w-32 rounded-lg bg-fg-grey-50 p-2"
            placeholder="搜索公司"
            value={query}
            onChange={(e) => {
              if (commit()) search(e.target.value);
            }}
          />
          <Button size="sm" onClick={add}>
            新增行
          </Button>
        </>
      }
    >
      <div className="flex h-full flex-col @[850px]:flex-row">
        <nav
          aria-label="销售管线"
          className="flex shrink-0 gap-1 overflow-auto border-fg-grey-100 p-2 @[850px]:w-40 @[850px]:flex-col @[850px]:border-r"
        >
          {views.map((name, i) => (
            <Button variant="unstyled"
              key={name}
              type="button"
              data-pipeline={i}
              aria-pressed={i === view}
              onClick={() => switchView(i)}
              className="flex shrink-0 cursor-pointer justify-between gap-2 rounded-lg p-2 text-left text-xs aria-pressed:bg-fg-grey-100"
            >
              {name}
              <span>{rows.filter((r) => !i || r.fields[5] === stages[i]).length}</span>
            </Button>
          ))}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 gap-2 overflow-auto p-3">
            {tabs.map((i) => (
              <div key={i} className={cn("flex shrink-0 rounded-lg", i === view && "bg-fg-grey-100")}>
                <Button variant="unstyled"
                  type="button"
                  data-view={i}
                  aria-pressed={view === i}
                  className="cursor-pointer p-2 text-xs"
                  onClick={() => switchView(i)}
                >
                  {views[i]}
                </Button>
                {i !== 0 && (
                  <Button variant="unstyled"
                    type="button"
                    aria-label={"关闭" + views[i]}
                    className="cursor-pointer px-2"
                    onClick={() => {
                      if (!commit()) return;
                      open(tabs.filter((v) => v !== i));
                      if (view === i) select(0);
                    }}
                  >
                    ×
                  </Button>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 px-3 pb-2 text-xs text-fg-grey-600">
            <output>{visible.length} 家公司</output>双击单元格或按回车编辑，仅修改本页样本。
            {edit && (
              <>
                <Button variant="unstyled" type="button" onClick={commit} className="cursor-pointer text-fg-blue">
                  保存
                </Button>
                <Button variant="unstyled" type="button" onClick={cancel} className="cursor-pointer">
                  取消
                </Button>
              </>
            )}
          </div>
          {error && (
            <p role="alert" className="px-3 pb-2 text-xs text-fg-red">
              {error}
            </p>
          )}
          <div ref={table} className="min-h-0 flex-1 overflow-auto">
            <NativeTable caption="客户记录" className="w-full min-w-[900px] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-fg-grey-50 text-fg-grey-600">
                <tr>
                  {labels.map((label) => (
                    <th className="p-3 font-medium" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id} data-company={r.id} className="border-b border-fg-grey-100 hover:bg-fg-grey-50">
                    {r.fields.map((v, i) => {
                      const editing = edit?.id === r.id && edit.col === i;
                      const props = editing
                        ? {
                            autoFocus: true,
                            "aria-label": "编辑" + labels[i],
                            value: edit.value,
                            className: "w-28 rounded-md border border-fg-blue bg-background p-2",
                            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
                              begin(r.id, i, e.target.value),
                            onKeyDown: (e: React.KeyboardEvent) => {
                              if (e.nativeEvent.isComposing) return;
                              if (e.key === "Enter") commit();
                              if (e.key === "Escape") cancel();
                            },
                          }
                        : {};
                      return (
                        <td key={i} data-field={i} className="p-1.5">
                          {editing ? (
                            i === 5 ? (
                              <NativeSelect {...props}>
                                {stages.map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </NativeSelect>
                            ) : (
                              <NativeInput {...props} maxLength={80} onFocus={(e) => e.target.select()} />
                            )
                          ) : (
                            <Button variant="unstyled"
                              type="button"
                              className="flex w-full cursor-text items-center gap-2 rounded-md p-1.5 text-left hover:bg-fg-grey-100"
                              aria-label={labels[i] + " · " + v}
                              onClick={(e) => {
                                if (!e.detail && commit()) begin(r.id, i, v);
                              }}
                              onDoubleClick={() => {
                                if (commit()) begin(r.id, i, v);
                              }}
                            >
                              {i === 0 && <Mark name={v} tone={r.id % 4} />}
                              <span
                                className={cn(
                                  "max-w-44 truncate",
                                  i === 5 && "rounded-full bg-fg-grey-100 px-2 py-1",
                                  i === 5 && v === "待续约" && "text-fg-blue",
                                )}
                              >
                                {i === 4
                                  ? "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2 })
                                  : v}
                              </span>
                            </Button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </NativeTable>
            {!visible.length && <p className="p-4">暂无匹配的公司</p>}
          </div>
        </div>
      </div>
    </AgentScreen>
  );
}
