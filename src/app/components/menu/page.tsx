"use client";

import { useEffect, useId, useState } from "react";
import {
  MenuItem,
  DropdownPanel,
  DropdownDivider,
  IconTrigger,
  KebabMenu,
  FilterMenu,
  DropdownMenu,
  ContextMenu,
  Popover,
  ProfileMenu,
  Button,
  Toggle,
  Menubar,
  NavigationMenu,
} from "@aideui/core";
import {
  CalendarLinear, CalendarMinimalisticLinear, SunLinear, DocumentTextLinear, WidgetLinear, Logout3Linear,
  HomeBoldDuotone, MenuDotsBold, RefreshLinear, LinkLinear, FileTextLinear, DownloadLinear, FolderLinear, PinLinear,
  SettingsBoldDuotone,
  UserBoldDuotone,
  BellBoldDuotone,
  LetterBoldDuotone,
  PenNewSquareBoldDuotone,
  CopyBoldDuotone,
  TrashBinTrashBoldDuotone,
  Logout3BoldDuotone,
} from "@aideui/core/icons";
import { PopconfirmExample, POPCONFIRM_PROPS } from "../_admin-kit-examples";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample, ExampleGrid } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";

const CODE_IMPORT = `import {
  MenuItem, DropdownPanel, DropdownDivider,
  IconTrigger, KebabMenu,
  DropdownMenu, ContextMenu, Popover, Menubar, NavigationMenu,
} from "@aideui/core";`;

const CODE_MENUITEM_USAGE = `<MenuItem lead={{ kind: "icon", icon: <HomeBoldDuotone size={20} /> }} label="首页" />
<MenuItem lead={{ kind: "icon", icon: <SettingsBoldDuotone size={20} /> }} label="设置" active />`;

const CODE_MENUITEM_STATES = `<MenuItem label="默认" state="idle" />
<MenuItem label="悬停" state="hover" />
<MenuItem label="使用中" state="active" />
<MenuItem label="禁用" state="disabled" />`;

const CODE_MENUITEM_INTENT = `<MenuItem label="默认" />
<MenuItem label="删除" intent="danger" lead={{ kind: "icon", icon: <TrashBinTrashBoldDuotone size={20} /> }} />`;

const CODE_DROPDOWN_USAGE = `<DropdownPanel>
  <MenuItem lead={{ kind: "icon", icon: <HomeBoldDuotone size={20} /> }} label="首页" />
  <MenuItem lead={{ kind: "icon", icon: <UserBoldDuotone size={20} /> }} label="个人资料" />
  <DropdownDivider />
  <MenuItem lead={{ kind: "icon", icon: <Logout3BoldDuotone size={20} /> }} label="退出登录" intent="danger" />
</DropdownPanel>`;

const CODE_ICONTRIGGER_USAGE = `<IconTrigger icon={<BellBoldDuotone size={20} />} badge={3} tooltip="通知" />`;

const CODE_KEBAB_USAGE = `<KebabMenu
  items={[
    { icon: <PenNewSquareBoldDuotone size={20} />, label: "编辑" },
    { icon: <CopyBoldDuotone size={20} />, label: "创建副本" },
    { icon: <TrashBinTrashBoldDuotone size={20} />, label: "删除", danger: true },
  ]}
/>`;


function FilterMenuDemo() {
  const [value, setValue] = useState(["qualified", "medium", "east"]);
  return <FilterMenu className="max-w-sm" value={value} onChange={setValue} groups={[
    { id: "stage", label: "商机阶段", options: [
      { value: "new", label: "新线索" }, { value: "qualified", label: "已确认需求" },
      { value: "proposal", label: "已发方案" }, { value: "negotiation", label: "商务谈判" },
    ] },
    { id: "amount", label: "合同金额", options: [
      { value: "small", label: "5 万元以下" }, { value: "medium", label: "5 至 20 万元", chipLabel: "金额 5 至 20 万" },
      { value: "large", label: "20 至 50 万元" }, { value: "enterprise", label: "50 万元以上" },
    ] },
    { id: "region", label: "地区", options: [
      { value: "east", label: "华东" }, { value: "south", label: "华南" },
      { value: "north", label: "华北" }, { value: "central", label: "华中" }, { value: "west", label: "西部" },
    ] },
  ]} />;
}

const CODE_FILTER = `"use client";
import { useState } from "react";
import { FilterMenu } from "@aideui/core";

export default function FilterMenuDemo() {
  const [value, setValue] = useState(["qualified", "medium", "east"]);
  return <FilterMenu className="max-w-sm" value={value} onChange={setValue} groups={[
    { id: "stage", label: "商机阶段", options: [
      { value: "new", label: "新线索" }, { value: "qualified", label: "已确认需求" },
      { value: "proposal", label: "已发方案" }, { value: "negotiation", label: "商务谈判" },
    ] },
    { id: "amount", label: "合同金额", options: [
      { value: "small", label: "5 万元以下" }, { value: "medium", label: "5 至 20 万元", chipLabel: "金额 5 至 20 万" },
      { value: "large", label: "20 至 50 万元" }, { value: "enterprise", label: "50 万元以上" },
    ] },
    { id: "region", label: "地区", options: [
      { value: "east", label: "华东" }, { value: "south", label: "华南" },
      { value: "north", label: "华北" }, { value: "central", label: "华中" }, { value: "west", label: "西部" },
    ] },
  ]} />;
}`;

