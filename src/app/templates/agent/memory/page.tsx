"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Modal } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
const scopes = ["所有项目", "青山科技", "松谷医疗", "星澜能源"];
type Fact = {
  id: number;
  text: string;
  scope: string;
  source: string;
  uses: number;
  last: string;
  pending: boolean;
};
const seed = [
  ["报告先写结论，再列依据。", "对话", 0, 28],
  ["金额以万元为单位，保留一位小数。", "手动添加", 0, 19],
  ["会议安排尽量避开周五下午。", "日历", 0, 8],
  ["月报由财务负责人复核后提交。", "项目纪要", 1, 7],
  ["续约率按到期合同数量计算。", "访谈纪要", 1, 3],
  ["月度经营数据在次月五日前收集。", "对话", 2, 0],
  ["风险项单独发送给项目组。", "会议纪要", 3, 0],
] as const;
const initial: Fact[] = seed.map(([text, source, scope, uses], id) => ({
  id,
  text,
  source,
  scope: scopes[scope],
  uses,
  last: uses ? "昨天" : "未使用",
  pending: !uses,
}));
export default function Memory() {
  const mobile = useTemplateMobile();
  const reduced = useReducedMotion();
  const [items, set] = useState(initial);
  const [removed, stash] = useState<Fact>();
  const [filter, review] = useState(false);
  const [query, search] = useState("");
  const [selection, select] = useState<number | null>();
  const [draft, edit] = useState<Fact>();
  const [flash, pulse] = useState<number>();
  const matches = items.filter(
    (x) =>
      x.pending === filter &&
      [x.text, x.scope, x.source].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const current = matches.find((x) => x.id === (selection === undefined && !mobile ? matches[0]?.id : selection));
  const pending = items.filter((x) => x.pending).length;
  function forget(f: Fact) {
    set(items.filter((x) => x.id !== f.id));
    stash(f);
    select(null);
  }
  function keep(f: Fact) {
    set([{ ...f, pending: false }, ...items.filter((x) => x.id !== f.id)]);
    review(false);
    select(f.id);
  }
  function simulateUse(f: Fact) {
    if (f.pending) return;
    set(items.map((x) => (x.id === f.id ? { ...x, uses: x.uses + 1, last: "刚刚" } : x)));
    pulse(f.id);
  }
  return (
    <AgentScreen
      slug="memory"
      tools={
        <>
          <NativeInput
            aria-label="搜索记忆"
            placeholder="搜索记忆"
            className="w-32 rounded-lg border border-fg-grey-200 px-2 py-1.5"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              select(undefined);
            }}
          />
          <Button
            size="sm"
            onClick={() =>
              edit({
                id: Math.max(-1, removed?.id ?? -1, ...items.map((x) => x.id)) + 1,
                scope: scopes[0],
                text: "",
                source: "手动添加",
                last: "未使用",
                uses: 0,
                pending: false,
              })
            }
          >
            新增记忆
          </Button>
        </>
      }
      detailLabel="记忆详情"
      onClose={() => select(null)}
      detail={
        current && (
          <div className="space-y-4">
            <p className="break-all font-medium leading-6">{current.text}</p>
            <p>适用范围 · {current.scope}</p>
            <p>来源 · {current.source}</p>
            <p aria-live="polite">
              已使用 {current.uses} 次 · {current.last}
            </p>
            {current.pending ? (
              <>
                <p>确认保留后，助手才能使用这条记忆。</p>
                <div className="flex gap-2">
                  <Button onClick={() => keep(current)}>保留</Button>
                  <Button variant="secondary" onClick={() => forget(current)}>
                    不保留
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => simulateUse(current)}>
                  模拟调用
                </Button>
                <Button size="sm" variant="secondary" onClick={() => edit(current)}>
                  编辑
                </Button>
                <Button size="sm" variant="secondary" onClick={() => forget(current)}>
                  遗忘
                </Button>
              </div>
            )}
            <p className="text-xs text-fg-grey-600">仅影响本页的样本记忆。</p>
          </div>
        )
      }
    >
      <div className="space-y-5 p-4">
        <div className="flex gap-2">
          {["已保存", "待确认"].map((label, i) => (
            <Button variant="unstyled"
              key={label}
              type="button"
              aria-pressed={filter === !!i}
              className="cursor-pointer rounded-lg px-3 py-2 aria-pressed:bg-fg-grey-100"
              onClick={() => {
                review(!!i);
                select(undefined);
              }}
            >
              {label} {i ? pending : items.length - pending}
            </Button>
          ))}
        </div>
        {removed && (
          <div role="status" className="flex items-center justify-between rounded-lg bg-fg-grey-50 p-3">
            已移除一条记忆
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                set([removed, ...items]);
                select(removed.id);
                review(removed.pending);
                search("");
                stash(undefined);
              }}
            >
              撤销
            </Button>
          </div>
        )}
        {!matches.length && <p className="py-10 text-center text-fg-grey-600">没有符合条件的记忆</p>}
        {scopes.map((scope, i) => {
          const group = matches.filter((x) => x.scope === scope);
          return (
            <div key={scope}>
              {group.length > 0 && (
                <h2 className="flex items-center gap-2 rounded-lg bg-fg-grey-50 px-2 py-1 font-medium">
                  <Mark name={scope} tone={i} />
                  {scope} · {group.length}
                </h2>
              )}
              <AnimatePresence key={String(filter) + query} initial={false}>
                {group.map((f) => (
                  <motion.button
                    type="button"
                    key={f.id}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ pointerEvents: "none", opacity: 0, x: -24, height: 0, padding: 0 }}
                    transition={{ duration: reduced ? 0 : 0.24 }}
                    aria-pressed={f.id === current?.id}
                    data-memory={f.id}
                    onClick={() => select(f.id)}
                    className="relative flex w-full cursor-pointer flex-wrap items-center gap-2 overflow-hidden border-b border-fg-grey-100 p-3 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
                  >
                    {flash === f.id && !reduced && (
                      <motion.span
                        key={f.uses}
                        initial={{ x: "-100%" }}
                        animate={{ x: "100%" }}
                        transition={{ duration: 0.75 }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-fg-blue/20 to-transparent"
                      />
                    )}
                    <span className="min-w-36 flex-1 break-all">{f.text}</span>
                    <span className="text-xs text-fg-grey-600">
                      {f.source} · {f.uses} 次 · {f.last}
                    </span>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
      <Modal
        open={!!draft}
        onOpenChange={(v) => {
          if (!v) edit(undefined);
        }}
        title={items.some((x) => x.id === draft?.id) ? "编辑记忆" : "新增记忆"}
        mobileSheet
      >
        {draft && (
          <form
            className="space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.text.trim()) return;
              set([{ ...draft, text: draft.text.trim() }, ...items.filter((x) => x.id !== draft.id)]);
              search("");
              review(false);
              select(draft.id);
              edit(undefined);
            }}
          >
            <NativeTextArea
              aria-label="记忆内容"
              className="w-full rounded-lg border border-fg-grey-200 p-3"
              value={draft.text}
              onChange={(e) => edit({ ...draft, text: e.target.value })}
            />
            <NativeSelect
              aria-label="适用范围"
              value={draft.scope}
              onChange={(e) => edit({ ...draft, scope: e.target.value })}
              className="block rounded-lg bg-fg-grey-50 p-2"
            >
              {scopes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </NativeSelect>
            <Button type="submit" disabled={!draft.text.trim()}>
              保存记忆
            </Button>
          </form>
        )}
      </Modal>
    </AgentScreen>
  );
}
