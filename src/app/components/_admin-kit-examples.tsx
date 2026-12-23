"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Cascader,
  CopyButton,
  DateTimePicker,
  PeriodPicker,
  TreeSelect,
  Descriptions,
  EmptyState,
  HoverCard,
  Kbd,
  LoadingOverlay,
  Loading,
  ButtonGroup,
  NotificationStack,
  Popconfirm,
  Result,
  Separator,
  Skeleton,
  Spinner,
  Splitter,
  Tag,
  TagInput,
  TimePicker,
  TimeCombobox,
  Timeline,
  Transfer,
  Tree,
  type TreeNode,
} from "@aideui/core";
import { CalendarLinear, FolderLinear, UsersGroupRoundedLinear } from "@aideui/core/icons";
import { Section } from "./_shared";
import { ApiBlock, DocExample, ExampleGrid } from "./_doc-blocks";
import type { ApiTableRow } from "./_api-table";

// Admin kit examples, shared by the feedback, other-widget, menu and input-field pages.

const row = (attr: string, type: string, defaultValue: string, description: string): ApiTableRow => ({ attr, type, defaultValue, description });

// ── Feedback ────────────────────────────────────────────────

const CODE_INVITEES = `"use client";
import { useState } from "react";
import { TagInput } from "@aideui/core";

export default function InviteesDemo() {
  const [emails, setEmails] = useState(["maya@example.com", "jon@example.com"]);
  return <div className="grid w-full max-w-md gap-5 text-sm">
    <div className="grid gap-1.5">
      <TagInput color="black" label="邀请成员" keyboardSelection pasteWhitespace max={10} value={emails} onChange={setEmails}
        validate={email => /^[^@\\s]+@[^@\\s]+[.][^@\\s]+$/.test(email) ? null : "请检查邮箱地址"} />
      <div className="flex justify-between gap-2 text-xs text-fg-grey-700">逗号、空格或换行分隔<span>{emails.length}/10</span></div>
    </div>
    <div className="grid gap-1.5">
      <TagInput color="black" label="标签（选填）" keyboardSelection defaultValue={["新手引导", "Q4 launch"]} />
      <p className="text-xs leading-[18px] text-fg-grey-700">输入后按回车或逗号添加标签。</p>
    </div>
  </div>;
}`;

function InviteesDemo() {
  const [emails, setEmails] = useState(["maya@example.com", "jon@example.com"]);
  return <div className="grid w-full max-w-md gap-5 text-sm">
    <div className="grid gap-1.5">
      <TagInput color="black" label="邀请成员" keyboardSelection pasteWhitespace max={10} value={emails} onChange={setEmails}
        validate={email => /^[^@\s]+@[^@\s]+[.][^@\s]+$/.test(email) ? null : "请检查邮箱地址"} />
      <div className="flex justify-between gap-2 text-xs text-fg-grey-700">逗号、空格或换行分隔<span>{emails.length}/10</span></div>
    </div>
    <div className="grid gap-1.5">
      <TagInput color="black" label="标签（选填）" keyboardSelection defaultValue={["新手引导", "Q4 launch"]} />
      <p className="text-xs leading-[18px] text-fg-grey-700">输入后按回车或逗号添加标签。</p>
    </div>
  </div>;
}

const CODE_CHECKSPIN = `"use client";
import { useState } from "react";
import { Spinner } from "@aideui/core";

export default function CheckSpinDemo() {
  const [running, setRunning] = useState(true);
  return <div className="grid w-full max-w-[360px] gap-5 text-[13px] leading-5">
    <div className="rounded-[10px] bg-background pb-2 shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex h-12 items-center justify-between pr-2.5 pl-4">
      <strong className="font-medium tracking-[0.04em]">检查 <span className="ml-1 text-xs font-normal tracking-normal text-fg-grey-700 tabular-nums">{running ? "3/4" : "4/4"}</span></strong>
      <button type="button" aria-label={running ? "运行中，点击完成本轮检查" : "重新检查"} className="inline-flex h-7 w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-fg-grey-200 hover:bg-fg-grey-100" onClick={() => setRunning(!running)}>
        {running && <Spinner size={14} />}{running ? "运行中" : "重新检查"}
      </button>
    </div>
    {["类型检查", "代码规范", "单元测试", "模型评估"].map((label, i) =>
      <div key={label} className="flex h-10 items-center gap-2 border-t border-fg-grey-100 px-4">
        {i === 3 && running ? <Spinner size={16} /> : <span className="w-4 text-center text-fg-grey-700">✓</span>}
        {label}<span className="ml-auto text-xs text-fg-grey-700">{i === 3 && running ? "进行中" : ["12 秒", "8 秒", "41 秒", "1 分 04 秒"][i]}</span>
      </div>)}
    </div>
    <div className="flex items-end justify-center gap-7 text-xs text-fg-grey-700">
      {[12, 14, 16, 20].map(size => <span key={size} className="grid justify-items-center gap-1.5"><span className="grid size-6 place-items-center"><Spinner size={size} /></span>{size}</span>)}
    </div>
  </div>;
}`;

function CheckSpinDemo() {
  const [running, setRunning] = useState(true);
  return <div className="grid w-full max-w-[360px] gap-5 text-[13px] leading-5">
    <div className="rounded-[10px] bg-background pb-2 shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex h-12 items-center justify-between pr-2.5 pl-4">
      <strong className="font-medium tracking-[0.04em]">检查 <span className="ml-1 text-xs font-normal tracking-normal text-fg-grey-700 tabular-nums">{running ? "3/4" : "4/4"}</span></strong>
      <button type="button" aria-label={running ? "运行中，点击完成本轮检查" : "重新检查"} className="inline-flex h-7 w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-fg-grey-200 hover:bg-fg-grey-100" onClick={() => setRunning(!running)}>
        {running && <Spinner size={14} />}{running ? "运行中" : "重新检查"}
      </button>
    </div>
    {["类型检查", "代码规范", "单元测试", "模型评估"].map((label, i) =>
      <div key={label} className="flex h-10 items-center gap-2 border-t border-fg-grey-100 px-4">
        {i === 3 && running ? <Spinner size={16} /> : <span className="w-4 text-center text-fg-grey-700">✓</span>}
        {label}<span className="ml-auto text-xs text-fg-grey-700">{i === 3 && running ? "进行中" : ["12 秒", "8 秒", "41 秒", "1 分 04 秒"][i]}</span>
      </div>)}
    </div>
    <div className="flex items-end justify-center gap-7 text-xs text-fg-grey-700">
      {[12, 14, 16, 20].map(size => <span key={size} className="grid justify-items-center gap-1.5"><span className="grid size-6 place-items-center"><Spinner size={size} /></span>{size}</span>)}
    </div>
  </div>;
}

const CODE_HISTORYLINES = `"use client";
import { Separator } from "@aideui/core";

export default function HistoryLinesDemo() {
  const groups = [
    { day: "今天", rows: [["同步发票", "14:02 · 3 分钟"], ["草拟客服回复", "11:40 · 58 秒"]] },
    { day: "更早", rows: [["用量周报", "周一 · 4 分钟"], ["迁移回调地址", "周日 · 失败"]] },
  ];
  return <div className="w-full max-w-[400px] rounded-[10px] bg-background pb-1.5 text-[13px] leading-5 shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex min-h-12 flex-wrap items-center gap-1 border-b border-fg-grey-100 px-4 text-xs text-fg-grey-700">
      <strong className="mr-auto font-medium tracking-[0.04em] text-fg-black">运行历史</strong>12 次<Separator decorative orientation="vertical" className="h-4 self-center!" />1 次失败<Separator decorative orientation="vertical" className="h-4 self-center!" />41 分钟
    </div>
    {groups.map(({ day, rows }) => <div key={day} className="px-4">
      <div className="grid min-h-[30px] items-center"><Separator label={day} /></div>
      {rows.map(([title, time]) => <div key={title} className="flex min-h-10 flex-wrap items-center justify-between gap-1">
        {title}<span className={time.includes("失败") ? "text-xs text-fg-red" : "text-xs text-fg-grey-700"}>{time}</span>
      </div>)}
    </div>)}
  </div>;
}`;