const CODE_DROPDOWNMENU_USAGE = `"use client";
import { useState } from "react";
import { DropdownMenu } from "@aideui/core";
import { HomeBoldDuotone, MenuDotsBold, RefreshLinear, LinkLinear, CopyBoldDuotone, BellBoldDuotone, TrashBinTrashBoldDuotone } from "@aideui/core/icons";

export default function DropdownMenuDemo() {
  const initial = [
    { id: 3, name: "夜间巡检", duration: 362, notify: true, folder: "运维" },
    { id: 2, name: "文档同步", duration: 128, notify: false, folder: "资料" },
    { id: 1, name: "更新日志", duration: 708, notify: false, folder: "研发" },
  ];
  const [runs, setRuns] = useState(initial);
  const [sort, setSort] = useState("最新");
  const [notice, setNotice] = useState("选择一条记录查看操作");
  const ordered = [...runs].sort((a, b) => sort === "最新" ? b.id - a.id : b.duration - a.duration);
  const update = (id: number, patch: Partial<typeof initial[number]>) =>
    setRuns(prev => prev.map(item => item.id === id ? { ...item, ...patch } : item));
  return <div className="w-full max-w-md space-y-2 text-sm text-fg-black">
    <div className="flex items-center justify-between text-xs">
      <strong>运行记录 · {runs.length}</strong>
      <DropdownMenu accent="black" glide align="end" trigger={<button type="button" className="rounded-md p-2">排序 · {sort} ⌄</button>}
        items={["最新", "耗时最长"].map(label => ({ label, onSelect: () => setSort(label) }))} />
    </div>
    {ordered.map(run => <div key={run.id} id={"run-" + run.id} className="flex items-center gap-2 rounded-lg bg-fg-grey-50 p-3 target:outline-2 target:outline-foreground">
      <HomeBoldDuotone size={20} />
      <div className="min-w-0 flex-1">
        <p className="truncate">{run.name}</p>
        <p className="text-xs text-fg-grey-800">{run.folder} · {Math.floor(run.duration / 60)} 分 {run.duration % 60} 秒{run.notify && " · 已开启通知"}</p>
      </div>
      <DropdownMenu accent="black" glide align="end" trigger={<button type="button" aria-label={run.name + "的操作"} className="rounded-md p-2 hover:bg-fg-grey-200"><MenuDotsBold size={18} /></button>}
        items={[
          { label: "重新运行", icon: <RefreshLinear size={18} />, shortcut: "⌘R", onSelect: () => setNotice("已模拟重新运行 " + run.name) },
          { label: "创建副本", icon: <CopyBoldDuotone size={18} />, shortcut: "⌘D", onSelect: () => {
            const id = Math.max(...runs.map(r => r.id)) + 1;
            setRuns([...runs, { ...run, id, name: run.name + " 副本" }]);
            setNotice("已创建副本");
          } },
          { label: "复制链接", icon: <LinkLinear size={18} />, shortcut: "⌘L", onSelect: async () => {
            const url = new URL(window.location.href);
            url.hash = "run-" + run.id;
            try { await navigator.clipboard.writeText(url.href); setNotice("已复制链接"); }
            catch { setNotice(url.href); }
          } },
          { type: "divider" },
          { type: "submenu", label: "移动到", icon: <HomeBoldDuotone size={18} />, items: ["运维", "资料", "研发"].map(folder => ({
            label: folder, disabled: folder === run.folder, onSelect: () => { update(run.id, { folder }); setNotice("已移到" + folder); },
          })) },
          { type: "checkbox", label: "完成时通知", icon: <BellBoldDuotone size={18} />, checked: run.notify,
            onCheckedChange: notify => update(run.id, { notify }) },
          { type: "divider" },
          { label: "删除记录", danger: true, icon: <TrashBinTrashBoldDuotone size={18} />, onSelect: () => {
            setRuns(runs.filter(r => r.id !== run.id));
            setNotice("已删除 " + run.name);
          } },
        ]} />
    </div>)}
    <div className="flex justify-between gap-2 text-xs text-fg-grey-800">
      <p role="status" className="min-w-0 wrap-anywhere">{notice}</p>
      <button type="button" className="shrink-0 underline" onClick={() => { setRuns(initial); setSort("最新"); setNotice("已重置示例"); }}>重置</button>
    </div>
  </div>;
}`;

