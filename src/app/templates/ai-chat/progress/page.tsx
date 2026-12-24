"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useEffect, useState } from "react";
import { Button, Drawer, Modal } from "@aideui/core";
import { WorkspaceHeader } from "../_workspace";
import { useTemplateCompact } from "../../_shared/use-template-mobile";

const steps = [
  ["读取访谈纪要", "文档检索", "客户访谈.md", "客户计划在下周评估试用效果。"],
  ["匹配跟进人", "查询通讯录", "企业服务组", "项目负责人为林遥。"],
  ["核对公开信息", "联网检索", "青山工作室 · 产品动态", "本月已发布团队协作功能。"],
  ["起草跟进邮件", "邮件写作", "纪要、负责人、产品动态", "已生成邮件和行动清单，尚未发送。"],
];
const outputs = [
  [
    "跟进邮件.md",
    "您好，感谢参加本次试用。下周我们想和您一起复盘团队协作功能的使用情况。方便的话，请回复适合的会议时间。",
  ],
  ["行动清单.csv", "林遥，确认复盘时间，待处理\n产品组，汇总试用数据，待处理"],
];
function Tool({ index }: { index: number }) {
  const [, tool, input, result] = steps[index];
  return (
    <details className="rounded-xl border border-fg-grey-200 p-3 text-xs leading-6">
      <summary className="cursor-pointer font-medium">{tool}</summary>
      <dl className="mt-2 grid grid-cols-[3rem_1fr] text-fg-grey-700">
        <dt>参数</dt>
        <dd>{input}</dd>
        <dt>结果</dt>
        <dd>{result}</dd>
      </dl>
    </details>
  );
}
export default function Progress() {
  const compact = useTemplateCompact();
  const [drawer, toggle] = useState(false);
  const [completed, advance] = useState(2);
  const [file, choose] = useState(0);
  const [showFile, open] = useState(false);
  const [draft, edit] = useState("");
  const [history, append] = useState<string[]>([]);
  const done = completed === steps.length;
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => advance(completed + 1), 1600);
    return () => window.clearTimeout(timer);
  }, [completed, done]);
  const files = (
    <div className="flex flex-wrap gap-2">
      {outputs.map(([name], i) => (
        <Button
          key={name}
          size="sm"
          variant="secondary"
          onClick={() => {
            choose(i);
            open(true);
          }}
        >
          {name}
        </Button>
      ))}
    </div>
  );
  const panel = (
    <div className="space-y-5 p-4 text-sm">
      <details open>
        <summary className="cursor-pointer font-medium">本次进展 · {completed}/4</summary>
        <ol className="mt-3 space-y-3">
          {steps.map(([label], i) => (
            <li key={label} className="flex justify-between gap-2">
              <span>{label}</span>
              <span className="text-xs text-fg-grey-600">
                {i < completed ? "完成" : i === completed ? "进行中" : "等待"}
              </span>
            </li>
          ))}
        </ol>
      </details>
      <details open className="border-t border-fg-grey-100 pt-4">
        <summary className="mb-3 cursor-pointer font-medium">输出文件</summary>
        {done ? files : <p>正在整理资料…</p>}
      </details>
      <details open className="border-t border-fg-grey-100 pt-4">
        <summary className="mb-3 cursor-pointer font-medium">本次使用</summary>
        {["上传文件 · 客户访谈.md", "应用 · 通讯录", "联网 · 产品动态", "技能 · 邮件写作"]
          .slice(0, completed)
          .map((x) => (
            <p key={x} className="mb-2 text-fg-grey-700">
              {x}
            </p>
          ))}
      </details>
    </div>
  );
  return (
    <section aria-label="任务进展" className="flex min-w-0 flex-1 flex-col text-sm">
      <WorkspaceHeader title="任务进展">
        {compact && (
          <Button size="sm" variant="secondary" onClick={() => toggle(true)}>
            查看进展
          </Button>
        )}
      </WorkspaceHeader>
      <div className="flex min-h-0 flex-1">
        <div className="mx-auto flex min-w-0 max-w-3xl flex-1 flex-col p-4">
          <div className="min-h-0 flex-1 space-y-4 overflow-auto pb-5 leading-6">
            <p className="ml-auto w-fit rounded-xl bg-fg-grey-100 p-3">
              根据访谈纪要准备客户跟进邮件，列出下一步行动。
            </p>
            <details>
              <summary className="cursor-pointer text-fg-grey-600">早先步骤 · 2 项</summary>
              <div className="mt-2 space-y-2">
                <Tool index={0} />
                <Tool index={1} />
              </div>
            </details>
            <p>林遥负责后续跟进。我会结合客户最近发布的产品动态拟一封邮件。</p>
            {steps.slice(2, completed).map(([title], i) => (
              <Tool key={title} index={i + 2} />
            ))}
            <p role="status">{done ? "草稿和行动清单已准备好，邮件尚未发送。" : steps[completed][0] + "…"}</p>
            {done && files}
            {history.map((text, i) => (
              <div key={i} className="space-y-3">
                <p className="ml-auto w-fit break-all rounded-lg bg-fg-grey-100 p-3">{text}</p>
                <p>已将这条补充要求加入行动清单。</p>
              </div>
            ))}
          </div>
          <form
            className="flex gap-2 rounded-xl border border-fg-grey-200 p-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() || !done) return;
              append([...history, draft.trim()]);
              edit("");
            }}
          >
            <NativeInput
              className="min-w-0 flex-1 px-2"
              aria-label="补充行动"
              placeholder="补充下一步行动"
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            <Button type="submit" disabled={!draft.trim() || !done}>
              发送
            </Button>
          </form>
        </div>
        {compact ? (
          <Drawer open={drawer} onOpenChange={toggle} title="本次进展" side="right" closeLabel="关闭进展">
            {panel}
          </Drawer>
        ) : (
          <aside className="w-[300px] shrink-0 overflow-y-auto border-l border-fg-grey-100">{panel}</aside>
        )}
      </div>
      <Modal
        open={showFile}
        onOpenChange={(v) => {
          if (!v) open(false);
        }}
        title={outputs[file][0]}
      >
        <div className="space-y-4 p-5">
          <p className="whitespace-pre-line leading-7">{outputs[file][1]}</p>
          {file === 1 &&
            history.map((h, i) => (
              <p key={i} className="break-all">
                {h}
              </p>
            ))}
          <Button onClick={() => open(false)}>关闭文件</Button>
        </div>
      </Modal>
    </section>
  );
}