function HistoryLinesDemo() {
  const groups = [
    { day: "今天", rows: [["同步发票", "14:02 · 3 分钟"], ["草拟客服回复", "11:40 · 58 秒"]] },
    { day: "更早", rows: [["用量周报", "周一 · 4 分钟"], ["迁移回调地址", "周日 · 失败"]] },
  ];
  return <div className="w-full max-w-[400px] rounded-[10px] bg-background pb-1.5 text-[13px] leading-5 shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex min-h-12 flex-wrap items-center gap-1 border-b border-fg-grey-100 px-4 text-xs text-fg-grey-700">
      <strong className="mr-auto font-medium tracking-[0.04em] text-fg-black">运行历史</strong>12 次<Separator decorative orientation="vertical" className="h-4 self-center!" />1 次失败<Separator decorative orientation="vertical" className="h-4 self-center!" />41 分钟
    </div>
    {groups.map(({ day, rows }) => <div key={day} className="px-4">
      <div className="grid min-h-[30px] items-center"><Separator label={day} /></div>
      {rows.map(([title, time]) => <div key={title} className="flex min-h-10 flex-wrap items-center justify-between gap-1">
        {title}<span className={time.includes("失败") ? "text-xs text-fg-red" : "text-xs text-fg-grey-700"}>{time}</span>
      </div>)}
    </div>)}
  </div>;
}

const CODE_ALERT = `<Alert tone="warning" title="套餐即将到期" action={<Button size="sm" variant="secondary">续费</Button>} closable>
  还剩 3 天，到期后成员将无法上传文件。
</Alert>
<Alert tone="success">已保存</Alert>
<Alert tone="error" title="导入失败">第 12 行缺少手机号。</Alert>`;
const CODE_RUNS = `"use client";
import { useState } from "react";
import { ButtonGroup, Loading, Skeleton } from "@aideui/core";

export default function RecentRunsDemo() {
  const [loading, setLoading] = useState(true);
  const runs = [
    ["竞品定价调研", "汇总五家服务商报价", "刚刚"],
    ["更新客户档案", "补充行业与团队信息", "3 分钟前"],
    ["整理会议纪要", "提取后续跟进事项", "9 分钟前"],
    ["生成周报", "合并项目更新", "1 小时前"],
    ["检查数据质量", "核对缺失字段", "昨天"],
  ];
  const row = "flex h-14 items-center gap-3 border-t border-fg-grey-100 px-4";
  return <div className="w-full max-w-[420px] rounded-[10px] bg-background pb-2 text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex h-12 items-center justify-between gap-2 pr-2.5 pl-4">
      <strong className="font-medium tracking-[0.04em]">最近运行</strong>
      <ButtonGroup ariaLabel="显示状态" className="rounded-lg p-0.5 [&>button]:h-6 [&>button]:py-0.5" variant="raised" activeIndex={loading ? 1 : 0}
        items={[{ label: "数据" }, { label: "加载中" }]} onChange={i => setLoading(i === 1)} />
    </div>
    <Loading loading={loading} label="正在加载最近运行" fallback={
      <div>{runs.map(([title], i) => <div className={row} key={title}>
        <Skeleton shape="rect" width={16} height={16} className="rounded-md" />
        <div className="flex-1"><Skeleton lines={2} height={8} width={[ "75%", "62%", "68%", "80%", "52%" ][i]} /></div>
        <Skeleton shape="rect" width={24} height={8} />
      </div>)}</div>
    }>
      <ul>{runs.map(([title, detail, time]) => <li key={title} className={row}>
        <span aria-hidden className="size-4 shrink-0 rounded-md bg-fg-blue-100" />
        <div className="min-w-0 flex-1"><p className="truncate">{title}</p><p className="truncate text-xs text-fg-grey-800">{detail}</p></div>
        <span className="text-xs text-fg-grey-800">{time}</span>
      </li>)}</ul>
    </Loading>
  </div>;
}`;

function RecentRunsDemo() {
  const [loading, setLoading] = useState(true);
  const runs = [
    ["竞品定价调研", "汇总五家服务商报价", "刚刚"],
    ["更新客户档案", "补充行业与团队信息", "3 分钟前"],
    ["整理会议纪要", "提取后续跟进事项", "9 分钟前"],
    ["生成周报", "合并项目更新", "1 小时前"],
    ["检查数据质量", "核对缺失字段", "昨天"],
  ];
  const row = "flex h-14 items-center gap-3 border-t border-fg-grey-100 px-4";
  return <div className="w-full max-w-[420px] rounded-[10px] bg-background pb-2 text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex h-12 items-center justify-between gap-2 pr-2.5 pl-4">
      <strong className="font-medium tracking-[0.04em]">最近运行</strong>
      <ButtonGroup ariaLabel="显示状态" className="rounded-lg p-0.5 [&>button]:h-6 [&>button]:py-0.5" variant="raised" activeIndex={loading ? 1 : 0}
        items={[{ label: "数据" }, { label: "加载中" }]} onChange={i => setLoading(i === 1)} />
    </div>
    <Loading loading={loading} label="正在加载最近运行" fallback={
      <div>{runs.map(([title], i) => <div className={row} key={title}>
        <Skeleton shape="rect" width={16} height={16} className="rounded-md" />
        <div className="flex-1"><Skeleton lines={2} height={8} width={[ "75%", "62%", "68%", "80%", "52%" ][i]} /></div>
        <Skeleton shape="rect" width={24} height={8} />
      </div>)}</div>
    }>
      <ul>{runs.map(([title, detail, time]) => <li key={title} className={row}>
        <span aria-hidden className="size-4 shrink-0 rounded-md bg-fg-blue-100" />
        <div className="min-w-0 flex-1"><p className="truncate">{title}</p><p className="truncate text-xs text-fg-grey-800">{detail}</p></div>
        <span className="text-xs text-fg-grey-800">{time}</span>
      </li>)}</ul>
    </Loading>
  </div>;
}

const CODE_LOADING = `<Spinner label="正在加载" />
<Skeleton shape="circle" />
<Skeleton lines={3} />
<LoadingOverlay loading={refreshing} label="刷新中">{table}</LoadingOverlay>`;
function ScheduleEmptyDemo() {
  const [state, setState] = useState<"empty" | "create" | "ready">("empty");
  const [name, setName] = useState("每周工单汇总");
  const [selected, setSelected] = useState(false);
  return <div className="w-full max-w-md space-y-3 text-sm text-fg-black">
    <div className="flex justify-between text-xs">
      <strong>定时任务 · {state === "ready" ? 1 : 0}</strong>
      {state === "ready" && <button type="button" className="underline" onClick={() => {
        setSelected(false); setState("empty"); setName("每周工单汇总");
      }}>重置</button>}
    </div>
    {state === "empty" ? <EmptyState framed size="compact" icon={<CalendarLinear size={24} />}
      title="还没有定时任务" description="创建任务后，这里会显示下一次运行时间。"
      action={<Button size="sm" variant="secondary" onClick={() => setState("create")}>＋ 新建任务</Button>} />
      : state === "create" ? <form className="space-y-3 rounded-xl border border-fg-grey-200 p-4" onSubmit={event => {
        event.preventDefault();
        if (name.trim()) { setName(name.trim()); setState("ready"); }
      }}>
        <label className="block">任务名称<input className="mt-1 w-full rounded-md border border-fg-grey-200 bg-background p-2" value={name} onChange={e => setName(e.target.value)} /></label>
        <p>每周一 09:00 运行</p>
        <div className="flex gap-2">
          <Button size="sm" type="submit" disabled={!name.trim()}>创建</Button>
          <Button size="sm" variant="secondary" type="button" onClick={() => setState("empty")}>取消</Button>
        </div>
      </form> : <button type="button" aria-pressed={selected} onClick={() => setSelected(!selected)}
        className="flex w-full flex-wrap justify-between gap-2 rounded-lg bg-fg-grey-50 p-3 text-left">
        <span className="truncate">{name}</span><span>下周一 09:00</span>
      </button>}
    <div className="rounded-xl border border-fg-grey-200 p-4">
      <strong>运行详情</strong>
      {selected ? <div className="mt-3 space-y-2 wrap-anywhere"><p>{name}</p><p>等待首次运行 · 暂无用量</p></div> :
        <EmptyState size="compact" title="尚未选择任务" description="选择一项任务，查看运行步骤和用量。" />}
    </div>
  </div>;
}

