"use client";
import { NativeInput, NativeSelect, NativeTable, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, cn } from "@aideui/core";
import { ChatWorkspace, FileTabs, useFiles } from "../_workspace";

const points = ["轻盈透气", "耐磨防泼水", "可折叠收纳"];
const assets = ["产品说明", "投放数据", "素材文件夹"];
const channels = ["小红书", "抖音", "朋友圈"];
const copy = [
  "让风穿过衣料，徒步一整天也轻松。",
  "山路有枝叶，阵雨来得快，一件外套从容应对。",
  "收进背包侧袋，下一站说走就走。",
];
export default function Agents() {
  const [panel, show] = useState(false);
  const tabs = useFiles("任务简报");
  const [point, choose] = useState("");
  const [audience, setAudience] = useState("周末轻徒步爱好者");
  const [selected, set] = useState(channels.slice(0, 2));
  const [auto, mode] = useState(false);
  const [note, edit] = useState("");
  const [request, send] = useState("");
  const [stage, update] = useState<"draft" | "approval" | "ready">("draft");
  const ready = stage === "ready";
  const reset = () => update("draft");
  function generate() {
    if (!point || !audience.trim() || !selected.length) return;
    if (auto || stage === "approval") {
      update("ready");
      tabs.open("广告文案");
      show(true);
    } else update("approval");
  }
  function pick(value: string) {
    choose(value);
    reset();
  }
  const options = (
    <div className="flex flex-wrap gap-2">
      {points.map((p) => (
        <Button variant="unstyled"
          key={p}
          type="button"
          aria-pressed={point === p}
          className="cursor-pointer rounded-lg border border-fg-grey-200 px-3 py-2 aria-pressed:border-fg-blue aria-pressed:text-fg-blue"
          onClick={() => pick(p)}
        >
          {p}
        </Button>
      ))}
    </div>
  );
  const files = (
    <div className="space-y-1">
      {assets.map((name, i) => (
        <Button variant="unstyled"
          key={name}
          type="button"
          className="flex w-full cursor-pointer items-center justify-between rounded-lg bg-background p-3 text-left hover:text-fg-blue"
          onClick={() => tabs.open(name)}
        >
          {name}
          <span className="text-xs text-fg-grey-600">{["文档", "表格", "2 项"][i]}</span>
        </Button>
      ))}
    </div>
  );
  const brief = (
    <div className="space-y-5">
      <div className="rounded-xl border border-fg-grey-200 bg-background p-4">
        <strong>山野系列 · 防晒外套</strong>
        <p className="mt-1 text-xs text-fg-grey-600">春夏新品推广</p>
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">核心卖点</legend>
        {options}
      </fieldset>
      <label className="block">
        目标受众
        <NativeInput
          className="mt-2 w-full rounded-lg border border-fg-grey-200 bg-background p-2"
          value={audience}
          onChange={(e) => {
            setAudience(e.target.value);
            reset();
          }}
        />
      </label>
      <fieldset>
        <legend className="mb-2">投放渠道</legend>
        {channels.map((c) => (
          <label key={c} className="flex cursor-pointer items-center justify-between py-1.5">
            {c}
            <NativeInput
              type="checkbox"
              checked={selected.includes(c)}
              onChange={(e) => {
                set(e.target.checked ? [...selected, c] : selected.filter((x) => x !== c));
                reset();
              }}
            />
          </label>
        ))}
      </fieldset>
      <div>
        <h3 className="mb-2">品牌资料</h3>
        {files}
      </div>
      {stage === "approval" && <p role="status">请确认以上卖点、受众和渠道，批准后生成本地文案。</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{auto ? "自动生成" : "请求审批"}</span>
        <Button disabled={!point || !selected.length || !audience.trim()} onClick={generate}>
          {stage === "approval" ? "批准并生成" : "生成广告"}
        </Button>
      </div>
      {stage === "approval" && (
        <Button variant="secondary" onClick={reset}>
          取消审批
        </Button>
      )}
    </div>
  );
  return (
    <ChatWorkspace
      title="创意团队"
      label="工作区"
      open={panel}
      toggle={show}
      panel={
        <>
          <FileTabs {...tabs} add={() => tabs.open("打开资料")} />
          {tabs.current === "任务简报" ? (
            brief
          ) : tabs.current === "产品说明" ? (
            <article className="space-y-3 leading-6">
              <h2 className="font-semibold">山野系列</h2>
              <p>轻量梭织面料，背部透气开口。衣身可收纳进右侧拉链袋，适合城市通勤和轻徒步。</p>
            </article>
          ) : tabs.current === "投放数据" ? (
            <NativeTable caption="渠道表现" className="w-full text-left tabular-nums">
              <thead>
                <tr>
                  <th>渠道</th>
                  <th>浏览</th>
                  <th>收藏</th>
                </tr>
              </thead>
              <tbody>
                {channels.map((c, i) => (
                  <tr key={c}>
                    <td className="py-3">{c}</td>
                    <td>{[8250, 7290, 4300][i]}</td>
                    <td>{[264, 180, 92][i]}</td>
                  </tr>
                ))}
              </tbody>
            </NativeTable>
          ) : tabs.current === "广告文案" ? (
            ready ? (
              <div className="space-y-4">
                <p>
                  面向{audience} · {point}
                </p>
                {selected.map((c) => (
                  <article key={c} className="rounded-xl bg-background p-4 leading-6">
                    <strong>{c}</strong>
                    <p>
                      {["周末去哪儿？", "出发前，试试这件山野外套。", "和朋友一起走进山野。"][channels.indexOf(c)]}
                      {copy[points.indexOf(point)]}
                    </p>
                    {request && <p className="mt-2 text-xs text-fg-grey-600">创意要求 · {request}</p>}
                  </article>
                ))}
              </div>
            ) : (
              <p>简报已更新，请重新生成。</p>
            )
          ) : (
            <div>
              <h2 className="mb-3 font-semibold">{tabs.current === "素材文件夹" ? "快速查看" : "打开资料"}</h2>
              {tabs.current === "素材文件夹" ? (
                <div className="grid grid-cols-2 gap-2">
                  {["山脊", "林间"].map((name, i) => (
                    <figure key={name} className="rounded-lg bg-background p-2">
                      <svg
                        viewBox="0 0 120 90"
                        aria-label={name}
                        className={cn("rounded-lg bg-fg-grey-100", i ? "text-fg-green-500" : "text-fg-blue")}
                      >
                        <circle cx="86" cy="25" r="10" fill="currentColor" opacity=".5" />
                        <path
                          d={i ? "M0 90L25 26L51 90L78 10L120 90Z" : "M0 90L56 23L76 49L100 34L120 90Z"}
                          fill="currentColor"
                        />
                      </svg>
                      <figcaption>{name}.svg</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                files
              )}
            </div>
          )}
        </>
      }
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-auto p-5 leading-6">
        <p className="ml-auto w-fit rounded-xl bg-fg-grey-100 px-4 py-2">为山野系列准备春夏广告。</p>
        <h2 className="font-semibold">创意统筹</h2>
        <p>品牌资料和投放数据已经整理好了。想让大家先记住哪一个卖点？</p>
        {options}
        <div className="space-y-2 rounded-xl border border-fg-grey-100 p-4">
          {["品牌研究", "受众分析", "文案策划"].map((name, i) => (
            <p key={name} className="flex justify-between gap-2">
              <span>{name}</span>
              <span className="text-fg-grey-600">
                {i === 0 || ready
                  ? "已完成"
                  : i === 1
                    ? point
                      ? "已定位受众"
                      : "分析中"
                    : stage === "approval"
                      ? "等待审批"
                      : point
                        ? "整理思路中"
                        : "等待卖点"}
              </span>
            </p>
          ))}
        </div>
        {request && <p className="ml-auto w-fit rounded-lg bg-fg-grey-100 p-3 break-all">{request}</p>}
        <div aria-live="polite">
          {point && (
            <p>
              已将「{point}」写入任务简报。{ready ? "文案已生成。" : "核对投放渠道后即可生成广告。"}
            </p>
          )}
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            tabs.select(ready ? "广告文案" : "任务简报");
            show(true);
          }}
        >
          {ready ? "查看文案" : "查看简报"}
        </Button>
      </div>
      <form
        className="m-4 rounded-xl border border-fg-grey-200 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          send(note.trim());
          edit("");
          reset();
        }}
      >
        <NativeTextArea
          aria-label="补充要求"
          placeholder="补充创意要求"
          className="w-full resize-none"
          value={note}
          onChange={(e) => edit(e.target.value)}
        />
        <div className="flex items-center justify-between">
          <NativeSelect
            aria-label="审批模式"
            value={auto ? "auto" : "ask"}
            onChange={(e) => {
              mode(e.target.value === "auto");
              reset();
            }}
          >
            <option value="ask">请求审批</option>
            <option value="auto">自动生成</option>
          </NativeSelect>
          <Button type="submit" size="sm" disabled={!note.trim()}>
            发送
          </Button>
        </div>
      </form>
    </ChatWorkspace>
  );
}
