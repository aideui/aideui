"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { Button, Drawer, Modal, cn } from "@aideui/core";
import { NativeInput, NativeSelect, NativeTable, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import {
  BoxLinear,
  ClockCircleLinear,
  DocumentTextLinear,
  LetterLinear,
  MailboxLinear,
  MagniferLinear,
  MenuDotsLinear,
  PaperclipLinear,
  PenNewSquareLinear,
  PlainLinear,
  SidebarMinimalisticLinear,
  StarLinear,
  StarsLinear,
  TagLinear,
  TrashBinTrashLinear,
} from "@aideui/core/icons";
import { useTemplateCompact } from "../../_shared/use-template-mobile";

const groups = ["待处理", "已有草稿", "动态更新"];
const folders = ["收件箱", "星标", "草稿", "已发送", "稍后处理", "归档", "回收站"];
const icons = [
  LetterLinear,
  StarLinear,
  DocumentTextLinear,
  PlainLinear,
  ClockCircleLinear,
  BoxLinear,
  TrashBinTrashLinear,
];
const labels = ["客户", "账单", "产品", "合作", "团队", "安全"];
const tones = [
  "bg-fg-blue-50 text-fg-blue-800",
  "bg-fg-yellow-50 text-fg-yellow-800",
  "bg-fg-violet-50 text-fg-violet-800",
  "bg-fg-green-50 text-fg-green-800",
  "bg-fg-grey-100 text-fg-grey-800",
  "bg-fg-red-50 text-fg-red-800",
];
const samples = [
  ["周晓然", "续约合同能否沿用原价？", "我们的年度合同月底到期，希望本周确认续约条件。", "请确认续约折扣的审批范围。"],
  [
    "徐向明",
    "一季度联合方案",
    "我们整理了明年的发布计划，想邀请你们一起参加。",
    "请确认活动预算和参会人员。",
    "联合方案.txt",
  ],
  ["安全中心", "有新设备登录", "检测到一台新设备登录了你的账户，请确认是否为本人操作。", "请核对登录记录。"],
  ["孙晨", "发票 2041 的税号有误", "您好，今天收到的发票需要更正税号。", "已收到，我们会与财务核对后重新开票。"],
  [
    "林悦",
    "关于接口限流的问题",
    "下周准备导入一批新数据，请问有没有调用限制？",
    "建议分批提交，我会把接入说明发给你。",
  ],
  ["陈思", "周四的演示可以改期吗？", "临时有一场客户会议，想和你确认新的演示时间。", "可以，周五上午十点方便吗？"],
  ["赵云", "设计评审纪要", "附件是今天记录的三项调整，请确认。", "已收到，我会在下次评审前逐项核对。", "评审纪要.txt"],
  ["云账", "月度对账单已生成", "本月对账单已生成，请在月底前核对费用。", "本月费用明细已就绪。", "对账单.txt"],
  ["青山物流", "配送范围更新", "从下周起，新增四个城市支持次日达。", "新增四个服务城市。"],
  ["代码平台", "三个合并请求已通过", "本周三个合并请求已通过审核。", "本周开发进度更新。"],
  ["项目组", "周报已汇总", "本周的跟进记录和下周的工作安排已更新。", "周报可以查阅。"],
];
const initial = samples.map(([from, subject, body, note, file], id) => ({
  from,
  subject,
  body,
  note,
  file,
  id,
  group: id < 3 ? 0 : id < 7 ? 1 : 2,
  label: [0, 3, 5, 1, 2, 0, 4, 1, 3, 2, 4][id],
  time: [
    "12 分钟",
    "48 分钟",
    "1 小时",
    "6 分钟",
    "34 分钟",
    "1 小时",
    "3 小时",
    "4 小时",
    "7 小时",
    "10 小时",
    "昨天",
  ][id],
  unread: [0, 1, 3, 4].includes(id),
  star: id === 4,
  folder: 0,
}));
type Mail = (typeof initial)[number];
const action =
  "flex shrink-0 cursor-pointer items-center gap-2 min-h-[30px] rounded-lg px-2 hover:bg-fg-black/[.05] focus-visible:outline-2";
const field = "w-full rounded-lg border border-fg-grey-200 bg-background p-2 text-sm";
const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((n) => n !== id) : [...list, id]);