const CODE_EMPTY = `"use client";
import { useState } from "react";
import { Button, EmptyState } from "@aideui/core";
import { CalendarLinear } from "@aideui/core/icons";

export default function ScheduleEmptyDemo() {
  const [state, setState] = useState<"empty" | "create" | "ready">("empty");
  const [name, setName] = useState("每周工单汇总");
  const [selected, setSelected] = useState(false);
  return <div className="w-full max-w-md space-y-3 text-sm text-fg-black">
    <div className="flex justify-between text-xs">
      <strong>定时任务 · {state === "ready" ? 1 : 0}</strong>
      {state === "ready" && <button type="button" className="underline" onClick={() => {
        setSelected(false); setState("empty"); setName("每周工单汇总");
      }}>重置</button>}
    </div>
    {state === "empty" ? <EmptyState framed size="compact" icon={<CalendarLinear size={24} />}
      title="还没有定时任务" description="创建任务后，这里会显示下一次运行时间。"
      action={<Button size="sm" variant="secondary" onClick={() => setState("create")}>＋ 新建任务</Button>} />
      : state === "create" ? <form className="space-y-3 rounded-xl border border-fg-grey-200 p-4" onSubmit={event => {
        event.preventDefault();
        if (name.trim()) { setName(name.trim()); setState("ready"); }
      }}>
        <label className="block">任务名称<input className="mt-1 w-full rounded-md border border-fg-grey-200 bg-background p-2" value={name} onChange={e => setName(e.target.value)} /></label>
        <p>每周一 09:00 运行</p>
        <div className="flex gap-2">
          <Button size="sm" type="submit" disabled={!name.trim()}>创建</Button>
          <Button size="sm" variant="secondary" type="button" onClick={() => setState("empty")}>取消</Button>
        </div>
      </form> : <button type="button" aria-pressed={selected} onClick={() => setSelected(!selected)}
        className="flex w-full flex-wrap justify-between gap-2 rounded-lg bg-fg-grey-50 p-3 text-left">
        <span className="truncate">{name}</span><span>下周一 09:00</span>
      </button>}
    <div className="rounded-xl border border-fg-grey-200 p-4">
      <strong>运行详情</strong>
      {selected ? <div className="mt-3 space-y-2 wrap-anywhere"><p>{name}</p><p>等待首次运行 · 暂无用量</p></div> :
        <EmptyState size="compact" title="尚未选择任务" description="选择一项任务，查看运行步骤和用量。" />}
    </div>
  </div>;
}`;

const CODE_RESULT = `<Result
  status="success"
  title="提交成功"
  description="审批单已发给财务，预计 1 个工作日内处理。"
  actions={<><Button size="sm">查看审批单</Button><Button size="sm" variant="secondary">返回列表</Button></>}
/>`;

function NotificationStackDemo() {
  const [hidden, setHidden] = useState<string[]>([]);
  const [dark, setDark] = useState<boolean | undefined>(undefined);
  const [digest, setDigest] = useState(false);
  const [details, setDetails] = useState(false);
  const items = [
    { id: "theme", badge: "新功能", title: "深色模式上线了", description: "可以先在这张卡片上预览另一种外观。",
      action: <Button size="sm" variant="secondary" onClick={event => setDark(dark === undefined ? !event.currentTarget.closest('[data-theme="dark"]') : !dark)}>{dark === undefined ? "切换外观" : dark ? "切换浅色" : "切换深色"}</Button> },
    { id: "digest", badge: "订阅", title: "每周运行摘要", description: "每周一查看运行次数、耗时和失败原因。",
      action: <Button size="sm" variant="secondary" onClick={() => setDigest(!digest)}>{digest ? "取消订阅" : "订阅摘要"}</Button> },
    { id: "report", badge: "运行报告", title: "本周报告已生成", description: details ? "共运行 42 次，成功 41 次，失败 1 次。" : "查看本周智能体的运行情况。",
      action: <Button size="sm" variant="secondary" onClick={() => setDetails(!details)}>{details ? "收起报告" : "查看报告"}</Button> },
  ];
  return <div className="w-full max-w-sm" data-theme={dark === undefined ? undefined : dark ? "dark" : "light"}>
    <NotificationStack items={items.filter(item => !hidden.includes(item.id))}
      onDismiss={id => { setHidden(prev => [...prev, id]); setDark(undefined); }}
      empty={<div className="space-y-3 text-center"><p>通知已全部查看</p>
        <Button size="sm" variant="secondary" onClick={() => {
          setHidden([]); setDetails(false); setDigest(false);
        }}>重新查看</Button>
      </div>} />
  </div>;
}

const CODE_STACK = `"use client";
import { useState } from "react";
import { Button, NotificationStack } from "@aideui/core";

export default function NotificationStackDemo() {
  const [hidden, setHidden] = useState<string[]>([]);
  const [dark, setDark] = useState<boolean | undefined>(undefined);
  const [digest, setDigest] = useState(false);
  const [details, setDetails] = useState(false);
  const items = [
    { id: "theme", badge: "新功能", title: "深色模式上线了", description: "可以先在这张卡片上预览另一种外观。",
      action: <Button size="sm" variant="secondary" onClick={event => setDark(dark === undefined ? !event.currentTarget.closest('[data-theme="dark"]') : !dark)}>{dark === undefined ? "切换外观" : dark ? "切换浅色" : "切换深色"}</Button> },
    { id: "digest", badge: "订阅", title: "每周运行摘要", description: "每周一查看运行次数、耗时和失败原因。",
      action: <Button size="sm" variant="secondary" onClick={() => setDigest(!digest)}>{digest ? "取消订阅" : "订阅摘要"}</Button> },
    { id: "report", badge: "运行报告", title: "本周报告已生成", description: details ? "共运行 42 次，成功 41 次，失败 1 次。" : "查看本周智能体的运行情况。",
      action: <Button size="sm" variant="secondary" onClick={() => setDetails(!details)}>{details ? "收起报告" : "查看报告"}</Button> },
  ];
  return <div className="w-full max-w-sm" data-theme={dark === undefined ? undefined : dark ? "dark" : "light"}>
    <NotificationStack items={items.filter(item => !hidden.includes(item.id))}
      onDismiss={id => { setHidden(prev => [...prev, id]); setDark(undefined); }}
      empty={<div className="space-y-3 text-center"><p>通知已全部查看</p>
        <Button size="sm" variant="secondary" onClick={() => {
          setHidden([]); setDetails(false); setDigest(false);
        }}>重新查看</Button>
      </div>} />
  </div>;
}`;

