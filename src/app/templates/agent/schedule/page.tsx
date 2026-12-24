"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useEffect, useState } from "react";
import { FullCalendar, Button, Modal, cn, type CalendarEvent } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import "./schedule.css";

type Meeting = { title: string; at: number; people: string[]; color: CalendarEvent["color"] };
const start = new Date(2026, 11, 16, 8, 42).getTime();
const hour = 3600000;
const names = ["林悦", "陈思远", "周予安", "许知夏"];
const colors = ["blue", "purple", "green", "yellow"] as const;
const topics = ["项目晨会", "客户访谈", "财务核对", "投决预审", "团队周会", "产品路演", "交付复盘"];
const seed: Meeting[] = [];
for (let day = -2; day <= 9; day++) {
  if ([0, 6].includes(new Date(start + day * 24 * hour).getDay())) continue;
  [9, 10.5, 13, 15].forEach((h, i) => {
    const n = day + 2 + i;
    seed.push({
      title: topics[n % topics.length],
      at: new Date(2026, 11, 16 + day, Math.floor(h), (h % 1) * 60).getTime(),
      people: [names[n % 4], names[(n + 1) % 4]],
      color: colors[n % colors.length],
    });
  });
}
const pad = (n: number) => String(n).padStart(2, "0");
function date(at: number) {
  const d = new Date(at);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
function clock(at: number) {
  const d = new Date(at);
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}
function countdown(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return pad(Math.floor(seconds / 3600)) + ":" + pad(Math.floor(seconds / 60) % 60) + ":" + pad(seconds % 60);
}
const input = "block w-full min-w-0 rounded-lg border border-fg-grey-200 bg-background px-3 py-2";
export default function Schedule() {
  const [now, tick] = useState(start),
    [meetings, set] = useState(seed),
    [selected, open] = useState<Meeting>(),
    [joined, join] = useState(false),
    [creating, create] = useState(false);
  const [query, search] = useState(""),
    [title, edit] = useState(""),
    [when, plan] = useState(""),
    [guests, invite] = useState("");
  useEffect(() => {
    const initial = Date.now();
    const id = window.setInterval(() => tick(start + Date.now() - initial), 1000);
    return () => window.clearInterval(id);
  }, []);
  function show(item: Meeting, enter = false) {
    open(item);
    join(enter);
  }
  const visible = meetings.filter((m) =>
    [m.title, ...m.people].some((t) => t.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const upcoming = visible.filter((m) => m.at > now).slice(0, 4);
  const events: CalendarEvent[] = visible.map((m) => {
    const d = new Date(m.at);
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      hour: d.getHours(),
      minute: d.getMinutes(),
      durationMinutes: 60,
      label: m.title,
      color: m.color,
      attendees: m.people.map((name) => ({ name })),
      onJoin: () => show(m, true),
    };
  });
  const people = Array.from(
    new Set(
      guests
        .split(/[,，、\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
  const at = new Date(when).getTime();
  const valid = !!title.trim() && at > now && people.length > 0 && date(at) === date(at + hour - 1);
  return (
    <AgentScreen
      slug="schedule"
      tools={
        <Button
          size="sm"
          onClick={() => {
            const t = now + hour;
            plan(date(t) + "T" + clock(t));
            create(true);
          }}
        >
          新建会议
        </Button>
      }
    >
      <div className="space-y-4 p-4 @2xl:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-medium">即将开始</h2>
          <span className="mr-auto text-xs text-fg-grey-600">
            演示时间 · {date(now)} {clock(now)}
          </span>
          <NativeInput
            type="search"
            aria-label="搜索会议或参会人"
            placeholder="搜索会议或参会人"
            className="min-w-0 rounded-lg border border-fg-grey-200 bg-background px-3 py-1.5"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="grid grid-flow-col auto-cols-[minmax(224px,1fr)] gap-3 overflow-x-auto py-2">
          {upcoming.map((m, i) => (
            <article
              data-upcoming
              key={m.at + ":" + i}
              className={cn(
                "min-w-0 space-y-3 rounded-xl p-4 motion-safe:transition-transform motion-safe:hover:-translate-y-1",
                ["bg-fg-blue-50", "bg-fg-violet-50", "bg-fg-green-50", "bg-fg-yellow-50"][i],
              )}
            >
              <Button variant="unstyled" className="block w-full cursor-pointer text-left" onClick={() => show(m)}>
                <span className="block truncate font-medium">{m.title}</span>
                <span className="mt-1 block text-xs text-fg-grey-700">
                  {date(m.at).slice(5)} · {clock(m.at)}–{clock(m.at + hour)}
                </span>
              </Button>
              <div className="flex justify-between gap-2 text-xs">
                <Button variant="unstyled"
                  aria-label={"进入" + m.title}
                  className="cursor-pointer underline underline-offset-4"
                  onClick={() => show(m, true)}
                >
                  加入会议
                </Button>
                <time className="tabular-nums">{countdown(m.at - now)} 后</time>
              </div>
            </article>
          ))}
          {!upcoming.length && <p className="text-fg-grey-600">没有即将开始的会议</p>}
        </div>
        <FullCalendar
          view="week"
          schedule
          now={new Date(now)}
          events={events}
          className="agent-meeting-calendar"
        />
      </div>
      <Modal
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) open(undefined);
        }}
        title={selected?.title || "会议详情"}
        mobileSheet
      >
        {selected && (
          <div className="space-y-4 p-5">
            <p>
              {date(selected.at)} · {clock(selected.at)}–{clock(selected.at + hour)}
            </p>
            <h3>参会人 · {selected.people.length}</h3>
            <ul className="space-y-2">
              {selected.people.map((s) => (
                <li key={s} className="flex items-center gap-2 [overflow-wrap:anywhere]">
                  <Mark name={s} />
                  {s}
                </li>
              ))}
            </ul>
            <p role="status" className="text-sm text-fg-grey-600">
              {joined ? "已进入演示会议室" : "本地演示，不会连接外部会议服务。"}
            </p>
            <Button onClick={() => join(!joined)}>{joined ? "离开会议" : "进入演示会议室"}</Button>
          </div>
        )}
      </Modal>
      <Modal open={creating} onOpenChange={create} title="新建会议" mobileSheet>
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            const meeting: Meeting = { title: title.trim(), people, at, color: "cyan" };
            set([...meetings, meeting].sort((a, b) => a.at - b.at));
            create(false);
            edit("");
            invite("");
            search("");
            show(meeting);
          }}
        >
          <NativeInput
            className={input}
            aria-label="会议标题"
            placeholder="会议标题"
            value={title}
            maxLength={60}
            onChange={(e) => edit(e.target.value)}
          />
          <label className="block">
            开始时间 · 时长一小时
            <NativeInput type="datetime-local" className={input} value={when} onChange={(e) => plan(e.target.value)} />
          </label>
          <NativeInput
            className={input}
            aria-label="参会人"
            placeholder="参会人，用逗号分隔"
            value={guests}
            onChange={(e) => invite(e.target.value)}
          />
          <p className="text-xs text-fg-grey-600">
            选择演示时间之后的时段，不跨午夜。仅在当前页面创建，不发送邀请。
          </p>
          <Button type="submit" disabled={!valid}>
            创建会议
          </Button>
        </form>
      </Modal>
    </AgentScreen>
  );
}
