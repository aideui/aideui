"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Toggle, CopyButton, Modal } from "@aideui/core";
import { Settings, Heading, Row, field, choices, Confirm } from "../_settings";
const params = [
  ["实体 ID", "https://app.example/saml/qingshan"],
  ["断言接收地址", "https://app.example/saml/qingshan/acs"],
];
function network(text: string) {
  const [ip, prefix, ...rest] = text.split("/");
  if (rest.length || (prefix !== undefined && !/^([0-9]|[12][0-9]|3[0-2])$/.test(prefix))) return false;
  const octets = ip.split(".");
  return octets.length === 4 && octets.every((n) => /^(0|[1-9]\d{0,2})$/.test(n) && Number(n) <= 255);
}
export default function Security() {
  const [domains, set] = useState([
      { name: "qingshan.example", verified: true },
      { name: "team.example", verified: false },
    ]),
    [modal, open] = useState(false),
    [draft, write] = useState("");
  const [auto, allow] = useState(true),
    [sso, requireSSO] = useState(false),
    [mfa, requireMFA] = useState(true),
    [expiry, change] = useState("30 天");
  const [allowed, save] = useState(["192.0.2.0/24"]),
    [lines, edit] = useState(allowed.join("\n")),
    [signedOut, logout] = useState(false);
  const name = draft.trim().toLowerCase();
  const valid =
    name.includes(".") &&
    name.length <= 253 &&
    name.split(".").every((s) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(s));
  const exists = domains.some((d) => d.name === name);
  const networks = Array.from(
    new Set(
      lines
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
  const bad = networks.find((s) => !network(s));
  return (
    <Settings page="security">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading>邮箱域名</Heading>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              write("");
              open(true);
            }}
          >
            添加域名
          </Button>
        </div>
        {domains.map((d) => (
          <Row key={d.name} label={d.name} hint={d.verified ? "已验证" : "待验证"}>
            {!d.verified && (
              <div className="min-w-0 space-y-2">
                <p className="break-all text-xs text-fg-grey-600">演示 TXT · verify={d.name}</p>
                <Button variant="unstyled"
                  className="cursor-pointer text-fg-blue"
                  aria-label={"验证" + d.name}
                  onClick={() => set(domains.map((item) => (item === d ? { ...item, verified: true } : item)))}
                >
                  模拟验证
                </Button>
              </div>
            )}
          </Row>
        ))}
        <Row label="按域名加入" hint="仅对已验证的示例域名生效。">
          <Toggle checked={auto} ariaLabel="按域名加入" onChange={() => allow(!auto)} />
        </Row>
        <Modal open={modal} onOpenChange={open} title="添加邮箱域名" mobileSheet>
          <form
            className="space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!valid || exists) return;
              set([...domains, { name, verified: false }]);
              open(false);
            }}
          >
            <NativeInput
              className={field}
              aria-label="邮箱域名"
              placeholder="team.example.com"
              value={draft}
              onChange={(e) => write(e.target.value)}
            />
            {draft && (!valid || exists) && (
              <p className="text-fg-red" role="alert">
                {exists ? "域名已存在" : "请填写有效的邮箱域名"}
              </p>
            )}
            <Button type="submit" disabled={!valid || exists}>
              加入待验证列表
            </Button>
          </form>
        </Modal>
      </section>
      <section>
        <Heading>登录规则</Heading>
        <Row label="强制单点登录" hint="使用 SAML 身份提供方。">
          <Toggle ariaLabel="强制单点登录" checked={sso} onChange={() => requireSSO(!sso)} />
        </Row>
        <Row label="两步验证">
          <Toggle ariaLabel="两步验证" checked={mfa} onChange={() => requireMFA(!mfa)} />
        </Row>
        <Row label="会话期限">
          <NativeSelect className={field} aria-label="会话期限" value={expiry} onChange={(e) => change(e.target.value)}>
            {choices(["1 天", "7 天", "30 天", "90 天"])}
          </NativeSelect>
        </Row>
      </section>
      <section>
        <Heading>服务提供方参数</Heading>
        {params.map(([label, value]) => (
          <Row key={label} label={label}>
            <code className="min-w-0 flex-1 break-all text-xs">{value}</code>
            <CopyButton value={value} ariaLabel={"复制" + label} className="relative shrink-0 text-fg-blue" />
          </Row>
        ))}
      </section>
      <section className="space-y-3">
        <Heading>IP 白名单</Heading>
        <p className="text-xs text-fg-grey-600">每行一个 IPv4 地址或 CIDR 网段，清空并保存可取消限制。</p>
        <NativeTextArea
          className={field}
          rows={3}
          aria-label="IP 白名单"
          value={lines}
          onChange={(e) => edit(e.target.value)}
        />
        {bad && (
          <p className="break-all text-fg-red" role="alert">
            格式错误 · {bad}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <output className="mr-auto text-xs text-fg-grey-600">
            {allowed.length ? "已保存 " + allowed.length + " 项" : "未限制"}
          </output>
          <Button size="sm" variant="secondary" onClick={() => edit(allowed.join("\n"))}>
            还原
          </Button>
          <Button
            size="sm"
            disabled={!!bad || lines === allowed.join("\n")}
            onClick={() => {
              save(networks);
              edit(networks.join("\n"));
            }}
          >
            保存名单
          </Button>
        </div>
      </section>
      <Row label="危险操作">
        {signedOut ? (
          <p role="status">所有示例会话已退出</p>
        ) : (
          <Confirm
            title="全员退出"
            description="本页模拟结束所有工作区成员的会话，不影响实际登录。"
            onConfirm={() => logout(true)}
          />
        )}
      </Row>
    </Settings>
  );
}
