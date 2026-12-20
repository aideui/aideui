"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ApiBlock, DocExample } from "../_doc-blocks";
import { Modal, Button, ConfirmationDialog, type ConfirmationDialogColor } from "@aideui/core";
import {
  DangerBold,
  PlainBold,
  DangerTriangleBold,
  RocketBold,
  BellBold,
} from "@aideui/core/icons";
import { PageHeading, Section, SubSection } from "../_shared";
import { PreviewBlock } from "../_preview-block";
import { ApiTable, CodeBlock, InlineCode, type ApiTableRow } from "../_api-table";

// ─── 代码片段 ───

const CODE_IMPORT = `import { ConfirmationDialog } from "@aideui/core";`;

const CODE_USAGE = `<ConfirmationDialog
  color="red"
  layout="spread"
  title="确认删除此项？"
  description="此操作无法撤销"
  confirmLabel="删除"
  cancelLabel="取消"
  icon={<DangerBold size={32} color="currentColor" />}
/>`;

const CODE_LAYOUT = `<ConfirmationDialog layout="spread" ... />
<ConfirmationDialog layout="right" ... />`;

type ColorSpec = {
  color: ConfirmationDialogColor;
  semantic: string;
  token: string;
  swatch: string;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  iconName: string;
  icon: ReactNode;
};

const colorSpecs: ColorSpec[] = [
  {
    color: "red",
    semantic: "危险",
    token: "--fg-red",
    swatch: "bg-fg-red",
    title: "确认删除？",
    description: "此操作无法撤销",
    confirmLabel: "删除",
    cancelLabel: "取消",
    iconName: "DangerBold",
    icon: <DangerBold size={32} color="currentColor" />,
  },
  {
    color: "green",
    semantic: "成功",
    token: "--fg-green-500",
    swatch: "bg-fg-green-500",
    title: "发送消息？",
    description: "所有成员都能看到你的回复",
    confirmLabel: "发送",
    cancelLabel: "取消",
    iconName: "PlainBold",
    icon: <PlainBold size={32} color="currentColor" />,
  },
  {
    color: "yellow",
    semantic: "警示",
    token: "--fg-yellow",
    swatch: "bg-fg-yellow",
    title: "有未保存的修改",
    description: "离开前要保存修改吗？",
    confirmLabel: "保存修改",
    cancelLabel: "不保存",
    iconName: "DangerTriangleBold",
    icon: <DangerTriangleBold size={32} color="currentColor" />,
  },
  {
    color: "purple",
    semantic: "推广",
    token: "--fg-violet",
    swatch: "bg-fg-violet",
    title: "立即升级？",
    description: "每月 ¥88，解锁全部专业版功能",
    confirmLabel: "升级",
    cancelLabel: "取消",
    iconName: "RocketBold",
    icon: <RocketBold size={32} color="currentColor" />,
  },
  {
    color: "blue",
    semantic: "通知",
    token: "--fg-blue",
    swatch: "bg-fg-blue",
    title: "开启通知？",
    description: "重要动态发生时会收到提醒",
    confirmLabel: "开启",
    cancelLabel: "取消",
    iconName: "BellBold",
    icon: <BellBold size={32} color="currentColor" />,
  },
];

function colorPreviewCode(spec: ColorSpec) {
  return `<ConfirmationDialog
  color="${spec.color}"
  layout="spread"
  title="${spec.title}"
  description="${spec.description}"
  confirmLabel="${spec.confirmLabel}"
  cancelLabel="${spec.cancelLabel}"
  icon={<${spec.iconName} size={32} color="currentColor" />}
/>`;
}