export function FeedbackKitExamples() {
  const [refreshing, setRefreshing] = useState(false);
  return (
    <>
      <Section title="页面反馈" description="提示条、加载、空状态和结果页。">
        <ExampleGrid minItemWidth={420}>
          <DocExample id="alert" title="Alert" summary="页面或区块内的提示：说明、成功、警告、错误。可带操作和关闭。" code={CODE_ALERT} minHeight={260}>
            <div className="flex w-full flex-col gap-3">
              <Alert tone="warning" title="套餐即将到期" action={<Button size="sm" variant="secondary" color="grey">续费</Button>} closable>还剩 3 天，到期后成员将无法上传文件。</Alert>
              <Alert tone="success">已保存</Alert>
              <Alert tone="error" title="导入失败">第 12 行缺少手机号。</Alert>
            </div>
          </DocExample>
          <DocExample id="recentruns" apiId="loading" title="延迟骨架屏（Loading）" summary="切换查看等高的数据行和骨架行。160 毫秒内返回时跳过骨架和加载提示。" code={CODE_RUNS} minHeight={410}>
            <RecentRunsDemo />
          </DocExample>
          <DocExample id="checkspin" apiId="spinner" title="运行检查" summary="点击切换运行状态，按钮宽度保持不变。下方展示四种像素尺寸。" code={CODE_CHECKSPIN} minHeight={330}>
            <CheckSpinDemo />
          </DocExample>
          <DocExample id="spinner" title="Spinner · Skeleton · LoadingOverlay" summary="加载中：转圈、占位骨架，或盖在已有内容上。" code={CODE_LOADING} minHeight={260}>
            <div className="flex w-full flex-col gap-4">
              <div className="flex items-center gap-4"><Spinner size="sm" /><Spinner /><Spinner size="lg" /><Spinner label="正在加载" /></div>
              <div className="flex items-center gap-3"><Skeleton shape="circle" /><Skeleton lines={2} /></div>
              <LoadingOverlay loading={refreshing} label="刷新中" className="rounded-2xl">
                <div className="flex items-center justify-between rounded-2xl bg-fg-grey-50 p-4 text-sm text-fg-grey-900">
                  本月订单 128 笔
                  <Button size="sm" variant="secondary" color="grey" onClick={() => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1500); }}>刷新</Button>
                </div>
              </LoadingOverlay>
            </div>
          </DocExample>
          <DocExample id="notificationstack" title="通知堆叠（NotificationStack）" summary="关闭最上方的通知，下一条会补位。外观切换和订阅仅在示例内生效。" code={CODE_STACK} minHeight={275}>
            <NotificationStackDemo />
          </DocExample>
          <DocExample id="emptystate" title="EmptyState" summary="外框区分空列表和详情面板。新建示例任务后选择它查看详情，不会创建真实计划。" code={CODE_EMPTY} minHeight={260}>
            <ScheduleEmptyDemo />
          </DocExample>
          <DocExample id="result" title="Result" summary="流程结束或整页状态：成功、失败、无权限、找不到。" code={CODE_RESULT} minHeight={260}>
            <Result status="success" title="提交成功" description="审批单已发给财务，预计 1 个工作日内处理。" actions={<><Button size="sm">查看审批单</Button><Button size="sm" variant="secondary" color="grey">返回列表</Button></>} className="py-6" />
          </DocExample>
        </ExampleGrid>
      </Section>
      <Section title="页面反馈 API">
        <ApiBlock id="alert" title="Alert" rows={[
          row("tone", "'info' | 'success' | 'warning' | 'error'", "'info'", "语气和颜色；警告和错误会被读屏立即播报。"),
          row("title / children", "ReactNode", "—", "标题和正文。"),
          row("action", "ReactNode", "—", "右侧操作，窄屏换到下方。"),
          row("closable / onClose", "boolean / () => void", "false", "显示关闭按钮；不传 onClose 时自己隐藏。"),
          row("banner", "boolean", "false", "去掉圆角，贴在页面或卡片顶部。"),
          row("icon", "ReactNode | null", "按语气", "换图标；null 不显示。"),
        ]} />
        <ApiBlock id="spinner" title="Spinner" rows={[
          row("size", "'sm' | 'md' | 'lg' | number", "'md'", "数字表示像素，使用当前文字颜色。"),
          row("label", "string", "—", "旁边的文字，同时让读屏播报。"),
        ]} />
        <ApiBlock id="loading" title="Loading" rows={[
          row("loading", "boolean", "—", "是否正在请求数据。"),
          row("fallback", "ReactNode", "—", "等待时保留尺寸的占位内容。"),
          row("children", "ReactNode", "—", "请求结束后显示的内容。"),
          row("delay", "number", "160", "占位淡入前等待的毫秒数。"),
          row("label", "string", "加载中", "只向读屏器播报一次的状态提示。"),
        ]} />
        <ApiBlock id="skeleton" title="Skeleton" rows={[
          row("shape", "'text' | 'circle' | 'rect'", "'text'", "文字行、头像圆形或矩形块。"),
          row("lines", "number", "1", "文字行数，最后一行较短。"),
          row("width / height", "number | string", "—", "尺寸。"),
        ]} />
        <ApiBlock id="loadingoverlay" title="LoadingOverlay" rows={[
          row("loading", "boolean", "—", "是否盖上加载层，内容保持可见。"),
          row("label", "string", "—", "加载文字。"),
        ]} />
        <ApiBlock id="notificationstack" title="NotificationStack" rows={[
          row("items", "StackNotice[]", "—", "按显示顺序提供 id、title、description，可附加 badge 和 action。"),
          row("onDismiss", "(id: string) => void", "—", "请求关闭当前通知。调用方负责更新列表。"),
          row("empty", "ReactNode", "—", "全部关闭后的内容。"),
          row("motion / locale", "'auto' | 'none' / 'zh' | 'en'", "auto / zh", "动画偏好和语言。"),
        ]} />
        <ApiBlock id="emptystate" title="EmptyState" rows={[
          row("title / description", "ReactNode", "—", "为什么是空的。"),
          row("action", "ReactNode", "—", "下一步操作。"),
          row("icon", "ReactNode", "收件箱", "换插图。"),
          row("framed", "boolean", "false", "为独立空状态增加浅色背景和边框。"),
          row("size", "'default' | 'compact'", "'default'", "compact 用在表格和卡片里。"),
        ]} />
        <ApiBlock id="result" title="Result" rows={[
          row("status", "'success' | 'error' | 'warning' | 'info' | '403' | '404'", "—", "结果类型。"),
          row("title / description", "ReactNode", "—", "结果和说明。"),
          row("actions", "ReactNode", "—", "按钮。"),
          row("children", "ReactNode", "—", "补充信息，例如错误明细。"),
        ]} />
      </Section>
    </>
  );
}

// ── Data display ────────────────────────────────────────────

const org: TreeNode[] = [
  { id: "hq", label: "总部", icon: <FolderLinear size={16} />, meta: 42, children: [
    { id: "rd", label: "研发中心", icon: <UsersGroupRoundedLinear size={16} />, meta: 24, children: [
      { id: "fe", label: "前端组", meta: 8 },
      { id: "be", label: "后端组", meta: 12 },
      { id: "qa", label: "测试组", meta: 4 },
    ] },
    { id: "ops", label: "运营部", icon: <UsersGroupRoundedLinear size={16} />, meta: 10 },
    { id: "fin", label: "财务部", icon: <UsersGroupRoundedLinear size={16} />, meta: 8, disabled: true },
  ] },
];

const CODE_DESCRIPTIONS = `<Descriptions title="订单信息" variant="bordered" columns={2} items={[
  { label: "订单号", value: <>SO-20261123-0042 <CopyButton value="SO-20261123-0042" /></> },
  { label: "状态", value: <StatusBadge label="待发货" color="yellow" /> },
  { label: "客户", value: "杭州云栖科技" },
  { label: "金额", value: "¥ 12,800.00" },
  { label: "备注", value: "周五前发货", span: 2 },
]} />`;
const CODE_TIMELINE = `<Timeline
  items={[
    { title: "提交申请", time: "11-20 09:12", description: "张三", tone: "success" },
    { title: "部门审批通过", time: "11-20 14:30", description: "李四", tone: "success" },
    { title: "财务退回", time: "11-21 10:05", description: "发票抬头有误", tone: "error" },
  ]}
  pending="等待重新提交"
/>`;
const CODE_TREE = `<Tree ariaLabel="组织架构" nodes={org} defaultExpandedIds={["hq", "rd"]} selectedId={selected} onSelect={setSelected} />
<Tree ariaLabel="可见范围" nodes={org} checkable checkedIds={checked} onCheckedChange={setChecked} />`;
function ActivityPreviewDemo() {
  const agents = [
    { id: "scout", name: "Scout", action: "提交了导出修复", time: "2 分钟前", role: "研究助手", description: "阅读新问题，定位原因，为计费团队起草修复方案。", runs: 41, cost: "12.40" },
    { id: "atlas", name: "Atlas", action: "整理了工单", time: "34 分钟前", role: "工单助手", description: "整理用户反馈和优先级，将工单分配到对应项目。", runs: 25, cost: "8.30" },
    { id: "echo", name: "Echo", action: "完成了周报", time: "1 小时前", role: "写作助手", description: "汇总团队一周的变更，生成可发布的更新日志。", runs: 9, cost: "3.20" },
  ];
  const [selected, setSelected] = useState("");
  const active = agents.find(agent => agent.id === selected);
  return <div className="w-full max-w-sm space-y-2 text-sm text-fg-black">
    <strong className="text-xs">最近动态</strong>
    {agents.map(agent => <div key={agent.id} className="flex flex-wrap items-center gap-2 border-b border-fg-grey-200 py-3">
      <UsersGroupRoundedLinear size={18} />
      <HoverCard trigger={<a className="font-semibold underline decoration-dotted underline-offset-4" href="#agent-detail"
        onClick={() => setSelected(agent.id)}>{agent.name}</a>}>
        <strong>{agent.name} · {agent.role}</strong>
        <p className="my-2 text-fg-grey-800">{agent.description}</p>
        <dl className="space-y-1 border-y border-fg-grey-200 py-2 text-xs">
          <div className="flex justify-between"><dt>状态</dt><dd>运行中</dd></div>
          <div className="flex justify-between"><dt>本周</dt><dd>{agent.runs} 次 · {agent.cost} 美元</dd></div>
        </dl>
        <a className="mt-3 block text-center font-medium" href="#agent-detail" onClick={() => setSelected(agent.id)}>查看智能体 →</a>
      </HoverCard>
      <span>{agent.action}</span><span className="ml-auto text-xs text-fg-grey-800">{agent.time}</span>
    </div>)}
    <div id="agent-detail" aria-live="polite" className="scroll-mt-24">
      {active && <div className="rounded-lg bg-fg-grey-50 p-3">
        <strong>{active.name} · {active.role}</strong>
        <p className="my-2">{active.description}</p>
        <p>本周运行 {active.runs} 次 · {active.cost} 美元</p>
        <button type="button" className="mt-2 underline" onClick={() => setSelected("")}>收起详情</button>
      </div>}
    </div>
  </div>;
}

