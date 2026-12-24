"use client";
import { NativeInput, NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button, Toggle, cn } from "@aideui/core";
import { AgentScreen, Mark } from "./_screen";

const stages = ["website", "brand", "tone", "ready"] as const;
const headings = ["从哪些网站获取知识？", "客户如何称呼你的公司？", "助手应该怎样回复？", "确认助手配置"];
const captions = [
  "添加官网、文档站或帮助中心。仅预览域名，不会访问网站。",
  "填写公司名称和常用简称，方便识别客户的提问。",
  "为助手命名，设置语气和需要转交的情况。",
  "打开面板前，可以逐项调整。配置仅保留在当前页面。",
];
const tones = ["亲切", "中性", "正式"],
  lengths = ["简短", "适中", "详细"];
const samples = [
  [
    "可以在月中更换套餐吗？",
    "可以随时更换套餐。",
    "本月费用会按使用天数折算。",
    "在账户的订阅页面选择新套餐，确认差额后即可生效。",
  ],
  [
    "发票在哪里下载？",
    "可以在账单页面下载发票。",
    "请先选择对应的账单月份。",
    "打开已结算的订单，核对抬头与税号后选择下载。",
  ],
  [
    "能为我申请特殊折扣吗？",
    "特殊折扣需要人工确认。",
    "目前没有足够信息判断你是否符合条件。",
    "请准备订单编号和预计使用人数，以便团队进一步核实。",
  ],
];
function domain(text: string) {
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text);
    const host = url.hostname.replace(/\.$/, "");
    if (
      !url.username &&
      !url.password &&
      host.includes(".") &&
      host.split(".").every((label) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    )
      return host;
  } catch {}
  return "";
}
const input = "w-full min-w-0 rounded-lg border border-fg-grey-200 bg-background px-3 py-2 text-sm";
function Choice({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: number;
  change: (n: number) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">{label}</legend>
      <div className="grid grid-cols-3 rounded-lg bg-fg-grey-100 p-1">
        {options.map((s, i) => (
          <Button variant="unstyled"
            key={s}
            type="button"
            aria-pressed={value === i}
            className="cursor-pointer rounded-md py-1.5 text-fg-grey-600 aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:shadow-sm"
            onClick={() => change(i)}
          >
            {s}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
export function AssistantSetup({ start }: { start: (typeof stages)[number] }) {
  const [step, setStep] = useState(stages.indexOf(start)),
    [review, setReview] = useState(false);
  const [sites, update] = useState<string[]>(start === "website" ? [] : ["qingshan.example"]),
    [aliases, rename] = useState<string[]>([]);
  const [company, brand] = useState(start === "website" ? "" : "青山科技"),
    [name, edit] = useState(""),
    [tone, speak] = useState(1),
    [size, resize] = useState(1);
  const [human, enable] = useState(true),
    [email, route] = useState("team@example.com"),
    [draft, write] = useState(""),
    [sample, ask] = useState(0);
  const [opened, launch] = useState(false);
  const table = useRef<HTMLDivElement>(null),
    preview = useRef<HTMLDivElement>(null);
  const assistant = name.trim() || (company.trim() || "公司") + "助手";
  const website = step === 0,
    entries = website ? sites : aliases;
  const candidate = website ? domain(draft.trim()) : draft.trim();
  const invalid = !candidate
    ? "请输入有效网站域名"
    : entries.some((s) => s.toLowerCase() === candidate.toLowerCase())
      ? "已添加该项"
      : "";
  const valid =
    website || step === 1
      ? (!draft.trim() || !invalid) && (website ? !!sites.length || !!candidate : !!company.trim())
      : step !== 2 || !human || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const example = samples[sample];
  const response =
    ["你好呀！", "", "您好，"][tone] +
    example.slice(1, size + 2).join("") +
    ["希望能帮到你！", "", "感谢您的咨询。"][tone];
  const suggestion = sites[0]?.split(".").filter((part) => part !== "www")[0] || "";
  function go(index: number) {
    setStep(index);
    write("");
  }
  function add() {
    if (invalid) return;
    (website ? update : rename)([...entries, candidate]);
    write("");
    if (website)
      window.requestAnimationFrame(() => {
        const node = table.current;
        if (node) node.scrollTop = node.scrollHeight;
      });
  }
  function reveal() {
    window.requestAnimationFrame(() => {
      const node = preview.current;
      if (node) node.scrollTop = node.scrollHeight;
    });
  }
  function proceed() {
    if (!valid) return;
    if (step === 3) {
      launch(true);
      return;
    }
    if (step < 2 && draft.trim()) add();
    if (website && !company.trim())
      brand(suggestion || candidate.split(".").filter((part) => part !== "www")[0] || "");
    go(review ? 3 : step + 1);
    setReview(false);
  }
  const summary: [string, string, number][] = [
    ["知识来源", sites.join("、"), 0],
    ["公司名称", [company, ...aliases].join("、"), 1],
    ["助手名称", assistant, 2],
    ["回复方式", tones[tone] + " · " + lengths[size], 2],
    ["转交对象", human ? email : "不转交", 2],
  ];
  const knowledge = (
    <section className="space-y-3">
      <h3 className="font-semibold">知识库 · {sites.length}</h3>
      <div ref={table} data-sources className="max-h-48 overflow-auto rounded-xl border border-fg-grey-100">
        {sites.length ? (
          <NativeTable caption="域名状态" className="w-full table-fixed text-left text-sm">
            <thead>
              <tr className="bg-fg-grey-50 text-xs text-fg-grey-600">
                <th className="w-2/3 p-3">域名</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <tr className="forge-fade-up border-t border-fg-grey-100" key={s}>
                  <td className="break-all p-3">{s}</td>
                  <td className="text-xs text-fg-grey-600">已添加</td>
                </tr>
              ))}
            </tbody>
          </NativeTable>
        ) : (
          <p className="p-5 text-fg-grey-600">添加网站后，域名会显示在这里。</p>
        )}
      </div>
    </section>
  );
  const identity = (
    <section className="space-y-3 rounded-xl border border-fg-grey-200 bg-background p-4">
      <div className="flex items-center gap-2">
        <Mark name={assistant} />
        <strong className="min-w-0 flex-1 [overflow-wrap:anywhere]">{assistant}</strong>
        <span className="text-xs text-fg-grey-600">{opened ? "演示中" : "草稿"}</span>
      </div>
      <p className="leading-6 [overflow-wrap:anywhere]">
        你好，我是{assistant}。关于{company.trim() || "公司"}的产品、服务和账单，都可以问我。
      </p>
      {!!aliases.length && (
        <p className="text-xs text-fg-grey-600 [overflow-wrap:anywhere]">常用简称 · {aliases.join("、")}</p>
      )}
    </section>
  );
  const chat = (
    <section className="min-w-0 space-y-3">
      <h3 className="font-semibold">测试对话</h3>
      <NativeSelect
        className={input}
        aria-label="测试提问"
        value={sample}
        onChange={(e) => {
          ask(Number(e.target.value));
          reveal();
        }}
      >
        {samples.map(([q], i) => (
          <option key={i} value={i}>
            {q}
          </option>
        ))}
      </NativeSelect>
      <div
        ref={preview}
        data-reply
        aria-live="polite"
        className="max-h-56 space-y-3 overflow-auto rounded-xl bg-background p-4 leading-6 [overflow-wrap:anywhere]"
      >
        <div className="flex items-center gap-2 font-medium">
          <Mark name={assistant} />
          {assistant}
        </div>
        <p key={response} className="forge-fade-up">
          {response}
        </p>
        <p className="border-t border-fg-grey-100 pt-3 text-xs text-fg-grey-600">
          {human ? "无法确认时转交给 " + (email.trim() || "待设置") : "无法确认时提示补充信息"}
        </p>
      </div>
    </section>
  );
  return (
    <AgentScreen
      slug={"onboarding-" + stages[step]}
      tools={
        step > 0 &&
        !opened && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              go(step - 1);
              setReview(false);
            }}
          >
            上一步
          </Button>
        )
      }
    >
      {opened ? (
        <div data-dashboard className="forge-fade-up mx-auto max-w-4xl space-y-6 p-6 @2xl:py-16">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="mr-auto text-xl font-semibold">助手面板</h2>
            <Button variant="secondary" onClick={() => launch(false)}>
              修改配置
            </Button>
            <Link href="/templates/agent/hq" className="text-fg-blue">
              团队总览
            </Link>
          </div>
          <div className="grid gap-6 @2xl:grid-cols-2">
            <div className="min-w-0 space-y-6">
              {identity}
              {knowledge}
            </div>
            {chat}
          </div>
        </div>
      ) : (
        <div className="grid min-h-full items-center gap-8 p-5 @3xl:h-full @3xl:grid-cols-2 @3xl:grid-rows-[minmax(0,1fr)] @3xl:gap-0 @3xl:p-0">
          <div className="flex min-h-0 flex-col overflow-auto @3xl:h-full @3xl:py-6"><form
            className="m-auto w-full min-w-0 max-w-[440px] space-y-5 @3xl:w-[85%]"
            onSubmit={(e) => {
              e.preventDefault();
              proceed();
            }}
          >
            <div className="mx-auto flex w-24 gap-1" aria-label={"第 " + (step + 1) + " 步，共 4 步"}>
              {stages.map((s, i) => (
                <span
                  key={s}
                  className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-fg-black" : "bg-fg-grey-200")}
                />
              ))}
            </div>
            <h2 className="text-center text-xl font-semibold">{headings[step]}</h2>
            <p className="text-center text-sm leading-6 text-fg-grey-600">{captions[step]}</p>
            {step === 1 && (
              <div className="space-y-2">
                <label className="block space-y-2">
                  <span>公司名称</span>
                  <NativeInput
                    maxLength={60}
                    className={input}
                    value={company}
                    onChange={(e) => brand(e.target.value)}
                  />
                </label>
                {suggestion && (
                  <Button variant="unstyled"
                    type="button"
                    className="cursor-pointer break-all text-xs text-fg-grey-600 hover:underline"
                    onClick={() => brand(suggestion.slice(0, 60))}
                  >
                    根据域名推荐 · {suggestion}
                  </Button>
                )}
              </div>
            )}
            {step < 2 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <NativeInput
                    aria-label={website ? "网站" : "常用简称"}
                    placeholder={website ? "docs.example.com" : "添加常用简称"}
                    className={input}
                    maxLength={website ? 512 : 40}
                    value={draft}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        add();
                      }
                    }}
                    onChange={(e) => write(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    className="shrink-0 whitespace-nowrap"
                    variant="secondary"
                    disabled={!!invalid}
                    onClick={add}
                  >
                    添加
                  </Button>
                </div>
                {draft.trim() && invalid && (
                  <p role="alert" className="text-fg-red">
                    {invalid}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {entries.map((s) => (
                    <Button variant="unstyled"
                      key={s}
                      type="button"
                      aria-label={"移除" + s}
                      className="cursor-pointer rounded-xl bg-fg-grey-100 px-3 py-1 text-xs break-all"
                      onClick={() => (website ? update : rename)(entries.filter((t) => t !== s))}
                    >
                      {s} ×
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {step === 2 && (
              <>
                <label className="block space-y-2">
                  <span>助手名称</span>
                  <NativeInput
                    className={input}
                    placeholder={assistant}
                    maxLength={60}
                    value={name}
                    onChange={(e) => edit(e.target.value)}
                  />
                </label>
                <Choice
                  label="语气"
                  options={tones}
                  value={tone}
                  change={(v) => {
                    speak(v);
                    reveal();
                  }}
                />
                <Choice
                  label="回复长度"
                  options={lengths}
                  value={size}
                  change={(v) => {
                    resize(v);
                    reveal();
                  }}
                />
                <div className="flex items-center justify-between">
                  不确定时转交给人工
                  <Toggle
                    ariaLabel="转交给人工"
                    checked={human}
                    onChange={() => {
                      enable(!human);
                      reveal();
                    }}
                  />
                </div>
                {human && (
                  <NativeInput
                    type="email"
                    aria-label="转交邮箱"
                    value={email}
                    required
                    className={input}
                    onChange={(e) => route(e.target.value)}
                  />
                )}
              </>
            )}
            {step === 3 && (
              <dl className="divide-y divide-fg-grey-100">
                {summary.map(([label, value, i]) => (
                  <div className="flex gap-3 py-3" key={label}>
                    <dt className="text-fg-grey-600">{label}</dt>
                    <dd className="min-w-0 flex-1 [overflow-wrap:anywhere]">{value}</dd>
                    <Button variant="unstyled"
                      type="button"
                      aria-label={"编辑" + label}
                      className="cursor-pointer text-xs text-fg-grey-600 hover:underline"
                      onClick={() => {
                        setReview(true);
                        go(i);
                      }}
                    >
                      编辑
                    </Button>
                  </div>
                ))}
              </dl>
            )}
            <Button type="submit" className="w-full" disabled={!valid}>
              {step === 3 ? "打开助手面板" : review ? "返回确认" : "继续"}
            </Button>
          </form></div>
          <aside
            data-preview
            className="mx-auto w-full min-w-0 max-w-md space-y-6 rounded-2xl bg-fg-grey-50 p-5 @3xl:h-full @3xl:overflow-auto @3xl:max-w-none @3xl:rounded-none @3xl:px-[12%] @3xl:py-12"
          >
            {step === 0 && knowledge}
            {step !== 2 && identity}
            {step === 1 && knowledge}
            {step === 2 && chat}
            {step === 3 && knowledge}
          </aside>
        </div>
      )}
    </AgentScreen>
  );
}
