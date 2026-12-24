"use client";
import { NativeInput, NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button, cn, Drawer } from "@aideui/core";
import {
  ChatRoundLineLinear,
  ClockCircleLinear,
  FolderLinear,
  WidgetLinear,
  SidebarMinimalisticLinear,
} from "@aideui/core/icons";
import { FileTabs, useFiles } from "../_workspace";

const results = [
  {
    project: "春夏系列",
    title: "夏季衬衫怎么选料？",
    file: "面料对比",
    fields: ["面料", "克重", "透气性", "手感"],
    rows: [
      ["亚麻", "130", "高", "挺括"],
      ["棉麻混纺", "145", "高", "柔和"],
      ["纯棉", "165", "中", "柔软"],
    ],
    summary: "首选棉麻混纺。透气性接近亚麻，洗后也更容易打理。",
    sources: ["面料样本册", "成衣水洗记录"],
  },
  {
    project: "春夏系列",
    title: "哪些颜色适合上新？",
    file: "色系排序",
    fields: ["色系", "收藏", "加购"],
    rows: [
      ["雾蓝", "218", "86"],
      ["松绿", "194", "80"],
      ["砂岩", "173", "68"],
    ],
    summary: "雾蓝的收藏和加购都排在首位，建议优先打样。",
    sources: ["上新预告", "加购明细"],
  },
  {
    project: "渠道拓展",
    title: "比较门店的到店表现",
    file: "门店客流",
    fields: ["城市", "到店人数", "试穿人数"],
    rows: [
      ["杭州", "824", "263"],
      ["苏州", "692", "251"],
      ["宁波", "579", "160"],
    ],
    summary: "杭州到店人数最多，苏州试穿比例最高。",
    sources: ["客流周报", "试穿登记"],
  },
  {
    project: "渠道拓展",
    title: "哪家门店需要补货？",
    file: "库存统计",
    fields: ["城市", "库存", "日销"],
    rows: [
      ["杭州", "80", "22"],
      ["苏州", "64", "10"],
      ["宁波", "51", "6"],
    ],
    summary: "杭州库存不足四天，建议先补货。",
    sources: ["仓库台账", "门店日报"],
  },
];
const links = [
  ["工作台", "overview", WidgetLinear],
  ["新对话", "?new=1", ChatRoundLineLinear],
  ["自动化", "automations", ClockCircleLinear],
  ["创意团队", "agents", FolderLinear],
] as const;
const clamp = (n: number) => Math.min(360, Math.max(184, n));
export default function ProjectChats() {
  const drag = useRef<number | null>(null);
  const [width, resize] = useState(270);
  const [drawer, toggle] = useState(false);
  const [project, filter] = useState("全部项目");
  const [index, pick] = useState(0);
  const item = results[index];
  const navigation = (
    <div className="flex h-full min-h-0">
      <nav
        aria-label="应用"
        className="flex w-12 shrink-0 flex-col items-center gap-4 border-r border-fg-grey-100 py-4"
      >
        {links.map(([name, path, Icon]) => (
          <Link
            key={name}
            aria-label={name}
            title={name}
            href={"/templates/ai-chat" + (path.startsWith("?") ? path : "/" + path)}
            className="rounded-md p-2 hover:bg-fg-grey-100"
          >
            <Icon size={18} />
          </Link>
        ))}
      </nav>
      <div className="min-w-0 flex-1 space-y-4 overflow-y-auto bg-fg-grey-50 p-3">
        <NativeSelect
          aria-label="筛选项目"
          className="w-full rounded-md border border-fg-grey-200 bg-background p-2"
          value={project}
          onChange={(e) => {
            const p = e.target.value;
            filter(p);
            pick(
              Math.max(
                0,
                results.findIndex((r) => r.project === p),
              ),
            );
          }}
        >
          {["全部项目", "春夏系列", "渠道拓展"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </NativeSelect>
        {["春夏系列", "渠道拓展"]
          .filter((p) => project === "全部项目" || project === p)
          .map((p) => (
            <section key={p}>
              <h2 className="mb-1 px-2 text-xs text-fg-grey-600">{p}</h2>
              {results.map(
                (r, i) =>
                  r.project === p && (
                    <Button variant="unstyled"
                      type="button"
                      key={r.title}
                      className="w-full cursor-pointer rounded-lg p-2 text-left hover:bg-fg-grey-100 aria-pressed:bg-fg-grey-200"
                      aria-pressed={index === i}
                      onClick={() => {
                        pick(i);
                        toggle(false);
                      }}
                    >
                      {r.title}
                    </Button>
                  ),
              )}
            </section>
          ))}
      </div>
    </div>
  );
  return (
    <section aria-label="项目会话" className="flex min-w-0 flex-1 text-sm">
      <div className="hidden shrink-0 rounded-l-xl bg-background min-[900px]:flex" style={{ width: width + 48 }}>
        {navigation}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label="调整会话栏宽度"
        aria-orientation="vertical"
        aria-valuemin={184}
        aria-valuemax={360}
        aria-valuenow={width}
        className="hidden w-1.5 shrink-0 touch-none cursor-col-resize hover:bg-fg-blue focus-visible:bg-fg-blue min-[900px]:block"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = e.pointerId;
          if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current === e.pointerId && e.buttons === 1) resize(clamp(e.clientX - 48));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            resize(clamp(width + (e.key === "ArrowLeft" ? -16 : 16)));
          }
        }}
      />
      <Drawer title="项目会话" side="left" open={drawer} closeLabel="收起会话" onOpenChange={toggle}>
        {navigation}
      </Drawer>
      <div className="@container relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-3 rounded-tr-xl bg-background px-3 @[660px]:mr-[412px]">
          <Button variant="unstyled"
            type="button"
            className="cursor-pointer min-[900px]:hidden"
            aria-label="展开会话"
            onClick={() => toggle(true)}
          >
            <SidebarMinimalisticLinear size={18} />
          </Button>
          <h1 className="truncate font-semibold">{item.title}</h1>
        </header>
        <SearchThread key={index} item={item} />
      </div>
    </section>
  );
}
function SearchThread({ item }: { item: (typeof results)[number] }) {
  const tabs = useFiles(item.file);
  const [workspace, show] = useState(false);
  const [query, edit] = useState("");
  const [search, apply] = useState("");
  const rows = item.rows.filter((row) => row.some((cell) => cell.includes(search)));
  function open(name: string) {
    tabs.open(name);
    show(true);
  }
  return (
    <div className="flex min-h-0 flex-1">
      <div className={cn("min-w-0 flex-1 flex-col rounded-br-xl bg-background @[660px]:flex", workspace ? "hidden" : "flex")}>
        <div className="flex-1 space-y-5 overflow-auto p-5 leading-6">
          <p className="ml-auto w-fit rounded-xl bg-fg-grey-100 p-3">{item.title}</p>
          <details>
            <summary className="cursor-pointer text-xs text-fg-grey-600">已搜索 2 份资料</summary>
            {item.sources.map((s) => (
              <p className="pl-4 text-xs leading-6" key={s}>
                已检索 · {s}
              </p>
            ))}
          </details>
          <p>{item.summary}</p>
          <div className="flex flex-wrap gap-2">
            {[item.file, "资料来源"].map((name) => (
              <Button variant="secondary" key={name} onClick={() => open(name)}>
                {name}
              </Button>
            ))}
          </div>
          {search && (
            <p role="status">
              在表格中查找「{search}」 · {rows.length} 行
            </p>
          )}
        </div>
        <form
          className="m-4 flex gap-2 rounded-xl border border-fg-grey-200 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply(query.trim());
            open(item.file);
          }}
        >
          <NativeInput
            className="min-w-0 flex-1 px-2"
            placeholder="查找表格内容"
            aria-label="查找表格内容"
            value={query}
            onChange={(e) => edit(e.target.value)}
          />
          <Button type="submit">查找</Button>
        </form>
      </div>
      <aside
        className={cn(
          "min-w-0 flex-1 overflow-auto border-l border-fg-grey-100 p-4 @[660px]:-mt-12 @[660px]:z-10 @[660px]:ml-1 @[660px]:rounded-xl @[660px]:border @[660px]:bg-background @[660px]:block @[660px]:w-[408px] @[660px]:flex-none",
          workspace ? "block" : "hidden",
        )}
      >
        <Button variant="unstyled"
          type="button"
          className="mb-4 cursor-pointer text-fg-blue @[660px]:hidden"
          onClick={() => show(false)}
        >
          返回对话
        </Button>
        <FileTabs {...tabs} />
        {tabs.current === item.file ? (
          <>
            <h2 className="mb-4 font-semibold">{item.file}.csv</h2>
            <div className="overflow-x-auto">
              <NativeTable caption="数据预览" className="w-full whitespace-nowrap text-left text-xs tabular-nums">
                <thead className="bg-fg-grey-50">
                  <tr>
                    {item.fields.map((field) => (
                      <th className="border border-fg-grey-200 p-2" key={field}>
                        {field}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i} className="border border-fg-grey-200 p-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </NativeTable>
            </div>
            {search && (
              <Button
                variant="secondary"
                className="mt-3"
                onClick={() => {
                  edit("");
                  apply("");
                }}
              >
                清除筛选
              </Button>
            )}
          </>
        ) : (
          item.sources.map((s) => (
            <p className="border-b border-fg-grey-100 py-3" key={s}>
              {s}
            </p>
          ))
        )}
      </aside>
    </div>
  );
}