const CODE_CONTEXTMENU_USAGE = `"use client";
import { useEffect, useState } from "react";
import { ContextMenu } from "@aideui/core";
import { FileTextLinear, DownloadLinear, LinkLinear, FolderLinear, PinLinear, CopyBoldDuotone, TrashBinTrashBoldDuotone } from "@aideui/core/icons";

export default function ContextMenuDemo() {
  const [samples] = useState(() => [
    { name: "工单周报.md", folder: "智能体", text: "# 本周工单\\n已解决 42 项，待跟进 3 项。" },
    { name: "export.ts", folder: "智能体", text: "export const ticketCount = 45;" },
    { name: "费用明细.csv", folder: "评估", text: "项目,费用（元）\\n模型调用,320\\n存储,48" },
    { name: "模型延迟.csv", folder: "实验", text: "模型,延迟（毫秒）\\nAtlas,820\\nScout,630" },
  ]);
  type FileRow = (typeof samples)[number];
  const [files, setFiles] = useState(samples);
  const [preview, setPreview] = useState<FileRow | null>(null);
  const [pinned, setPinned] = useState<string[]>([]);
  const [message, setMessage] = useState("右键、长按或按 Shift+F10 查看操作");
  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("sample");
    if (!name || window.location.hash !== "#contextmenu") return;
    const original = samples.find(item => item.name === name.replace(/ 副本 [1-9][0-9]{0,5}(?=\\.[^.]+$)/, ""));
    if (!original) return;
    const frame = requestAnimationFrame(() => {
      const file = { ...original, name };
      if (original.name !== name) setFiles([...samples, file]);
      setPreview(file);
    });
    return () => cancelAnimationFrame(frame);
  }, [samples]);
  function removeFile(file: FileRow) {
    setFiles(prev => prev.filter(item => item !== file));
    setPinned(prev => prev.filter(name => name !== file.name));
    if (preview?.name === file.name) setPreview(null);
  }
  function download(file: FileRow) {
    const type = file.name.endsWith(".csv") ? "text/csv" : "text/plain";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([file.text], { type: type + ";charset=utf-8" }));
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setMessage("已请求下载 " + file.name);
  }
  async function copyLink(file: FileRow) {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("sample", file.name);
    url.hash = "contextmenu";
    try {
      await navigator.clipboard.writeText(url.href);
      setMessage("已复制链接 · " + file.name);
    } catch {
      setMessage("请手动复制链接 " + url.href);
    }
  }
  function duplicate(file: FileRow) {
    let i = 1;
    let name: string;
    do {
      name = file.name.replace(/( 副本 [0-9]+)?(\\.[^.]+)$/, " 副本 " + i++ + "$2");
    } while (files.some(item => item.name === name));
    setFiles([...files, { ...file, name }]);
    setMessage("已创建 " + name);
  }
  const ordered = [...files].sort((a,b) => Number(pinned.includes(b.name)) - Number(pinned.includes(a.name)));
  return <div className="w-full max-w-sm space-y-2 text-sm text-fg-black">
    <div className="flex justify-between text-xs">
      <strong>文件 · {files.length}</strong>
      <button type="button" className="underline" onClick={() => {
        setFiles(samples);
        setPinned([]);
        setPreview(null);
        setMessage("已重置示例");
      }}>重置</button>
    </div>
    {ordered.map(file => <ContextMenu accent="black" key={file.name} areaLabel={file.name}
      areaClassName="flex items-center gap-3 rounded-lg p-2 hover:bg-fg-grey-50 data-popup-open:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-foreground"
      items={[
        { label: "打开", icon: <FileTextLinear size={18} />, shortcut: "⌘O",
          onSelect: () => { setPreview(file); setMessage("预览 · " + file.name); } },
        { label: "下载", icon: <DownloadLinear size={18} />, onSelect: () => download(file) },
        { label: "复制链接", icon: <LinkLinear size={18} />, shortcut: "⌘L", onSelect: () => copyLink(file) },
        { label: "创建副本", icon: <CopyBoldDuotone size={18} />, shortcut: "⌘D", onSelect: () => duplicate(file) },
        { type: "divider" },
        { type: "submenu", label: "移动到", icon: <FolderLinear size={18} />, items: ["归档", "草稿"].map(folder => ({
          label: folder, onSelect: () => { removeFile(file); setMessage(file.name + " 已移到" + folder); },
        })) },
        { type: "checkbox", label: "置顶", icon: <PinLinear size={18} />, checked: pinned.includes(file.name),
          onCheckedChange: checked => setPinned(checked ? [...pinned, file.name] : pinned.filter(name => name !== file.name)) },
        { type: "divider" },
        { label: "删除", danger: true, icon: <TrashBinTrashBoldDuotone size={18} />,
          onSelect: () => { removeFile(file); setMessage("已移除 " + file.name); } },
      ]}>
      <span className="shrink-0 rounded-md bg-fg-grey-100 p-1.5"><FileTextLinear size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{file.name}</span>
        <span className="block text-xs text-fg-grey-700">{file.folder} · {new TextEncoder().encode(file.text).length} B</span>
      </span>
      {pinned.includes(file.name) && <span className="shrink-0 text-xs">已置顶</span>}
    </ContextMenu>)}
    {preview && <div className="rounded-lg bg-fg-grey-50 p-3">
      <div className="flex justify-between gap-2 text-xs">
        <strong className="truncate">{preview.name}</strong>
        <button type="button" className="shrink-0 underline" onClick={() => { setPreview(null); setMessage("已关闭预览"); }}>关闭预览</button>
      </div>
      <pre className="mt-2 text-xs whitespace-pre-wrap wrap-anywhere">{preview.text}</pre>
    </div>}
    <p role="status" className="text-xs text-fg-grey-800 wrap-anywhere">{message}</p>
  </div>;
}`;

const CODE_DIGEST = `"use client";
import { useEffect, useId, useState } from "react";
import { Popover, Button } from "@aideui/core";
import { SunLinear, CalendarLinear, CalendarMinimalisticLinear } from "@aideui/core/icons";

export default function DigestDemo() {
  const group = useId();
  const [saved, setSaved] = useState(2);
  const [draft, setDraft] = useState(saved);
  const options = [
    { label: "每天", detail: "每天上午 9 点", Icon: SunLinear },
    { label: "工作日", detail: "周一至周五上午 9 点", Icon: CalendarMinimalisticLinear },
    { label: "每周一", detail: "汇总上一周的变更", Icon: CalendarLinear },
  ];
  return <div className="w-full max-w-96 rounded-xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-32 flex-1">
        <strong>代码变更摘要</strong>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-800">汇总已合并的拉取请求，发到团队频道。</p>
      </div>
      <Popover align="end" width="270px" title="发送时间" description="智能体按计划生成摘要，完成后自动发送。"
        onOpenChange={open => { if (open) setDraft(saved); }}
        trigger={<Button size="sm" variant="tertiary" color="black" iconLeft={<CalendarLinear />}>{options[saved].label}</Button>}>
        {close => <>
          <fieldset>
            <legend className="sr-only">发送频率</legend>
            {options.map(({ label, detail, Icon }, i) => <label key={label}
              className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm text-fg-black hover:bg-fg-grey-50 has-checked:bg-fg-grey-100">
              <Icon />
              <span className="flex-1">{label}<span className="block text-xs text-fg-grey-800">{detail}</span></span>
              <input type="radio" name={group} checked={draft === i} onChange={() => setDraft(i)} className="accent-fg-black" />
            </label>)}
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button size="sm" color="black" variant="secondary" onClick={close}>取消</Button>
            <Button size="sm" className="bg-foreground! text-background!" onClick={() => { setSaved(draft); close(); }}>保存</Button>
          </div>
        </>}
      </Popover>
    </div>
    <p className="mt-3 border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-800" role="status">{options[saved].label}发送 · 每次约消耗 40 积分</p>
  </div>;
}`;

function DigestDemo() {
  const group = useId();
  const [saved, setSaved] = useState(2);
  const [draft, setDraft] = useState(saved);
  const options = [
    { label: "每天", detail: "每天上午 9 点", Icon: SunLinear },
    { label: "工作日", detail: "周一至周五上午 9 点", Icon: CalendarMinimalisticLinear },
    { label: "每周一", detail: "汇总上一周的变更", Icon: CalendarLinear },
  ];
  return <div className="w-full max-w-96 rounded-xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-32 flex-1">
        <strong>代码变更摘要</strong>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-800">汇总已合并的拉取请求，发到团队频道。</p>
      </div>
      <Popover align="end" width="270px" title="发送时间" description="智能体按计划生成摘要，完成后自动发送。"
        onOpenChange={open => { if (open) setDraft(saved); }}
        trigger={<Button size="sm" variant="tertiary" color="black" iconLeft={<CalendarLinear />}>{options[saved].label}</Button>}>
        {close => <>
          <fieldset>
            <legend className="sr-only">发送频率</legend>
            {options.map(({ label, detail, Icon }, i) => <label key={label}
              className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm text-fg-black hover:bg-fg-grey-50 has-checked:bg-fg-grey-100">
              <Icon />
              <span className="flex-1">{label}<span className="block text-xs text-fg-grey-800">{detail}</span></span>
              <input type="radio" name={group} checked={draft === i} onChange={() => setDraft(i)} className="accent-fg-black" />
            </label>)}
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button size="sm" color="black" variant="secondary" onClick={close}>取消</Button>
            <Button size="sm" className="bg-foreground! text-background!" onClick={() => { setSaved(draft); close(); }}>保存</Button>
          </div>
        </>}
      </Popover>
    </div>
    <p className="mt-3 border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-800" role="status">{options[saved].label}发送 · 每次约消耗 40 积分</p>
  </div>;
}

