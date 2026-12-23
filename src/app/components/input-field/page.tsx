"use client";

import { useEffect, useId, useState } from "react";
import {
  Avatar, Toggle, CopyButton,
  type ComboboxOption,
  TextField,
  TextArea,
  SelectOption,
  MediaUpload,
  ProfileImgUpload,
  FileUpload,
  Datepicker,
  RadioButton,
  CheckboxControl,
  CheckboxWithLabel,
  IconSelector,
  IconPicker,
  ColorPicker,
  ColorPopover,
  Combobox,
  Autocomplete,
  NumberField,
  OtpInput,
  Slider,
  Form,
  FormField,
  Fieldset,
  RadioGroup,
  CheckboxGroup,
  Button,
} from "@aideui/core";
import {
  EyeLinear, EyeClosedLinear, CloseCircleLinear,
  HomeBoldDuotone,
  SettingsBoldDuotone,
  UserBoldDuotone,
  ChartSquareBoldDuotone,
  LetterBoldDuotone,
  BellBoldDuotone,
  StarBoldDuotone,
  HeartBoldDuotone,
  
} from "@aideui/core/icons";
import { FormKitExamples } from "../_admin-kit-examples";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample, ExampleGrid } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";
import { PenLinear, StarsLinear, ClockCircleLinear } from "@aideui/core/icons";
import { MagnifierBoldIcon } from "@solar-icons/react";

const sampleOptions = [
  { label: "选项一", value: "o1" },
  { label: "选项二", value: "o2" },
  { label: "选项三", value: "o3" },
];

const iconList = [
  <HomeBoldDuotone key={0} size={20} />,
  <SettingsBoldDuotone key={1} size={20} />,
  <UserBoldDuotone key={2} size={20} />,
  <ChartSquareBoldDuotone key={3} size={20} />,
  <LetterBoldDuotone key={4} size={20} />,
  <BellBoldDuotone key={5} size={20} />,
  <StarBoldDuotone key={6} size={20} />,
  <HeartBoldDuotone key={7} size={20} />,
];
const iconLabels = ["首页", "设置", "用户", "图表", "消息", "通知", "星标", "喜欢"];


const CODE_WORKFIELDS = `"use client";
import { useState } from "react";
import { CopyButton, TextField } from "@aideui/core";
import { EyeLinear, EyeClosedLinear, CloseCircleLinear } from "@aideui/core/icons";

export default function WorkFieldsDemo() {
  const [name, setName] = useState("Maya Labs");
  const [email, setEmail] = useState("maya@example");
  const [visible, setVisible] = useState(false);
  const invalid = !!email && !/^[^@\\s]+@[^@\\s]+[.][^@\\s]+$/.test(email);
  const sample = "demo_workspace_42";
  return <div className="grid w-full max-w-[360px] grid-cols-1 gap-4 rounded-[10px] bg-background p-4 text-[13px] leading-5 shadow-xs ring-1 ring-fg-grey-200 sm:p-5 [&_label]:text-[13px]">
    <div className="grid gap-1">
    <TextField color="black" height={32} label="工作区名称" maxLength={32} value={name} onChange={setName}
      onKeyDown={event => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) setName("");
      }}
      suffix={name && <button type="button" className="cursor-pointer" aria-label="清空名称" onClick={event => {
        event.currentTarget.closest("div")?.querySelector("input")?.focus();
        setName("");
      }}><CloseCircleLinear size={16} /></button>} />
      <span className="text-right text-xs leading-[18px] text-fg-grey-700 tabular-nums">{name.length}/32</span>
    </div>
    <div className="grid grid-cols-1 gap-1">
      <TextField color="black" height={32} label="工作区网址" defaultValue="maya-labs" suffix=".example.com" />
      <span className="text-xs text-fg-grey-700">使用小写字母、数字和短横线</span>
    </div>
    <TextField color="black" height={32} type="email" label="账单邮箱（选填）" value={email} onChange={setEmail}
      state={invalid ? "error" : "idle"} errorMessage="请输入完整邮箱，如 maya@example.com" />
    <TextField color="black" height={32} label="密码" type={visible ? "text" : "password"} autoComplete="new-password" defaultValue="sample-only"
      suffix={<button type="button" className="cursor-pointer" aria-label={visible ? "隐藏密码" : "显示密码"} onClick={() => setVisible(!visible)}>
        {visible ? <EyeClosedLinear size={16} /> : <EyeLinear size={16} />}
      </button>} />
    <TextField color="black" height={32} className="bg-fg-grey-50" inputClassName="font-mono text-xs" label="示例 API 密钥" value={sample} readOnly suffix={<CopyButton value={sample} ariaLabel="复制示例密钥" />} />
  </div>;
}`;

function WorkFieldsDemo() {
  const [name, setName] = useState("Maya Labs");
  const [email, setEmail] = useState("maya@example");
  const [visible, setVisible] = useState(false);
  const invalid = !!email && !/^[^@\s]+@[^@\s]+[.][^@\s]+$/.test(email);
  const sample = "demo_workspace_42";
  return <div className="grid w-full max-w-[360px] grid-cols-1 gap-4 rounded-[10px] bg-background p-4 text-[13px] leading-5 shadow-xs ring-1 ring-fg-grey-200 sm:p-5 [&_label]:text-[13px]">
    <div className="grid gap-1">
    <TextField color="black" height={32} label="工作区名称" maxLength={32} value={name} onChange={setName}
      onKeyDown={event => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) setName("");
      }}
      suffix={name && <button type="button" className="cursor-pointer" aria-label="清空名称" onClick={event => {
        event.currentTarget.closest("div")?.querySelector("input")?.focus();
        setName("");
      }}><CloseCircleLinear size={16} /></button>} />
      <span className="text-right text-xs leading-[18px] text-fg-grey-700 tabular-nums">{name.length}/32</span>
    </div>
    <div className="grid grid-cols-1 gap-1">
      <TextField color="black" height={32} label="工作区网址" defaultValue="maya-labs" suffix=".example.com" />
      <span className="text-xs text-fg-grey-700">使用小写字母、数字和短横线</span>
    </div>
    <TextField color="black" height={32} type="email" label="账单邮箱（选填）" value={email} onChange={setEmail}
      state={invalid ? "error" : "idle"} errorMessage="请输入完整邮箱，如 maya@example.com" />
    <TextField color="black" height={32} label="密码" type={visible ? "text" : "password"} autoComplete="new-password" defaultValue="sample-only"
      suffix={<button type="button" className="cursor-pointer" aria-label={visible ? "隐藏密码" : "显示密码"} onClick={() => setVisible(!visible)}>
        {visible ? <EyeClosedLinear size={16} /> : <EyeLinear size={16} />}
      </button>} />
    <TextField color="black" height={32} className="bg-fg-grey-50" inputClassName="font-mono text-xs" label="示例 API 密钥" value={sample} readOnly suffix={<CopyButton value={sample} ariaLabel="复制示例密钥" />} />
  </div>;
}

const CODE_CONTEXTNOTES = `"use client";
import { useState } from "react";
import { TextArea } from "@aideui/core";

export default function ContextNotesDemo() {
  const [context, setContext] = useState("我们为制造企业提供排程软件，主要服务华东地区的生产团队。回答时请优先使用客户所在地区的语言。");
  const [large, setLarge] = useState(false);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState("");
  function send() {
    if (!note.trim()) return;
    setSent(note.trim());
    setNote("");
  }
  return <div className="grid w-full max-w-[400px] gap-4 rounded-[10px] bg-background p-4 shadow-xs ring-1 ring-fg-grey-200 sm:p-5">
    <div className="grid gap-1.5">
      <TextArea label="公司背景" rows={large ? 10 : 7} color="black" className="rounded-lg px-3! py-2!" textareaClassName="text-[13px]! leading-5!" value={context} maxLength={2000} onChange={setContext}
        headerAction={<button type="button" className="cursor-pointer text-xs tracking-[0.04em] text-foreground underline underline-offset-2" aria-expanded={large} onClick={() => setLarge(!large)}>{large ? "收起" : "展开编辑"}</button>} />
      <div className="flex justify-between text-xs text-fg-grey-700">应用于工作区内的对话<span>{context.length}/2,000</span></div>
    </div>
    <TextArea label="给审核人的备注（选填）" color="black" className="rounded-lg px-3! py-1.5!" textareaClassName="text-[13px]! leading-5!" placeholder="有哪些需要重点关注的地方？" rows={2} value={note} onChange={setNote}
      onKeyDown={event => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
          event.preventDefault();
          send();
        }
      }} />
    <div className="flex items-center justify-between gap-2 text-xs text-fg-grey-700">
      <span role="status" className="min-w-0 truncate">{sent ? "已模拟发送 · " + sent : "⌘ Enter 发送"}</span>
      <button type="button" disabled={!note.trim()} className="shrink-0 cursor-pointer text-foreground disabled:opacity-50" onClick={send}>发送</button>
    </div>
  </div>;
}`;

function ContextNotesDemo() {
  const [context, setContext] = useState("我们为制造企业提供排程软件，主要服务华东地区的生产团队。回答时请优先使用客户所在地区的语言。");
  const [large, setLarge] = useState(false);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState("");
  function send() {
    if (!note.trim()) return;
    setSent(note.trim());
    setNote("");
  }
  return <div className="grid w-full max-w-[400px] gap-4 rounded-[10px] bg-background p-4 shadow-xs ring-1 ring-fg-grey-200 sm:p-5">
    <div className="grid gap-1.5">
      <TextArea label="公司背景" rows={large ? 10 : 7} color="black" className="rounded-lg px-3! py-2!" textareaClassName="text-[13px]! leading-5!" value={context} maxLength={2000} onChange={setContext}
        headerAction={<button type="button" className="cursor-pointer text-xs tracking-[0.04em] text-foreground underline underline-offset-2" aria-expanded={large} onClick={() => setLarge(!large)}>{large ? "收起" : "展开编辑"}</button>} />
      <div className="flex justify-between text-xs text-fg-grey-700">应用于工作区内的对话<span>{context.length}/2,000</span></div>
    </div>
    <TextArea label="给审核人的备注（选填）" color="black" className="rounded-lg px-3! py-1.5!" textareaClassName="text-[13px]! leading-5!" placeholder="有哪些需要重点关注的地方？" rows={2} value={note} onChange={setNote}
      onKeyDown={event => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
          event.preventDefault();
          send();
        }
      }} />
    <div className="flex items-center justify-between gap-2 text-xs text-fg-grey-700">
      <span role="status" className="min-w-0 truncate">{sent ? "已模拟发送 · " + sent : "⌘ Enter 发送"}</span>
      <button type="button" disabled={!note.trim()} className="shrink-0 cursor-pointer text-foreground disabled:opacity-50" onClick={send}>发送</button>
    </div>
  </div>;
}