const CODE_HOVER = `"use client";
import { useState } from "react";
import { HoverCard } from "@aideui/core";
import { UsersGroupRoundedLinear } from "@aideui/core/icons";

export default function ActivityPreviewDemo() {
  const agents = [
    { id: "scout", name: "Scout", action: "提交了导出修复", time: "2 分钟前", role: "研究助手", description: "阅读新问题，定位原因，为计费团队起草修复方案。", runs: 41, cost: "12.40" },
    { id: "atlas", name: "Atlas", action: "整理了工单", time: "34 分钟前", role: "工单助手", description: "整理用户反馈和优先级，将工单分配到对应项目。", runs: 25, cost: "8.30" },
    { id: "echo", name: "Echo", action: "完成了周报", time: "1 小时前", role: "写作助手", description: "汇总团队一周的变更，生成可发布的更新日志。", runs: 9, cost: "3.20" },
  ];
  const [selected, setSelected] = useState("");
  const active = agents.find(agent => agent.id === selected);
  return <div className="w-full max-w-sm space-y-2 text-sm text-fg-black">
    <strong className="text-xs">最近动态</strong>
    {agents.map(agent => <div key={agent.id} className="flex flex-wrap items-center gap-2 border-b border-fg-grey-200 py-3">
      <UsersGroupRoundedLinear size={18} />
      <HoverCard trigger={<a className="font-semibold underline decoration-dotted underline-offset-4" href="#agent-detail"
        onClick={() => setSelected(agent.id)}>{agent.name}</a>}>
        <strong>{agent.name} · {agent.role}</strong>
        <p className="my-2 text-fg-grey-800">{agent.description}</p>
        <dl className="space-y-1 border-y border-fg-grey-200 py-2 text-xs">
          <div className="flex justify-between"><dt>状态</dt><dd>运行中</dd></div>
          <div className="flex justify-between"><dt>本周</dt><dd>{agent.runs} 次 · {agent.cost} 美元</dd></div>
        </dl>
        <a className="mt-3 block text-center font-medium" href="#agent-detail" onClick={() => setSelected(agent.id)}>查看智能体 →</a>
      </HoverCard>
      <span>{agent.action}</span><span className="ml-auto text-xs text-fg-grey-800">{agent.time}</span>
    </div>)}
    <div id="agent-detail" aria-live="polite" className="scroll-mt-24">
      {active && <div className="rounded-lg bg-fg-grey-50 p-3">
        <strong>{active.name} · {active.role}</strong>
        <p className="my-2">{active.description}</p>
        <p>本周运行 {active.runs} 次 · {active.cost} 美元</p>
        <button type="button" className="mt-2 underline" onClick={() => setSelected("")}>收起详情</button>
      </div>}
    </div>
  </div>;
}`;

function ShortcutDemo() {
  const [platform, setPlatform] = useState<"mac" | "windows">("mac");
  const shortcuts = [
    { label: "搜索运行记录与文件", keys: ["mod", "K"] },
    { label: "新建任务", keys: ["C"] },
    { label: "运行智能体", keys: ["mod", "↵"] },
    { label: "停止运行", keys: ["mod", "."] },
    { label: "批准并继续", keys: ["mod", platform === "mac" ? "⇧" : "Shift", "A"] },
    { label: "关闭面板", keys: ["Esc"] },
  ];
  return <div className="w-full max-w-sm space-y-2 text-sm text-fg-black">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fg-grey-200 pb-2">
      <strong>键盘快捷键</strong>
      <div role="group" aria-label="操作系统" className="flex rounded-lg bg-fg-grey-100 p-1">
        {(["mac", "windows"] as const).map(os => <button type="button" key={os} aria-pressed={platform === os}
          onClick={() => setPlatform(os)} className="rounded-md px-2 py-1 text-xs aria-pressed:bg-background aria-pressed:shadow-sm">
          {os === "mac" ? "macOS" : "Windows"}
        </button>)}
      </div>
    </div>
    {shortcuts.map(item => <div key={item.label} className="flex items-center justify-between gap-2 py-1">
      <span>{item.label}</span><Kbd keys={item.keys} combined platform={platform} />
    </div>)}
    <p className="border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-800">快捷键帮助 <Kbd>?</Kbd></p>
  </div>;
}

const CODE_SHORTCUT = `"use client";
import { useState } from "react";
import { Kbd } from "@aideui/core";

export default function ShortcutDemo() {
  const [platform, setPlatform] = useState<"mac" | "windows">("mac");
  const shortcuts = [
    { label: "搜索运行记录与文件", keys: ["mod", "K"] },
    { label: "新建任务", keys: ["C"] },
    { label: "运行智能体", keys: ["mod", "↵"] },
    { label: "停止运行", keys: ["mod", "."] },
    { label: "批准并继续", keys: ["mod", platform === "mac" ? "⇧" : "Shift", "A"] },
    { label: "关闭面板", keys: ["Esc"] },
  ];
  return <div className="w-full max-w-sm space-y-2 text-sm text-fg-black">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fg-grey-200 pb-2">
      <strong>键盘快捷键</strong>
      <div role="group" aria-label="操作系统" className="flex rounded-lg bg-fg-grey-100 p-1">
        {(["mac", "windows"] as const).map(os => <button type="button" key={os} aria-pressed={platform === os}
          onClick={() => setPlatform(os)} className="rounded-md px-2 py-1 text-xs aria-pressed:bg-background aria-pressed:shadow-sm">
          {os === "mac" ? "macOS" : "Windows"}
        </button>)}
      </div>
    </div>
    {shortcuts.map(item => <div key={item.label} className="flex items-center justify-between gap-2 py-1">
      <span>{item.label}</span><Kbd keys={item.keys} combined platform={platform} />
    </div>)}
    <p className="border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-800">快捷键帮助 <Kbd>?</Kbd></p>
  </div>;
}`;

const CODE_TAGS = `<Tag color="blue">华东区</Tag>
<Tag color="green" onRemove={remove}>已签约</Tag>
<Kbd keys={["⌘", "K"]} />
<Separator label="或" />`;
const CODE_SPLITTER = `<Splitter defaultSize={40} min={25} max={70} collapsible="end">
  {[<CustomerList key="list" />, <CustomerDetail key="detail" />]}
</Splitter>`;