const CODE_PROFILE = `"use client";
import { useState } from "react";
import { ProfileMenu } from "@aideui/core";
import { SettingsBoldDuotone, DocumentTextLinear, WidgetLinear, Logout3Linear } from "@aideui/core/icons";

export default function ProfileDemo() {
  const [completed, setCompleted] = useState(3);
  const [message, setMessage] = useState("");
  const labels = ["添加头像", "填写个人简介"];
  return <div className="flex w-full flex-col items-center gap-2">
    <ProfileMenu name="林娜" email="lena.hartmann@example.com"
      items={[
        { label: "设置", icon: <SettingsBoldDuotone />, onSelect: () => setMessage("已选择账户设置") },
        { label: "文档", icon: <DocumentTextLinear />, onSelect: () => setMessage("已选择帮助文档") },
        { label: "应用", icon: <WidgetLinear />, badge: "新", onSelect: () => setMessage("已选择应用管理") },
        { label: "退出登录", icon: <Logout3Linear />, onSelect: () => setMessage("演示模式，当前账户仍保持登录") },
      ]}
      setup={{ completed, total: 5, next: completed < 5 ? {
        label: labels[completed - 3],
        onSelect: () => { setCompleted(completed + 1); setMessage(completed === 4 ? "资料已完善" : "已添加头像"); },
      } : undefined }} />
    <div role="status" className="min-h-5 text-xs text-fg-grey-800">{message}</div>
    {completed === 5 && <button type="button" className="text-sm text-fg-black underline"
      onClick={() => { setCompleted(3); setMessage(""); }}>重新演示</button>}
  </div>;
}`;

function ProfileDemo() {
  const [completed, setCompleted] = useState(3);
  const [message, setMessage] = useState("");
  const labels = ["添加头像", "填写个人简介"];
  return <div className="flex w-full flex-col items-center gap-2">
    <ProfileMenu name="林娜" email="lena.hartmann@example.com"
      items={[
        { label: "设置", icon: <SettingsBoldDuotone />, onSelect: () => setMessage("已选择账户设置") },
        { label: "文档", icon: <DocumentTextLinear />, onSelect: () => setMessage("已选择帮助文档") },
        { label: "应用", icon: <WidgetLinear />, badge: "新", onSelect: () => setMessage("已选择应用管理") },
        { label: "退出登录", icon: <Logout3Linear />, onSelect: () => setMessage("演示模式，当前账户仍保持登录") },
      ]}
      setup={{ completed, total: 5, next: completed < 5 ? {
        label: labels[completed - 3],
        onSelect: () => { setCompleted(completed + 1); setMessage(completed === 4 ? "资料已完善" : "已添加头像"); },
      } : undefined }} />
    <div role="status" className="min-h-5 text-xs text-fg-grey-800">{message}</div>
    {completed === 5 && <button type="button" className="text-sm text-fg-black underline"
      onClick={() => { setCompleted(3); setMessage(""); }}>重新演示</button>}
  </div>;
}

const CODE_POPOVER_USAGE = `<Popover
  title="通知设置"
  description="选择要接收的提醒"
  trigger={<Button variant="secondary">设置</Button>}
>
  {(close) => (
    <>
      <label className="flex w-56 items-center justify-between text-sm text-fg-black">邮件提醒<Toggle checked={email} onChange={setEmail} ariaLabel="邮件提醒" /></label>
      <Button size="sm" onClick={close}>完成</Button>
    </>
  )}
</Popover>`;

const CODE_MENUBAR_USAGE = `<Menubar ariaLabel="编辑器" menus={[
  { label: "文件", items: [{ label: "新建", shortcut: "⌘N" }, { label: "打开…", shortcut: "⌘O" }, { type: "divider" }, { label: "导出" }] },
  { label: "编辑", items: [{ label: "撤销", shortcut: "⌘Z" }, { label: "重做", shortcut: "⇧⌘Z" }] },
  { label: "视图", items: [{ type: "checkbox", label: "显示网格", checked: grid, onCheckedChange: setGrid }] },
]} />`;

const CODE_NAVIGATIONMENU_USAGE = `<NavigationMenu ariaLabel="站点" items={[
  { label: "首页", href: "/", active: true },
  { label: "产品", columns: 2, links: [
    { label: "智能体工场", href: "/factory", description: "搭建和运营 AI 员工" },
    { label: "数据集平台", href: "/dataset", description: "采集、标注与发布" },
  ] },
  { label: "文档", href: "/docs" },
]} />`;

const MENUBAR_PROPS: ApiTableRow[] = [
  { attr: "menus", type: "{ label, items: DropdownMenuEntry[], disabled? }[]", defaultValue: "—", description: "每个菜单的标题和菜单项，菜单项写法同 DropdownMenu。" },
  { attr: "ariaLabel", type: "string", defaultValue: "—", description: "菜单栏的读屏名称。" },
];

const NAVIGATIONMENU_PROPS: ApiTableRow[] = [
  { attr: "items", type: "({ label, href, active? } | { label, links?, content?, columns? })[]", defaultValue: "—", description: "普通链接，或带下拉面板的项：links 是链接列表，content 放任意内容。" },
  { attr: "ariaLabel", type: "string", defaultValue: "—", description: "导航的读屏名称。" },
];

