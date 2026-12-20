"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { defaultIntegrations, type Integration } from "@/blocks/integrations-directory/integrations-directory";
import { AgentScreen } from "../_screen";

const extras: Integration[] = [
  ["calendar", "团队日历", "沟通协作", "查询成员空闲时间，安排项目会议。"],
  ["video", "视频会议", "沟通协作", "查找录制与整理会议纪要。"],
  ["docs", "共享文档", "沟通协作", "在团队文档中检索项目资料。"],
  ["drive", "项目网盘", "数据与存储", "浏览共享文件夹和最近更新。"],
  ["metrics", "经营分析", "业务系统", "查看经营指标与收入趋势。"],
  ["issues", "问题跟踪", "开发工具", "创建任务，查询缺陷处理进度。"],
  ["design", "设计协作", "开发工具", "查看设计稿与版本评论。"],
].map(([id, name, category, description], i) => ({
  id,
  name,
  category,
  description,
  initial: name[0],
  state: "available",
  tone: defaultIntegrations[i].tone,
}));
const catalog = [...defaultIntegrations, ...extras];
const groups = [...new Set(catalog.map((app) => app.category))];
export default function Integrations() {
  const [query, search] = useState(""),
    [filter, set] = useState("全部"),
    [expanded, expand] = useState<string[]>([]);
  const [connected, change] = useState(catalog.filter((a) => a.state === "connected").map((a) => a.id));
  const [request, open] = useState(false),
    [name, edit] = useState(""),
    [requests, save] = useState<string[]>([]);
  const visible = catalog.filter(
    (a) =>
      (filter === "全部" || connected.includes(a.id) === (filter === "已连接")) &&
      [a.name, a.description, a.category].some((t) => t.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const exists = [...catalog.map((a) => a.name), ...requests].some(
    (t) => t.toLowerCase() === name.trim().toLowerCase(),
  );
  return (
    <AgentScreen slug="integrations">
      <div className="mx-auto max-w-5xl px-5 pb-12 @2xl:px-10">
        <div data-sticky className="sticky top-0 z-10 space-y-3 border-b border-fg-grey-100 bg-background py-5">
          <h2 className="text-xl font-semibold">连接应用</h2>
          <p className="text-xs text-fg-grey-600">本地演示，不会访问外部应用或提交申请。</p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-auto flex gap-1">
              {["全部", "已连接", "可连接"].map((t) => (
                <Button variant="unstyled"
                  key={t}
                  onClick={() => set(t)}
                  aria-pressed={filter === t}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-fg-grey-600 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black"
                >
                  {t}
                </Button>
              ))}
            </div>
            <NativeInput
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="搜索应用或能力"
              aria-label="搜索应用"
              className="min-w-0 flex-1 rounded-lg border border-fg-grey-200 bg-background px-3 py-1.5 @2xl:max-w-56"
            />
            <Button size="sm" onClick={() => open(true)}>
              申请接入
            </Button>
          </div>
          <output className="block truncate text-xs text-fg-grey-600" title={requests.join("、")}>
            {visible.length} 个应用 · 共 {connected.length} 个已连接
            {requests.length > 0 && " · 已记录 " + requests.length + " 项，最近申请 " + requests.at(-1)}
          </output>
        </div>
        {!visible.length && <p className="py-16 text-center text-fg-grey-600">没有匹配的应用</p>}
        {groups.map((group) => {
          const apps = visible.filter((a) => a.category === group);
          if (!apps.length) return null;
          const more = expanded.includes(group);
          const limited = apps.length > 4 && !query.trim();
          return (
            <section key={group} className="mt-7 space-y-3">
              <h3 className="font-semibold">{group}</h3>
              <ul className="grid gap-x-8 gap-y-2 @2xl:grid-cols-2">
                {apps.slice(0, limited && !more ? 4 : undefined).map((a) => {
                  const on = connected.includes(a.id);
                  return (
                    <li key={a.id} className="flex min-w-0 items-center gap-3 py-2">
                      <span
                        className={cn("grid size-9 shrink-0 place-items-center rounded-xl font-semibold", a.tone)}
                      >
                        {a.initial}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{a.name}</p>
                        <p className="truncate text-xs leading-6 text-fg-grey-600" title={a.description}>
                          {a.description}
                        </p>
                      </div>
                      <Button variant="unstyled"
                        aria-label={(on ? "断开" : "连接") + a.name}
                        title={on ? "断开连接" : "连接"}
                        className={cn(
                          "size-8 shrink-0 cursor-pointer rounded-lg text-lg hover:bg-fg-grey-100",
                          on && "bg-fg-black text-background hover:bg-fg-grey-700",
                        )}
                        onClick={() => change(on ? connected.filter((id) => id !== a.id) : [...connected, a.id])}
                      >
                        {on ? "✓" : "+"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
              {limited && (
                <Button variant="unstyled"
                  aria-expanded={more}
                  className="cursor-pointer text-sm text-fg-grey-600 hover:underline"
                  onClick={() => expand(more ? expanded.filter((g) => g !== group) : [...expanded, group])}
                >
                  {more ? "收起" : "展开更多 · " + (apps.length - 4)}
                </Button>
              )}
            </section>
          );
        })}
      </div>
      <Modal title="申请接入应用" open={request} onOpenChange={open} mobileSheet>
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (exists || !name.trim()) return;
            save([...requests, name.trim()]);
            edit("");
            open(false);
          }}
        >
          <NativeInput
            aria-label="应用名称"
            placeholder="应用名称"
            maxLength={40}
            value={name}
            onChange={(e) => edit(e.target.value)}
            className="w-full rounded-lg border border-fg-grey-200 bg-background p-2"
          />
          {exists && (
            <p role="alert" className="text-fg-red">
              此应用已在目录或申请列表中
            </p>
          )}
          <Button type="submit" disabled={exists || !name.trim()}>
            记录申请
          </Button>
        </form>
      </Modal>
    </AgentScreen>
  );
}