export function DataDisplayKitExamples() {
  const [selected, setSelected] = useState<string | null>("fe");
  const [checked, setChecked] = useState<string[]>(["fe", "be"]);
  const [tags, setTags] = useState(["华东区", "重点客户", "已签约"]);
  return (
    <>
      <Section title="详情与结构" description="详情字段、时间线、树、标签、快捷键、分割线和可拖拽分栏。">
        <ExampleGrid minItemWidth={420}>
          <DocExample id="descriptions" title="Descriptions" summary="一条记录的字段：订单、客户、成员。" code={CODE_DESCRIPTIONS} minHeight={280}>
            <Descriptions title="订单信息" variant="bordered" columns={2} items={[
              { label: "订单号", value: <span className="inline-flex items-center gap-1">SO-20261123-0042<CopyButton value="SO-20261123-0042" /></span> },
              { label: "状态", value: "待发货" },
              { label: "客户", value: "杭州云栖科技" },
              { label: "金额", value: "¥ 12,800.00" },
              { label: "备注", value: "周五前发货", span: 2 },
            ]} />
          </DocExample>
          <DocExample id="timeline" title="Timeline" summary="审批流、订单进度、操作日志。" code={CODE_TIMELINE} minHeight={280}>
            <Timeline items={[
              { title: "提交申请", time: "11-20 09:12", description: "张三", tone: "success" },
              { title: "部门审批通过", time: "11-20 14:30", description: "李四", tone: "success" },
              { title: "财务退回", time: "11-21 10:05", description: "发票抬头有误", tone: "error" },
            ]} pending="等待重新提交" />
          </DocExample>
          <DocExample id="tree" title="Tree" summary="部门、分类、权限。方向键展开收起，可勾选，父级显示部分选中。" code={CODE_TREE} minHeight={320}>
            <div className="flex w-full flex-col gap-4">
              <Tree ariaLabel="组织架构" nodes={org} defaultExpandedIds={["hq", "rd"]} selectedId={selected} onSelect={id => setSelected(id)} />
              <Tree ariaLabel="可见范围" nodes={org} checkable defaultExpandedIds={["hq", "rd"]} checkedIds={checked} onCheckedChange={setChecked} />
            </div>
          </DocExample>
          <DocExample id="hovercard" title="悬停预览（HoverCard）" summary="将鼠标停在名称上或用 Tab 聚焦。可移入预览查看详情。触屏用户点击名称直接查看。" code={CODE_HOVER} minHeight={260}>
            <ActivityPreviewDemo />
          </DocExample>
          <DocExample id="kbd" title="按键提示（Kbd）" summary="切换操作系统查看同一组快捷键的不同写法。按键仅作提示，不注册全局快捷键。" code={CODE_SHORTCUT} minHeight={340}>
            <ShortcutDemo />
          </DocExample>
          <DocExample id="historylines" apiId="separator" title="运行历史" summary="竖线分隔统计数字，横线按时间分组。读屏只播报带名称的分组。" code={CODE_HISTORYLINES} minHeight={285}>
            <HistoryLinesDemo />
          </DocExample>
          <DocExample id="tag" title="Tag · Kbd · Separator · CopyButton" summary="分类标签、可移除的筛选条件、快捷键提示、分割线、复制。" code={CODE_TAGS} minHeight={280}>
            <div className="flex w-full flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                <Tag color="blue">华东区</Tag><Tag color="violet">VIP</Tag><Tag color="yellow">待跟进</Tag><Tag color="red">逾期</Tag><Tag>草稿</Tag>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map(tag => <Tag key={tag} color="green" onRemove={() => setTags(tags.filter(item => item !== tag))}>{tag}</Tag>)}
              </div>
              <Separator label="或" />
              <div className="flex items-center justify-between text-sm text-fg-grey-700">
                <span className="inline-flex items-center gap-2">搜索 <Kbd keys={["⌘", "K"]} /></span>
                <CopyButton value="sk-forge-demo-key" label="复制密钥" />
              </div>
            </div>
          </DocExample>
          <DocExample id="splitter" title="Splitter" summary="左右或上下两栏，拖动或用方向键调整，双击还原。设了 collapsible，把那一栏拖过它最小尺寸的一半就收起，不松手拖回来又展开。" code={CODE_SPLITTER} minHeight={240}>
            <div className="h-48 w-full overflow-hidden rounded-2xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
              <Splitter defaultSize={45} min={30} max={70} collapsible="end">
                {[
                  <ul key="list" className="flex flex-col gap-1 p-3 text-sm">{["杭州云栖科技", "宁波海纳贸易", "苏州青禾医疗"].map((name, index) => <li key={name} className={index === 0 ? "truncate rounded-lg bg-fg-grey-100 px-3 py-2 font-medium" : "truncate px-3 py-2 text-fg-grey-700"}>{name}</li>)}</ul>,
                  <div key="detail" className="flex flex-col gap-1 p-4 text-sm"><span className="font-semibold text-fg-black">杭州云栖科技</span><span className="text-fg-grey-700">年度合同 · 12 个席位</span></div>,
                ]}
              </Splitter>
            </div>
          </DocExample>
        </ExampleGrid>
      </Section>
      <Section title="详情与结构 API">
        <ApiBlock id="descriptions" title="Descriptions" rows={[
          row("items", "{ label, value, span? }[]", "—", "字段；空值显示「—」。"),
          row("title / extra", "ReactNode", "—", "标题和右侧操作。"),
          row("columns", "1 | 2 | 3 | 4", "3", "宽屏列数，手机上一列。"),
          row("variant", "'plain' | 'bordered'", "'plain'", "bordered 是带底色标签的表格样式。"),
          row("layout", "'vertical' | 'horizontal'", "'vertical'", "标签在上或在左。"),
        ]} />
        <ApiBlock id="timeline" title="Timeline" rows={[
          row("items", "{ title, time?, description?, tone?, icon? }[]", "—", "事件；tone 为 default / accent / success / warning / error。"),
          row("pending", "ReactNode", "—", "最后一个还没发生的步骤。"),
        ]} />
        <ApiBlock id="tree" title="Tree" rows={[
          row("nodes", "TreeNode[]", "—", "{ id, label, icon?, meta?, children?, disabled? }。"),
          row("ariaLabel", "string", "—", "树的名称。"),
          row("expandedIds / defaultExpandedIds / onExpandedChange", "string[]", "[]", "展开的节点。"),
          row("selectedId / onSelect", "string / (id, node) => void", "—", "单选。"),
          row("checkable / checkedIds / onCheckedChange", "boolean / string[]", "false", "勾选；勾父级会勾上所有可用子级，返回的 id 包含全选的父级。"),
        ]} />
        <ApiBlock id="tag" title="Tag" rows={[
          row("color", "'grey' | 'blue' | 'green' | 'yellow' | 'red' | 'violet'", "'grey'", "颜色。记录状态请用 StatusBadge。"),
          row("onRemove", "() => void", "—", "显示移除按钮。"),
          row("icon / size", "ReactNode / 'sm' | 'md'", "— / 'md'", "图标和尺寸。"),
        ]} />
        <ApiBlock id="hovercard" title="HoverCard" rows={[
          row("trigger", "ReactElement", "—", "可聚焦的链接，需转发 ref 和事件。"),
          row("children", "ReactNode", "—", "预览内容。"),
          row("delay / closeDelay", "number", "350 / 200", "打开和关闭延时，单位为毫秒。"),
          row("side / align", "string", "bottom / center", "初始方向和对齐，空间不足时自动调整。"),
          row("onOpenChange", "(open: boolean) => void", "—", "预览状态变化时调用。"),
          row("motion", "'auto' | 'none'", "'auto'", "跟随系统动态效果偏好或关闭动画。"),
        ]} />
        <ApiBlock id="kbd" title="Kbd" rows={[
          row("keys", "string[]", "—", "每个按键一格。mod 在 Apple 设备显示 ⌘，其他设备显示 Ctrl。"),
          row("children", "ReactNode", "—", "不传 keys 时展示单个按键。"),
          row("combined", "boolean", "false", "把组合键放在同一个键帽中。"),
          row("platform", "'auto' | 'mac' | 'windows'", "'auto'", "自动识别或指定展示平台。"),
          row("ariaLabel", "string", "按键读法", "覆盖读屏名称。"),
        ]} />
        <ApiBlock id="separator" title="Separator" rows={[
          row("decorative", "boolean", "false", "装饰线对辅助技术隐藏。"),
          row("orientation", "'horizontal' | 'vertical'", "'horizontal'", "方向。"),
          row("label", "ReactNode", "—", "居中的分段文字。"),
        ]} />
        <ApiBlock id="copybutton" title="CopyButton" rows={[
          row("value", "string", "—", "要复制的内容。"),
          row("label / copiedLabel", "string", "— / '已复制'", "按钮文字；不传 label 时只显示图标。"),
          row("onCopy", "(value) => void", "—", "复制后回调。"),
        ]} />
        <ApiBlock id="splitter" title="Splitter" rows={[
          row("children", "[ReactNode, ReactNode]", "—", "两个面板。"),
          row("orientation", "'horizontal' | 'vertical'", "'horizontal'", "左右或上下。"),
          row("size / defaultSize / onSizeChange", "number", "50", "第一栏占比（%）。"),
          row("min / max", "number", "15 / 85", "占比范围。"),
          row("collapsible", "'start' | 'end'", "—", "可收起的那一栏。拖到它的最小尺寸先停住，再拖过最小尺寸的一半才收起；不松手拖回最小尺寸就展开并继续跟手，松手保留当前状态。Enter 键切换。"),
          row("collapsed / defaultCollapsed / onCollapsedChange", "boolean", "false", "收起状态。拖拽触发的收起展开用 layout 时长，按键或外部切换慢三成；内容先淡出再收。"),
        ]} />
      </Section>
    </>
  );
}