const CODE_ALERTS = `"use client";
import { useId, useState } from "react";
import { Toggle } from "@aideui/core";

export default function AlertsDemo() {
  const id = useId();
  const [compact, setCompact] = useState(false);
  const rows = [
    ["每日简报", "汇总待审批、已完成和失败的任务"],
    ["用量周报", "每周一发送积分和运行时长统计"],
    ["夜间静默", "移动端推送延后到次日早晨"],
    ["消息提示音", "需要安装桌面应用"],
  ];
  return <div className="grid w-full max-w-[400px] gap-4 text-[13px] leading-5 [&_.forge-toggle[aria-checked=false]_.forge-toggle-thumb]:bg-white">
    <div className="divide-y divide-fg-grey-100 rounded-[10px] bg-background px-4 py-1 shadow-xs ring-1 ring-fg-grey-200">
      {rows.map(([name, hint], index) =>
        <label key={name} className={"flex items-center justify-between gap-3 " + (compact ? "py-1" : "py-3") + (index === 3 ? " opacity-60" : " cursor-pointer")}>
          <span className="grid min-w-0 gap-0.5"><span className="tracking-[0.04em]">{name}</span><span id={id + index} className="text-xs leading-[18px] text-fg-grey-700">{hint}</span></span>
          <Toggle ariaLabel={name} descriptionId={id + index} defaultChecked={index % 2 === 0} disabled={index === 3} />
        </label>)}
    </div>
    <label className="flex cursor-pointer items-center gap-2"><Toggle size="sm" ariaLabel="紧凑排列" checked={compact} onChange={setCompact} />紧凑排列</label>
  </div>;
}`;

function AlertsDemo() {
  const id = useId();
  const [compact, setCompact] = useState(false);
  const rows = [
    ["每日简报", "汇总待审批、已完成和失败的任务"],
    ["用量周报", "每周一发送积分和运行时长统计"],
    ["夜间静默", "移动端推送延后到次日早晨"],
    ["消息提示音", "需要安装桌面应用"],
  ];
  return <div className="grid w-full max-w-[400px] gap-4 text-[13px] leading-5 [&_.forge-toggle[aria-checked=false]_.forge-toggle-thumb]:bg-white">
    <div className="divide-y divide-fg-grey-100 rounded-[10px] bg-background px-4 py-1 shadow-xs ring-1 ring-fg-grey-200">
      {rows.map(([name, hint], index) =>
        <label key={name} className={"flex items-center justify-between gap-3 " + (compact ? "py-1" : "py-3") + (index === 3 ? " opacity-60" : " cursor-pointer")}>
          <span className="grid min-w-0 gap-0.5"><span className="tracking-[0.04em]">{name}</span><span id={id + index} className="text-xs leading-[18px] text-fg-grey-700">{hint}</span></span>
          <Toggle ariaLabel={name} descriptionId={id + index} defaultChecked={index % 2 === 0} disabled={index === 3} />
        </label>)}
    </div>
    <label className="flex cursor-pointer items-center gap-2"><Toggle size="sm" ariaLabel="紧凑排列" checked={compact} onChange={setCompact} />紧凑排列</label>
  </div>;
}

const CODE_MODELSELECT = `"use client";
import { useState } from "react";
import { SelectOption } from "@aideui/core";
import { PenLinear, StarsLinear, ClockCircleLinear } from "@aideui/core/icons";

export default function ModelSelectDemo() {
  const [role, setRole] = useState("design");
  const [model, setModel] = useState("auto");
  const [zone, setZone] = useState("");
  return <div className="flex w-full max-w-md flex-col gap-5">
    <div className="grid gap-1.5">
      <SelectOption label="角色" color="black" width="100%" value={role} onChange={setRole} options={[
        { value: "design", label: "Design", description: "设计界面与原型", icon: <PenLinear /> },
        { value: "engineering", label: "Engineering", description: "开发与审查代码", icon: <StarsLinear /> },
        { value: "product", label: "Product", description: "整理需求与排期", icon: <ClockCircleLinear /> },
      ]} />
      <span className="text-xs text-fg-grey-700">角色决定新建任务时推荐的工具。</span>
    </div>
    <SelectOption label="默认模型" color="black" width="100%" value={model} onChange={setModel} options={[
      { value: "auto", label: "Auto", description: "按任务自动选择", icon: <StarsLinear /> },
      { value: "sonnet", label: "Claude Sonnet", description: "适合长文与代码", icon: <PenLinear /> },
    ]} />
    <SelectOption label="时区 *" color="black" width="100%" placeholder="选择时区" state={zone ? "idle" : "error"} errorMessage="请选择时区" value={zone} onChange={setZone}
      options={["Asia/Shanghai", "Europe/Paris", "America/New_York"].map(value => ({ value, label: value, icon: <ClockCircleLinear /> }))} />
  </div>;
}`;

function ModelSelectDemo() {
  const [role, setRole] = useState("design");
  const [model, setModel] = useState("auto");
  const [zone, setZone] = useState("");
  return <div className="flex w-full max-w-md flex-col gap-5">
    <div className="grid gap-1.5">
      <SelectOption label="角色" color="black" width="100%" value={role} onChange={setRole} options={[
        { value: "design", label: "Design", description: "设计界面与原型", icon: <PenLinear /> },
        { value: "engineering", label: "Engineering", description: "开发与审查代码", icon: <StarsLinear /> },
        { value: "product", label: "Product", description: "整理需求与排期", icon: <ClockCircleLinear /> },
      ]} />
      <span className="text-xs text-fg-grey-700">角色决定新建任务时推荐的工具。</span>
    </div>
    <SelectOption label="默认模型" color="black" width="100%" value={model} onChange={setModel} options={[
      { value: "auto", label: "Auto", description: "按任务自动选择", icon: <StarsLinear /> },
      { value: "sonnet", label: "Claude Sonnet", description: "适合长文与代码", icon: <PenLinear /> },
    ]} />
    <SelectOption label="时区 *" color="black" width="100%" placeholder="选择时区" state={zone ? "idle" : "error"} errorMessage="请选择时区" value={zone} onChange={setZone}
      options={["Asia/Shanghai", "Europe/Paris", "America/New_York"].map(value => ({ value, label: value, icon: <ClockCircleLinear /> }))} />
  </div>;
}

const CODE_AGENTFIELDS = `"use client";
import { useState } from "react";
import { Form, FormField, TextField, TextArea, SelectOption } from "@aideui/core";

export default function AgentFieldsDemo() {
  const [name, setName] = useState("版本说明助手");
  const [brief, setBrief] = useState("根据合并记录整理用户可见的功能变化。");
  const [model, setModel] = useState("sonnet");
  const [budget, setBudget] = useState("140");
  const [initialErrors] = useState({ budget: "预算不能超过 100 美元" });
  return <Form validationMode="onChange" errors={initialErrors}
    className="w-full max-w-[360px] gap-4 rounded-[10px] bg-background p-4 shadow-xs ring-1 ring-fg-grey-200 sm:p-5 [&_label]:text-[13px] [&_label]:tracking-[0.04em] [&_label_span]:tracking-normal [&_.forge-motion-trigger]:h-8 [&_.forge-motion-trigger]:rounded-lg [&_.forge-motion-trigger]:px-2.5 [&_.forge-motion-trigger]:py-1">
    <FormField name="agentName" label="智能体名称" marker="required" count={{ current: name.length, max: 40 }} messages={{ valueMissing: "请输入名称" }}>
      <TextField height={32} color="black" required maxLength={40} value={name} onChange={setName} />
    </FormField>
    <FormField name="model" label="模型" description="用于生成每次发布的说明">
      <SelectOption width="100%" value={model} color="black" onChange={setModel} options={[{ value: "sonnet", label: "Claude Sonnet" }, { value: "auto", label: "自动" }]} />
    </FormField>
    <FormField name="budget" label="预算（美元）" description="每次运行最多 100 美元" messages={{ rangeOverflow: "预算不能超过 100 美元", rangeUnderflow: "预算不能为负数" }}>
      <TextField height={32} color="black" type="number" min={0} max={100} value={budget} onChange={setBudget} />
    </FormField>
    <FormField name="brief" label="任务说明" marker="optional" count={{ current: brief.length, max: 280 }}>
      <TextArea color="black" className="rounded-lg px-2.5 py-1.5" rows={2} maxLength={280} value={brief} onChange={setBrief} />
    </FormField>
  </Form>;
}`;

function AgentFieldsDemo() {
  const [name, setName] = useState("版本说明助手");
  const [brief, setBrief] = useState("根据合并记录整理用户可见的功能变化。");
  const [model, setModel] = useState("sonnet");
  const [budget, setBudget] = useState("140");
  const [initialErrors] = useState({ budget: "预算不能超过 100 美元" });
  return <Form validationMode="onChange" errors={initialErrors}
    className="w-full max-w-[360px] gap-4 rounded-[10px] bg-background p-4 shadow-xs ring-1 ring-fg-grey-200 sm:p-5 [&_label]:text-[13px] [&_label]:tracking-[0.04em] [&_label_span]:tracking-normal [&_.forge-motion-trigger]:h-8 [&_.forge-motion-trigger]:rounded-lg [&_.forge-motion-trigger]:px-2.5 [&_.forge-motion-trigger]:py-1">
    <FormField name="agentName" label="智能体名称" marker="required" count={{ current: name.length, max: 40 }} messages={{ valueMissing: "请输入名称" }}>
      <TextField height={32} color="black" required maxLength={40} value={name} onChange={setName} />
    </FormField>
    <FormField name="model" label="模型" description="用于生成每次发布的说明">
      <SelectOption width="100%" value={model} color="black" onChange={setModel} options={[{ value: "sonnet", label: "Claude Sonnet" }, { value: "auto", label: "自动" }]} />
    </FormField>
    <FormField name="budget" label="预算（美元）" description="每次运行最多 100 美元" messages={{ rangeOverflow: "预算不能超过 100 美元", rangeUnderflow: "预算不能为负数" }}>
      <TextField height={32} color="black" type="number" min={0} max={100} value={budget} onChange={setBudget} />
    </FormField>
    <FormField name="brief" label="任务说明" marker="optional" count={{ current: brief.length, max: 280 }}>
      <TextArea color="black" className="rounded-lg px-2.5 py-1.5" rows={2} maxLength={280} value={brief} onChange={setBrief} />
    </FormField>
  </Form>;
}