function ColorSwatches() {
  const [color, setColor] = useState<ConfirmationDialogColor>("red");
  const swatches = useRef<(HTMLButtonElement | null)[]>([]);
  const spec = colorSpecs.find((item) => item.color === color) ?? colorSpecs[0];
  const index = colorSpecs.indexOf(spec);

  function select(next: number) {
    const item = colorSpecs[next];
    if (!item) return;
    setColor(item.color);
    swatches.current[next]?.focus();
  }

  function onSwatchKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const key = event.key;
    if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "ArrowUp" && key !== "ArrowDown" && key !== "Home" && key !== "End") return;
    event.preventDefault();
    if (key === "Home") {
      select(0);
      return;
    }
    if (key === "End") {
      select(colorSpecs.length - 1);
      return;
    }
    const delta = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
    select((index + delta + colorSpecs.length) % colorSpecs.length);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-2">
        <div
          role="radiogroup"
          aria-label="确认语义色"
          aria-orientation="horizontal"
          className="flex items-center"
          style={{ gap: 8 }}
          onKeyDown={onSwatchKeyDown}
        >
          {colorSpecs.map((item, itemIndex) => {
            const selected = item.color === color;
            return (
              <button
                key={item.color}
                ref={(node) => {
                  swatches.current[itemIndex] = node;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={item.semantic}
                title={item.semantic}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(itemIndex)}
                className={`shrink-0 cursor-pointer rounded-full border-0 p-0 ${item.swatch}`}
                style={{
                  width: 24,
                  height: 24,
                  outline: selected ? `2px solid var(${item.token})` : "none",
                  outlineOffset: selected ? 2 : 0,
                  transform: selected ? "scale(1.1)" : "none",
                  transition: "none",
                }}
              />
            );
          })}
        </div>
        <p className="text-sm text-fg-grey-700" aria-live="polite">
          当前语义：{spec.semantic}
        </p>
      </div>
      <PreviewBlock code={colorPreviewCode(spec)} minHeight={320}>
        <ConfirmationDialog
          color={spec.color}
          layout="spread"
          title={spec.title}
          description={spec.description}
          confirmLabel={spec.confirmLabel}
          cancelLabel={spec.cancelLabel}
          icon={spec.icon}
        />
      </PreviewBlock>
    </>
  );
}

const PROPS: ApiTableRow[] = [
  {
    attr: "color",
    type: "'red' | 'green' | 'yellow' | 'purple' | 'blue'",
    defaultValue: "'red'",
    description: "语义色，决定 icon 颜色与主按钮色。",
  },
  {
    attr: "layout",
    type: "'spread' | 'right'",
    defaultValue: "'spread'",
    description: "spread 居中左右铺开按钮，right 左对齐文字、按钮在右。",
  },
  {
    attr: "title",
    type: "string",
    defaultValue: "—",
    description: "对话框标题。",
  },
  {
    attr: "description",
    type: "string",
    defaultValue: "—",
    description: "描述文案。",
  },
  {
    attr: "confirmLabel",
    type: "string",
    defaultValue: "'Confirm'",
    description: "主按钮文案。",
  },
  {
    attr: "cancelLabel",
    type: "string",
    defaultValue: "'Cancel'",
    description: "次按钮文案。",
  },
  {
    attr: "icon",
    type: "ReactNode",
    defaultValue: "—",
    description: "左上方的 32px 图标，建议 @aideui/core/icons Bold 系列。",
  },
  {
    attr: "onConfirm",
    type: "() => void",
    defaultValue: "—",
    description: "主按钮点击回调。",
  },
  {
    attr: "onCancel",
    type: "() => void",
    defaultValue: "—",
    description: "次按钮点击回调。",
  },
];