// ── Popconfirm ──────────────────────────────────────────────

const CODE_POPCONFIRM = `<Popconfirm
  tone="danger"
  title="删除这位成员？"
  description="TA 的待办会转给你。"
  confirmLabel="删除"
  onConfirm={() => api.removeMember(id)}
  trigger={<Button size="sm" variant="secondary" color="red">删除</Button>}
/>`;

export function PopconfirmExample() {
  const [log, setLog] = useState("还没有操作");
  return (
    <DocExample id="popconfirm" title="Popconfirm" summary="行内的轻量确认，例如删除一行。焦点先落在「取消」；异步确认时按钮转圈，完成后关闭。" code={CODE_POPCONFIRM} minHeight={220}>
      <div className="flex flex-col items-start gap-3">
        <Popconfirm
          tone="danger"
          title="删除这位成员？"
          description="TA 的待办会转给你。"
          confirmLabel="删除"
          onConfirm={() => new Promise(resolve => setTimeout(resolve, 800)).then(() => setLog("已删除"))}
          onCancel={() => setLog("已取消")}
          trigger={<Button size="sm" variant="secondary" color="red">删除</Button>}
        />
        <span className="text-sm text-fg-grey-700">{log}</span>
      </div>
    </DocExample>
  );
}

export const POPCONFIRM_PROPS: ApiTableRow[] = [
  row("trigger", "ReactElement", "—", "触发按钮。"),
  row("title / description", "ReactNode", "—", "问题和后果。"),
  row("onConfirm", "() => void | Promise", "—", "确认；返回 Promise 时等待完成再关闭。"),
  row("onCancel", "() => void", "—", "取消或点外面关闭。"),
  row("tone", "'default' | 'danger'", "'default'", "danger 用红色确认按钮。"),
  row("confirmLabel / cancelLabel", "string", "'确定' / '取消'", "按钮文字。"),
  row("side / align", "string", "'top' / 'center'", "弹出位置。"),
];

// ── Form inputs ─────────────────────────────────────────────

const regions = [
  { value: "zj", label: "浙江", children: [
    { value: "hz", label: "杭州", children: [{ value: "xh", label: "西湖区" }, { value: "bj", label: "滨江区" }, { value: "yh", label: "余杭区" }] },
    { value: "nb", label: "宁波", children: [{ value: "hs", label: "海曙区" }, { value: "yz", label: "鄞州区" }] },
  ] },
  { value: "js", label: "江苏", children: [
    { value: "nj", label: "南京", children: [{ value: "xw", label: "玄武区" }, { value: "gl", label: "鼓楼区" }] },
    { value: "sz", label: "苏州", children: [{ value: "gs", label: "姑苏区" }, { value: "wz", label: "吴中区" }] },
  ] },
  { value: "sh", label: "上海", children: [{ value: "pd", label: "浦东新区" }, { value: "xh2", label: "徐汇区" }] },
];

const permissions = [
  { value: "order.read", label: "查看订单", description: "订单列表和详情" },
  { value: "order.edit", label: "编辑订单" },
  { value: "order.refund", label: "发起退款", description: "需要财务复核" },
  { value: "customer.read", label: "查看客户" },
  { value: "customer.export", label: "导出客户" },
  { value: "billing.manage", label: "管理账单", disabled: true },
];

const CODE_CASCADER = `<Cascader label="所在地区" options={regions} value={region} onChange={setRegion} />`;
const CODE_SCHEDULE = `"use client";
import { useState } from "react";
import { TimeCombobox } from "@aideui/core";

export default function ScheduleDemo() {
  const [start, setStart] = useState<string | null>("09:30");
  const [limit, setLimit] = useState<string | null>(null);
  return <div className="w-full max-w-[300px] space-y-5 rounded-[10px] bg-background p-5 text-xs leading-[18px] text-fg-grey-800 shadow-xs ring-1 ring-fg-grey-200">
    <div className="space-y-2">
      <TimeCombobox label="运行时间" value={start} min="07:00" max="22:00" onChange={next => {
        setStart(next);
        if (next && limit && next > limit) setLimit(null);
      }} />
      <p>{start ? "每个工作日 " + start + " 运行，使用本地时间。" : "尚未设置运行时间。"}</p>
    </div>
    <div className="space-y-2">
      <TimeCombobox label="最晚开始时间（可选）" value={limit} min={start ?? "07:00"} max="23:00" onChange={setLimit} />
      <p>{limit ? "超过 " + limit + " 后顺延到下一个工作日。" : "不限制最晚开始时间。设置后，超时的运行顺延至下一个工作日。"}</p>
    </div>
  </div>;
}`;

function ScheduleDemo() {
  const [start, setStart] = useState<string | null>("09:30");
  const [limit, setLimit] = useState<string | null>(null);
  return <div className="w-full max-w-[300px] space-y-5 rounded-[10px] bg-background p-5 text-xs leading-[18px] text-fg-grey-800 shadow-xs ring-1 ring-fg-grey-200">
    <div className="space-y-2">
      <TimeCombobox label="运行时间" value={start} min="07:00" max="22:00" onChange={next => {
        setStart(next);
        if (next && limit && next > limit) setLimit(null);
      }} />
      <p>{start ? "每个工作日 " + start + " 运行，使用本地时间。" : "尚未设置运行时间。"}</p>
    </div>
    <div className="space-y-2">
      <TimeCombobox label="最晚开始时间（可选）" value={limit} min={start ?? "07:00"} max="23:00" onChange={setLimit} />
      <p>{limit ? "超过 " + limit + " 后顺延到下一个工作日。" : "不限制最晚开始时间。设置后，超时的运行顺延至下一个工作日。"}</p>
    </div>
  </div>;
}

const CODE_TIMEPICKER = `<TimePicker label="每日提醒" value={time} onChange={setTime} step={5} />`;
const CODE_TAGINPUT = `<TagInput
  label="抄送"
  value={emails}
  onChange={setEmails}
  validate={value => /@/.test(value) ? null : "请输入邮箱地址"}
/>`;
const CODE_TRANSFER = `<Transfer items={permissions} value={granted} onChange={setGranted} titles={["可分配权限", "已分配"]} />`;

const departments: TreeNode[] = [
  { id: "hq", label: "总部", children: [
    { id: "rd", label: "研发中心", children: [{ id: "fe", label: "前端组" }, { id: "be", label: "后端组" }, { id: "qa", label: "测试组" }] },
    { id: "ops", label: "运营部" },
    { id: "fin", label: "财务部" },
  ] },
  { id: "east", label: "华东分公司", children: [{ id: "hz-sales", label: "杭州销售部" }, { id: "nb-sales", label: "宁波销售部" }] },
];

const CODE_DATETIME = `<DateTimePicker label="上线时间" value={launch} onChange={setLaunch} step={5} />`;
const CODE_PERIOD = `<PeriodPicker label="账期" granularity="month" value={month} onChange={setMonth} />
<PeriodPicker label="考核季度" granularity="quarter" value={quarter} onChange={setQuarter} />
<PeriodPicker label="预算年度" granularity="year" value={year} onChange={setYear} />`;
const CODE_TREESELECT = `<TreeSelect label="所属部门" nodes={departments} value={dept} onChange={setDept} />
<TreeSelect label="可见范围" multiple nodes={departments} value={scope} onChange={setScope} />`;