export default function MailInbox() {
  const compact = useTemplateCompact();
  const [mail, setMail] = useState(initial);
  const [folder, move] = useState(0);
  const [label, filter] = useState(-1);
  const [query, search] = useState("");
  const [unread, onlyUnread] = useState(false);
  const [smart, groupBy] = useState(true);
  const [folded, fold] = useState<number[]>([]);
  const [picked, pick] = useState<number[]>([]);
  const [tabs, setTabs] = useState<number[]>([]);
  const [active, select] = useState<number>();
  const [drafts, write] = useState<Record<number, string>>({});
  const [sidebar, show] = useState(true);
  const [nav, openNav] = useState(false);
  const [pane, openPane] = useState(false);
  const [menu, edit] = useState<Mail>();
  const [recipient, address] = useState("");
  const [subject, title] = useState("");
  const [prompt, ask] = useState<string>();
  const [notice, announce] = useState("");
  const [focus, setFocus] = useState(0);
  const rows = useRef(new Map<number, HTMLTableRowElement>());
  const current = mail.find((m) => m.id === active);
  const visible = mail.filter(
    (m) =>
      (folder === 1
        ? m.star && m.folder !== 6
        : folder === 2
          ? m.folder === 0 && m.group === 1
          : m.folder === folder) &&
      (label < 0 || m.label === label) &&
      (!unread || m.unread) &&
      (m.subject + m.body + m.from).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const grouped = smart && folder === 0;
  const sections = grouped
    ? groups.map((name, i) => ({ name, items: visible.filter((m) => m.group === i) }))
    : [{ name: "", items: visible }];
  const shown = sections.flatMap((s, i) => (grouped && folded.includes(i) ? [] : s.items));
  const chosen = shown.filter((m) => picked.includes(m.id)).map((m) => m.id);
  const tabStop = shown.some((m) => m.id === focus) ? focus : shown[0]?.id;
  function patch(ids: number[], data: Partial<Mail>) {
    setMail((list) => list.map((m) => (ids.includes(m.id) ? { ...m, ...data } : m)));
    if (data.folder !== undefined) {
      const rest = tabs.filter((id) => !ids.includes(id) && !ids.includes(-id - 2));
      setTabs(rest);
      if (active !== undefined && !rest.includes(active)) select(rest.at(-1));
    }
    pick([]);
    edit(undefined);
  }
  function go(index: number, tag = -1) {
    move(index);
    filter(tag);
    search("");
    onlyUnread(false);
    pick([]);
    fold([]);
    openNav(false);
    announce("");
  }
  function open(id: number) {
    setTabs((list) => (list.includes(id) ? list : [...list, id]));
    select(id);
    openPane(true);
    announce("");
    if (id >= 0) setMail((list) => list.map((m) => (m.id === id ? { ...m, unread: false } : m)));
  }
  function keys(e: KeyboardEvent<HTMLTableRowElement>, item: Mail) {
    if (e.target !== e.currentTarget) return;
    const index = shown.indexOf(item);
    const next: Record<string, number> = {
      Home: 0,
      End: shown.length - 1,
      ArrowDown: Math.min(index + 1, shown.length - 1),
      ArrowUp: Math.max(0, index - 1),
    };
    if (e.key in next) rows.current.get(shown[next[e.key]].id)?.focus();
    else if (e.key === "Enter") open(item.id);
    else if (e.key === " ") pick(toggle(picked, item.id));
    else if (e.key === "F10" && e.shiftKey) edit(item);
    else return;
    e.preventDefault();
  }
  const reply = active === undefined ? "" : (drafts[active] ?? (current?.group === 1 ? current.note : ""));
  function send() {
    if (!reply.trim() || active === undefined || (!current && (!recipient.trim() || !subject.trim()))) return;
    const id = mail.length;
    setMail([
      {
        ...initial[0],
        id,
        subject: current ? "回复 · " + current.subject : subject,
        from: current?.from ?? recipient,
        body: reply,
        group: 2,
        folder: 3,
        unread: false,
        note: "仅本地演示",
        time: "刚刚",
      },
      ...mail.map((m) => (m === current ? { ...m, group: 2 } : m)),
    ]);
    write({ ...drafts, [active]: "" });
    if (!current) {
      address("");
      title("");
      ask(undefined);
    }
    close(active);
    announce("已模拟发送，可在已发送中查看");
  }
  function close(id: number) {
    const rest = tabs.filter((n) => n !== id);
    setTabs(rest);
    if (active === id) select(rest.at(-1));
    if (!rest.length && compact) openPane(false);
  }
  const selectAll = (
    <NativeInput
      type="checkbox"
      aria-label="全选"
      disabled={!shown.length}
      ref={(e) => {
        if (e) e.indeterminate = !!chosen.length && chosen.length < shown.length;
      }}
      checked={!!chosen.length && chosen.length === shown.length}
      onChange={(e) => pick(e.target.checked ? shown.map((m) => m.id) : [])}
    />
  );
  const navigation = (
    <div className="flex h-full flex-col overflow-auto pl-2.5 pr-2 pb-2 pt-2.5">
      <div className="flex mb-3 h-7 shrink-0 items-center justify-between px-1.5">
        <Link className="flex items-center gap-2 font-medium" href="/templates">
          <span className="grid size-5 place-items-center rounded-md bg-foreground text-xs text-background">A</span>
          AideUI
        </Link>
        {!compact && (
          <Button variant="unstyled" aria-label="收起侧栏" onClick={() => show(false)}>
            <SidebarMinimalisticLinear size={17} />
          </Button>
        )}
      </div>
      <label className="mb-3 flex h-[30px] shrink-0 items-center gap-2 rounded-lg bg-background px-2 shadow-xs ring-1 ring-fg-grey-100">
        <MagniferLinear size={15} />
        <NativeInput
          type="search"
          aria-label="搜索邮件"
          placeholder="搜索邮件…"
          className="min-w-0 flex-1 bg-transparent"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            pick([]);
          }}
        />
      </label>
      <Link href="/templates/agent" className={action}>
        <MailboxLinear size={16} />
        邮件助手
      </Link>
      <h2 className="mt-2.5 flex h-[26px] shrink-0 items-center px-2 text-xs text-fg-grey-700">邮件</h2>
      {folders.map((name, i) => {
        const Icon = icons[i];
        return (
          <Button
            key={name}
            variant="unstyled"
            aria-pressed={folder === i && label < 0}
            className={cn(action, "h-[30px] aria-pressed:bg-fg-black/[.055]")}
            onClick={() => go(i)}
          >
            <Icon size={16} />
            {name}
            <span className="ml-auto text-xs text-fg-grey-600">
              {i === 0
                ? mail.filter((m) => !m.folder && m.unread).length
                : i === 2
                  ? mail.filter((m) => !m.folder && m.group === 1).length
                  : null}
            </span>
          </Button>
        );
      })}
      <h2 className="mt-2.5 flex h-[26px] shrink-0 items-center px-2 text-xs text-fg-grey-700">标签</h2>
      {labels.map((name, i) => (
        <Button
          key={name}
          variant="unstyled"
          className={cn(action, "h-[30px] aria-pressed:bg-fg-black/[.055]")}
          aria-pressed={label === i}
          onClick={() => go(0, i)}
        >
          <TagLinear size={16} />
          {name}
        </Button>
      ))}
      <Link className={cn(action, "mt-auto")} href="/templates/agent/settings-profile">
        林青 · 个人资料
      </Link>
    </div>
  );
  const work = (
    <div className="flex h-full min-w-0 flex-col gap-4 overflow-auto p-3">
      <div className="flex shrink-0 gap-1 overflow-auto">
        {tabs.map((id) => (
          <div key={id} className={cn("flex items-center rounded-lg", id === active && "bg-fg-grey-100")}>
            <Button
              variant="unstyled"
              className="max-w-32 truncate px-2 py-1.5"
              aria-pressed={id === active}
              onClick={() => select(id)}
            >
              {id === -1
                ? "写邮件"
                : id < 0
                  ? mail.find((m) => m.id === -id - 2)?.file
                  : mail.find((m) => m.id === id)?.subject}
            </Button>
            <Button variant="unstyled" aria-label="关闭标签" className="p-1.5" onClick={() => close(id)}>
              ×
            </Button>
          </div>
        ))}
      </div>
      {active === undefined ? (
        <p className="m-auto text-fg-grey-600">选择邮件查看详情</p>
      ) : active < -1 ? (
        <article className="whitespace-pre-wrap">{mail.find((m) => m.id === -active - 2)?.body}</article>
      ) : (
        <>
          {current ? (
            <article className="space-y-4">
              <h2 className="text-lg font-medium" dir="auto">
                {current.subject}
              </h2>
              <p dir="auto">
                {current.from} · {current.time}
              </p>
              <p className="whitespace-pre-wrap leading-6">{current.body}</p>
              {current.file && (
                <Button variant="secondary" onClick={() => open(-current.id - 2)}>
                  {current.file}
                </Button>
              )}
              <p className="rounded-lg bg-fg-grey-50 p-3 text-fg-grey-700">{current.note}</p>
            </article>
          ) : (
            <>
              <NativeInput
                className={field}
                aria-label="收件人"
                placeholder="收件人"
                value={recipient}
                onChange={(e) => address(e.target.value)}
              />
              <NativeInput
                className={field}
                aria-label="主题"
                placeholder="主题"
                value={subject}
                onChange={(e) => title(e.target.value)}
              />
              {prompt === undefined ? (
                <Button variant="secondary" onClick={() => ask("")}>
                  AI 起草
                </Button>
              ) : (
                <NativeInput
                  autoFocus
                  className={field}
                  aria-label="起草要求"
                  placeholder="输入要点，按回车生成本地草稿"
                  value={prompt}
                  onChange={(e) => ask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      ask(undefined);
                    }
                    if (e.key === "Enter" && prompt.trim()) {
                      write({ ...drafts, [-1]: recipient + "，你好！\n\n" + prompt + "\n\n期待你的回复。" });
                      ask(undefined);
                    }
                  }}
                />
              )}
            </>
          )}
          {current?.folder !== 3 && (
            <>
              <NativeTextArea
                className={cn(field, "min-h-36")}
                aria-label="邮件正文"
                placeholder="输入回复…"
                value={reply}
                onChange={(e) => write({ ...drafts, [active]: e.target.value })}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !e.nativeEvent.isComposing) send();
                }}
              />
              <Button
                aria-label="模拟发送"
                disabled={!reply.trim() || (!current && (!recipient.trim() || !subject.trim()))}
                onClick={send}
              >
                <PlainLinear size={16} />
                <span className="hidden sm:inline">模拟发送</span>
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
  return (
    <div className="flex h-dvh overflow-hidden bg-fg-grey-50 text-[13px] leading-5 text-fg-black max-sm:p-1.5 sm:py-2 sm:pr-2">
      {!compact && sidebar && <aside className="-my-2 w-[272px] shrink-0">{navigation}</aside>}
      <main className="@container flex min-w-0 flex-1 flex-col overflow-hidden bg-background px-4 rounded-[11px] sm:rounded-xl sm:px-5 shadow-xs border border-fg-grey-100">
        <header className="flex h-12 shrink-0 items-center gap-2">
          {(compact || !sidebar) && (
            <Button variant="unstyled" aria-label="打开侧栏" onClick={() => (compact ? openNav(true) : show(true))}>
              <SidebarMinimalisticLinear size={18} />
            </Button>
          )}
          <span className="text-fg-grey-600">邮件 /</span>
          <h1 className="mr-auto font-medium">{label < 0 ? folders[folder] : labels[label]}</h1>
          <Button variant="unstyled" aria-label="工作区" aria-expanded={pane} onClick={() => openPane(!pane)}>
            <SidebarMinimalisticLinear size={18} />
          </Button>
        </header>
        <div className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 pb-2 max-sm:min-h-[90px]">
          <label className="flex items-center gap-1 text-xs @[580px]:hidden">
            {selectAll}
            <span className="sr-only">全选</span>
          </label>
          {chosen.length ? (
            <>
              <span role="status">已选 {chosen.length}</span>
              <Button size="sm" variant="secondary" onClick={() => patch(chosen, { folder: 5 })}>
                归档
              </Button>
              <Button size="sm" variant="secondary" onClick={() => patch(chosen, { unread: false })}>
                标为已读
              </Button>
            </>
          ) : (
            <>
              <span className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 shadow-xs ring-1 ring-fg-grey-100">
                <MailboxLinear size={16} />
                hello@example.com
              </span>
              <NativeSelect
                aria-label="筛选邮件"
                className="rounded-lg bg-fg-grey-50 px-2 py-1.5"
                value={Number(unread)}
                onChange={(e) => {
                  onlyUnread(e.target.value === "1");
                  pick([]);
                }}
              >
                <option value="0">全部</option>
                <option value="1">未读</option>
              </NativeSelect>
            </>
          )}
          <div className="ml-auto flex items-center gap-2">
            {folder === 0 && !chosen.length && (
              <Button
                variant="unstyled"
                role="switch"
                aria-checked={smart}
                className={action}
                onClick={() => {
                  groupBy(!smart);
                  pick([]);
                }}
              >
                <StarsLinear size={15} />
                智能分类
                <span
                  className={cn(
                    "flex h-4 w-7 rounded-full p-0.5",
                    smart ? "justify-end bg-linear-to-r from-fg-violet-500 to-fg-red-400" : "bg-fg-grey-400",
                  )}
                >
                  <span className="size-3 rounded-full bg-background" />
                </span>
              </Button>
            )}
            {!chosen.length && (
              <Button size="sm" className="h-8" onClick={() => open(-1)}>
                <PenNewSquareLinear size={15} />
                写邮件
              </Button>
            )}
          </div>
        </div>
        <div role="status" className="text-xs leading-5 text-fg-grey-700">
          {notice}
        </div>
        <div className="min-h-0 overflow-auto [scrollbar-width:none]">
          <NativeTable caption="邮件列表" className="block w-full table-fixed text-left @[580px]:table">
            <thead className="hidden @[580px]:table-header-group sticky top-0 z-10 bg-fg-grey-50 text-xs text-fg-grey-600">
              <tr className="h-9 [&>th]:font-normal">
                <th className="w-10 rounded-l-lg text-center">{selectAll}</th>
                <th>
                  <div className="flex gap-3">
                    <span className="@[580px]:w-[188px]">发件人</span>
                    <span className="hidden flex-1 @[580px]:block">邮件内容</span>
                    <span className="hidden w-[120px] @[580px]:block">标签</span>
                  </div>
                </th>
                <th className="w-20 @[580px]:w-[84px] rounded-r-lg pr-3 text-right">接收时间</th>
              </tr>
            </thead>
            {sections.map(
              ({ name, items }, i) =>
                !!items.length && (
                  <tbody key={name} className="block w-full @[580px]:table-row-group">
                    {grouped && (
                      <tr className="block @[580px]:table-row">
                        <th colSpan={3} className="block @[580px]:table-cell">
                          <Button
                            variant="unstyled"
                            aria-expanded={!folded.includes(i)}
                            className={cn(action, "h-11 @[580px]:h-12 w-full text-[13px] font-medium")}
                            onClick={() => {
                              fold(toggle(folded, i));
                              pick([]);
                            }}
                          >
                            <span aria-hidden>{folded.includes(i) ? "›" : "⌄"}</span>
                            <StarsLinear
                              size={15}
                              className={["text-fg-red-500", "text-fg-blue-500", "text-fg-grey-600"][i]}
                            />
                            {name}
                            <span className="rounded-md bg-fg-grey-100 px-1.5 text-xs">{items.length}</span>
                          </Button>
                        </th>
                      </tr>
                    )}
                    {(!grouped || !folded.includes(i)) &&
                      items.map((m) => (
                        <tr
                          key={m.id}
                          ref={(e) => {
                            if (e) rows.current.set(m.id, e);
                            else rows.current.delete(m.id);
                          }}
                          tabIndex={m.id === tabStop ? 0 : -1}
                          aria-selected={chosen.includes(m.id)}
                          onFocus={() => setFocus(m.id)}
                          onKeyDown={(e) => keys(e, m)}
                          onClick={() => open(m.id)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            edit(m);
                          }}
                          className={cn(
                            "group relative grid grid-cols-[28px_minmax(0,1fr)] items-center @[580px]:table-row @[580px]:h-[52px] cursor-pointer shadow-[inset_0_-1px_var(--color-fg-grey-100)] hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground aria-selected:bg-fg-grey-100",
                            m.group === 1 ? "h-[72.5px]" : "h-[69px]",
                          )}
                        >
                          <td className="self-start pt-4 @[580px]:pt-0 @[580px]:text-center">
                            <NativeInput
                              type="checkbox"
                              tabIndex={-1}
                              aria-label={"选择" + m.subject}
                              checked={picked.includes(m.id)}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => pick(toggle(picked, m.id))}
                            />
                          </td>
                          <td className="min-w-0 py-2">
                            <div className="flex min-w-0 flex-col gap-0 @[580px]:flex-row @[580px]:items-center @[580px]:gap-3">
                              <div className="flex min-w-0 items-center gap-2 pr-24 @[580px]:pr-0 @[580px]:w-[188px] @[580px]:shrink-0">
                                <span
                                  className={cn(
                                    "grid size-7 shrink-0 place-items-center rounded-full text-xs",
                                    tones[m.id % 5],
                                  )}
                                >
                                  {m.from.slice(0, 1)}
                                </span>
                                <bdi className={cn("truncate", m.unread && "font-semibold")}>{m.from}</bdi>
                                {m.unread && (
                                  <span
                                    role="img"
                                    aria-label="未读"
                                    className="size-1.5 shrink-0 rounded-full bg-fg-blue-500"
                                  />
                                )}
                              </div>
                              <div className="min-w-0 truncate pl-9 @[580px]:pl-0 @[580px]:flex-1">
                                {m.group === 1 && (
                                  <span className="mr-2 rounded-md bg-fg-blue-50 px-1.5 py-0.5 text-xs text-fg-blue-800">
                                    草稿就绪
                                  </span>
                                )}
                                <bdi className={m.unread ? "font-semibold" : ""}>{m.subject}</bdi>{" "}
                                <span className="ml-1 text-fg-grey-600" dir="auto">
                                  {m.body}
                                </span>
                              </div>
                              <div className="absolute right-[76px] top-4 flex items-center gap-2 @[580px]:static @[580px]:w-[120px] @[580px]:shrink-0">
                                <span
                                  className={cn(
                                    "sr-only @[580px]:not-sr-only @[580px]:rounded-md @[580px]:px-2 @[580px]:py-0.5 text-xs",
                                    tones[m.label],
                                  )}
                                >
                                  {labels[m.label]}
                                </span>
                                {m.file && (
                                  <Button
                                    variant="unstyled"
                                    aria-label={m.file}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      open(-m.id - 2);
                                    }}
                                  >
                                    <PaperclipLinear size={15} />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="absolute right-0 top-3 @[580px]:static">
                            <div className="flex items-center justify-end gap-1 text-xs">
                              {m.star && <StarLinear size={13} className="text-fg-yellow-700" />}
                              {m.time}
                              <Button
                                variant="unstyled"
                                tabIndex={-1}
                                aria-label={m.subject + "的操作"}
                                className="p-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  edit(m);
                                }}
                              >
                                <MenuDotsLinear size={15} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                ),
            )}
          </NativeTable>
          {!visible.length && <p className="py-20 text-center text-fg-grey-600">暂无邮件</p>}
        </div>
      </main>
      {!compact && pane && (
        <aside className="ml-1 w-[388px] shrink-0 rounded-xl border border-fg-grey-100 bg-background">{work}</aside>
      )}
      <Drawer open={compact && nav} onOpenChange={openNav} title="邮件" side="left" closeLabel="关闭导航">
        {navigation}
      </Drawer>
      <Drawer open={compact && pane} onOpenChange={openPane} title="工作区" closeLabel="关闭工作区">
        {work}
      </Drawer>
      <Modal
        open={!!menu}
        onOpenChange={(v) => {
          if (!v) edit(undefined);
        }}
        title="邮件操作"
      >
        {menu && (
          <div className="grid gap-2 text-sm">
            <Button variant="secondary" onClick={() => patch([menu.id], { unread: !menu.unread })}>
              {menu.unread ? "标为已读" : "标为未读"}
            </Button>
            <Button variant="secondary" onClick={() => patch([menu.id], { star: !menu.star })}>
              {menu.star ? "取消星标" : "添加星标"}
            </Button>
            <label>
              标签
              <NativeSelect
                className={field}
                value={menu.label}
                onChange={(e) => patch([menu.id], { label: Number(e.target.value) })}
              >
                {labels.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label>
              移动到分组
              <NativeSelect
                className={field}
                value={menu.folder ? -1 : menu.group}
                onChange={(e) => patch([menu.id], { group: Number(e.target.value), folder: 0 })}
              >
                <option value={-1} disabled>
                  请选择
                </option>
                {groups.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            </label>
            {[4, 5, 6]
              .filter((n) => menu.folder !== n)
              .map((n) => (
                <Button key={n} variant="secondary" onClick={() => patch([menu.id], { folder: n })}>
                  {folders[n]}
                </Button>
              ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