const CODE_COMBOBOX_USAGE = `"use client";
import { useState } from "react";
import { Avatar, Combobox, type ComboboxOption } from "@aideui/core";

export default function ComboboxDemo() {
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [people, setPeople] = useState<ComboboxOption[]>([
    { value: "maya", label: "Maya Chen", group: "设计", description: "产品设计师", icon: <Avatar initials="MC" size="xs" /> },
    { value: "jonas", label: "Jonas Weber", group: "设计", description: "设计主管", icon: <Avatar initials="JW" size="xs" color="purple" /> },
    { value: "priya", label: "Priya Raman", group: "设计", description: "品牌设计师", icon: <Avatar initials="PR" size="xs" color="red" /> },
    { value: "sara", label: "Sara Green", group: "研发", description: "工程师", icon: <Avatar initials="SG" size="xs" /> },
    { value: "leo", label: "Leo Martins", group: "研发", description: "前端开发", icon: <Avatar initials="LM" size="xs" /> },
    { value: "nina", label: "Nina Petrova", group: "研发", description: "后端开发", icon: <Avatar initials="NP" size="xs" /> },
    { value: "tom", label: "Tom Becker", group: "研发", description: "iOS 开发", icon: <Avatar initials="TB" size="xs" /> },
    { value: "mina", label: "Mina Young", group: "产品", description: "产品经理", icon: <Avatar initials="MY" size="xs" color="purple" /> },
  ]);
  return <div className="flex w-full max-w-sm flex-col gap-4">
    <Combobox multiple label="评审人" color="black" options={people} value={reviewers} onChange={setReviewers}
      placeholder="搜索或创建评审人" highlightMatches
      footer={<div className="flex flex-wrap items-center justify-between gap-1 text-xs leading-[18px]">
        <span>已选 {reviewers.length} 人</span>
        <span className="flex items-center gap-1 [&_kbd]:rounded [&_kbd]:px-1 [&_kbd]:font-sans [&_kbd]:ring-1 [&_kbd]:ring-fg-grey-200">
          <kbd>↑</kbd><kbd>↓</kbd> 移动 <kbd>↵</kbd> 切换
        </span>
      </div>}
      onCreate={name => {
        const item = { value: "new-" + people.length, label: name, group: "新增", icon: <Avatar initials={name.slice(0, 1)} size="xs" /> };
        setPeople(prev => [...prev, item]);
        return item;
      }} />
    <Combobox label="负责人" color="black" options={people} highlightMatches placeholder="搜索负责人" />
  </div>;
}`;

const CODE_AUTOCOMPLETE_USAGE = `const [keyword, setKeyword] = useState("");

<Autocomplete
  searchIcon
  label="搜索客户"
  value={keyword}
  onChange={setKeyword}
  options={["比特林克", "比特数据", { value: "北理工", description: "高校" }]}
/>`;

const CODE_NUMBERFIELD_USAGE = `"use client";
import { NumberField } from "@aideui/core";

export default function NumberFieldDemo() {
  return <div className="@container w-full max-w-sm space-y-4">
    <div>
      <NumberField label="单次运行上限" color="black" controls="end" min={1000} max={128000} step={1000}
        largeStep={10000} defaultValue={32000} suffix="tokens" format={{ useGrouping: true }} />
      <p className="mt-1 text-xs text-fg-grey-800">按 Page Up 增加 10,000。</p>
    </div>
    <div>
      <NumberField label="单次预算" color="black" controls="end" min={0} max={100} step={1} defaultValue={25}
        format={{ style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }} />
      <p className="mt-1 text-xs text-fg-grey-800">每次最多 100 美元。</p>
    </div>
    <div className="grid gap-3 @[320px]:grid-cols-2">
      <div className="min-w-0">
        <NumberField label="并行智能体" color="black" controls="end" min={1} max={8} defaultValue={3} />
        <p className="mt-1 text-xs text-fg-grey-800">最多 8 个</p>
      </div>
      <div className="min-w-0">
        <NumberField label="温度" color="black" controls="end" min={0} max={2} step={0.1} largeStep={0.5} defaultValue={0.7} />
        <p className="mt-1 text-xs text-fg-grey-800">范围 0 至 2</p>
      </div>
    </div>
  </div>;
}`;

const CODE_COMPACT_OTP = `"use client";
import { useEffect, useState } from "react";
import { OtpInput } from "@aideui/core";
import { LetterBoldDuotone } from "@aideui/core/icons";

export default function CompactOtpDemo() {
  const [tries, setTries] = useState(3);
  const [verified, setVerified] = useState(false);
  const [round, setRound] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(30);
  useEffect(() => {
    if (verified) return;
    const expires = deadline || Date.now() + 30000;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, verified]);
  function reset() {
    setRound(n => n + 1);
    setTries(3);
    setDeadline(Date.now() + 30000);
    setSeconds(30);
    setVerified(false);
  }
  return <div className="w-full max-w-[400px] space-y-4 rounded-[10px] bg-background pt-6 text-center text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
    <div className="px-2">
      <span aria-hidden="true" className="mx-auto mb-3 grid size-9 place-items-center rounded-[10px] text-fg-grey-700 shadow-xs ring-1 ring-fg-grey-200">
        <LetterBoldDuotone size={16} />
      </span>
      <strong className="text-[15px] leading-6 font-medium tracking-[0.04em]">查看邮箱</strong>
      <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-800">输入发至 maya@example.com 的验证码</p>
    </div>
    <div className="mx-auto max-w-[312px] px-2">
    <OtpInput key={round} variant="compact" clearOnError={false} disabled={tries === 0}
      hint="支持粘贴完整验证码" errorLabel={tries ? "验证码有误，还可尝试 " + tries + " 次" : "尝试次数已用完，请重新发送"}
      verify={code => {
        if (code === "482913") return true;
        setTries(n => Math.max(0, n - 1));
        return false;
      }} onSuccess={() => setVerified(true)} />
    </div>
    <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs leading-[18px]">
      {!verified && <span className="text-fg-grey-700">没收到验证码？</span>}
      <button type="button" className="underline tabular-nums disabled:no-underline" disabled={!verified && seconds > 0}
        onClick={reset}>{verified ? "重新演示" : seconds ? "重发倒计时 0:" + String(seconds).padStart(2,"0") : "重新发送"}</button>
    </div>
    <p className="border-t border-fg-grey-200 py-2.5 text-xs leading-4 text-fg-grey-800">演示码 482 913 · 仅本页模拟</p>
  </div>;
}`;

const CODE_SLIDER_USAGE = `<Slider label="相似度阈值" showValue value={threshold} onChange={setThreshold} format={{ style: "percent" }} min={0} max={1} step={0.05} />
<Slider label="价格区间" showValue value={range} onChange={setRange} min={0} max={1000} step={50} />`;

const NUMBERFIELD_PROPS: ApiTableRow[] = [
  { attr: "largeStep", type: "number", defaultValue: "step × 10", description: "Page Up、Page Down 或 Shift 加上下键的步长。" },
  { attr: "controls", type: "'split' | 'end'", defaultValue: "'split'", description: "将加减按钮分置两端或集中在输入框末尾。" },
  { attr: "value / defaultValue", type: "number | null", defaultValue: "—", description: "当前数值；清空时为 null。" },
  { attr: "onChange", type: "(value: number | null) => void", defaultValue: "—", description: "数值变化时回调。" },
  { attr: "min / max / step", type: "number", defaultValue: "— / — / 1", description: "范围和步长。长按加减按钮可连续调整。" },
  { attr: "format", type: "Intl.NumberFormatOptions", defaultValue: "—", description: "显示格式，如货币、百分比、千分位。" },
  { attr: "suffix", type: "ReactNode", defaultValue: "—", description: "数字后的单位。" },
  { attr: "label / placeholder / errorMessage", type: "string", defaultValue: "—", description: "标题、占位文字和错误提示。" },
  { attr: "state / color / shape / width / name", type: "—", defaultValue: "—", description: "同 Combobox。" },
];

const SLIDER_PROPS: ApiTableRow[] = [
  { attr: "value / defaultValue", type: "number | [number, number]", defaultValue: "—", description: "传数组就是区间滑块，有两个把手。" },
  { attr: "onChange / onCommit", type: "(value) => void", defaultValue: "—", description: "拖动中持续回调 / 松手时回调一次。" },
  { attr: "min / max / step", type: "number", defaultValue: "0 / 100 / 1", description: "范围和步长。" },
  { attr: "format", type: "Intl.NumberFormatOptions", defaultValue: "—", description: "数值显示和读屏的格式。" },
  { attr: "label / showValue", type: "ReactNode / boolean", defaultValue: "— / false", description: "上方标题，以及右侧显示当前值。" },
  { attr: "ariaLabel", type: "string", defaultValue: "—", description: "没有可见标题时的读屏名称。" },
  { attr: "color / disabled / width / name", type: "—", defaultValue: "'blue' / false / '100%' / —", description: "主色、禁用、宽度和表单字段名。" },
];

const CODE_FORM_USAGE = `<Form onSubmit={(values) => save(values)} errors={serverErrors}>
  <Fieldset legend="联系人">
    <FormField name="email" label="邮箱" messages={{ valueMissing: "请填写邮箱", typeMismatch: "邮箱格式不对" }}>
      <TextField type="email" required placeholder="name@company.com" />
    </FormField>
    <FormField name="seats" label="席位数" validate={(value) => Number(value) > 0 ? null : "至少 1 个"}>
      <NumberField defaultValue={0} />
    </FormField>
  </Fieldset>
  <Button type="submit">保存</Button>
</Form>`;

const CODE_CHOICE_USAGE = `<RadioGroup ariaLabel="套餐" defaultValue="team" options={[
  { value: "free", label: "免费版" },
  { value: "team", label: "团队版", description: "最多 50 人" },
]} />
<CheckboxGroup selectAllLabel="全部通知" defaultValue={["mention"]} options={[
  { value: "mention", label: "被提及" },
  { value: "assign", label: "分配给我" },
]} />`;

