"use client";
import { NativeSelect, NativeTable, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, cn } from "@aideui/core";
import { PROJECTS } from "../_data";
import { FileTabs, useFiles, WorkspaceHeader } from "../_workspace";
const prompts = [
  ["整理需求", "整理一份需求清单", "确认目标人群、核心路径和验收标准。"],
  ["生成文档", "生成项目说明文档", "先记录项目目标和负责人，再按里程碑安排交付。"],
  ["制定计划", "制定下一周执行计划", "周一对齐目标，周三检查进度，周五完成验收。"],
  ["准备复盘", "准备复盘提纲", "核对计划与实际差异，整理原因并明确下一次行动。"],
];
const sources = ["云盘", "日历", "邮箱"];
export default function Start() {
  const tabs = useFiles("新任务");
  const [project, choose] = useState("");
  const [apps, connect] = useState(["云盘"]);
  const [draft, edit] = useState("");
  const [network, setNetwork] = useState(false);
  const [result, record] = useState<{ title: string; scope: string; body: string }>();
  const projectName = PROJECTS.find((p) => p.id === project)?.name ?? "个人空间";
  function submit() {
    const title = draft.trim();
    if (!title) return;
    const body = prompts.find((p) => p[1] === title)?.[2] ?? "已整理任务要求。请补充交付时间、验收方式和负责人。";
    record({ title, scope: [projectName, ...apps, network ? "联网检索" : "本地资料"].join(" · "), body });
    edit("");
    tabs.open("任务草稿");
  }
  return (
    <section aria-label="助手首页" className="flex min-w-0 flex-1 flex-col text-sm">
      <WorkspaceHeader title="助手首页" />
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="mx-auto max-w-2xl">
          {tabs.files.length > 1 && <FileTabs {...tabs} />}
          {tabs.current === "新任务" ? (
            <div className="space-y-5 pt-[12vh]">
              <h2 className="text-center text-2xl font-semibold">你好，今天从哪里开始？</h2>
              <form
                className="rounded-2xl border border-fg-grey-200 p-4 shadow-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <NativeTextArea
                  aria-label="任务描述"
                  className="min-h-20 w-full resize-none"
                  placeholder="描述要完成的任务"
                  value={draft}
                  onChange={(e) => edit(e.target.value)}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <NativeSelect
                    aria-label="工作文件夹"
                    value={project}
                    onChange={(e) => choose(e.target.value)}
                    className="min-w-0 rounded-md bg-fg-grey-50 p-2"
                  >
                    <option value="">个人空间</option>
                    {PROJECTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </NativeSelect>
                  <Button variant="unstyled"
                    type="button"
                    className="cursor-pointer rounded-lg p-2 text-xs aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-blue"
                    aria-pressed={network}
                    onClick={() => setNetwork(!network)}
                  >
                    联网检索
                  </Button>
                  <Button type="submit" className="ml-auto" disabled={!draft.trim()}>
                    开始
                  </Button>
                </div>
              </form>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="text-fg-grey-600">连接应用</span>
                {sources.map((s) => (
                  <Button variant="unstyled"
                    type="button"
                    aria-pressed={apps.includes(s)}
                    key={s}
                    className={cn(
                      "cursor-pointer rounded-lg border border-fg-grey-200 px-3 py-2",
                      apps.includes(s) && "text-fg-blue",
                    )}
                    onClick={() => connect(apps.includes(s) ? apps.filter((a) => a !== s) : [...apps, s])}
                  >
                    {apps.includes(s) ? "✓ " : "＋ "}
                    {s}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {prompts.map(([label, text]) => (
                  <Button key={label} size="sm" variant="secondary" onClick={() => edit(text)}>
                    {label}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                {["项目计划表", "会议纪要"].map((f) => (
                  <Button variant="unstyled"
                    key={f}
                    type="button"
                    className="cursor-pointer text-xs text-fg-blue"
                    onClick={() => tabs.open(f)}
                  >
                    查看{f}
                  </Button>
                ))}
              </div>
              <p className="text-center text-xs text-fg-grey-600">应用和检索均使用本地样本，不访问外部账号。</p>
            </div>
          ) : (
            <article className="space-y-4 rounded-xl border border-fg-grey-200 p-5 leading-7">
              <h2 className="break-all text-xl font-semibold">
                {tabs.current === "任务草稿" ? result?.title : tabs.current}
              </h2>
              {tabs.current === "任务草稿" ? (
                <>
                  <p className="text-xs text-fg-grey-600">{result?.scope}</p>
                  <p>{result?.body}</p>
                </>
              ) : (
                <>
                  <p>{projectName}</p>
                  {tabs.current === "项目计划表" ? (
                    <NativeTable caption="阶段与交付" className="w-full text-left">
                      <thead>
                        <tr>
                          <th>阶段</th>
                          <th>负责人</th>
                          <th>交付</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>调研</td>
                          <td>林遥</td>
                          <td>周二</td>
                        </tr>
                        <tr>
                          <td>验收</td>
                          <td>陆宁</td>
                          <td>周五</td>
                        </tr>
                      </tbody>
                    </NativeTable>
                  ) : (
                    <p>团队决定周二完成首轮调研，周五评审交付成果。林遥负责收集反馈，陆宁负责验收。</p>
                  )}
                </>
              )}
              <Button variant="secondary" onClick={() => tabs.select("新任务")}>
                返回输入
              </Button>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
