import { useState, type ReactNode } from "react";
import { AgentMessage, ToolCall, ConfirmCard, ArtifactCard, Button, Popover, cn } from "@aideui/core";
import { MenuDotsBold, CodeLinear, ChartSquareLinear, DocumentTextLinear } from "@aideui/core/icons";
import { Bar, type Task } from "./_workspace";

type Step = [string, string, string, number];
type Stage = [string, string, Step[]];
const traces: Record<number, Stage[]> = {
  214: [
    [
      "调查",
      "凌晨 2 点后，导出队列的等待时间明显上升。",
      [
        ["汇总夜间告警", "服务日志 · 00:00–08:00", "共 12 条超时记录，全部来自导出接口", 2.3],
        ["比对请求规模", "导出队列 · 按行数分组", "异常请求均超过 5 万行", 3.1],
      ],
    ],
    [
      "定位原因",
      "大文件占用了全部工作线程，小任务也开始排队。",
      [["查看队列", "导出服务 · 并发上限 4", "峰值排队 38 个任务", 1.8]],
    ],
  ],
  213: [
    [
      "收集",
      "本周合并了 47 个变更，发布了 31 次，均高于上周。",
      [
        ["列出合并请求", "工程仓库 · 最近七天", "合并 47 个，其中助手发起 11 个", 6.1],
        ["读取部署记录", "生产环境 · 最近七天", "31 次发布，比上周多 5 次", 3.4],
      ],
    ],
    [
      "撰写",
      "沿用上周的结构，重点说明交付周期首次降到两天内。",
      [["写入工程周报", "团队云盘 · 工程周报", "已生成本周摘要和 4 项关键指标", 9.8]],
    ],
  ],
  212: [
    [
      "调查",
      "9:01 开始出现支付异常，距离发布 v2.42.0 仅三分钟。",
      [
        ["找到错误峰值", "支付监控 · 08:30–09:30", "错误率从 0.4% 升至 1.2%", 2.3],
        ["找到对应部署", "部署日志 · 官网", "08:58 发布 v2.42.0，上一版为 v2.41.0", 3.1],
      ],
    ],
    [
      "定位原因",
      "合并请求 #412 把 total 改为 amount，结算页仍在读取旧字段。恢复上一版可以先止住错误。",
      [["读取合并请求 #412", "官网仓库 · 结算页", "受影响文件 CartSummary.tsx，金额字段未同步", 1.8]],
    ],
  ],
  211: [
    [
      "审查",
      "本次变更新增了两处可选字段读取。",
      [
        ["读取变更 #418", "工程仓库 · 6 个文件", "发现两条缺少空值保护的路径", 2.4],
        ["检查测试覆盖", "单元测试 · 18 个用例", "没有覆盖空响应和用户信息缺失", 3.6],
      ],
    ],
  ],
  210: [
    [
      "复现",
      "连续运行导出测试 20 次，出现 3 次读取失败。",
      [["检查测试日志", "导出模块 · 测试环境", "失败用例均在文件写入完成前执行断言", 4.5]],
    ],
  ],
  209: [
    [
      "分析",
      "移动端从访问到提交的转化率下降了 8 个百分点。",
      [
        ["查看访问漏斗", "注册页 · 最近一周", "访问量持平，提交按钮点击量下降", 2.6],
        ["核对数据来源", "表单提交记录", "未连接表单数据，暂时无法确定原因", 1.1],
      ],
    ],
  ],
  208: [
    [
      "审阅",
      "已比对新旧两份合同的商业条款。",
      [["对比版本", "合同模板 · 第三版与第四版", "付款周期、开票时间和验收期限有变更", 3.2]],
    ],
  ],
};
function Trace({ step }: { step: Step }) {
  const [label, input, result, time] = step;
  const Icon = /读取|变更/.test(label) ? CodeLinear : /写入|核对/.test(label) ? DocumentTextLinear : ChartSquareLinear;
  return (
    <ToolCall
      name={label}
      icon={<Icon size={14} />}
      status="success"
      args={input}
      result={result}
      duration={Math.round(time * 1000)}
      size="sm"
      className="max-w-[300px] [&>button]:min-h-9"
    />
  );
}
export function Metrics() {
  return (
    <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[
        ["合并请求", "47", "+12%"],
        ["交付周期", "1.8 天", "−0.6 天"],
        ["发布次数", "31", "+5"],
        ["错误率", "0.4%", "−0.2%"],
      ].map(([key, value, delta]) => (
        <div key={key} className="rounded-lg border border-fg-grey-100 p-3">
          <p className="text-xs text-fg-grey-700">{key}</p>
          <strong className="mr-2 text-lg font-medium">{value}</strong>
          <span className="text-xs text-fg-green-600">{delta}</span>
        </div>
      ))}
    </div>
  );
}
export function Detail({
  task,
  folded,
  back,
  open,
  go,
  suggest,
  update,
  children,
}: {
  task: Task;
  folded: boolean;
  back: () => void;
  open: (s: string) => void;
  go: (s: string) => void;
  suggest: (s: string) => void;
  update: (t: Task) => void;
  children: ReactNode;
}) {
  const [copied, set] = useState("");
  const done = task.status === "已完成",
    waiting = task.status === "待确认";
  const rollback = task.id === 212;
  const finish = () =>
    update({
      ...task,
      status: "已完成",
      time: "刚刚",
      turns: [
        ...task.turns,
        {
          question: rollback ? "确认模拟回滚" : "继续整理已有信息",
          answer: rollback
            ? "模拟回滚已完成，示例错误率恢复至 0.4%。未操作真实环境。"
            : "已将现有访问数据整理为阶段性结论，表单提交记录仍需补充。",
          scope: "本地模拟",
        },
      ],
    });
  return (
    <>
      <Bar folded={folded} title={task.title} back={[task.project === "个人空间" ? "任务" : task.project, back]}>
        <Button
          variant="unstyled"
          className="hidden items-center gap-1 text-xs text-fg-grey-700 sm:flex"
          onClick={() => open("上下文")}
        >
          <CodeLinear size={14} /> FN-{task.id}
        </Button>
        <Button variant="unstyled" className="text-xs text-fg-grey-700 hover:text-foreground" onClick={() => go("")}>
          返回输入
        </Button>
        <Popover
          width="192px"
          align="end"
          className="p-1"
          trigger={
            <Button
              variant="unstyled"
              aria-label="更多操作"
              className="grid size-7 place-items-center rounded-md hover:bg-fg-grey-100"
            >
              <MenuDotsBold size={15} />
            </Button>
          }
        >
          {(dismiss) => (
            <>
              {["复制链接", "询问助手", "重新运行", "保存为技能", "删除任务"].map((name, i) => (
                <Button
                  variant="unstyled"
                  key={name}
                  className={cn(
                    "block h-8 w-full rounded-md px-2 text-left text-[13px] hover:bg-fg-grey-100",
                    i === 4 && "text-fg-red",
                  )}
                  onClick={async () => {
                    if (!i) {
                      try {
                        await navigator.clipboard.writeText(location.href);
                        set("已复制");
                      } catch {
                        set("请从地址栏复制链接");
                      }
                      return;
                    }
                    dismiss();
                    if (i === 1) suggest("请解释这项任务的结论。");
                    else if (i === 2) go("repeat/" + task.id);
                    else open(name);
                  }}
                >
                  {!i && copied ? copied : name}
                </Button>
              ))}
            </>
          )}
        </Popover>
      </Bar>
      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        <article className="mx-auto max-w-2xl pt-10 pb-7 text-sm leading-[22px]">
          <h1 className="break-all text-[22px] font-medium leading-8 tracking-tight">{task.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-grey-700">
            <span className={waiting ? "text-fg-yellow-800" : !done ? "text-fg-red" : ""}>{task.status}</span>· {task.time}{" "}
            {task.skill && <span>· ✧ {task.skill}</span>} ·{" "}
            <Button variant="unstyled" onClick={() => open("上下文")} className="hover:text-foreground">
              查看任务上下文 ›
            </Button>
          </div>
          {task.turns.map(({ question, answer, scope }, i) => {
            const stages: Stage[] = (!i && traces[task.id]) || [
              ["整理需求", "已按当前任务的范围整理输入和可用资料。", [["核对上下文", scope, question, 0.6]]],
            ];
            return (
              <section key={i} className="mt-7 space-y-6">
                <AgentMessage role="user" className="[&>div]:rounded-xl [&>div]:text-[13px] [&>div]:leading-5">
                  {question}
                </AgentMessage>
                <AgentMessage role="assistant" className="[&>div:last-child>div]:gap-5">
                  {stages.map(([name, summary, steps], j) => (
                    <div key={name}>
                      <p className="mb-1 text-xs text-fg-grey-700">
                        {j > 0 && <span className="text-fg-grey-600">{stages[j - 1][0]} → </span>}
                        {name}
                      </p>
                      <p>{summary}</p>
                      <div className="mt-2.5 space-y-1.5">
                        {steps.map((step) => (
                          <Trace key={step[0]} step={step} />
                        ))}
                      </div>
                    </div>
                  ))}
                  {(!rollback || i > 0) && (
                    <div>
                      <p className="mb-1 text-xs text-fg-grey-700">{stages.at(-1)?.[0]} → 结果</p>
                      <p className="whitespace-pre-wrap break-all">{answer}</p>
                      {!i && task.id === 213 && <Metrics />}
                    </div>
                  )}
                </AgentMessage>
              </section>
            );
          })}
          {!done ? (
            <div className="mt-4">
              <ConfirmCard
                key={task.status}
                title={rollback ? "模拟回滚到 v2.41.0？" : "是否先按现有资料整理结论？"}
                body={waiting ? "仅更新示例任务，不会操作真实环境。" : "任务已暂停，可以继续或补充信息。"}
                confirmLabel={rollback ? "确认回滚" : "继续任务"}
                cancelLabel={waiting ? "暂不处理" : "补充信息"}
                onConfirm={finish}
                onCancel={() => (waiting ? update({ ...task, status: "已暂停" }) : suggest("补充信息："))}
              />
            </div>
          ) : (
            <ArtifactCard
              title={task.title}
              meta="查看产物"
              variant="row"
              className="mt-5"
              onOpen={() => open("产物/" + task.id)}
            />
          )}
          {children}
        </article>
      </div>
    </>
  );
}