const DROPDOWNMENU_PROPS: ApiTableRow[] = [
  { attr: "glide", type: "boolean", defaultValue: "false", description: "让高亮背景跟随当前菜单项移动，遵循减少动态效果设置。" },
  { attr: "trigger", type: "ReactElement", defaultValue: "—", description: "打开菜单的元素，需要把 ref 和属性传到 DOM 上（Button、IconTrigger、原生 button 都可以）。" },
  { attr: "items", type: "DropdownMenuEntry[]", defaultValue: "—", description: "普通项 { label, icon?, description?, shortcut?, danger?, disabled?, href?, onSelect? }；另有 checkbox、submenu、group、divider 四种 type。" },
  { attr: "side / align", type: "'top' | 'bottom' | 'left' | 'right' / 'start' | 'center' | 'end'", defaultValue: "'bottom' / 'start'", description: "弹出方向和对齐；空间不够时自动翻转。" },
  { attr: "openOnHover", type: "boolean", defaultValue: "false", description: "悬停也能打开。" },
  { attr: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", defaultValue: "—", description: "受控或非受控的展开状态。" },
  { attr: "accent", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "勾选项的颜色。" },
];

const CONTEXTMENU_PROPS: ApiTableRow[] = [
  { attr: "areaLabel", type: "string", defaultValue: "—", description: "可聚焦区域的无障碍名称。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "右键或长按的区域。" },
  { attr: "items", type: "DropdownMenuEntry[]", defaultValue: "—", description: "同 DropdownMenu。" },
  { attr: "areaClassName", type: "string", defaultValue: "—", description: "区域容器的 class。" },
];

const POPOVER_PROPS: ApiTableRow[] = [
  { attr: "trigger", type: "ReactElement", defaultValue: "—", description: "打开浮层的元素，要求同 DropdownMenu。" },
  { attr: "children", type: "ReactNode | (close) => ReactNode", defaultValue: "—", description: "浮层内容；传函数可以拿到 close。" },
  { attr: "title / description", type: "ReactNode", defaultValue: "—", description: "标题和说明，同时作为读屏名称。" },
  { attr: "side / align", type: "同 DropdownMenu", defaultValue: "'bottom' / 'center'", description: "弹出方向和对齐。" },
  { attr: "width", type: "string", defaultValue: "按内容，最宽 320px", description: "浮层宽度。" },
  { attr: "openOnHover", type: "boolean", defaultValue: "false", description: "悬停也能打开。" },
  { attr: "open / defaultOpen / onOpenChange", type: "—", defaultValue: "—", description: "受控或非受控的展开状态。" },
];

const MENUITEM_PROPS: ApiTableRow[] = [
  { attr: "accent", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "active 态主色。" },
  { attr: "surface", type: "'default' | 'onColoredBg'", defaultValue: "'default'", description: "onColoredBg 用于带主题背景的侧栏 内。" },
  { attr: "intent", type: "'default' | 'danger'", defaultValue: "'default'", description: "danger 为红色文案（删除场景）。" },
  { attr: "kind", type: "'single' | 'submenu' | 'dropdown'", defaultValue: "'single'", description: "single 单项；submenu 二级项（缩进）；dropdown 带右侧箭头。" },
  { attr: "state", type: "'idle' | 'hover' | 'active' | 'disabled'", defaultValue: "'idle'", description: "视觉状态。" },
  { attr: "active", type: "boolean", defaultValue: "—", description: "等价 state=active 的快捷 prop。" },
  { attr: "lead", type: "{ kind: 'icon', icon } | { kind: 'image', src }", defaultValue: "—", description: "左侧图标或头像。" },
  { attr: "label", type: "string", defaultValue: "—", description: "文案。传空或不传则是图标纯模式。" },
  { attr: "badge", type: "number", defaultValue: "—", description: "右侧红色数字徽标。" },
  { attr: "onClick", type: "() => void", defaultValue: "—", description: "点击回调。" },
];

const DROPDOWN_PROPS: ApiTableRow[] = [
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "面板内容（通常是若干 MenuItem + DropdownDivider）。" },
  { attr: "width", type: "string", defaultValue: "'w-60'", description: "Tailwind 宽度 class。" },
  { attr: "padding", type: "string", defaultValue: "'p-2'", description: "Tailwind padding class。" },
];

const ICONTRIGGER_PROPS: ApiTableRow[] = [
  { attr: "icon", type: "ReactNode", defaultValue: "—", description: "内部图标节点。" },
  { attr: "accent", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "open 态主色背景。" },
  { attr: "state", type: "'idle' | 'hover' | 'open'", defaultValue: "'idle'", description: "受控视觉状态。" },
  { attr: "surface", type: "'default' | 'onColoredBg'", defaultValue: "'default'", description: "在色底上采用半透明白。" },
  { attr: "badge", type: "number", defaultValue: "—", description: "右上红色徽标。" },
  { attr: "tooltip", type: "string", defaultValue: "—", description: "hover/open 时自动显示的 tooltip 文案。" },
  { attr: "tooltipPosition", type: "'top' | 'bottom' | 'left' | 'right'", defaultValue: "'right'", description: "tooltip 位置。" },
  { attr: "panel", type: "ReactNode | (close) => ReactNode", defaultValue: "—", description: "传了 panel 后内建 open 态，点击切换显隐。" },
];

const KEBAB_PROPS: ApiTableRow[] = [
  { attr: "items", type: "KebabMenuItem[]", defaultValue: "—", description: "菜单项 { icon?, label, onSelect?, danger? }。" },
  { attr: "accent", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "触发器 open 态主色。" },
  { attr: "surface", type: "'default' | 'onColoredBg'", defaultValue: "'default'", description: "触发器 surface。" },
  { attr: "align", type: "'left' | 'right'", defaultValue: "'right'", description: "弹出面板对齐边。" },
];

export default function MenuCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="菜单"
        hint="按入口选组件：一行选项、整块下拉、图标按钮或三点菜单。"
      />

      <Section title="用法" description="从菜单项开始。图标、选中态和点击按需要加上。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <SubSection title="最小示例" stack>
          <DocExample id="menuitem" title="MenuItem" summary="普通项、四种状态和红色危险项都是菜单项。" code={`${CODE_MENUITEM_USAGE}\n${CODE_MENUITEM_STATES}\n${CODE_MENUITEM_INTENT}`} minHeight={220}>
            <div className="flex flex-wrap items-start justify-center gap-6">
              <div className="w-64 flex flex-col gap-1">
                <MenuItem lead={{ kind: "icon", icon: <HomeBoldDuotone size={20} /> }} label="首页" />
                <MenuItem lead={{ kind: "icon", icon: <SettingsBoldDuotone size={20} /> }} label="设置" active />
              </div>
              <div className="w-64 flex flex-col gap-1">
                <MenuItem label="默认" state="idle" />
                <MenuItem label="悬停" state="hover" />
                <MenuItem label="使用中" state="active" />
                <MenuItem label="禁用" state="disabled" />
              </div>
              <div className="w-64 flex flex-col gap-1">
                <MenuItem label="默认" lead={{ kind: "icon", icon: <UserBoldDuotone size={20} /> }} />
                <MenuItem label="删除" intent="danger" lead={{ kind: "icon", icon: <TrashBinTrashBoldDuotone size={20} /> }} />
              </div>
            </div>
          </DocExample>
        </SubSection>
      </Section>

      <Section title="例子" description="下拉面板、图标按钮和三点菜单是三种打开方式。">
        <ExampleGrid minItemWidth={420}>
          <DocExample id="dropdownpanel" title="DropdownPanel" summary="把多行选项和分隔线收成一块下拉面板。" code={CODE_DROPDOWN_USAGE} minHeight={300}>
            <DropdownPanel>
              <MenuItem lead={{ kind: "icon", icon: <HomeBoldDuotone size={20} /> }} label="首页" />
              <MenuItem lead={{ kind: "icon", icon: <UserBoldDuotone size={20} /> }} label="个人资料" />
              <MenuItem lead={{ kind: "icon", icon: <SettingsBoldDuotone size={20} /> }} label="设置" />
              <DropdownDivider />
              <MenuItem lead={{ kind: "icon", icon: <Logout3BoldDuotone size={20} /> }} label="退出登录" intent="danger" />
            </DropdownPanel>
          </DocExample>
          <DocExample id="icontrigger" title="IconTrigger" summary="图标按钮。badge 是数量，悬停显示 tooltip。" code={CODE_ICONTRIGGER_USAGE}>
            <IconTrigger icon={<BellBoldDuotone size={20} />} badge={3} tooltip="通知" />
            <IconTrigger icon={<LetterBoldDuotone size={20} />} tooltip="消息" />
          </DocExample>
          <DocExample id="kebabmenu" title="KebabMenu" summary="三点按钮展开操作列表，危险项单独标红。" code={CODE_KEBAB_USAGE} minHeight={180}>
            <KebabMenu
              items={[
                { icon: <PenNewSquareBoldDuotone size={20} />, label: "编辑" },
                { icon: <CopyBoldDuotone size={20} />, label: "创建副本" },
                { icon: <TrashBinTrashBoldDuotone size={20} />, label: "删除", danger: true },
              ]}
            />
          </DocExample>
          <DocExample id="filtermenu" title="分组筛选（FilterMenu）" summary="展开分组勾选多个条件。上下键移动，左右键收起或展开，回车切换选项。可单独移除标签或全部清除。" code={CODE_FILTER} minHeight={390}>
            <FilterMenuDemo />
          </DocExample>
          <DocExample id="dropdownmenu" title="DropdownMenu" summary="按方向键或输入首字定位操作。右侧快捷键仅作提示。运行和通知在本页模拟，副本链接仅在当前页面状态下有效。" code={CODE_DROPDOWNMENU_USAGE} minHeight={180}>
            <DropdownMenuDemo />
          </DocExample>
          <DocExample id="contextmenu" title="ContextMenu" summary="在文件上右键、长按或按 Shift+F10。可预览、下载或复制示例链接。菜单快捷键仅作提示，文件变更仅在当前页面生效。" code={CODE_CONTEXTMENU_USAGE} minHeight={180}>
            <ContextMenuDemo />
          </DocExample>
          <DocExample id="menubar" title="Menubar" summary="桌面应用式菜单栏，打开一个后左右键或悬停切换。" code={CODE_MENUBAR_USAGE} minHeight={180}>
            <MenubarDemo />
          </DocExample>
          <DocExample id="navigationmenu" title="NavigationMenu" summary="官网顶部导航，悬停或键盘展开链接面板。" code={CODE_NAVIGATIONMENU_USAGE} minHeight={180}>
            <NavigationMenu ariaLabel="站点" items={[
              { label: "首页", href: "#navigationmenu", active: true },
              { label: "产品", columns: 2, links: [
                { label: "智能体工场", href: "#navigationmenu", description: "搭建和运营 AI 员工" },
                { label: "数据集平台", href: "#navigationmenu", description: "采集、标注与发布" },
              ] },
              { label: "文档", href: "#navigationmenu" },
            ]} />
          </DocExample>
          <DocExample id="digest" apiId="popover" title="摘要排期（Popover）" summary="选择发送频率并保存。取消、按 Esc 或点击浮层外均放弃本次更改。" code={CODE_DIGEST} minHeight={340}>
            <DigestDemo />
          </DocExample>
          <DocExample id="profilemenu" title="个人菜单（ProfileMenu）" summary="账户操作仅在当前示例演示。按下一步更新资料进度，完成后可重新演示。" code={CODE_PROFILE} minHeight={410}>
            <ProfileDemo />
          </DocExample>
          <DocExample id="popover" title="Popover" summary="点开的小浮层，放一组设置或说明。" code={CODE_POPOVER_USAGE} minHeight={180}>
            <PopoverDemo />
          </DocExample>
          <PopconfirmExample />
        </ExampleGrid>
      </Section>

      <Section title="API" description="菜单项写下共用状态。面板、图标按钮和三点菜单只列自己的字段。">
        <ApiBlock id="menuitem" title="MenuItem" rows={MENUITEM_PROPS} />
        <ApiBlock id="dropdownpanel" title="DropdownPanel" rows={DROPDOWN_PROPS} />
        <ApiBlock id="icontrigger" title="IconTrigger" rows={ICONTRIGGER_PROPS} />
        <ApiBlock id="kebabmenu" title="KebabMenu" rows={KEBAB_PROPS} />
        <ApiBlock id="filtermenu" title="FilterMenu" rows={[
          { attr: "groups", type: "FilterMenuGroup[]", defaultValue: "—", description: "每组提供 id、label、options。选项 value 全局唯一，label 为名称，可选 chipLabel 和 disabled。" },
          { attr: "value / onChange", type: "string[] / (next: string[]) => void", defaultValue: "—", description: "当前勾选值和更新回调。清除时保留禁选项。" },
          { attr: "defaultExpanded", type: "string[]", defaultValue: "首组", description: "初始展开的组标识。" },
          { attr: "disabled", type: "boolean", defaultValue: "false", description: "禁用所有操作。" },
          { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "内置文案语言。" },
        ]} />
        <ApiBlock id="dropdownmenu" title="DropdownMenu" rows={DROPDOWNMENU_PROPS} />
        <ApiBlock id="contextmenu" title="ContextMenu" rows={CONTEXTMENU_PROPS} />
        <ApiBlock id="profilemenu" title="ProfileMenu" rows={[
          { attr: "name", type: "string", defaultValue: "—", description: "用户名称。" },
          { attr: "email", type: "string", defaultValue: "—", description: "账户邮箱。" },
          { attr: "trigger", type: "ReactElement", defaultValue: "—", description: "传入头像按钮即可作为下拉浮层使用。上下键、Home 和 End 在操作间移动。" },
          { attr: "motion", type: "'auto' | 'none'", defaultValue: "'auto'", description: "进度条首次进入视口时填充，跟随系统减少动态效果设置。" },
          { attr: "avatar", type: "ReactNode", defaultValue: "—", description: "自定义头像。" },
          { attr: "items", type: "ProfileMenuProps['items']", defaultValue: "—", description: "每项提供唯一标签和 onSelect，可加图标和角标。" },
          { attr: "setup", type: "ProfileMenuProps['setup']", defaultValue: "—", description: "完成数、总数和下一步操作。全部完成后隐藏下一步。" },
        ]} />
        <ApiBlock id="popover" title="Popover" rows={POPOVER_PROPS} />
        <ApiBlock id="popconfirm" title="Popconfirm" rows={POPCONFIRM_PROPS} />
        <ApiBlock id="menubar" title="Menubar" rows={MENUBAR_PROPS} />
        <ApiBlock id="navigationmenu" title="NavigationMenu" rows={NAVIGATIONMENU_PROPS} />
      </Section>
    </div>
  );
}