export function FormKitExamples() {
  const [launch, setLaunch] = useState<Date | null>(new Date(2026, 10, 28, 20, 0));
  const [month, setMonth] = useState<Date | null>(new Date(2026, 10, 1));
  const [quarter, setQuarter] = useState<Date | null>(new Date(2026, 9, 1));
  const [year, setYear] = useState<Date | null>(new Date(2026, 0, 1));
  const [dept, setDept] = useState<string | null>("fe");
  const [scope, setScope] = useState<string[]>(["rd", "fe", "be", "qa", "ops"]);
  const [region, setRegion] = useState(["zj", "hz", "xh"]);
  const [time, setTime] = useState("09:30");
  const [emails, setEmails] = useState(["ops@forge.dev"]);
  const [granted, setGranted] = useState(["order.read", "customer.read"]);
  return (
    <>
      <Section title="更多选择" description="级联、时间、日期时间、期间、树形选择、多值输入和穿梭框。">
        <ExampleGrid minItemWidth={420}>
          <DocExample id="cascader" title="Cascader" summary="逐级选择：省市区、类目。" code={CODE_CASCADER} minHeight={200}>
            <Cascader label="所在地区" options={regions} value={region} onChange={setRegion} />
          </DocExample>
          <DocExample id="scheduletime" apiId="timecombobox" title="键入或选择时间（TimeCombobox）" summary="可输入 930、9:30 pm 或 21.30，按回车确认。候选间隔 15 分钟，也可输入范围内的任意分钟。" code={CODE_SCHEDULE} minHeight={360}>
            <ScheduleDemo />
          </DocExample>
          <DocExample id="timepicker" title="TimePicker" summary="时、分（可选秒）分列滚动选择，支持步长。" code={CODE_TIMEPICKER} minHeight={200}>
            <TimePicker label="每日提醒" value={time} onChange={setTime} step={5} />
          </DocExample>
          <DocExample id="invitees" apiId="taginput" title="邀请成员与添加标签" summary="邮箱支持整串粘贴。重复项闪烁，错误项留在输入框。空输入时按方向键选中标签，或连按两次退格删除末项。" code={CODE_INVITEES} minHeight={305}>
            <InviteesDemo />
          </DocExample>
          <DocExample id="taginput" title="TagInput" summary="自由输入多个值，回车或逗号确认，可粘贴一串。" code={CODE_TAGINPUT} minHeight={200}>
            <TagInput label="抄送" value={emails} onChange={setEmails} validate={value => (/@/.test(value) ? null : "请输入邮箱地址")} />
          </DocExample>
          <DocExample id="datetimepicker" title="DateTimePicker" summary="日期和时间一次选完。" code={CODE_DATETIME} minHeight={200}>
            <DateTimePicker label="上线时间" value={launch} onChange={setLaunch} step={5} />
          </DocExample>
          <DocExample id="periodpicker" title="PeriodPicker" summary="按月、季度或年份选择，适合账期、考核和预算。" code={CODE_PERIOD} minHeight={300}>
            <div className="flex w-full flex-col gap-4">
              <PeriodPicker label="账期" granularity="month" value={month} onChange={setMonth} />
              <PeriodPicker label="考核季度" granularity="quarter" value={quarter} onChange={setQuarter} />
              <PeriodPicker label="预算年度" granularity="year" value={year} onChange={setYear} />
            </div>
          </DocExample>
          <DocExample id="treeselect" title="TreeSelect" summary="在下拉里选树上的节点；多选时勾父级等于整枝。" code={CODE_TREESELECT} minHeight={240}>
            <div className="flex w-full flex-col gap-4">
              <TreeSelect label="所属部门" nodes={departments} value={dept} onChange={setDept} />
              <TreeSelect label="可见范围" multiple nodes={departments} value={scope} onChange={setScope} />
            </div>
          </DocExample>
          <div style={{ gridColumn: "1 / -1" }}>
          <DocExample id="transfer" title="Transfer" summary="在两列之间移动，例如分配权限。" code={CODE_TRANSFER} minHeight={360}>
            <Transfer items={permissions} value={granted} onChange={setGranted} titles={["可分配权限", "已分配"]} />
          </DocExample>
          </div>
        </ExampleGrid>
      </Section>
      <Section title="更多选择 API">
        <ApiBlock id="cascader" title="Cascader" rows={[
          row("options", "{ value, label, children?, disabled? }[]", "—", "层级选项。"),
          row("value / defaultValue / onChange", "string[] / (path, options) => void", "[]", "从顶层到所选项的值路径。"),
          row("changeOnSelect", "boolean", "false", "允许选中中间层级。"),
          row("label / placeholder / separator", "string", "— / '请选择' / ' / '", "文字。"),
          row("clearable / disabled / errorMessage / name", "—", "true / false / — / —", "与其它输入框一致。"),
        ]} />
        <ApiBlock id="timecombobox" title="TimeCombobox" rows={[
          row("label", "string", "—", "时间字段的名称。"),
          row("value / defaultValue", "string | null", "—", "受控或初始时间，使用 HH:mm。"),
          row("onChange", "(value: string | null) => void", "—", "清空返回 null，有效时间返回 HH:mm。"),
          row("min / max", "string", "00:00 / 23:59", "包含起止时间的当日范围。"),
          row("step", "number", "15", "候选项分钟间隔。"),
          row("hour12", "boolean", "跟随 locale", "英文默认 12 小时，中文默认 24 小时。"),
        ]} />
        <ApiBlock id="timepicker" title="TimePicker" rows={[
          row("value / defaultValue / onChange", "string", "—", "'HH:mm' 或 'HH:mm:ss'。"),
          row("withSeconds", "boolean", "false", "显示秒。"),
          row("step", "number", "1", "分、秒的步长。"),
          row("label / placeholder / clearable / disabled / errorMessage / name", "—", "—", "与其它输入框一致。"),
        ]} />
        <ApiBlock id="taginput" title="TagInput" rows={[
          row("pasteWhitespace", "boolean", "false", "粘贴时也按空白字符拆分。"),
          row("keyboardSelection", "boolean", "false", "方向键选中，先选中再按退格删除。"),
          row("value / defaultValue / onChange", "string[]", "[]", "已添加的值。"),
          row("validate", "(tag) => string | null", "—", "返回错误文字时拒绝添加。"),
          row("max", "number", "—", "最多个数。"),
          row("separators", "string[]", "[',', '，']", "除回车外确认输入的按键。"),
          row("label / placeholder / disabled / errorMessage / name", "—", "—", "与其它输入框一致；name 为每个值提交一项。"),
        ]} />
        <ApiBlock id="datetimepicker" title="DateTimePicker" rows={[
          row("value / defaultValue / onChange", "Date | null", "null", "日期时间。"),
          row("withSeconds / step", "boolean / number", "false / 1", "是否选秒、分秒步长。"),
          row("minDate / maxDate", "Date", "—", "可选范围。"),
          row("label / placeholder / clearable / disabled / errorMessage / name", "—", "—", "与其它输入框一致；name 提交 YYYY-MM-DDTHH:mm。"),
        ]} />
        <ApiBlock id="periodpicker" title="PeriodPicker" rows={[
          row("granularity", "'month' | 'quarter' | 'year'", "—", "按月、季度或年。"),
          row("value / defaultValue / onChange", "Date | null", "null", "所选期间的第一天，例如第 4 季度是 10 月 1 日。"),
          row("minDate / maxDate", "Date", "—", "超出范围的格子不可选。"),
          row("label / placeholder / clearable / disabled / errorMessage / name", "—", "—", "与其它输入框一致；name 提交 YYYY-MM、YYYY-Qn 或 YYYY。"),
        ]} />
        <ApiBlock id="treeselect" title="TreeSelect" rows={[
          row("nodes", "TreeNode[]", "—", "与 Tree 相同的节点结构。"),
          row("multiple", "boolean", "false", "多选：勾父级等于选中整枝，已选显示为标签。"),
          row("value / defaultValue / onChange", "string | null 或 string[]", "—", "单选是节点 id，多选是 id 数组（包含整枝勾选的父级）。"),
          row("searchable", "boolean", "true", "顶部搜索，匹配项的上级自动展开。"),
          row("label / placeholder / clearable / disabled / errorMessage / name", "—", "—", "与其它输入框一致。"),
        ]} />
        <ApiBlock id="transfer" title="Transfer" rows={[
          row("items", "{ value, label, description?, disabled? }[]", "—", "全部条目。"),
          row("value / defaultValue / onChange", "string[]", "[]", "右侧已选的值。"),
          row("titles", "[ReactNode, ReactNode]", "['可选', '已选']", "两列标题。"),
          row("searchable", "boolean", "true", "每列带搜索。"),
        ]} />
      </Section>
    </>
  );
}
