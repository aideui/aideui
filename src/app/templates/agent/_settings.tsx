"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Button, Modal, isEmailAddress } from "@aideui/core";
import { AgentScreen, Mark } from "./_screen";

export const field =
  "min-w-0 w-full rounded-lg border border-fg-grey-200 bg-background px-3 py-2 text-sm text-fg-black";
export function Settings({ page, children }: { page: string; children: ReactNode }) {
  return (
    <AgentScreen slug={"settings-" + page}>
      <div className={page==="general"||page==="teams"?"space-y-9 [&>p:first-child]:mb-6":"space-y-9"}>
        <p className="text-xs leading-5 text-fg-grey-600">
          本地演示，刷新后重置。请使用虚构信息，操作不会修改真实账户。
        </p>
        {children}
      </div>
    </AgentScreen>
  );
}
export function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-2 border-b border-fg-grey-100 py-4 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] @lg:gap-6">
      <div>
        <p className="font-medium [overflow-wrap:anywhere]">{label}</p>
        {hint && <p className="mt-1 text-xs leading-5 text-fg-grey-600 [overflow-wrap:anywhere]">{hint}</p>}
      </div>
      <div className="flex min-w-0 items-center gap-2">{children}</div>
    </div>
  );
}
export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-sm font-semibold leading-5">{children}</h2>;
}
export function choices(values: string[]) {
  return values.map((v) => <option key={v}>{v}</option>);
}
export function Confirm({
  title,
  description,
  match,
  onConfirm,
}: {
  title: string;
  description: string;
  match?: string;
  onConfirm: () => void;
}) {
  const [active, open] = useState(false),
    [value, write] = useState("");
  const ready = match === undefined || match === value;
  return (
    <>
      <Button variant="unstyled"
        className="cursor-pointer rounded-lg border border-fg-red px-3 py-2 text-fg-red"
        onClick={() => {
          write("");
          open(true);
        }}
      >
        {title}
      </Button>
      <Modal open={active} onOpenChange={open} title={title} mobileSheet>
        <form
          className="space-y-5 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) {
              open(false);
              onConfirm();
            }
          }}
        >
          <p>{description}</p>
          {match !== undefined && (
            <label className="block space-y-2">
              <span className="block [overflow-wrap:anywhere]">输入「{match}」确认</span>
              <NativeInput
                aria-label="确认名称"
                className={field}
                autoComplete="off"
                value={value}
                onChange={(e) => write(e.target.value)}
              />
            </label>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => open(false)}>
              取消
            </Button>
            <Button variant="unstyled"
              className="cursor-pointer rounded-lg bg-fg-red px-4 py-2 text-white disabled:cursor-default disabled:opacity-40"
              type="submit"
              disabled={!ready}
            >
              确认{title}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
function Picture({ name, label, avatar = false }: { name: string; label: string; avatar?: boolean }) {
  const formats = ["image/png", "image/jpeg", "image/webp"];
  if (avatar) formats.push("image/gif");
  const limit = avatar ? 10 : 5;
  const pending = useRef<string | null>(null);
  function cancelPreview() {
    if (pending.current) URL.revokeObjectURL(pending.current);
    pending.current = null;
  }
  useEffect(() => cancelPreview, []);
  const ref = useRef<HTMLInputElement>(null);
  const [url, show] = useState(""),
    [error, warn] = useState("");
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return (
    <Row label={label} hint={`${avatar ? "PNG、JPEG、GIF 或 WebP" : "PNG、JPEG 或 WebP"}，最大 ${limit} MB`}>
      {url ? (
        <span
          role="img"
          aria-label={label + "预览"}
          className="size-11 shrink-0 rounded-xl bg-cover bg-center"
          style={{ backgroundImage: "url(" + url + ")" }}
        />
      ) : (
        <Mark name={name} />
      )}
      <NativeInput
        hidden
        type="file"
        ref={ref}
        accept={formats.join(",")}
        aria-label={label}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          cancelPreview();
          if (!formats.includes(f.type) || f.size > limit * 1024 * 1024) {
            warn("请检查图片格式或大小");
            return;
          }
          warn("");
          const next = URL.createObjectURL(f);
          pending.current = next;
          const image = new Image();
          image.onload = () => {
            if (pending.current !== next) return;
            pending.current = null;
            show(next);
          };
          image.onerror = () => {
            if (pending.current !== next) return;
            cancelPreview();
            warn("无法读取图片，请更换文件");
          };
          image.src = next;
        }}
      />
      <Button size="sm" variant="secondary" onClick={() => ref.current?.click()}>
        上传
      </Button>
      {url && (
        <Button variant="unstyled"
          className="cursor-pointer"
          onClick={() => {
            cancelPreview();
            show("");
            warn("");
          }}
        >
          移除
        </Button>
      )}
      {error && (
        <p role="alert" className="text-xs text-fg-red">
          {error}
        </p>
      )}
    </Row>
  );
}
const initial = { name: "青山投资", address: "qingshan", context: "关注先进制造和企业服务，主要投资成长期项目。" };
const personal = {
  name: "林悦",
  role: "投资经理",
  timezone: "Asia/Shanghai",
  week: "星期一",
  context: "负责制造业项目，优先列出客户集中度与回款风险。",
};
function Context({
  personal = false,
  value,
  change,
}: {
  personal?: boolean;
  value: string;
  change: (s: string) => void;
}) {
  const title = personal ? "个人背景" : "公司背景";
  return (
    <section className="space-y-3">
      <Heading>{title}</Heading>
      <p className="text-xs text-fg-grey-600">
        {personal ? "告诉助手你的职责和回复偏好。" : "补充机构策略、行业和术语，供助手理解工作区背景。"}
      </p>
      <NativeTextArea
        aria-label={title}
        className={field}
        rows={5}
        maxLength={1000}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      <p className="text-right text-xs text-fg-grey-600">{value.length} / 1000</p>
    </section>
  );
}
function Save({
  changed,
  valid = true,
  save,
  reset,
}: {
  changed: boolean;
  valid?: boolean;
  save: () => void;
  reset: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <output className="mr-auto text-xs text-fg-grey-600">
        {changed ? "有未保存的修改" : "已保存至当前页面"}
      </output>
      <Button size="sm" variant="secondary" disabled={!changed} onClick={reset}>
        撤销修改
      </Button>
      <Button size="sm" disabled={!changed || !valid} onClick={save}>
        保存修改
      </Button>
    </div>
  );
}
export function General() {
  const [saved, save] = useState(initial),
    [draft, set] = useState(initial),
    [removed, remove] = useState(false);
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.address);
  return (
    <Settings page="general">
      {removed ? (
        <div className="space-y-5">
          <Heading>示例工作区已删除</Heading>
          <Button
            onClick={() => {
              save(initial);
              set(initial);
              remove(false);
            }}
          >
            恢复示例
          </Button>
        </div>
      ) : (
        <>
          <section aria-label="工作区信息" className="rounded-xl shadow-xs ring-1 ring-fg-grey-100 [&>div]:min-h-[60px] [&>div]:px-4 [&>div]:py-1.5 [&>div:last-child]:border-none @lg:[&>div]:grid-cols-[minmax(0,1fr)_262px] [&_input]:h-[34px] [&_input]:py-1 [&>div>div:last-child]:justify-end">
            <Picture name={draft.name} label="工作区图标" />
            <Row label="工作区名称" hint="用于侧栏和成员邀请">
              <NativeInput
                aria-label="工作区名称"
                className={field}
                value={draft.name}
                maxLength={48}
                onChange={(e) => set({ ...draft, name: e.target.value })}
              />
            </Row>
            <Row label="工作区地址" hint="使用小写字母、数字和短横线">
              <span className="text-xs text-fg-grey-600">app.example/</span>
              <NativeInput
                className={field}
                aria-label="工作区地址"
                aria-invalid={!valid}
                value={draft.address}
                maxLength={48}
                onChange={(e) => set({ ...draft, address: e.target.value })}
              />
            </Row>
            {!valid && (
              <p role="alert" className="text-fg-red">
                请输入有效地址，短横线仅可用于分隔。
              </p>
            )}
          </section>
          <Context value={draft.context} change={(context) => set({ ...draft, context })} />
          <Save
            changed={JSON.stringify(draft) !== JSON.stringify(saved)}
            valid={valid && !!draft.name.trim()}
            reset={() => set(saved)}
            save={() => {
              const value = { ...draft, name: draft.name.trim() };
              save(value);
              set(value);
            }}
          />
          <section>
            <Heading>危险操作</Heading>
            <Row label="删除当前工作区" hint="使用已保存的工作区名称确认。">
              <Confirm
                title="删除工作区"
                description="只清除当前页面的示例工作区。"
                match={saved.name}
                onConfirm={() => remove(true)}
              />
            </Row>
          </section>
        </>
      )}
    </Settings>
  );
}
export function Profile() {
  const [saved, save] = useState(personal),
    [draft, set] = useState(personal),
    [mail, update] = useState("lin@example.com"),
    [password, added] = useState(false);
  const [mode, open] = useState(""),
    [first, edit] = useState(""),
    [second, repeat] = useState("");
  const email = mode === "更改邮箱";
  const valid = email
    ? isEmailAddress(first.trim()) && first.trim() !== mail
    : first.length >= 8 && !!first.trim() && first === second;
  function close() {
    edit("");
    repeat("");
    open("");
  }
  return (
    <Settings page="profile">
      <section>
        <Heading>基本资料</Heading>
        <Picture name={draft.name} label="头像" avatar />
        <Row label="姓名">
          <NativeInput
            aria-label="姓名"
            className={field}
            value={draft.name}
            maxLength={48}
            onChange={(e) => set({ ...draft, name: e.target.value })}
          />
        </Row>
        <Row label="角色">
          <NativeSelect
            aria-label="角色"
            className={field}
            value={draft.role}
            onChange={(e) => set({ ...draft, role: e.target.value })}
          >
            {choices(["投资经理", "分析师", "合伙人", "运营负责人"])}
          </NativeSelect>
        </Row>
        <Row label="邮箱">
          <span className="min-w-0 flex-1 break-all" data-email>
            {mail}
          </span>
          <Button variant="unstyled" className="shrink-0 cursor-pointer text-fg-blue" onClick={() => open("更改邮箱")}>
            更改邮箱
          </Button>
        </Row>
      </section>
      <section>
        <Heading>时间偏好</Heading>
        <Row label="时区">
          <NativeSelect
            aria-label="时区"
            className={field}
            value={draft.timezone}
            onChange={(e) => set({ ...draft, timezone: e.target.value })}
          >
            {choices(["Asia/Shanghai", "Asia/Tokyo", "Europe/London", "America/Los_Angeles", "UTC"])}
          </NativeSelect>
        </Row>
        <Row label="每周开始于">
          <NativeSelect
            aria-label="每周开始于"
            className={field}
            value={draft.week}
            onChange={(e) => set({ ...draft, week: e.target.value })}
          >
            {choices(["星期一", "星期日", "星期六"])}
          </NativeSelect>
        </Row>
      </section>
      <Context personal value={draft.context} change={(context) => set({ ...draft, context })} />
      <Save
        changed={JSON.stringify(draft) !== JSON.stringify(saved)}
        valid={!!draft.name.trim()}
        reset={() => set(saved)}
        save={() => {
          const value = { ...draft, name: draft.name.trim() };
          save(value);
          set(value);
        }}
      />
      <Row label="登录密码" hint={password ? "已完成模拟设置" : "尚未设置"}>
        <Button size="sm" variant="secondary" onClick={() => open(password ? "修改密码" : "添加密码")}>
          {password ? "修改密码" : "添加密码"}
        </Button>
      </Row>
      <Modal
        title={mode || "账户信息"}
        open={!!mode}
        onOpenChange={(v) => {
          if (!v) close();
        }}
        mobileSheet
      >
        {mode && (
          <form
            className="space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!valid) return;
              if (email) update(first.trim());
              else added(true);
              close();
            }}
          >
            <p className="text-sm text-fg-grey-600">
              {email ? "请输入示例邮箱，不会发送邮件。" : "仅使用虚构密码，至少 8 位。关闭后清空，不保存密码。"}
            </p>
            <NativeInput
              className={field}
              aria-label={email ? "新邮箱" : "新密码"}
              autoComplete={email ? "off" : "new-password"}
              type={email ? "email" : "password"}
              value={first}
              onChange={(e) => edit(e.target.value)}
            />
            {!email && (
              <NativeInput
                className={field}
                placeholder="再次输入"
                aria-label="再次输入"
                type="password"
                autoComplete="new-password"
                value={second}
                onChange={(e) => repeat(e.target.value)}
              />
            )}
            {!email && !!second && first !== second && (
              <p role="alert" className="text-fg-red">
                两次输入不一致
              </p>
            )}
            <Button type="submit" disabled={!valid}>
              确认修改
            </Button>
          </form>
        )}
      </Modal>
    </Settings>
  );
}
