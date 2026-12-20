"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import Link from "next/link";
import { useState, useRef, useSyncExternalStore } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { FolderLinear } from "@aideui/core/icons";
import { AgentScreen } from "./_screen";

type Doc = { name: string; kind: string; body: string; file?: File };
type Project = { name: string; shared: boolean; docs: Doc[] };
type Template = Doc & { shared: boolean };
const templates: Template[] = [
  {
    name: "尽调报告",
    kind: "DOC",
    shared: true,
    body: "一、项目概况\n二、经营数据与客户集中度\n三、主要风险与待核事项",
  },
  { name: "资金预算", kind: "XLS", shared: false, body: "预算科目,负责人,预计支出,实际支出\n调研,项目组,20000,0" },
  { name: "投决材料", kind: "PPT", shared: true, body: "投资逻辑 → 市场空间 → 竞争格局 → 交易结构 → 退出路径" },
  { name: "投后周报", kind: "XLS", shared: false, body: "日期,新增客户,合同金额,回款,风险备注" },
];
const projects: Project[] = [
  {
    name: "青山科技",
    shared: true,
    docs: [
      { name: "项目简介", kind: "DOC", body: "青山科技为制造企业提供设备监测服务，现有 32 家签约客户。" },
      { name: "融资计划", kind: "PDF", body: "本轮计划融资 3,200 万元，用于研发和区域交付。" },
      { name: "财务明细", kind: "XLS", body: "季度,收入（万元）\n一季度,320\n二季度,380" },
      { name: "会议纪要", kind: "DOC", body: "补充前十大客户合同，复核收入确认口径。" },
      { name: "回款跟踪", kind: "XLS", body: "月份,实际回款（万元）\n五月,105\n六月,121" },
    ],
  },
  {
    name: "远航物流",
    shared: false,
    docs: [{ name: "仓储规划", kind: "PDF", body: "新增两个区域中转中心，单日计划处理 1.2 万单。" }],
  },
  {
    name: "北辰医疗",
    shared: true,
    docs: [{ name: "调研计划", kind: "DOC", body: "下周走访研发中心与生产车间。" }],
  },
  { name: "新项目", shared: false, docs: [] },
];
const control = "min-w-0 rounded-lg border border-fg-grey-200 bg-background px-2 py-1.5 text-sm";
const grid = "grid grid-cols-2 gap-4 @2xl:grid-cols-3 @4xl:grid-cols-4";
function Cards({ docs, open }: { docs: Doc[]; open: (doc: Doc) => void }) {
  return (
    <div className={grid}>
      {docs.map((doc, i) => (
        <Button variant="unstyled" key={i} data-doc onClick={() => open(doc)} className="min-w-0 cursor-pointer text-left group">
          <span className="flex aspect-[1.65] min-h-24 items-center justify-center rounded-xl border border-fg-grey-200 group-hover:bg-fg-grey-50">
            <span className="relative h-16 w-12 rounded-md border border-fg-grey-200 bg-background p-2 shadow-sm">
              {[0, 1, 2, 3].map((n) => (
                <span key={n} className="mb-1.5 block h-0.5 bg-fg-grey-200" />
              ))}
              <span
                className={cn(
                  "absolute bottom-2 -left-2 rounded px-1 text-[10px] font-semibold text-background",
                  doc.kind === "XLS" ? "bg-fg-green-800" : doc.kind === "PDF" ? "bg-fg-red-800" : "bg-fg-blue-800",
                )}
              >
                {doc.kind}
              </span>
            </span>
          </span>
          <span className="mt-2 block truncate font-medium" title={doc.name}>
            {doc.name}
          </span>
          <span className="text-xs text-fg-grey-600">
            {doc.file ? doc.file.size + " 字节" : doc.kind} ·{" "}
            {"shared" in doc ? (doc.shared ? "团队共享" : "我的模板") : doc.file ? "本地文件" : "示例文件"}
          </span>
        </Button>
      ))}
    </div>
  );
}
function useFilters(label: string) {
  const [query, search] = useState(""),
    [scope, filter] = useState("全部"),
    [order, sort] = useState("默认顺序");
  function apply<T extends { name: string; shared: boolean }>(items: T[]) {
    const result = items.filter(
      (item) =>
        (scope === "全部" || item.shared === (scope === "共享")) &&
        item.name.toLowerCase().includes(query.trim().toLowerCase()),
    );
    return order === "默认顺序"
      ? result
      : result.sort((a, b) => a.name.localeCompare(b.name, "zh") * (order === "名称升序" ? 1 : -1));
  }
  const tools = (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <div className="mr-auto flex gap-1" role="group" aria-label={label + "范围"}>
        {["全部", "共享", "我的"].map((s) => (
          <Button variant="unstyled"
            key={s}
            aria-pressed={s === scope}
            onClick={() => filter(s)}
            className="cursor-pointer rounded-md px-2 py-1 text-fg-grey-600 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black"
          >
            {s}
          </Button>
        ))}
      </div>
      <NativeSelect className={control} aria-label={label + "排序"} value={order} onChange={(e) => sort(e.target.value)}>
        {["默认顺序", "名称升序", "名称降序"].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </NativeSelect>
      <NativeInput
        type="search"
        className={cn(control, "w-36")}
        aria-label={"搜索" + label}
        placeholder={"搜索" + label}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
    </div>
  );
  return {
    tools,
    apply,
    reset() {
      search("");
      filter("全部");
      sort("默认顺序");
    },
  };
}
const subscribe = () => () => {};
export function Files({ detail = false }: { detail?: boolean }) {
  const initial = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("id"),
    () => null,
  );
  const [items, set] = useState(projects),
    [index, select] = useState<number | null>(),
    [list, toggle] = useState(false);
  const id =
    index === undefined
      ? detail
        ? Math.max(
            0,
            projects.findIndex((p) => p.name === initial),
          )
        : null
      : index;
  const current = id === null ? undefined : items[id];
  const [library, update] = useState(templates),
    [kind, type] = useState("全部类型"),
    [preview, show] = useState<Doc>(),
    [creating, create] = useState(false),
    [name, edit] = useState(""),
    [target, choose] = useState(0),
    [share, link] = useState("");
  const folders = useFilters("文件夹"),
    docs = useFilters("模板"),
    picker = useRef<HTMLInputElement>(null);
  const visible = folders.apply(items),
    results = docs.apply(library).filter((d) => kind === "全部类型" || d.kind === kind);
  const duplicate = items.some((p) => p.name === name.trim());
  function go(i: number | null) {
    select(i);
    link("");
    show(undefined);
  }
  function add(i: number, files: Doc[]) {
    set(items.map((p, n) => (n === i ? { ...p, docs: [...files, ...p.docs] } : p)));
    go(i);
  }
  const chat = current && (
    <Link
      className="rounded-lg bg-fg-grey-100 px-3 py-2 font-medium"
      href={"/templates/agent/thread?project=" + encodeURIComponent(current.name)}
    >
      在此项目中开始会话
    </Link>
  );
  return (
    <AgentScreen slug={current ? "folder" : "files"}>
      <div className="mx-auto max-w-6xl space-y-8 p-4 @2xl:p-10">
        <NativeInput
          ref={picker}
          hidden
          type="file"
          multiple
          aria-label={current ? "上传文件" : "添加模板"}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [], (file) => ({
              name: file.name,
              kind: file.name.includes(".") ? file.name.split(".").pop()!.toUpperCase().slice(0, 4) : "FILE",
              body: "",
              file,
            }));
            e.target.value = "";
            if (!files.length) return;
            if (id !== null) add(id, files);
            else {
              update([...files.map((f) => ({ ...f, shared: false })), ...library]);
              docs.reset();
              type("全部类型");
            }
          }}
        />
        {current && id !== null ? (
          <div className="space-y-5">
            <nav className="flex flex-wrap items-center gap-3 text-fg-grey-600" aria-label="项目导航">
              <Button variant="unstyled" className="cursor-pointer hover:underline" onClick={() => go(null)}>
                文件总览
              </Button>{" "}
              /{" "}
              <NativeSelect
                aria-label="切换项目"
                className={control}
                value={id}
                onChange={(e) => go(Number(e.target.value))}
              >
                {items.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="mr-auto flex min-w-0 items-center gap-2 text-xl font-semibold">
                <FolderLinear className="shrink-0 text-fg-blue" size={24} />
                <span className="truncate">{current.name}</span>
              </h2>
              {current.docs.length > 0 && chat}
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  link(
                    id < projects.length
                      ? window.location.origin + "/templates/agent/folder?id=" + encodeURIComponent(current.name)
                      : "新建项目只在当前页面可用，暂无分享链接。",
                  )
                }
              >
                分享
              </Button>
              <Button size="sm" onClick={() => picker.current?.click()}>
                上传文件
              </Button>
            </div>
            {share && (
              <div role="status" className="rounded-lg bg-fg-grey-50 p-3">
                {id < projects.length ? (
                  <>
                    <label>
                      仅分享示例内容，不包含本地新增文件
                      <NativeInput
                        className={cn(control, "mt-2 block w-full")}
                        readOnly
                        value={share}
                        onFocus={(e) => e.target.select()}
                      />
                    </label>
                  </>
                ) : (
                  share
                )}
              </div>
            )}
            {current.docs.length ? (
              <Cards docs={current.docs} open={show} />
            ) : (
              <div className="space-y-6 py-24 text-center">
                <FolderLinear size={38} className="mx-auto text-fg-grey-500" />
                <p>文件夹还是空的</p>
                {chat}
              </div>
            )}
          </div>
        ) : (
          <>
            <div>
              <h2 className="text-2xl font-semibold">文件</h2>
              <p className="mt-2 text-fg-grey-600">按项目整理文件，或从模板开始。新增内容仅保留在当前页面。</p>
            </div>
            <section className="space-y-4">
              <h3 className="font-medium">文件夹 · {visible.length}</h3>
              <div className="flex flex-wrap items-center gap-2">
                {folders.tools}
                <Button variant="unstyled" className={control} onClick={() => toggle(!list)}>
                  {list ? "网格" : "列表"}
                </Button>
                <Button size="sm" onClick={() => create(true)}>
                  新建文件夹
                </Button>
              </div>
              <div className={list ? "space-y-2" : grid}>
                {visible.map((p) => (
                  <Button variant="unstyled"
                    key={p.name}
                    aria-label={"打开" + p.name}
                    data-folder
                    className="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-fg-grey-200 p-3 text-left hover:bg-fg-grey-50"
                    onClick={() => go(items.indexOf(p))}
                  >
                    <FolderLinear size={24} className="shrink-0 text-fg-blue" />
                    <span className={cn("min-w-0 flex-1", list && "flex flex-wrap justify-between gap-2")}>
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="text-xs text-fg-grey-600">
                        {p.docs.length} 个文件 · {p.shared ? "共享" : "我的"}
                      </span>
                    </span>
                  </Button>
                ))}
              </div>
              {!visible.length && <p>没有匹配的文件夹</p>}
            </section>
            <section className="space-y-4">
              <h3 className="font-medium">文件模板 · {results.length}</h3>
              <div className="flex flex-wrap items-center gap-2">
                {docs.tools}
                <NativeSelect
                  aria-label="模板类型"
                  className={control}
                  value={kind}
                  onChange={(e) => type(e.target.value)}
                >
                  {["全部类型", ...new Set(library.map((t) => t.kind))].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </NativeSelect>
                <Button variant="secondary" size="sm" onClick={() => picker.current?.click()}>
                  添加模板
                </Button>
              </div>
              <Cards docs={results} open={show} />
              {!results.length && <p>没有匹配的模板</p>}
            </section>
          </>
        )}
      </div>
      <Modal title="新建文件夹" open={creating} onOpenChange={create} mobileSheet>
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (duplicate || !name.trim()) return;
            set([...items, { name: name.trim(), shared: false, docs: [] }]);
            go(items.length);
            folders.reset();
            edit("");
            create(false);
          }}
        >
          <NativeInput
            className={cn(control, "w-full")}
            aria-label="文件夹名称"
            placeholder="文件夹名称"
            maxLength={60}
            value={name}
            onChange={(e) => edit(e.target.value)}
          />
          {duplicate && (
            <p role="alert" className="text-fg-red">
              文件夹已存在
            </p>
          )}
          <Button type="submit" disabled={duplicate || !name.trim()}>
            创建
          </Button>
        </form>
      </Modal>
      <Modal
        title={preview?.name ?? "文件预览"}
        open={!!preview}
        onOpenChange={(v) => {
          if (!v) show(undefined);
        }}
        mobileSheet
      >
        {preview && (
          <div className="space-y-4 p-5">
            {preview.file ? (
              <Button
                onClick={() => {
                  const url = URL.createObjectURL(preview.file!);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = preview.name;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 30000);
                }}
              >
                下载本地副本
              </Button>
            ) : (
              <pre className="whitespace-pre-wrap rounded-lg bg-fg-grey-50 p-4 leading-7">{preview.body}</pre>
            )}
            {!current && (
              <div className="flex flex-wrap gap-3">
                <NativeSelect
                  aria-label="目标项目"
                  className={control}
                  value={target}
                  onChange={(e) => choose(Number(e.target.value))}
                >
                  {items.map((p, i) => (
                    <option key={i} value={i}>
                      {p.name}
                    </option>
                  ))}
                </NativeSelect>
                <Button
                  onClick={() =>
                    add(target, [
                      { name: preview.name, kind: preview.kind, body: preview.body, file: preview.file },
                    ])
                  }
                >
                  复制到项目
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AgentScreen>
  );
}