function ContextMenuDemo() {
  const [samples] = useState(() => [
    { name: "工单周报.md", folder: "智能体", text: "# 本周工单\n已解决 42 项，待跟进 3 项。" },
    { name: "export.ts", folder: "智能体", text: "export const ticketCount = 45;" },
    { name: "费用明细.csv", folder: "评估", text: "项目,费用（元）\n模型调用,320\n存储,48" },
    { name: "模型延迟.csv", folder: "实验", text: "模型,延迟（毫秒）\nAtlas,820\nScout,630" },
  ]);
  type FileRow = (typeof samples)[number];
  const [files, setFiles] = useState(samples);
  const [preview, setPreview] = useState<FileRow | null>(null);
  const [pinned, setPinned] = useState<string[]>([]);
  const [message, setMessage] = useState("右键、长按或按 Shift+F10 查看操作");
  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("sample");
    if (!name || window.location.hash !== "#contextmenu") return;
    const original = samples.find(item => item.name === name.replace(/ 副本 [1-9][0-9]{0,5}(?=\.[^.]+$)/, ""));
    if (!original) return;
    const frame = requestAnimationFrame(() => {
      const file = { ...original, name };
      if (original.name !== name) setFiles([...samples, file]);
      setPreview(file);
    });
    return () => cancelAnimationFrame(frame);
  }, [samples]);
  function removeFile(file: FileRow) {
    setFiles(prev => prev.filter(item => item !== file));
    setPinned(prev => prev.filter(name => name !== file.name));
    if (preview?.name === file.name) setPreview(null);
  }
  function download(file: FileRow) {
    const type = file.name.endsWith(".csv") ? "text/csv" : "text/plain";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([file.text], { type: type + ";charset=utf-8" }));
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setMessage("已请求下载 " + file.name);
  }
  async function copyLink(file: FileRow) {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("sample", file.name);
    url.hash = "contextmenu";
    try {
      await navigator.clipboard.writeText(url.href);
      setMessage("已复制链接 · " + file.name);
    } catch {
      setMessage("请手动复制链接 " + url.href);
    }
  }
  function duplicate(file: FileRow) {
    let i = 1;
    let name: string;
    do {
      name = file.name.replace(/( 副本 [0-9]+)?(\.[^.]+)$/, " 副本 " + i++ + "$2");
    } while (files.some(item => item.name === name));
    setFiles([...files, { ...file, name }]);
    setMessage("已创建 " + name);
  }
  const ordered = [...files].sort((a,b) => Number(pinned.includes(b.name)) - Number(pinned.includes(a.name)));
  return <div className="w-full max-w-sm space-y-2 text-sm text-fg-black">
    <div className="flex justify-between text-xs">
      <strong>文件 · {files.length}</strong>
      <button type="button" className="underline" onClick={() => {
        setFiles(samples);
        setPinned([]);
        setPreview(null);
        setMessage("已重置示例");
      }}>重置</button>
    </div>
    {ordered.map(file => <ContextMenu accent="black" key={file.name} areaLabel={file.name}
      areaClassName="flex items-center gap-3 rounded-lg p-2 hover:bg-fg-grey-50 data-popup-open:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-foreground"
      items={[
        { label: "打开", icon: <FileTextLinear size={18} />, shortcut: "⌘O",
          onSelect: () => { setPreview(file); setMessage("预览 · " + file.name); } },
        { label: "下载", icon: <DownloadLinear size={18} />, onSelect: () => download(file) },
        { label: "复制链接", icon: <LinkLinear size={18} />, shortcut: "⌘L", onSelect: () => copyLink(file) },
        { label: "创建副本", icon: <CopyBoldDuotone size={18} />, shortcut: "⌘D", onSelect: () => duplicate(file) },
        { type: "divider" },
        { type: "submenu", label: "移动到", icon: <FolderLinear size={18} />, items: ["归档", "草稿"].map(folder => ({
          label: folder, onSelect: () => { removeFile(file); setMessage(file.name + " 已移到" + folder); },
        })) },
        { type: "checkbox", label: "置顶", icon: <PinLinear size={18} />, checked: pinned.includes(file.name),
          onCheckedChange: checked => setPinned(checked ? [...pinned, file.name] : pinned.filter(name => name !== file.name)) },
        { type: "divider" },
        { label: "删除", danger: true, icon: <TrashBinTrashBoldDuotone size={18} />,
          onSelect: () => { removeFile(file); setMessage("已移除 " + file.name); } },
      ]}>
      <span className="shrink-0 rounded-md bg-fg-grey-100 p-1.5"><FileTextLinear size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{file.name}</span>
        <span className="block text-xs text-fg-grey-700">{file.folder} · {new TextEncoder().encode(file.text).length} B</span>
      </span>
      {pinned.includes(file.name) && <span className="shrink-0 text-xs">已置顶</span>}
    </ContextMenu>)}
    {preview && <div className="rounded-lg bg-fg-grey-50 p-3">
      <div className="flex justify-between gap-2 text-xs">
        <strong className="truncate">{preview.name}</strong>
        <button type="button" className="shrink-0 underline" onClick={() => { setPreview(null); setMessage("已关闭预览"); }}>关闭预览</button>
      </div>
      <pre className="mt-2 text-xs whitespace-pre-wrap wrap-anywhere">{preview.text}</pre>
    </div>}
    <p role="status" className="text-xs text-fg-grey-800 wrap-anywhere">{message}</p>
  </div>;
}

