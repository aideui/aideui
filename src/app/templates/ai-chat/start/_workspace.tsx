import { useState, type ReactNode } from "react";
import {
  Avatar as CoreAvatar,
  Button,
  Popover,
  Collapsible,
  TabBar,
  ProgressBar,
  ArtifactCard,
  cn,
} from "@aideui/core";
import { NativeInput, NativeTable } from "@aideui/core/components/ui/native-controls";
import {
  CheckCircleLinear,
  ClockCircleLinear,
  ChartSquareLinear,
  CodeLinear,
  DocumentTextLinear,
  LetterLinear,
  FolderLinear,
  StarsLinear,
  MagniferLinear,
  PlusLinear,
  ListCheckLinear,
  WidgetLinear,
} from "@aideui/core/icons";

export type Task = {
  id: number;
  title: string;
  project: string;
  status: string;
  time: string;
  skill?: string;
  turns: { question: string; answer: string; scope: string }[];
};
export type Project = { name: string; description: string; lead: string; target: string };
export type Skill = { name: string; prompt: string; description: string; project?: string };
export const pages = ["新任务", "任务", "项目", "产物", "技能", "连接器"];
export const routes = ["", "tasks", "projects", "artifacts", "skills", "connectors"];
export const icons = [ChartSquareLinear, CodeLinear, DocumentTextLinear, LetterLinear, FolderLinear];
export const colors = ["text-fg-blue-500", "text-fg-green-600", "text-fg-violet-500", "text-fg-yellow-800", "text-fg-red-500"];
const line = "flex items-center gap-2 rounded-lg hover:bg-fg-black/[.045] text-left cursor-pointer";
const muted = "text-xs text-fg-grey-700";
const chip = "inline-flex h-7 items-center gap-2 rounded-md border border-fg-grey-100 px-2 text-xs shadow-xs";
const card =
  "flex min-w-0 flex-col gap-3 rounded-xl border border-fg-grey-200 p-4 text-left shadow-xs hover:bg-fg-grey-50";
