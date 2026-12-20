"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Modal, Toggle } from "@aideui/core";
import { Settings, Heading, Row, field, choices } from "../_settings";
type Model = {
  name: string;
  provider: string;
  region: string;
  kind: string;
  scope: string;
  enabled: boolean;
  url?: string;
};
const kinds = ["对话", "图像"];
const initial: Model[] = [
  ["Claude Sonnet", "Anthropic", "美国", "对话"],
  ["Claude Opus", "Anthropic", "美国", "对话"],
  ["GPT", "OpenAI", "美国", "对话"],
  ["GPT Image", "OpenAI", "美国", "图像"],
  ["Mistral Large", "Mistral", "欧洲", "对话"],
  ["Qwen", "阿里云", "中国", "对话"],
  ["Wan", "阿里云", "中国", "图像"],
].map(([name, provider, region, kind]) => ({ name, provider, region, kind, scope: "所有人", enabled: true }));
const auto = "自动";
export default function Models() {
  const [models, set] = useState(initial),
    [defaults, choose] = useState([auto, "GPT Image"]),
    [type, filter] = useState("全部"),
    [query, search] = useState(""),
    [collapsed, fold] = useState<string[]>([]);
  const [mode, open] = useState(""),
    [name, edit] = useState(""),
    [url, endpoint] = useState(""),
    [kind, select] = useState("对话"),
    [keys, save] = useState<string[]>([]),
    [secret, write] = useState("");
  const custom = mode === "自定义模型";
  const duplicate = name.trim() === auto || models.some((m) => m.name.toLowerCase() === name.trim().toLowerCase());
  function validUrl() {
    try {
      const u = new URL(url);
      return u.protocol === "https:" && !u.search && !u.hash && !u.username && !u.password;
    } catch {
      return false;
    }
  }
  function close() {
    open("");
    edit("");
    endpoint("");
    write("");
    select("对话");
  }
  function patch(m: Model, changes: Partial<Model>) {
    set(models.map((item) => (item === m ? { ...item, ...changes } : item)));
    if (changes.enabled === false || (changes.scope && changes.scope !== "所有人"))
      choose(defaults.map((n) => (n === m.name ? auto : n)));
  }
  const visible = models.filter(
    (m) =>
      (type === "全部" || m.kind === type || (type === "自定义" && m.url)) &&
      [m.name, m.provider, m.region].some((v) => v.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const valid = custom ? !!name.trim() && !duplicate && validUrl() : !!secret.trim();
  return (
    <Settings page="models">
      <section>
        <Heading>默认模型</Heading>
        {kinds.map((k, i) => (
          <Row key={k} label={k + "模型"}>
            <NativeSelect
              className={field}
              aria-label={"默认" + k + "模型"}
              value={defaults[i]}
              onChange={(e) => choose(defaults.map((n, j) => (i === j ? e.target.value : n)))}
            >
              {choices([
                auto,
                ...models.filter((m) => m.kind === k && m.enabled && m.scope === "所有人").map((m) => m.name),
              ])}
            </NativeSelect>
          </Row>
        ))}
        <p className="mt-3 rounded-xl bg-fg-grey-50 p-4 text-xs leading-5 text-fg-grey-600">
          自动模式从全员可用的模型中选择。停用或限制默认模型后将切回自动。分区为演示数据。
        </p>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto flex gap-1">
          {["全部", ...kinds, "自定义"].map((k) => (
            <Button variant="unstyled"
              key={k}
              aria-pressed={type === k}
              onClick={() => filter(k)}
              className="cursor-pointer rounded-lg px-2 py-1.5 aria-pressed:bg-fg-grey-100"
            >
              {k}
            </Button>
          ))}
        </div>
        <NativeInput
          type="search"
          aria-label="搜索模型"
          placeholder="搜索模型"
          className={field + " max-w-40"}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <Button size="sm" onClick={() => open("自定义模型")}>
          自定义模型
        </Button>
      </div>
      {!visible.length && <p>没有匹配的模型</p>}
      {Array.from(new Set(visible.map((m) => m.region))).map((region) => {
        const rows = visible.filter((m) => m.region === region);
        return (
          <section key={region} className="space-y-3">
            <Heading>{region === "自定义" ? "自定义端点" : "托管区域 · " + region}</Heading>
            {Array.from(new Set(rows.map((m) => m.provider))).map((provider) => {
              const group = rows.filter((m) => m.provider === provider),
                hidden = collapsed.includes(provider) && !query.trim(),
                has = keys.includes(provider);
              return (
                <div key={provider}>
                  <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-fg-grey-50 p-3">
                    <Button variant="unstyled"
                      aria-label={provider}
                      className="cursor-pointer font-medium"
                      aria-expanded={!hidden}
                      onClick={() => {
                        if (query) search("");
                        fold(
                          hidden
                            ? collapsed.filter((p) => p !== provider)
                            : [...new Set([...collapsed, provider])],
                        );
                      }}
                    >
                      {hidden ? "▸" : "▾"} {provider} · {group.length}
                    </Button>
                    <Button variant="unstyled"
                      aria-label={(has ? "移除" : "添加") + provider + "密钥"}
                      className="cursor-pointer text-xs text-fg-grey-700"
                      onClick={() => (has ? save(keys.filter((p) => p !== provider)) : open(provider))}
                    >
                      {has ? "已模拟添加 · 移除" : "添加 API 密钥"}
                    </Button>
                  </div>
                  {!hidden &&
                    group.map((m) => (
                      <Row key={m.name} label={m.name} hint={m.url || m.kind}>
                        <NativeSelect
                          className={field}
                          aria-label={m.name + "可见范围"}
                          value={m.scope}
                          onChange={(e) => patch(m, { scope: e.target.value })}
                        >
                          {choices(["所有人", "管理员", "投资一组"])}
                        </NativeSelect>
                        <Toggle
                          ariaLabel={"启用" + m.name}
                          checked={m.enabled}
                          onChange={() => patch(m, { enabled: !m.enabled })}
                        />
                      </Row>
                    ))}
                </div>
              );
            })}
          </section>
        );
      })}
      <Modal
        title={custom ? mode : mode + " API 密钥"}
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
              if (custom) {
                set([
                  ...models,
                  {
                    name: name.trim(),
                    provider: "自建服务",
                    kind,
                    region: "自定义",
                    scope: "管理员",
                    enabled: true,
                    url: url.trim(),
                  },
                ]);
                filter("自定义");
                search("");
                fold(collapsed.filter((s) => s !== "自建服务"));
              } else save([...keys, mode]);
              close();
            }}
          >
            {custom ? (
              <>
                <NativeInput
                  aria-label="模型名称"
                  placeholder="模型名称"
                  className={field}
                  maxLength={64}
                  value={name}
                  onChange={(e) => edit(e.target.value)}
                />
                {duplicate && (
                  <p role="alert" className="text-fg-red">
                    模型名称已存在
                  </p>
                )}
                <NativeSelect
                  className={field}
                  aria-label="模型类型"
                  value={kind}
                  onChange={(e) => select(e.target.value)}
                >
                  {choices(kinds)}
                </NativeSelect>
                <NativeInput
                  className={field}
                  aria-label="端点地址"
                  placeholder="https://api.example.com/v1"
                  type="url"
                  value={url}
                  onChange={(e) => endpoint(e.target.value)}
                />
                <p className="text-xs text-fg-grey-600">
                  仅接受不含凭据、查询或片段的 HTTPS 地址。不会连接此端点。
                </p>
              </>
            ) : (
              <>
                <p>请使用虚构密钥。仅模拟添加状态，不保存或发送输入内容。</p>
                <NativeInput
                  className={field}
                  type="password"
                  autoComplete="new-password"
                  aria-label="示例密钥"
                  value={secret}
                  onChange={(e) => write(e.target.value)}
                />
              </>
            )}
            <Button type="submit" disabled={!valid}>
              {custom ? "添加模型" : "模拟添加"}
            </Button>
          </form>
        )}
      </Modal>
    </Settings>
  );
}