const FORM_PROPS: ApiTableRow[] = [
  { attr: "onSubmit", type: "(values) => void", defaultValue: "—", description: "所有字段通过校验后调用，values 按字段 name 组织。" },
  { attr: "errors", type: "Record<string, string | string[]>", defaultValue: "—", description: "服务端返回的错误，按 name 显示在对应字段下，用户改动后消失。" },
  { attr: "validationMode", type: "'onSubmit' | 'onBlur' | 'onChange'", defaultValue: "'onSubmit'", description: "何时校验；出错的字段会在输入时重新校验。" },
];

const FORMFIELD_PROPS: ApiTableRow[] = [
  { attr: "marker", type: '"required" | "optional"', defaultValue: "—", description: "标注必填或选填。必填校验需在控件上设置 required。" },
  { attr: "count", type: "{ current: number; max: number }", defaultValue: "—", description: "显示字符计数，长度限制由控件的 maxLength 设置。" },
  { attr: "name", type: "string", defaultValue: "—", description: "提交的字段名。" },
  { attr: "label / description", type: "ReactNode", defaultValue: "—", description: "标题和说明，自动关联到控件。" },
  { attr: "validate", type: "(value, values) => string | null | Promise", defaultValue: "—", description: "自定义规则，返回错误文案；可以是异步。" },
  { attr: "messages", type: "{ valueMissing?, typeMismatch?, … }", defaultValue: "—", description: "替换浏览器自带的校验文案（required、type、pattern、min/max 等）。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "一个控件：TextField、TextArea、SelectOption、Combobox、NumberField、Slider、Toggle、Checkbox、RadioGroup、CheckboxGroup。" },
];

const RADIOGROUP_PROPS: ApiTableRow[] = [
  { attr: "options", type: "{ value, label, description?, disabled? }[]", defaultValue: "—", description: "选项。" },
  { attr: "value / defaultValue / onChange", type: "string / string / (value) => void", defaultValue: "—", description: "选中值。方向键在选项间移动并选中。" },
  { attr: "name / required", type: "string / boolean", defaultValue: "—", description: "表单字段名和必选。" },
  { attr: "orientation", type: "'vertical' | 'horizontal'", defaultValue: "'vertical'", description: "排列方向。" },
];

const CHECKBOXGROUP_PROPS: ApiTableRow[] = [
  { attr: "options", type: "{ value, label, description?, disabled? }[]", defaultValue: "—", description: "选项。" },
  { attr: "value / defaultValue / onChange", type: "string[] / string[] / (value) => void", defaultValue: "—", description: "勾选的值。" },
  { attr: "selectAllLabel", type: "string", defaultValue: "—", description: "加一个“全选”父项，部分勾选时显示横线。" },
  { attr: "name / orientation / color", type: "—", defaultValue: "—", description: "同 RadioGroup。" },
];

const COMBOBOX_PROPS: ApiTableRow[] = [
  { attr: "onCreate", type: "(label: string) => ComboboxOption | null", defaultValue: "—", description: "无同名选项时允许创建。把新选项追加到 options 后返回该项，返回 null 取消。" },
  { attr: "highlightMatches", type: "boolean", defaultValue: "false", description: "标出名称中首个匹配片段。" },
  { attr: "footer", type: "ReactNode", defaultValue: "—", description: "列表下方的计数或键盘提示。" },
  { attr: "options", type: "ComboboxOption[]", defaultValue: "—", description: "选项 { value, label, group?, description?, icon?, disabled? }。按 label 筛选，连续同组的选项共享标题。" },
  { attr: "multiple", type: "boolean", defaultValue: "false", description: "多选。选中项显示为输入框里的标签，可逐个移除。" },
  { attr: "value / defaultValue", type: "string | null | string[]", defaultValue: "—", description: "选中的 value；多选时是数组。" },
  { attr: "onChange", type: "(value) => void", defaultValue: "—", description: "选中变化时回调；清除时单选返回 null。" },
  { attr: "label", type: "string", defaultValue: "—", description: "输入框上方标题，点击聚焦输入框。" },
  { attr: "placeholder", type: "string", defaultValue: "'搜索...'", description: "占位文字。" },
  { attr: "emptyText", type: "ReactNode", defaultValue: "'没有匹配项'", description: "没有匹配时的提示。" },
  { attr: "state", type: "'idle' | 'disabled' | 'error'", defaultValue: "'idle'", description: "error 时在下方显示 errorMessage。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "聚焦边框、选中项和标签颜色。" },
  { attr: "shape", type: "'rounded' | 'pill'", defaultValue: "'rounded'", description: "输入框外形。" },
  { attr: "width", type: "string", defaultValue: "'100%'", description: "输入框宽度，任意 CSS 宽度。" },
  { attr: "name", type: "string", defaultValue: "—", description: "表单字段名，提交选中的 value。" },
];

const AUTOCOMPLETE_PROPS: ApiTableRow[] = [
  { attr: "options", type: "(string | AutocompleteOption)[]", defaultValue: "—", description: "建议项；对象形式 { value, label?, description?, icon?, disabled? }。" },
  { attr: "value / defaultValue", type: "string", defaultValue: "—", description: "输入框文字。可以是任意文字，不要求在建议里。" },
  { attr: "onChange", type: "(value: string) => void", defaultValue: "—", description: "输入或选中建议时回调。" },
  { attr: "onSelect", type: "(option) => void", defaultValue: "—", description: "只在选中某条建议时回调。" },
  { attr: "emptyText", type: "ReactNode", defaultValue: "—", description: "没有匹配时的提示；不传则直接收起列表。" },
  { attr: "searchIcon", type: "boolean", defaultValue: "false", description: "左侧显示搜索图标。" },
  { attr: "state / color / shape / width / name", type: "—", defaultValue: "—", description: "同 Combobox。" },
];

const CODE_IMPORT = `import {
  TextField, TextArea, SelectOption, Datepicker,
  Toggle, RadioButton, CheckboxControl, CheckboxWithLabel,
  MediaUpload, ProfileImgUpload, FileUpload,
  IconSelector, IconPicker, ColorPicker,
  Combobox, Autocomplete, NumberField, Slider,
  Form, FormField, Fieldset, RadioGroup, CheckboxGroup,
} from "@aideui/core";`;

const CODE_TF_COLORS = `<TextField aria-label="紫色焦点示例" color="purple" state="focus" placeholder="紫色聚焦" />
<TextField aria-label="蓝色焦点示例" color="blue" state="focus" placeholder="蓝色聚焦" />
<TextField aria-label="黑色焦点示例" color="black" state="focus" placeholder="黑色聚焦" />`;

const CODE_TF_STATES = `<TextField aria-label="默认输入示例" placeholder="默认" />
<TextField aria-label="已填内容示例" state="filled" value="已输入内容" />
<TextField aria-label="焦点示例" state="focus" placeholder="聚焦" />
<TextField aria-label="禁用示例" state="disabled" placeholder="禁用" />
<TextField aria-label="错误状态示例" state="error" placeholder="输入内容" errorMessage="请输入有效内容" />`;

const CODE_TF_FIELDS = `<TextField aria-label="搜索" iconLeft={<MagnifierBoldIcon size={20} />} placeholder="搜索…" />
<TextField aria-label="搜索关键词" iconRight={<MagnifierBoldIcon size={20} />} placeholder="输入内容" />
<TextField aria-label="长度（厘米）" suffix="cm" placeholder="输入长度" />
<TextField aria-label="圆角输入示例" shape="rounded" placeholder="圆角矩形" />
<TextField aria-label="胶囊输入示例" shape="pill" placeholder="胶囊" />`;

const TF_PROPS: ApiTableRow[] = [
  { attr: "height", type: "28 | 32 | 36", defaultValue: "—", description: "单行紧凑高度。标签组和浮动标题保留原高度。" },
  { attr: "value", type: "string", defaultValue: "—", description: "当前值（受控）。" },
  { attr: "placeholder", type: "string", defaultValue: "—", description: "占位文字。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "focus 高亮色。" },
  { attr: "shape", type: "'rounded' | 'pill'", defaultValue: "'rounded'", description: "圆角形状。" },
  { attr: "state", type: "'idle' | 'filled' | 'focus' | 'disabled' | 'error'", defaultValue: "'idle'", description: "展示态，用于静态截图或强制高亮。" },
  { attr: "iconLeft", type: "ReactNode", defaultValue: "—", description: "左侧图标槽。" },
  { attr: "iconRight", type: "ReactNode", defaultValue: "—", description: "右侧图标槽。" },
  { attr: "suffix", type: "ReactNode | string", defaultValue: "—", description: "后缀，可为字符串单位或 TextFieldSelectSuffix。" },
  { attr: "errorMessage", type: "string", defaultValue: "—", description: "error 态下方的错误文案。" },
];

const CODE_TA_USAGE = `<TextArea aria-label="内容" placeholder="请输入内容…" />
<TextArea label="个人简介" placeholder="介绍一下自己…" />`;

const TA_PROPS: ApiTableRow[] = [
  { attr: "value", type: "string", defaultValue: "—", description: "当前值。" },
  { attr: "placeholder", type: "string", defaultValue: "—", description: "占位文字。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "focus 高亮色。" },
  { attr: "state", type: "'idle' | 'filled' | 'focus' | 'disabled' | 'error'", defaultValue: "'idle'", description: "展示态。" },
  { attr: "label", type: "string", defaultValue: "—", description: "顶部标签文字。" },
  { attr: "headerAction", type: "ReactNode", defaultValue: "—", description: "标签右侧的动作插槽，常放 Link。" },
  { attr: "errorMessage", type: "string", defaultValue: "—", description: "error 文案。" },
];

const CODE_SELECT_USAGE = `const [single, setSingle] = useState<string>();
const [many, setMany] = useState<string[]>(["o1", "o2"]);

<SelectOption type="single" value={single} onChange={setSingle} options={options} />
<SelectOption type="multiple" value={many} onChange={setMany} options={options} />`;

const CODE_SELECT_SHAPES = `<SelectOption shape="rounded" value={single} onChange={setSingle} options={options} />
<SelectOption shape="pill" value={single} onChange={setSingle} options={options} />`;

const SELECT_PROPS: ApiTableRow[] = [
  { attr: "options", type: "SelectOptionItem[]", defaultValue: "—", description: "下拉选项列表，每项包含 value、label，可附 image、icon、description。" },
  { attr: "options[].icon / description", type: "ReactNode / string", defaultValue: "—", description: "可选图标和说明文字；普通选项保持原尺寸。" },
  { attr: "type", type: "'general' | 'single' | 'multiple' | 'image'", defaultValue: "'general'", description: "general / single 单选（行为一致）/ multiple 多选（tag 展示）/ image 图片选项。" },
  { attr: "value", type: "string | string[]", defaultValue: "—", description: "当前选中值，multiple 时为数组。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "高亮色。" },
  { attr: "shape", type: "'rounded' | 'pill'", defaultValue: "'rounded'", description: "圆角形状。" },
  { attr: "bgVariant", type: "'white' | 'grey'", defaultValue: "'white'", description: "背景色变体。" },
  { attr: "state", type: "'idle' | 'focus' | 'disabled' | 'error'", defaultValue: "'idle'", description: "展示态。" },
];

const CODE_DP_USAGE = `"use client";

import { useState } from "react";
import { Datepicker } from "@aideui/core";

export default function DatepickerDemo() {
  const [day, setDay] = useState(new Date(2026, 11, 17));
  const [stop, setStop] = useState<Date>();
  const weekend = (date: Date) => [0, 6].includes(date.getDay());
  return <div className="flex w-full max-w-xs flex-col gap-3">
    <Datepicker label="首次运行" className="w-full rounded-lg px-2.5! py-1.5! [&>span:first-child]:text-[13px]! [&>span:last-child]:order-first [&_svg]:size-4!" color="black" value={day} minDate={new Date(2026, 11, 1)} disabledDate={weekend}
      onChange={next => {
        setDay(next);
        if (stop && next > stop) setStop(undefined);
      }} />
    <p className="text-xs text-fg-grey-800">研究助手仅在周一至周五运行。</p>
    <Datepicker label="停止日期（可选）" className="w-full rounded-lg px-2.5! py-1.5! [&>span:first-child]:text-[13px]! [&>span:last-child]:order-first [&_svg]:size-4!" color="black" placeholder="持续运行" minDate={day} disabledDate={weekend} value={stop} onChange={setStop} />
    {stop && <button type="button" className="self-start text-xs text-fg-black underline" onClick={() => setStop(undefined)}>清除停止日期</button>}
  </div>;
}`;

const CODE_PERIOD_USAGE = `"use client";

import { useState } from "react";
import { Datepicker } from "@aideui/core";

export default function DateRangeDemo() {
  const [range, setRange] = useState({ start: new Date(2026, 10, 17), end: new Date(2026, 11, 16) });
  const [comparison, setComparison] = useState<"off" | "previous" | "year">("off");
  const [summary, setSummary] = useState("");
  return <div className="flex w-full max-w-sm flex-col gap-3">
    <Datepicker label="统计周期" className="max-w-full rounded-lg px-2.5! py-1.5! [&>span:first-child]:text-[13px]! [&>span:last-child]:order-first [&_svg]:size-4!" mode="range" color="black" rangeStart={range.start} rangeEnd={range.end}
      periodComparison={comparison}
      onRangeChange={(start, end) => { if (end) setRange({ start, end }); }}
      onComparisonChange={(mode, dates) => {
        setComparison(mode);
        setSummary(dates ? dates.start.toLocaleDateString("zh-CN") + " – " + dates.end.toLocaleDateString("zh-CN") : "");
      }} />
    {summary && <p role="status" className="text-xs text-fg-grey-800">对比周期 · {summary}</p>}
  </div>;
}`;

const DP_PROPS: ApiTableRow[] = [
  { attr: "minDate / maxDate", type: "Date", defaultValue: "—", description: "包含边界。范围外日期可见但不可选。" },
  { attr: "disabledDate", type: "(date: Date) => boolean", defaultValue: "—", description: "返回 true 时禁止选择该日。区间模式校验两个端点。" },
  { attr: "weekStartsOn", type: "0 | 1", defaultValue: "随语言", description: "0 表示周日，1 表示周一。中文默认周一，英文默认周日。" },
  { attr: "confirmSelection", type: "boolean", defaultValue: "false", description: "暂存区间，单击应用才通知外部。" },
  { attr: "periodComparison", type: "'off' | 'previous' | 'year'", defaultValue: "—", description: "传入后启用双月区间与预设。可关闭对比，或对比上一等长周期、去年同期。" },
  { attr: "onComparisonChange", type: "(mode, dates) => void", defaultValue: "—", description: "应用后返回对比模式和起止日期。关闭对比时日期为 null。" },
  { attr: "label", type: "string", defaultValue: "—", description: "顶部标签文字。" },
  { attr: "mode", type: "'single' | 'range'", defaultValue: "'single'", description: "单日或区间选择。" },
  { attr: "value", type: "日期", defaultValue: "—", description: "single 模式的选中日期。" },
  { attr: "rangeStart / rangeEnd", type: "日期", defaultValue: "—", description: "range 模式的起止日期。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "高亮色。" },
  { attr: "onChange", type: "(date: Date) => void", defaultValue: "—", description: "single 模式选中回调。" },
  { attr: "onRangeChange", type: "(start: Date, end: Date | null) => void", defaultValue: "—", description: "range 模式：第一次点击 end 为 null，第二次给完整区间。" },
];

const CODE_RADIO_USAGE = `<RadioButton checked={value === "a"} onChange={() => setValue("a")} />
<RadioButton checked={value === "b"} onChange={() => setValue("b")} color="blue" />`;

const CODE_PREFERENCES = `"use client";
import { useState } from "react";
import { CheckboxGroup, CheckboxWithLabel } from "@aideui/core";

export default function PreferencesDemo() {
  const [keep, setKeep] = useState(true);
  const [agreed, setAgreed] = useState(false);
  return <div className="flex w-full max-w-[360px] flex-col gap-4 rounded-[10px] bg-background p-4 text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200 sm:p-5 [&_[aria-invalid=true]_.forge-check-visual>span:first-child]:border-(--status-red-fg)!">
    <strong className="font-medium tracking-[0.04em]">邮件通知</strong>
    <CheckboxGroup ariaLabel="邮件通知" color="black" className="[&_.forge-check-fill]:bg-foreground! [&_.forge-check-tick]:stroke-background" selectAllLabel="全部通知" defaultValue={["mention"]} options={[
      { value: "mention", label: "有人提到我", description: "在对话或文件中提及我时通知。" },
      { value: "approval", label: "等待审批", description: "智能体需要我确认后才能继续。" },
      { value: "weekly", label: "每周摘要" },
    ]} />
    <CheckboxWithLabel card label="保留每次运行的副本" description="输入和输出保留 30 天，方便回看。" checked={keep} onChange={setKeep} />
    <CheckboxWithLabel label="同意服务条款" checked={agreed} onChange={setAgreed} errorMessage={agreed ? undefined : "请先同意服务条款再继续。"} />
  </div>;
}`;

function PreferencesDemo() {
  const [keep, setKeep] = useState(true);
  const [agreed, setAgreed] = useState(false);
  return <div className="flex w-full max-w-[360px] flex-col gap-4 rounded-[10px] bg-background p-4 text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200 sm:p-5 [&_[aria-invalid=true]_.forge-check-visual>span:first-child]:border-(--status-red-fg)!">
    <strong className="font-medium tracking-[0.04em]">邮件通知</strong>
    <CheckboxGroup ariaLabel="邮件通知" color="black" className="[&_.forge-check-fill]:bg-foreground! [&_.forge-check-tick]:stroke-background" selectAllLabel="全部通知" defaultValue={["mention"]} options={[
      { value: "mention", label: "有人提到我", description: "在对话或文件中提及我时通知。" },
      { value: "approval", label: "等待审批", description: "智能体需要我确认后才能继续。" },
      { value: "weekly", label: "每周摘要" },
    ]} />
    <CheckboxWithLabel card label="保留每次运行的副本" description="输入和输出保留 30 天，方便回看。" checked={keep} onChange={setKeep} />
    <CheckboxWithLabel label="同意服务条款" checked={agreed} onChange={setAgreed} errorMessage={agreed ? undefined : "请先同意服务条款再继续。"} />
  </div>;
}

const CODE_CHECKBOX_USAGE = `<CheckboxControl checked={on} onChange={setOn} />
<CheckboxWithLabel label="I agree" checked={on} onChange={setOn} />`;

const RADIO_PROPS: ApiTableRow[] = [
  { attr: "checked", type: "boolean", defaultValue: "false", description: "选中状态。" },
  { attr: "onChange", type: "(checked: boolean) => void", defaultValue: "—", description: "切换回调。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "选中态主色。" },
  { attr: "disabled", type: "boolean", defaultValue: "false", description: "禁用态。" },
];

const CHECKBOX_PROPS: ApiTableRow[] = [
  { attr: "checked", type: "boolean", defaultValue: "false", description: "选中状态。" },
  { attr: "onChange", type: "(checked: boolean) => void", defaultValue: "—", description: "切换回调。" },
  { attr: "color", type: "'purple' | 'blue' | 'green' | 'red' | 'orange' | 'black'", defaultValue: "'blue'", description: "选中态主色（CheckboxColor，6 色）。" },
];

const CHECKBOX_LABEL_PROPS: ApiTableRow[] = [
  { attr: "description", type: "string", defaultValue: "—", description: "标签下的补充说明。" },
  { attr: "errorMessage", type: "string", defaultValue: "—", description: "错误提示，同时标记无效状态。" },
  { attr: "card", type: "boolean", defaultValue: "false", description: "使用整行可点击的卡片。" },
  { attr: "checked", type: "boolean", defaultValue: "false", description: "选中状态。" },
  { attr: "onChange", type: "(checked: boolean) => void", defaultValue: "—", description: "切换回调。" },
  { attr: "label", type: "string", defaultValue: "—", description: "右侧文字。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "选中态主色。" },
  { attr: "checkboxPosition", type: "'left' | 'right'", defaultValue: "'left'", description: "勾选框相对于 label 的位置。" },
  { attr: "icon", type: "ReactNode", defaultValue: "—", description: "label 前的小 icon。" },
  { attr: "avatar", type: "string", defaultValue: "—", description: "label 前的圆形头像 URL。" },
  { attr: "dotColor", type: "string", defaultValue: "—", description: "label 前的 dot 颜色（Tailwind bg-* class）。" },
  { attr: "disabled", type: "boolean", defaultValue: "false", description: "禁用态。" },
];

const CODE_UPLOAD_USAGE = `<MediaUpload label="图片" />
<ProfileImgUpload label="头像" />
<FileUpload label="附件" />`;

const MEDIAUPLOAD_PROPS: ApiTableRow[] = [
  { attr: "items", type: "MediaItem[]", defaultValue: "[]", description: "已上传图片数组（含 src / state / progress）。" },
  { attr: "label", type: "string", defaultValue: "—", description: "组件上方标签。" },
  { attr: "buttonLabel", type: "string", defaultValue: "'Add Image'", description: "添加按钮文案。" },
  { attr: "message", type: "string", defaultValue: "'Drag and drop image here, or click add image'", description: "拖拽提示文案。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "按钮 / icon 主色。" },
  { attr: "onUpload", type: "(files: FileList) => void", defaultValue: "—", description: "选择 / 拖入文件后回调。" },
  { attr: "onRemove", type: "(id: string) => void", defaultValue: "—", description: "条目删除回调。" },
];

const PROFILEIMG_PROPS: ApiTableRow[] = [
  { attr: "src", type: "string", defaultValue: "—", description: "已上传头像 URL；为空时显示占位。" },
  { attr: "label", type: "string", defaultValue: "—", description: "组件上方标签。" },
  { attr: "linkLabel", type: "string", defaultValue: "'Upload'", description: "上传链接文案。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "链接 + icon 主色。" },
  { attr: "onUpload", type: "(files: FileList) => void", defaultValue: "—", description: "选择文件回调。" },
];

const FILEUPLOAD_PROPS: ApiTableRow[] = [
  { attr: "files", type: "FileItem[]", defaultValue: "[]", description: "已上传文件数组（含 name / size / state / progress）。" },
  { attr: "label", type: "string", defaultValue: "—", description: "组件上方标签。" },
  { attr: "buttonLabel", type: "string", defaultValue: "'Add File'", description: "添加按钮文案。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "按钮主色。" },
  { attr: "onUpload", type: "(files: FileList) => void", defaultValue: "—", description: "选择 / 拖入文件后回调。" },
  { attr: "onRemove", type: "(id: string) => void", defaultValue: "—", description: "条目删除回调。" },
  { attr: "onRetry", type: "(id: string) => void", defaultValue: "—", description: "失败重传回调。" },
];

const CODE_AGENTCOLOR = `"use client";
import { useState } from "react";
import { ColorPopover } from "@aideui/core";
import { StarsLinear } from "@aideui/core/icons";

export default function AgentColorDemo() {
  const [saved, setSaved] = useState("#A556F5FF");
  const [preview, setPreview] = useState(saved);
  return <div className="@container w-full max-w-[420px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex min-h-16 flex-wrap items-center gap-2.5 px-3 py-3 @min-[320px]:px-4">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-current/10" style={{ color: preview }}>
        <StarsLinear size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <strong className="font-medium tracking-[0.04em]">调研助手</strong>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">用于任务、提及和看板</p>
      </div>
      <ColorPopover label="智能体标识色" className="ml-auto gap-1.5 rounded-md py-1 [&>span]:size-4" alpha value={saved} onPreview={setPreview} onChange={setSaved} />
    </div>
    <div className="flex min-h-10 items-center gap-2 border-t border-fg-grey-100 px-3 py-2 text-xs leading-[18px] @min-[320px]:px-4">
      <span aria-hidden="true" className="size-4 shrink-0" style={{ color: preview }}><StarsLinear size={16} /></span>
      <span>调研助手已完成报告</span>
      <span role="status" className="ml-auto text-right text-fg-grey-700">已保存 {saved}</span>
    </div>
  </div>;
}`;

function AgentColorDemo() {
  const [saved, setSaved] = useState("#A556F5FF");
  const [preview, setPreview] = useState(saved);
  return <div className="@container w-full max-w-[420px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
    <div className="flex min-h-16 flex-wrap items-center gap-2.5 px-3 py-3 @min-[320px]:px-4">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-current/10" style={{ color: preview }}>
        <StarsLinear size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <strong className="font-medium tracking-[0.04em]">调研助手</strong>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">用于任务、提及和看板</p>
      </div>
      <ColorPopover label="智能体标识色" className="ml-auto gap-1.5 rounded-md py-1 [&>span]:size-4" alpha value={saved} onPreview={setPreview} onChange={setSaved} />
    </div>
    <div className="flex min-h-10 items-center gap-2 border-t border-fg-grey-100 px-3 py-2 text-xs leading-[18px] @min-[320px]:px-4">
      <span aria-hidden="true" className="size-4 shrink-0" style={{ color: preview }}><StarsLinear size={16} /></span>
      <span>调研助手已完成报告</span>
      <span role="status" className="ml-auto text-right text-fg-grey-700">已保存 {saved}</span>
    </div>
  </div>;
}

const CODE_PICKER_USAGE = `<ColorPicker selectedIndex={0} />
<IconPicker icons={iconList} selectedIndex={0} onChange={setIndex} />
<IconSelector label="图标" icons={iconList} labels={iconLabels} selectedIndex={0} onChange={setIndex} />`;

const COLORPICKER_PROPS: ApiTableRow[] = [
  { attr: "colors", type: "string[]", defaultValue: "default palette", description: "色板（每项为 Tailwind bg-* class）。" },
  { attr: "selectedIndex", type: "number", defaultValue: "—", description: "当前选中下标。" },
  { attr: "onChange", type: "(index: number) => void", defaultValue: "—", description: "切换回调。" },
];

const ICONPICKER_PROPS: ApiTableRow[] = [
  { attr: "icons", type: "ReactNode[]", defaultValue: "—", description: "图标节点列表，用 @aideui/core/icons 实例。" },
  { attr: "selectedIndex", type: "number", defaultValue: "—", description: "当前选中下标。" },
  { attr: "onChange", type: "(index: number) => void", defaultValue: "—", description: "切换回调。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "选中态主色。" },
];

const ICONSELECTOR_PROPS: ApiTableRow[] = [
  { attr: "icons", type: "ReactNode[]", defaultValue: "—", description: "图标节点列表。" },
  { attr: "labels", type: "string[]", defaultValue: "—", description: "与 icons 对齐的可访问名称；传入后搜索框会按名称过滤。" },
  { attr: "selectedIndex", type: "number", defaultValue: "—", description: "当前选中下标。" },
  { attr: "onChange", type: "(index: number) => void", defaultValue: "—", description: "切换回调。" },
  { attr: "label", type: "string", defaultValue: "—", description: "组件上方标签。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "选中态主色。" },
  { attr: "searchPlaceholder", type: "string", defaultValue: "'搜索图标...'", description: "图标搜索面板中的输入提示。" },
];

// Both components are controlled: the demos keep the value in state, as real pages do.
function SelectOptionDemo() {
  const [single, setSingle] = useState<string>();
  const [many, setMany] = useState<string[]>([sampleOptions[0].value, sampleOptions[1].value]);
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-3">
      <SelectOption type="single" value={single} onChange={setSingle} options={sampleOptions} className="w-56" />
      <SelectOption type="multiple" value={many} onChange={setMany} options={sampleOptions} className="w-56" />
      <SelectOption shape="rounded" value={single} onChange={setSingle} options={sampleOptions} className="w-56" />
      <SelectOption shape="pill" value={single} onChange={setSingle} options={sampleOptions} className="w-56" />
    </div>
  );
}

function DatepickerDemo() {
  const [day, setDay] = useState(new Date(2026, 11, 17));
  const [stop, setStop] = useState<Date>();
  const weekend = (date: Date) => [0, 6].includes(date.getDay());
  return <div className="flex w-full max-w-xs flex-col gap-3">
    <Datepicker label="首次运行" className="w-full rounded-lg px-2.5! py-1.5! [&>span:first-child]:text-[13px]! [&>span:last-child]:order-first [&_svg]:size-4!" color="black" value={day} minDate={new Date(2026, 11, 1)} disabledDate={weekend}
      onChange={next => {
        setDay(next);
        if (stop && next > stop) setStop(undefined);
      }} />
    <p className="text-xs text-fg-grey-800">研究助手仅在周一至周五运行。</p>
    <Datepicker label="停止日期（可选）" className="w-full rounded-lg px-2.5! py-1.5! [&>span:first-child]:text-[13px]! [&>span:last-child]:order-first [&_svg]:size-4!" color="black" placeholder="持续运行" minDate={day} disabledDate={weekend} value={stop} onChange={setStop} />
    {stop && <button type="button" className="self-start text-xs text-fg-black underline" onClick={() => setStop(undefined)}>清除停止日期</button>}
  </div>;
}

function DateRangeDemo() {
  const [range, setRange] = useState({ start: new Date(2026, 10, 17), end: new Date(2026, 11, 16) });
  const [comparison, setComparison] = useState<"off" | "previous" | "year">("off");
  const [summary, setSummary] = useState("");
  return <div className="flex w-full max-w-sm flex-col gap-3">
    <Datepicker label="统计周期" className="max-w-full rounded-lg px-2.5! py-1.5! [&>span:first-child]:text-[13px]! [&>span:last-child]:order-first [&_svg]:size-4!" mode="range" color="black" rangeStart={range.start} rangeEnd={range.end}
      periodComparison={comparison}
      onRangeChange={(start, end) => { if (end) setRange({ start, end }); }}
      onComparisonChange={(mode, dates) => {
        setComparison(mode);
        setSummary(dates ? dates.start.toLocaleDateString("zh-CN") + " – " + dates.end.toLocaleDateString("zh-CN") : "");
      }} />
    {summary && <p role="status" className="text-xs text-fg-grey-800">对比周期 · {summary}</p>}
  </div>;
}

export default function InputFieldCasePage() {
  const [radio, setRadio] = useState("o1");
  const [checked, setChecked] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState(0);

  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="表单与输入"
        hint="收集文本、选项、日期和文件。颜色和展示态在单行输入上定一次。"
      />

      <Section title="用法" description="从单行输入开始。传入占位文字即可收集一行文本。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
      </Section>

      <Section title="例子" description="同一颗输入框的状态、颜色、图标和外形放在一起，代码按行跟在下面。其它控件按种类各留一个。">
        <DocExample id="textfield" title="TextField" summary="展示态、聚焦色、图标、单位和外形都是单行输入。" code={`${CODE_TF_STATES}\n${CODE_TF_COLORS}\n${CODE_TF_FIELDS}`}>
          <div className="flex w-full flex-wrap items-start justify-center gap-3">
            <TextField aria-label="默认输入示例" placeholder="默认" className="w-56" />
            <TextField aria-label="已填内容示例" state="filled" value="已输入内容" className="w-56" />
            <TextField aria-label="焦点示例" state="focus" placeholder="聚焦" className="w-56" />
            <TextField aria-label="禁用示例" state="disabled" placeholder="禁用" className="w-56" />
            <TextField aria-label="错误状态示例" state="error" placeholder="输入内容" errorMessage="请输入有效内容" className="w-56" />
            <TextField aria-label="紫色焦点示例" color="purple" state="focus" placeholder="紫色聚焦" className="w-56" />
            <TextField aria-label="蓝色焦点示例" color="blue" state="focus" placeholder="蓝色聚焦" className="w-56" />
            <TextField aria-label="黑色焦点示例" color="black" state="focus" placeholder="黑色聚焦" className="w-56" />
            <TextField aria-label="搜索" iconLeft={<MagnifierBoldIcon size={20} />} placeholder="搜索…" className="w-56" />
            <TextField aria-label="搜索关键词" iconRight={<MagnifierBoldIcon size={20} />} placeholder="输入内容" className="w-56" />
            <TextField aria-label="长度（厘米）" suffix="cm" placeholder="输入长度" className="w-56" />
            <TextField aria-label="圆角输入示例" shape="rounded" placeholder="圆角矩形" className="w-56" />
            <TextField aria-label="胶囊输入示例" shape="pill" placeholder="胶囊" className="w-56" />
          </div>
        </DocExample>
        <ExampleGrid minItemWidth={420}>
          <DocExample id="textarea" title="TextArea" summary="多行文本，标题写在输入区上方。" code={CODE_TA_USAGE}>
            <div className="flex flex-col gap-3">
              <TextArea aria-label="内容" placeholder="请输入内容…" className="w-full" />
              <TextArea label="个人简介" placeholder="介绍一下自己…" className="w-full" />
            </div>
          </DocExample>
          <DocExample id="selectoption" title="SelectOption" summary="未选、已选，再加上圆角和胶囊。" code={`${CODE_SELECT_USAGE}\n${CODE_SELECT_SHAPES}`}>
            <SelectOptionDemo />
          </DocExample>
          <DocExample id="combobox" title="Combobox" summary="可单选负责人、多选评审人。搜索姓名后可在示例内创建新成员。" code={CODE_COMBOBOX_USAGE} minHeight={220}>
            <ComboboxDemo />
          </DocExample>
          <DocExample id="autocomplete" title="Autocomplete" summary="自由输入，同时给出可点选的建议。" code={CODE_AUTOCOMPLETE_USAGE} minHeight={200}>
            <AutocompleteDemo />
          </DocExample>
          <DocExample id="numberfield" title="NumberField" summary="带加减按钮的数字输入，可以设范围、步长和货币格式。" code={CODE_NUMBERFIELD_USAGE} minHeight={220}>
            <NumberFieldDemo />
          </DocExample>
          <DocExample id="otpcompact" title="验证码（OtpInput）" summary="紧凑样式支持粘贴、自动填充和错误重试。示例仅在本地校验，不发送邮件。接入时请在服务端验证。" code={CODE_COMPACT_OTP} minHeight={300}>
            <CompactOtpDemo />
          </DocExample>
          <DocExample id="slider" title="Slider" summary="拖动或用方向键调数值，传数组就是区间。" code={CODE_SLIDER_USAGE} minHeight={200}>
            <SliderDemo />
          </DocExample>
          <DocExample id="form" title="Form" summary="必填、格式和自定义规则在提交时校验，错误显示在字段下方。" code={CODE_FORM_USAGE} minHeight={360}>
            <FormDemo />
          </DocExample>
          <DocExample id="radiogroup" title="RadioGroup" summary="单选组和多选组，键盘可用方向键操作。" code={CODE_CHOICE_USAGE} minHeight={240}>
            <div className="flex w-full flex-wrap gap-10">
              <RadioGroup ariaLabel="套餐" defaultValue="team" options={[{ value: "free", label: "免费版" }, { value: "team", label: "团队版", description: "最多 50 人" }]} />
              <CheckboxGroup selectAllLabel="全部通知" defaultValue={["mention"]} options={[{ value: "mention", label: "被提及" }, { value: "assign", label: "分配给我" }]} />
            </div>
          </DocExample>
          <DocExample id="datepicker" title="Datepicker" summary="按方向键移动，翻页键切换月份。周末和早于首次运行的停止日期不可选。" code={CODE_DP_USAGE} minHeight={200}>
            <DatepickerDemo />
          </DocExample>
          <DocExample id="daterangepicker" apiId="datepicker" title="日期范围选择" summary="可从预设选择，或依次点选起止日期。对比周期与日期在应用后一起生效。" code={CODE_PERIOD_USAGE} minHeight={200}>
            <DateRangeDemo />
          </DocExample>
          <DocExample id="radiobutton" title="RadioButton" summary="同一组里当前这一项处于选中态。" code={CODE_RADIO_USAGE} minHeight={140}>
            <div className="flex items-center gap-6">
              {sampleOptions.map((o) => (
                <label key={o.value} className="flex items-center gap-2 text-sm text-fg-grey-900">
                  <RadioButton checked={radio === o.value} onChange={() => setRadio(o.value)} />
                  {o.label}
                </label>
              ))}
            </div>
          </DocExample>
          <DocExample id="alerts" apiId="toggle" title="通知开关" summary="点击整行立即切换，按住开关可看到滑块伸展。打开紧凑排列可缩小行距。" code={CODE_ALERTS} minHeight={355}>
            <AlertsDemo />
          </DocExample>
          <DocExample id="contextnotes" apiId="textarea" title="工作区背景与审核备注" summary="正文随输入增高，也可以手动展开。备注按 ⌘ Enter 或 Ctrl Enter 在本页模拟发送。" code={CODE_CONTEXTNOTES} minHeight={430}>
            <ContextNotesDemo />
          </DocExample>
          <DocExample id="workfields" apiId="textfield" title="工作区字段" summary="点击标签聚焦，按 Esc 清空名称。可切换密码显隐，复制示例密钥。" code={CODE_WORKFIELDS} minHeight={485}>
            <WorkFieldsDemo />
          </DocExample>
          <DocExample id="agentfields" apiId="formfield" title="智能体配置" summary="点击标签聚焦。预算超过 100 美元时，错误会替换提示。名称和说明分别计数。" code={CODE_AGENTFIELDS} minHeight={510}>
            <AgentFieldsDemo />
          </DocExample>
          <DocExample id="modelselect" apiId="selectoption" title="角色与默认模型" summary="在角色框中按 E 跳到 Engineering。展开后用方向键预览，按 Esc 取消。选择时区可消除错误。" code={CODE_MODELSELECT} minHeight={380}>
            <ModelSelectDemo />
          </DocExample>
          <DocExample id="preferences" apiId="checkboxwithlabel" title="通知与偏好" summary="部分选中时，全选框显示短横线。点击卡片整行可切换，勾选条款后错误提示消失。" code={CODE_PREFERENCES} minHeight={440}>
            <PreferencesDemo />
          </DocExample>
          <DocExample id="checkboxcontrol" title="CheckboxControl" summary="独立的勾选方框。" code={CODE_CHECKBOX_USAGE} minHeight={120}>
            <CheckboxControl checked={checked} onChange={setChecked} />
          </DocExample>
          <DocExample id="checkboxwithlabel" title="CheckboxWithLabel" summary="勾选方框和说明文字排在同一行。" code={CODE_CHECKBOX_USAGE} minHeight={120}>
            <CheckboxWithLabel
              label="我已阅读并同意条款"
              checked={agreed}
              onChange={setAgreed}
            />
          </DocExample>
          <DocExample id="mediaupload" title="MediaUpload" summary="一次放入多张图片，并显示缩略图。" code={CODE_UPLOAD_USAGE} minHeight={240}>
            <MediaUpload label="图片" color="blue" />
          </DocExample>
          <DocExample id="profileimgupload" title="ProfileImgUpload" summary="上传一张头像。" code={CODE_UPLOAD_USAGE} minHeight={140}>
            <ProfileImgUpload label="头像" color="blue" />
          </DocExample>
          <DocExample id="fileupload" title="FileUpload" summary="上传附件，列表里带进度和失败重传。" code={CODE_UPLOAD_USAGE} minHeight={200}>
            <FileUpload label="附件" color="black" />
          </DocExample>
          <DocExample id="agentcolor" apiId="colorpopover" title="标识色（ColorPopover）" summary="拖动色板，或用方向键调整饱和度、亮度、色相和不透明度。支持十六进制及 rgb(32, 128, 255)。关闭时保存有效颜色。" code={CODE_AGENTCOLOR} minHeight={400}>
            <AgentColorDemo />
          </DocExample>
          <DocExample id="colorpicker" title="ColorPicker" summary="从一排色块里点选颜色。" code={CODE_PICKER_USAGE} minHeight={120}>
            <ColorPicker selectedIndex={0} />
          </DocExample>
          <DocExample id="iconpicker" title="IconPicker" summary="在紧凑网格里点选一个图标。" code={CODE_PICKER_USAGE} minHeight={140}>
            <IconPicker icons={iconList} labels={iconLabels} selectedIndex={selectedIcon} onChange={setSelectedIcon} />
          </DocExample>
          <DocExample id="iconselector" title="IconSelector" summary="带标题的图标卡片，点开后可以搜索。" code={CODE_PICKER_USAGE} minHeight={180}>
            <IconSelector label="图标" icons={iconList} labels={iconLabels} selectedIndex={selectedIcon} onChange={setSelectedIcon} />
          </DocExample>
        </ExampleGrid>
      </Section>

      <FormKitExamples />

      <Section title="API" description="每个输入组件只列自己的字段。">
        <ApiBlock id="toggle" title="Toggle" rows={[
          { attr: "checked / defaultChecked", type: "boolean", defaultValue: "false", description: "受控状态或初始状态。" },
          { attr: "onChange", type: "(checked: boolean) => void", defaultValue: "—", description: "切换时回传新值。" },
          { attr: "ariaLabel / descriptionId", type: "string", defaultValue: "—", description: "开关名称与说明节点的 ID。" },
          { attr: "disabled / draggable", type: "boolean", defaultValue: "false", description: "禁用或支持拖动。" },
        ]} />
        <ApiBlock id="textfield" title="TextField" rows={TF_PROPS} />
        <ApiBlock id="textarea" title="TextArea" rows={TA_PROPS} />
        <ApiBlock id="selectoption" title="SelectOption" rows={SELECT_PROPS} />
        <ApiBlock id="combobox" title="Combobox" rows={COMBOBOX_PROPS} />
        <ApiBlock id="autocomplete" title="Autocomplete" rows={AUTOCOMPLETE_PROPS} />
        <ApiBlock id="otpcompact" title="紧凑验证码" rows={[
          { attr: "variant", type: "'egg' | 'compact'", defaultValue: "'egg'", description: "默认蛋壳动效，紧凑模式使用方格和移动焦点框。" },
          { attr: "verify", type: "(code: string) => boolean | Promise<boolean>", defaultValue: "—", description: "收齐数字后验证，成功时显示通过状态。不传时仅收集输入。" },
          { attr: "clearOnError", type: "boolean", defaultValue: "true", description: "验证失败后清空，设为 false 保留输入供修改。" },
          { attr: "errorLabel / successLabel", type: "string", defaultValue: "随语言", description: "验证结果提示。" },
          { attr: "motion", type: "'auto' | 'none'", defaultValue: "'auto'", description: "尊重系统减少动态效果偏好或关闭动画。" },
        ]} />
        <ApiBlock id="numberfield" title="NumberField" rows={NUMBERFIELD_PROPS} />
        <ApiBlock id="slider" title="Slider" rows={SLIDER_PROPS} />
        <ApiBlock id="form" title="Form" rows={FORM_PROPS} />
        <ApiBlock id="formfield" title="FormField" rows={FORMFIELD_PROPS} />
        <ApiBlock id="radiogroup" title="RadioGroup" rows={RADIOGROUP_PROPS} />
        <ApiBlock id="checkboxgroup" title="CheckboxGroup" rows={CHECKBOXGROUP_PROPS} />
        <ApiBlock id="datepicker" title="Datepicker" rows={DP_PROPS} />
        <ApiBlock id="radiobutton" title="RadioButton" rows={RADIO_PROPS} />
        <ApiBlock id="checkboxcontrol" title="CheckboxControl" rows={CHECKBOX_PROPS} />
        <ApiBlock id="checkboxwithlabel" title="CheckboxWithLabel" rows={CHECKBOX_LABEL_PROPS} />
        <ApiBlock id="mediaupload" title="MediaUpload" rows={MEDIAUPLOAD_PROPS} />
        <ApiBlock id="profileimgupload" title="ProfileImgUpload" rows={PROFILEIMG_PROPS} />
        <ApiBlock id="fileupload" title="FileUpload" rows={FILEUPLOAD_PROPS} />
        <ApiBlock id="colorpopover" title="ColorPopover" rows={[
          { attr: "label", type: "string", defaultValue: "—", description: "触发按钮和面板的名称。" },
          { attr: "value / defaultValue", type: "string", defaultValue: "#A556F5", description: "受控或初始颜色。" },
          { attr: "alpha", type: "boolean", defaultValue: "false", description: "开启后输出八位十六进制颜色。" },
          { attr: "presets", type: "{ label: string; color: string }[]", defaultValue: "8 个预设", description: "带名称的预设色。" },
          { attr: "onPreview", type: "(color: string) => void", defaultValue: "—", description: "实时预览。无效输入关闭后恢复已保存颜色。" },
          { attr: "onChange", type: "(color: string) => void", defaultValue: "—", description: "关闭时颜色有变化且有效才调用。" },
        ]} />
        <ApiBlock id="colorpicker" title="ColorPicker" rows={COLORPICKER_PROPS} />
        <ApiBlock id="iconpicker" title="IconPicker" rows={ICONPICKER_PROPS} />
        <ApiBlock id="iconselector" title="IconSelector" rows={ICONSELECTOR_PROPS} />
      </Section>
    </div>
  );
}

function ComboboxDemo() {
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [people, setPeople] = useState<ComboboxOption[]>([
    { value: "maya", label: "Maya Chen", group: "设计", description: "产品设计师", icon: <Avatar initials="MC" size="xs" /> },
    { value: "jonas", label: "Jonas Weber", group: "设计", description: "设计主管", icon: <Avatar initials="JW" size="xs" color="purple" /> },
    { value: "priya", label: "Priya Raman", group: "设计", description: "品牌设计师", icon: <Avatar initials="PR" size="xs" color="red" /> },
    { value: "sara", label: "Sara Green", group: "研发", description: "工程师", icon: <Avatar initials="SG" size="xs" /> },
    { value: "leo", label: "Leo Martins", group: "研发", description: "前端开发", icon: <Avatar initials="LM" size="xs" /> },
    { value: "nina", label: "Nina Petrova", group: "研发", description: "后端开发", icon: <Avatar initials="NP" size="xs" /> },
    { value: "tom", label: "Tom Becker", group: "研发", description: "iOS 开发", icon: <Avatar initials="TB" size="xs" /> },
    { value: "mina", label: "Mina Young", group: "产品", description: "产品经理", icon: <Avatar initials="MY" size="xs" color="purple" /> },
  ]);
  return <div className="flex w-full max-w-sm flex-col gap-4">
    <Combobox multiple label="评审人" color="black" options={people} value={reviewers} onChange={setReviewers}
      placeholder="搜索或创建评审人" highlightMatches
      footer={<div className="flex flex-wrap items-center justify-between gap-1 text-xs leading-[18px]">
        <span>已选 {reviewers.length} 人</span>
        <span className="flex items-center gap-1 [&_kbd]:rounded [&_kbd]:px-1 [&_kbd]:font-sans [&_kbd]:ring-1 [&_kbd]:ring-fg-grey-200">
          <kbd>↑</kbd><kbd>↓</kbd> 移动 <kbd>↵</kbd> 切换
        </span>
      </div>}
      onCreate={name => {
        const item = { value: "new-" + people.length, label: name, group: "新增", icon: <Avatar initials={name.slice(0, 1)} size="xs" /> };
        setPeople(prev => [...prev, item]);
        return item;
      }} />
    <Combobox label="负责人" color="black" options={people} highlightMatches placeholder="搜索负责人" />
  </div>;
}

function AutocompleteDemo() {
  const [keyword, setKeyword] = useState("");
  return (
    <div className="w-full max-w-sm">
      <Autocomplete searchIcon label="搜索客户" value={keyword} onChange={setKeyword} options={["比特林克", "比特数据", { value: "北理工", description: "高校" }]} />
    </div>
  );
}

function NumberFieldDemo() {
  return <div className="@container w-full max-w-sm space-y-4">
    <div>
      <NumberField label="单次运行上限" color="black" controls="end" min={1000} max={128000} step={1000}
        largeStep={10000} defaultValue={32000} suffix="tokens" format={{ useGrouping: true }} />
      <p className="mt-1 text-xs text-fg-grey-800">按 Page Up 增加 10,000。</p>
    </div>
    <div>
      <NumberField label="单次预算" color="black" controls="end" min={0} max={100} step={1} defaultValue={25}
        format={{ style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }} />
      <p className="mt-1 text-xs text-fg-grey-800">每次最多 100 美元。</p>
    </div>
    <div className="grid gap-3 @[320px]:grid-cols-2">
      <div className="min-w-0">
        <NumberField label="并行智能体" color="black" controls="end" min={1} max={8} defaultValue={3} />
        <p className="mt-1 text-xs text-fg-grey-800">最多 8 个</p>
      </div>
      <div className="min-w-0">
        <NumberField label="温度" color="black" controls="end" min={0} max={2} step={0.1} largeStep={0.5} defaultValue={0.7} />
        <p className="mt-1 text-xs text-fg-grey-800">范围 0 至 2</p>
      </div>
    </div>
  </div>;
}

function CompactOtpDemo() {
  const [tries, setTries] = useState(3);
  const [verified, setVerified] = useState(false);
  const [round, setRound] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(30);
  useEffect(() => {
    if (verified) return;
    const expires = deadline || Date.now() + 30000;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, verified]);
  function reset() {
    setRound(n => n + 1);
    setTries(3);
    setDeadline(Date.now() + 30000);
    setSeconds(30);
    setVerified(false);
  }
  return <div className="w-full max-w-[400px] space-y-4 rounded-[10px] bg-background pt-6 text-center text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
    <div className="px-2">
      <span aria-hidden="true" className="mx-auto mb-3 grid size-9 place-items-center rounded-[10px] text-fg-grey-700 shadow-xs ring-1 ring-fg-grey-200">
        <LetterBoldDuotone size={16} />
      </span>
      <strong className="text-[15px] leading-6 font-medium tracking-[0.04em]">查看邮箱</strong>
      <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-800">输入发至 maya@example.com 的验证码</p>
    </div>
    <div className="mx-auto max-w-[312px] px-2">
    <OtpInput key={round} variant="compact" clearOnError={false} disabled={tries === 0}
      hint="支持粘贴完整验证码" errorLabel={tries ? "验证码有误，还可尝试 " + tries + " 次" : "尝试次数已用完，请重新发送"}
      verify={code => {
        if (code === "482913") return true;
        setTries(n => Math.max(0, n - 1));
        return false;
      }} onSuccess={() => setVerified(true)} />
    </div>
    <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs leading-[18px]">
      {!verified && <span className="text-fg-grey-700">没收到验证码？</span>}
      <button type="button" className="underline tabular-nums disabled:no-underline" disabled={!verified && seconds > 0}
        onClick={reset}>{verified ? "重新演示" : seconds ? "重发倒计时 0:" + String(seconds).padStart(2,"0") : "重新发送"}</button>
    </div>
    <p className="border-t border-fg-grey-200 py-2.5 text-xs leading-4 text-fg-grey-800">演示码 482 913 · 仅本页模拟</p>
  </div>;
}

function SliderDemo() {
  const [threshold, setThreshold] = useState(0.75);
  const [range, setRange] = useState<[number, number]>([200, 600]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Slider label="相似度阈值" showValue value={threshold} onChange={setThreshold} format={{ style: "percent" }} min={0} max={1} step={0.05} />
      <Slider label="价格区间" showValue value={range} onChange={setRange} min={0} max={1000} step={50} />
    </div>
  );
}

function FormDemo() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="w-full max-w-sm">
      <Form onSubmit={(values) => setSaved(JSON.stringify(values))}>
        <Fieldset legend="联系人">
          <FormField name="email" label="邮箱" messages={{ valueMissing: "请填写邮箱", typeMismatch: "邮箱格式不对" }}>
            <TextField type="email" required placeholder="name@company.com" />
          </FormField>
          <FormField name="seats" label="席位数" validate={(value) => Number(value) > 0 ? null : "至少 1 个"}>
            <NumberField defaultValue={0} />
          </FormField>
        </Fieldset>
        <Button type="submit" size="md">保存</Button>
        {saved && <p className="text-xs text-fg-grey-700">已提交：{saved}</p>}
      </Form>
    </div>
  );
}