function AgentDialogDemo() {
  const initial = [
    { id: 1, name: "更新日志助手", instructions: "汇总上周合并的请求，按业务模块分组，跳过依赖升级。" },
    { id: 2, name: "工单分析助手", instructions: "按优先级汇总未解决的工单，并标出阻塞原因。" },
  ];
  const [agents, setAgents] = useState(initial);
  const [draft, setDraft] = useState(initial[0]);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState("");
  const field = "mt-1 w-full rounded-lg border border-fg-grey-200 bg-background p-2 text-sm text-fg-black focus-visible:outline-fg-blue";
  return <div className="w-full max-w-md space-y-3 text-sm text-fg-black">
    <div className="flex justify-between text-xs">
      <strong>智能体 · {agents.length}</strong>
      <button type="button" className="underline" onClick={() => { setAgents(initial); setNotice("已重置示例"); }}>重置</button>
    </div>
    {agents.map(agent => <div key={agent.id} className="flex items-center gap-2 rounded-xl bg-fg-grey-50 p-3">
      <span className="min-w-0 flex-1 truncate">{agent.name}</span>
      <button type="button" aria-label={"编辑" + agent.name} className="p-1" onClick={() => { setDraft(agent); setEditing(true); }}>编辑</button>
      <button type="button" aria-label={"删除" + agent.name} className="p-1 text-fg-red" onClick={() => { setDraft(agent); setRemoving(true); }}>删除</button>
    </div>)}
    <p role="status" className="text-xs text-fg-grey-800">{notice}</p>
    <Modal mobileSheet open={editing} onOpenChange={setEditing} title="编辑智能体" footer={<>
      <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>取消</Button>
      <Button size="sm" disabled={!draft.name.trim() || !draft.instructions.trim()} onClick={() => {
        setAgents(agents.map(agent => agent.id === draft.id ? { ...draft, name: draft.name.trim() } : agent));
        setEditing(false);
        setNotice("已保存，下次运行时生效");
      }}>保存</Button>
    </>}>
      <div className="space-y-4 p-1 text-sm">
        <p className="text-fg-grey-800">更改将在下次运行时生效。</p>
        <label className="block">名称<input className={field} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <label className="block">指令<textarea rows={4} className={field} value={draft.instructions} onChange={e => setDraft({ ...draft, instructions: e.target.value })} /></label>
        <details>
          <summary className="cursor-pointer text-fg-grey-800">查看指令示例</summary>
          {["筛选上周一到周日的已合并请求。", "按产品、研发、运营三个模块归类。", "为每组写一句面向用户的摘要。", "保留每项变更的原始链接。", "标出不兼容的改动和迁移步骤。", "用表格汇总负责人和发布日期。"].map(line =>
            <p key={line} className="my-3 rounded-lg bg-fg-grey-50 p-4">{line}</p>)}
        </details>
      </div>
    </Modal>
    <ConfirmationDialog color="red" title={"删除“" + draft.name + "”？"} description="该智能体及其指令将从当前列表中移除。"
      open={removing} onOpenChange={setRemoving} onConfirm={() => {
        setAgents(agents.filter(agent => agent.id !== draft.id));
        setRemoving(false);
        setNotice("已删除 " + draft.name);
      }} />
  </div>;
}

const CODE_AGENT_MODAL = `"use client";
import { useState } from "react";
import { Button, Modal, ConfirmationDialog } from "@aideui/core";

export default function AgentDialogDemo() {
  const initial = [
    { id: 1, name: "更新日志助手", instructions: "汇总上周合并的请求，按业务模块分组，跳过依赖升级。" },
    { id: 2, name: "工单分析助手", instructions: "按优先级汇总未解决的工单，并标出阻塞原因。" },
  ];
  const [agents, setAgents] = useState(initial);
  const [draft, setDraft] = useState(initial[0]);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState("");
  const field = "mt-1 w-full rounded-lg border border-fg-grey-200 bg-background p-2 text-sm text-fg-black focus-visible:outline-fg-blue";
  return <div className="w-full max-w-md space-y-3 text-sm text-fg-black">
    <div className="flex justify-between text-xs">
      <strong>智能体 · {agents.length}</strong>
      <button type="button" className="underline" onClick={() => { setAgents(initial); setNotice("已重置示例"); }}>重置</button>
    </div>
    {agents.map(agent => <div key={agent.id} className="flex items-center gap-2 rounded-xl bg-fg-grey-50 p-3">
      <span className="min-w-0 flex-1 truncate">{agent.name}</span>
      <button type="button" aria-label={"编辑" + agent.name} className="p-1" onClick={() => { setDraft(agent); setEditing(true); }}>编辑</button>
      <button type="button" aria-label={"删除" + agent.name} className="p-1 text-fg-red" onClick={() => { setDraft(agent); setRemoving(true); }}>删除</button>
    </div>)}
    <p role="status" className="text-xs text-fg-grey-800">{notice}</p>
    <Modal mobileSheet open={editing} onOpenChange={setEditing} title="编辑智能体" footer={<>
      <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>取消</Button>
      <Button size="sm" disabled={!draft.name.trim() || !draft.instructions.trim()} onClick={() => {
        setAgents(agents.map(agent => agent.id === draft.id ? { ...draft, name: draft.name.trim() } : agent));
        setEditing(false);
        setNotice("已保存，下次运行时生效");
      }}>保存</Button>
    </>}>
      <div className="space-y-4 p-1 text-sm">
        <p className="text-fg-grey-800">更改将在下次运行时生效。</p>
        <label className="block">名称<input className={field} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <label className="block">指令<textarea rows={4} className={field} value={draft.instructions} onChange={e => setDraft({ ...draft, instructions: e.target.value })} /></label>
        <details>
          <summary className="cursor-pointer text-fg-grey-800">查看指令示例</summary>
          {["筛选上周一到周日的已合并请求。", "按产品、研发、运营三个模块归类。", "为每组写一句面向用户的摘要。", "保留每项变更的原始链接。", "标出不兼容的改动和迁移步骤。", "用表格汇总负责人和发布日期。"].map(line =>
            <p key={line} className="my-3 rounded-lg bg-fg-grey-50 p-4">{line}</p>)}
        </details>
      </div>
    </Modal>
    <ConfirmationDialog color="red" title={"删除“" + draft.name + "”？"} description="该智能体及其指令将从当前列表中移除。"
      open={removing} onOpenChange={setRemoving} onConfirm={() => {
        setAgents(agents.filter(agent => agent.id !== draft.id));
        setRemoving(false);
        setNotice("已删除 " + draft.name);
      }} />
  </div>;
}`;