function DropdownMenuDemo() {
  const initial = [
    { id: 3, name: "夜间巡检", duration: 362, notify: true, folder: "运维" },
    { id: 2, name: "文档同步", duration: 128, notify: false, folder: "资料" },
    { id: 1, name: "更新日志", duration: 708, notify: false, folder: "研发" },
  ];
  const [runs, setRuns] = useState(initial);
  const [sort, setSort] = useState("最新");
  const [notice, setNotice] = useState("选择一条记录查看操作");
  const ordered = [...runs].sort((a, b) => sort === "最新" ? b.id - a.id : b.duration - a.duration);
  const update = (id: number, patch: Partial<typeof initial[number]>) =>
    setRuns(prev => prev.map(item => item.id === id ? { ...item, ...patch } : item));
  return <div className="w-full max-w-md space-y-2 text-sm text-fg-black">
    <div className="flex items-center justify-between text-xs">
      <strong>运行记录 · {runs.length}</strong>
      <DropdownMenu accent="black" glide align="end" trigger={<button type="button" className="rounded-md p-2">排序 · {sort} ⌄</button>}
        items={["最新", "耗时最长"].map(label => ({ label, onSelect: () => setSort(label) }))} />
    </div>
    {ordered.map(run => <div key={run.id} id={"run-" + run.id} className="flex items-center gap-2 rounded-lg bg-fg-grey-50 p-3 target:outline-2 target:outline-foreground">
      <HomeBoldDuotone size={20} />
      <div className="min-w-0 flex-1">
        <p className="truncate">{run.name}</p>
        <p className="text-xs text-fg-grey-800">{run.folder} · {Math.floor(run.duration / 60)} 分 {run.duration % 60} 秒{run.notify && " · 已开启通知"}</p>
      </div>
      <DropdownMenu accent="black" glide align="end" trigger={<button type="button" aria-label={run.name + "的操作"} className="rounded-md p-2 hover:bg-fg-grey-200"><MenuDotsBold size={18} /></button>}
        items={[
          { label: "重新运行", icon: <RefreshLinear size={18} />, shortcut: "⌘R", onSelect: () => setNotice("已模拟重新运行 " + run.name) },
          { label: "创建副本", icon: <CopyBoldDuotone size={18} />, shortcut: "⌘D", onSelect: () => {
            const id = Math.max(...runs.map(r => r.id)) + 1;
            setRuns([...runs, { ...run, id, name: run.name + " 副本" }]);
            setNotice("已创建副本");
          } },
          { label: "复制链接", icon: <LinkLinear size={18} />, shortcut: "⌘L", onSelect: async () => {
            const url = new URL(window.location.href);
            url.hash = "run-" + run.id;
            try { await navigator.clipboard.writeText(url.href); setNotice("已复制链接"); }
            catch { setNotice(url.href); }
          } },
          { type: "divider" },
          { type: "submenu", label: "移动到", icon: <HomeBoldDuotone size={18} />, items: ["运维", "资料", "研发"].map(folder => ({
            label: folder, disabled: folder === run.folder, onSelect: () => { update(run.id, { folder }); setNotice("已移到" + folder); },
          })) },
          { type: "checkbox", label: "完成时通知", icon: <BellBoldDuotone size={18} />, checked: run.notify,
            onCheckedChange: notify => update(run.id, { notify }) },
          { type: "divider" },
          { label: "删除记录", danger: true, icon: <TrashBinTrashBoldDuotone size={18} />, onSelect: () => {
            setRuns(runs.filter(r => r.id !== run.id));
            setNotice("已删除 " + run.name);
          } },
        ]} />
    </div>)}
    <div className="flex justify-between gap-2 text-xs text-fg-grey-800">
      <p role="status" className="min-w-0 wrap-anywhere">{notice}</p>
      <button type="button" className="shrink-0 underline" onClick={() => { setRuns(initial); setSort("最新"); setNotice("已重置示例"); }}>重置</button>
    </div>
  </div>;
}

function PopoverDemo() {
  const [email, setEmail] = useState(true);
  return (
    <Popover title="通知设置" description="选择要接收的提醒" trigger={<Button variant="secondary">设置</Button>}>
      {close => (
        <>
          <label className="flex w-56 items-center justify-between text-sm text-fg-black">邮件提醒<Toggle checked={email} onChange={setEmail} ariaLabel="邮件提醒" /></label>
          <Button size="sm" onClick={close}>完成</Button>
        </>
      )}
    </Popover>
  );
}

function MenubarDemo() {
  const [grid, setGrid] = useState(true);
  return (
    <Menubar ariaLabel="编辑器" menus={[
      { label: "文件", items: [{ label: "新建", shortcut: "⌘N" }, { label: "打开…", shortcut: "⌘O" }, { type: "divider" }, { label: "导出" }] },
      { label: "编辑", items: [{ label: "撤销", shortcut: "⌘Z" }, { label: "重做", shortcut: "⇧⌘Z" }] },
      { label: "视图", items: [{ type: "checkbox", label: "显示网格", checked: grid, onCheckedChange: setGrid }] },
    ]} />
  );
}