export function Avatar({ name }: { name: string }) {
  const photo = ["林遥", "唐琪"].includes(name) ? "linda-blair" : "john-hoegan";
  return (
    <span aria-hidden className="flex size-5 shrink-0 items-center justify-center [&>*]:scale-[.8333]">
      <CoreAvatar size="xs" src={"/images/protask/crm/" + photo + "-avatar.png"} />
    </span>
  );
}
export function Bar({
  children,
  folded,
  title,
  back,
  action,
  onAction,
}: {
  children?: ReactNode;
  folded: boolean;
  title: string;
  back?: [string, () => void];
  action?: string;
  onAction?: () => void;
}) {
  return (
    <header
      className={cn(
        "flex h-11 shrink-0 items-center gap-2 border-b border-fg-grey-100 pl-4 pr-2.5",
        folded && "md:pl-12",
      )}
    >
      {back && (
        <>
          <Button
            variant="unstyled"
            className="max-w-[32%] truncate text-fg-grey-700 hover:text-foreground"
            onClick={back[1]}
          >
            {back[0]}
          </Button>
          <span className="text-fg-grey-500">/</span>
        </>
      )}
      <h2 className="min-w-0 flex-1 truncate font-medium">{title}</h2>
      {children}
      {action && (
        <Button
          variant="unstyled"
          className="flex h-8 shrink-0 items-center gap-1 rounded-lg bg-foreground px-3 text-background hover:opacity-85"
          onClick={onAction}
        >
          <PlusLinear size={13} />
          {action}
        </Button>
      )}
    </header>
  );
}
function Tabs({ items, value, change }: { items: string[]; value: number; change: (i: number) => void }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <TabBar
        tabs={items.map((label, i) => ({ label, active: i === value }))}
        onChange={change}
        className="min-w-max gap-0 rounded-lg border-none bg-fg-black/[.06] p-0.5 [&_.forge-tab-indicator]:hidden [&_[role=tab]]:h-7 [&_[role=tab]]:rounded-md [&_[role=tab]]:px-3 [&_[role=tab]]:py-0 [&_[role=tab]]:text-[13px] [&_[aria-selected=true]]:bg-background [&_[aria-selected=true]]:font-medium [&_[aria-selected=true]]:text-foreground [&_[aria-selected=true]]:shadow-xs"
      />
    </div>
  );
}
function Choice({
  name,
  items,
  value,
  change,
}: {
  name: string;
  items: string[];
  value: number;
  change: (i: number) => void;
}) {
  return (
    <Popover
      align="end"
      width="148px"
      trigger={
        <Button variant="unstyled" className={cn(chip, "h-8 hover:bg-fg-grey-50")}>
          <ListCheckLinear size={14} />
          {value ? items[value] : name}
        </Button>
      }
    >
      {(dismiss) => (
        <>
          {items.map((s, i) => (
            <Button
              key={s}
              variant="unstyled"
              className={cn(line, "h-8 w-full px-2 text-[13px]", value === i && "bg-fg-grey-100")}
              onClick={() => {
                change(i);
                dismiss();
              }}
            >
              {s}
            </Button>
          ))}
        </>
      )}
    </Popover>
  );
}
const progressColors = ["blue", "green", "purple", "yellow", "red"] as const;
function Progress({ value, index }: { value: number; index: number }) {
  return (
    <span className="flex items-center gap-2 tabular-nums">
      <ProgressBar
        variant="ring"
        value={value}
        color={progressColors[index % progressColors.length]}
        className="size-3.5!"
      />
      {value}%
    </span>
  );
}
const needs = (t: Task) => t.status !== "已完成";
function TaskList({ tasks, inside, go }: { tasks: Task[]; inside: boolean; go: (path: string) => void }) {
  const grid =
    "grid grid-cols-[minmax(0,1fr)_72px_80px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_118px_98px_120px]";
  return (
    <>
      {inside && (
        <div className={cn(grid, muted, "h-8")}>
          <span>名称</span>
          <span>状态</span>
          <span>发起时间 ↓</span>
          <span className="hidden sm:block">负责人</span>
        </div>
      )}
      {(inside ? ["需你处理", "已完成"] : ["待确认", "已暂停", "已完成"]).map((status) => {
        const group = tasks.filter((t) => (status === "需你处理" ? needs(t) : t.status === status));
        if (!group.length) return null;

        const Icon = status === "已完成" ? CheckCircleLinear : ClockCircleLinear;
        return (
          <Collapsible
            key={status}
            defaultOpen
            className={cn(
              "[&>button]:mb-1 [&>button]:gap-1 [&>button]:bg-fg-black/[.045] [&>button]:px-3 [&>button]:py-0 [&>button]:text-[13px] [&>button_svg]:size-3.5 [&_.forge-collapsible-panel>div]:pb-0 [&_.forge-collapsible-panel>div]:text-[13px] [&_.forge-collapsible-panel>div]:text-foreground",
              inside ? "mb-1 [&>button]:h-8" : "mb-4 [&>button]:h-7 [&>button]:w-fit",
            )}
            title={
              <span className="flex items-center gap-2">
                <span
                  className={
                    status === "已暂停" ? "text-fg-red" : status === "待确认" ? "text-fg-yellow-800" : "text-fg-grey-600"
                  }
                >
                  <Icon size={15} />
                </span>
                {status}
                <span className={muted}>{group.length}</span>
              </span>
            }
          >
            {group.map((t) => (
              <Button
                variant="unstyled"
                key={t.id}
                onClick={() => go("task/" + t.id)}
                className={cn(line, "h-10 w-full", inside ? grid : "px-2 sm:px-3.5")}
              >
                <span className="flex min-w-0 items-center gap-2 sm:gap-3">
                  {inside ? (
                    <Icon size={15} />
                  ) : (
                    <>
                      <CodeLinear size={15} />
                      <span className="hidden w-13 shrink-0 font-mono text-xs text-fg-grey-700 sm:block">
                        FN-{t.id}
                      </span>
                    </>
                  )}
                  <span className="truncate">{t.title}</span>
                  {!inside && (needs(t) || t.skill) && (
                    <span
                      className={cn(
                        "hidden max-w-44 truncate rounded px-1.5 text-xs leading-5 sm:block",
                        t.status === "待确认"
                          ? "bg-warning/10 text-fg-yellow-800"
                          : needs(t)
                            ? "bg-danger/10 text-fg-red"
                            : "bg-fg-grey-100 text-fg-grey-800",
                      )}
                    >
                      {needs(t) ? t.status : t.skill}
                    </span>
                  )}
                </span>
                {inside ? (
                  <>
                    <span className={needs(t) ? "text-fg-yellow-800" : muted}>{t.status}</span>
                    <span className={muted}>{t.time}</span>
                    <span className="hidden items-center gap-2 sm:flex">
                      <StarsLinear size={15} />
                      助手
                    </span>
                  </>
                ) : (
                  <>
                    <span className="ml-auto shrink-0">
                      {t.skill ? <StarsLinear size={14} /> : <Avatar name="林遥" />}
                    </span>
                    <span className={cn(muted, "w-16 shrink-0 text-right")}>{t.time}</span>
                  </>
                )}
              </Button>
            ))}
          </Collapsible>
        );
      })}
      {!tasks.length && <Empty />}
    </>
  );
}
function Empty() {
  return <p className="py-12 text-center text-fg-grey-700">暂无匹配内容</p>;
}
export function Workspace({
  page,
  detail,
  projects,
  tasks,
  skills,
  go,
  open,
  folded,
  run,
  apps,
  connect,
  sources,
}: {
  page: number;
  detail?: Project;
  projects: Project[];
  tasks: Task[];
  skills: Skill[];
  go: (path: string) => void;
  open: (name: string) => void;
  folded: boolean;
  run: (s: Skill) => void;
  apps: string[];
  connect: (apps: string[]) => void;
  sources: string[];
}) {
  const [tab, setTab] = useState(0),
    [query, search] = useState(""),
    [filter, setFilter] = useState(0),
    [sort, setSort] = useState(0);
  const match = (s: string) => s.toLowerCase().includes(query.trim().toLowerCase());
  const related = tasks.filter((t) => !detail || t.project === detail.name);
  const artifacts = related.filter((t) => !needs(t));
  const available = skills.filter((s) => !detail || !s.project || s.project === detail.name);
  const progress = (ts: Task[]) => (ts.length ? Math.round((100 * ts.filter((t) => !needs(t)).length) / ts.length) : 0);
  const projectList = projects
    .map((p, i) => ({ p, i, ts: tasks.filter((t) => t.project === p.name) }))
    .filter(
      ({ p, ts }) =>
        match(p.name + p.description) &&
        (!tab || p.lead === "林遥") &&
        (!filter || (filter === 1 ? ts.some(needs) : filter === 2 ? progress(ts) < 100 : progress(ts) === 100)),
    )
    .sort((a, b) =>
      sort === 1
        ? a.p.name.localeCompare(b.p.name, "zh")
        : sort === 2
          ? progress(b.ts) - progress(a.ts)
          : tasks.indexOf(a.ts[0]) - tasks.indexOf(b.ts[0]),
    );
  const title = detail?.name ?? pages[page];
  const action = detail || page === 1 ? "新任务" : page === 2 ? "新建项目" : page === 4 ? "新建技能" : undefined;
  const tabs = detail
    ? ["动态", "任务 " + related.length, "产物 " + artifacts.length, "技能 " + available.length]
    : [
        [],
        ["全部", "我的", "来自技能"],
        ["全部项目", "我的"],
        ["全部", "文档", "图表", "表格", "代码"],
        ["全部", "自定义", "预置"],
        ["已连接 " + apps.length, "目录 " + (sources.length - apps.length)],
      ][page];
  const type = (t: Task) => (t.id === 213 ? 2 : t.title.includes("计划") ? 3 : /测试|合并|接口/.test(t.title) ? 4 : 1);
  const docs = artifacts.filter((t) => detail || (match(t.title) && (!tab || type(t) === tab)));
  const shown = available.filter(
    (s) => detail || (match(s.name + s.prompt) && (!tab || (tab === 1 ? !!s.project : !s.project))),
  );
  const connections = sources.filter((s) => match(s) && apps.includes(s) === !tab);
  return (
    <>
      <Bar
        title={title}
        folded={folded}
        back={detail ? ["项目", () => go("projects")] : undefined}
        action={action}
        onAction={() => (action === "新任务" ? go(detail ? "new/" + projects.indexOf(detail) : "") : open(action!))}
      />
      <div className="min-h-0 flex-1 overflow-auto px-2.5 pt-4 pb-8">
        {detail && (
          <>
            <div className="mb-5 flex flex-wrap gap-1.5">
              <span className={chip}>
                进度 <Progress value={progress(related)} index={projects.indexOf(detail)} />
              </span>
              <span className={chip}>
                负责人 <Avatar name={detail.lead} />
                {detail.lead}
              </span>
              <span className={chip}>
                成员{" "}
                <span className="flex -space-x-1">
                  {["林遥", "陆宁"].map((n) => (
                    <Avatar key={n} name={n} />
                  ))}
                </span>
              </span>
              <span className={chip}>
                应用 <WidgetLinear size={14} />
                {apps.join("、") || "未连接"}
              </span>
              <span className={chip}>目标日期 {detail.target}</span>
            </div>
          </>
        )}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Tabs items={tabs} value={tab} change={setTab} />
          {!detail && (
            <>
              <label className="flex h-8 w-full items-center gap-2 rounded-lg border border-fg-grey-200 px-2.5 shadow-xs sm:ml-auto sm:w-[260px]">
                <MagniferLinear size={15} />
                <NativeInput
                  className="w-full bg-transparent outline-none"
                  aria-label={"搜索" + title}
                  placeholder={"搜索" + title}
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              {page === 2 && (
                <>
                  <Choice
                    name="筛选"
                    items={["全部状态", "需你处理", "进行中", "已完成"]}
                    value={filter}
                    change={setFilter}
                  />
                  <Choice name="排序" items={["最近更新", "名称", "进度"]} value={sort} change={setSort} />
                </>
              )}
            </>
          )}
        </div>
        {detail && tab === 0 && (
          <div className="pt-1">
            {related.map((t) => (
              <Button
                key={t.id}
                variant="unstyled"
                className={cn(
                  line,
                  "relative min-h-11 w-full gap-3 py-2 before:absolute before:top-1/2 before:left-3 before:h-full before:border-l before:border-fg-grey-200 last:before:hidden",
                )}
                onClick={() => go("task/" + t.id)}
              >
                <span className="relative grid size-6 shrink-0 place-items-center rounded-lg bg-background ring-1 ring-fg-grey-100">
                  <StarsLinear size={14} />
                </span>
                <span>
                  助手{needs(t) ? "等待你处理" : "完成了"}「{t.title}」
                </span>
                <span className={cn(muted, "shrink-0")}>{t.time}</span>
              </Button>
            ))}
            <p className="flex items-center gap-3 py-2">
              <Avatar name={detail.lead} />
              {detail.lead} 创建了项目 · {detail.description}
            </p>
          </div>
        )}
        {(page === 1 || (detail && tab === 1)) && (
          <TaskList
            inside={!!detail}
            tasks={related.filter(
              (t) => detail || (match(t.title + t.project + "FN-" + t.id) && (!tab || !!t.skill === (tab === 2))),
            )}
            go={go}
          />
        )}
        {page === 2 && !detail && (
          <>
            <div className="overflow-x-auto">
              <NativeTable
                aria-label="项目列表"
                className="w-full min-w-[330px] table-fixed text-left [&_th]:h-9 [&_th]:font-normal [&_td]:h-9"
              >
                <thead className={muted}>
                  <tr>
                    <th scope="col">名称</th>
                    <th scope="col" className="w-[68px] sm:w-[116px]">
                      进度
                    </th>
                    <th scope="col" className="w-[60px] sm:w-[106px]">
                      待处理
                    </th>
                    <th scope="col" className="w-[72px] sm:w-[136px]">
                      负责人
                    </th>
                    <th scope="col" className="hidden w-24 sm:table-cell">
                      更新时间 {sort === 0 ? "↓" : ""}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projectList.map(({ p, i, ts }) => {
                    const Icon = icons[i % icons.length],
                      count = ts.filter(needs).length;
                    return (
                      <tr key={p.name} className="relative hover:bg-fg-black/[.045] focus-within:bg-fg-black/[.045]">
                        <td>
                          <Button
                            variant="unstyled"
                            onClick={() => go("project/" + i)}
                            className="flex w-full cursor-pointer items-center gap-3 pr-2 after:absolute after:inset-0 sm:pl-1"
                          >
                            <span className={colors[i % colors.length]}>
                              <Icon size={16} />
                            </span>
                            <span className="truncate">{p.name}</span>
                          </Button>
                        </td>
                        <td>
                          <Progress value={progress(ts)} index={i} />
                        </td>
                        <td className={count ? "text-fg-yellow-800" : muted}>{count ? "● " + count : "–"}</td>
                        <td>
                          <span className="flex items-center gap-2">
                            <Avatar name={p.lead} />
                            {p.lead}
                          </span>
                        </td>
                        <td className={cn(muted, "hidden sm:table-cell")}>{ts[0]?.time ?? "刚刚"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </NativeTable>
            </div>
            {!projectList.length && <Empty />}
          </>
        )}
        {(page === 3 || (detail && tab === 2)) && (
          <div className={detail ? "grid gap-3 sm:grid-cols-2" : ""}>
            {docs.map((t) => (
              <div
                key={t.id}
                className={
                  detail ? "min-w-0 rounded-xl border border-fg-grey-200 p-3" : "min-w-0 border-b border-fg-grey-100"
                }
              >
                <ArtifactCard
                  title={t.title}
                  kind={type(t) === 4 ? "code" : type(t) === 3 ? "table" : "document"}
                  meta={t.project + " · " + t.time}
                  variant="row"
                  onOpen={() => open("产物/" + t.id)}
                />
                {detail && <p className="mt-2 line-clamp-2 px-2">{t.turns.at(-1)?.answer}</p>}
              </div>
            ))}
            {!docs.length && <Empty />}
          </div>
        )}
        {(page === 4 || (detail && tab === 3)) && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((s) => (
              <Button variant="unstyled" key={s.name} className={card} onClick={() => run(s)}>
                <span className="flex items-center gap-2 font-medium">
                  <StarsLinear size={16} />
                  {s.name}
                </span>
                <span className="line-clamp-2 text-fg-grey-700">{s.description}</span>
                <span className={muted}>{s.project || "团队技能"} · 使用技能 →</span>
              </Button>
            ))}
            {!shown.length && <Empty />}
          </div>
        )}
        {page === 5 && (
          <>
            {connections.map((s) => (
              <div key={s} className="flex h-14 items-center gap-3 border-b border-fg-grey-100 px-2">
                <WidgetLinear size={18} />
                {s}
                <span className={muted}>{tab ? "可添加" : "已连接 · 本地模拟"}</span>
                <Button
                  variant="secondary"
                  className="ml-auto"
                  onClick={() => connect(tab ? [...apps, s] : apps.filter((a) => a !== s))}
                >
                  {tab ? "连接" : "断开"}
                </Button>
              </div>
            ))}
            {!connections.length && <Empty />}
          </>
        )}
      </div>
    </>
  );
}