export default function ModalCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="弹窗与确认"
        hint="在弹窗内编辑内容，删除前单独确认影响。"
      />

      <Section title="编辑与删除" description="手机上从底部展开。展开指令示例可以检查长内容滚动，标题和操作按钮保持可见。">
        <DocExample id="modal" title="编辑弹窗（Modal）" summary="保存后更新当前示例。按 Esc 放弃编辑，删除需单独确认。" code={CODE_AGENT_MODAL} minHeight={230}>
          <AgentDialogDemo />
        </DocExample>
        <ApiBlock id="modal" title="Modal" rows={[
          { attr: "open", type: "boolean", defaultValue: "—", description: "控制弹窗显示。" },
          { attr: "onOpenChange", type: "(open: boolean) => void", defaultValue: "—", description: "响应关闭、遮罩点击或 Esc。" },
          { attr: "title", type: "string", defaultValue: "—", description: "标题和无障碍名称。" },
          { attr: "children / footer", type: "ReactNode", defaultValue: "—", description: "正文与底部操作区。" },
          { attr: "mobileSheet", type: "boolean", defaultValue: "false", description: "在小于 40rem 的屏幕上将标准弹窗贴到底部。" },
        ]} />
      </Section>

      <Section
        title="ConfirmationDialog"
        description="在重要操作前说明影响，让用户确认或取消。"
      >
        <SubSection title="导入组件" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>

        <SubSection title="使用方法" stack>
          <p className="text-sm leading-[1.7] text-fg-grey-900">
            传入 <InlineCode>title</InlineCode> / <InlineCode>description</InlineCode> / <InlineCode>icon</InlineCode>，color 决定主按钮色。
          </p>
          <PreviewBlock code={CODE_USAGE} minHeight={320}>
            <ConfirmationDialog
              color="red"
              layout="spread"
              title="确认删除此项？"
              description="删除后无法恢复，请确认是否继续。"
              confirmLabel="删除"
              cancelLabel="取消"
              icon={<DangerBold size={32} color="currentColor" />}
            />
          </PreviewBlock>
        </SubSection>

        <SubSection title="颜色" stack>
          <ColorSwatches />
        </SubSection>

        <SubSection title="布局" stack>
          <p className="text-sm leading-[1.7] text-fg-grey-900">
            <InlineCode>spread</InlineCode> 居中对齐，按钮左右铺开；<InlineCode>right</InlineCode> 文案左对齐，按钮靠右。
          </p>
          <PreviewBlock code={CODE_LAYOUT} minHeight={320}>
            <div className="flex flex-wrap items-start justify-center gap-4">
              <ConfirmationDialog
                color="red"
                layout="spread"
                title="两端展开布局"
                description="内容居中，按钮铺满宽度"
                confirmLabel="删除"
                cancelLabel="取消"
                icon={<DangerBold size={32} color="currentColor" />}
              />
              <ConfirmationDialog
                color="red"
                layout="right"
                title="右侧操作布局"
                description="文案左对齐，操作按钮位于右侧"
                confirmLabel="删除"
                cancelLabel="取消"
                icon={<DangerBold size={32} color="currentColor" />}
              />
            </div>
          </PreviewBlock>
        </SubSection>

        <SubSection title="API" stack>
          <ApiTable rows={PROPS} />
        </SubSection>
      </Section>
    </div>
  );
}
