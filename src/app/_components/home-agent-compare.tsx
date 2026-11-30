"use client";

import { useState } from "react";
import { AgentParts } from "@forge-ui-official/core";
import type { AgentToolPart } from "@forge-ui-official/core";
import { CheckCircleBold } from "@forge-ui-official/core/icons";

const snapshot = [
  ["select", "优先级", "中", "低 / 中 / 高"],
  ["date", "交付日期", "未填", "可设值"],
  ["table", "成员", "8 行", "排序 · 选行"],
];

const readback = [
  ["预算", "12000"],
  ["优先级", "高"],
  ["负责人", "林晓"],
];

function Snapshot() {
  return (
    <div className="home-bento-card home-bento-snapshot">
      {snapshot.map(([kind, label, value, actions]) => (
        <div key={label}>
          <code>{kind}</code>
          <span>{label}</span>
          <b>{value}</b>
          <small>{actions}</small>
        </div>
      ))}
    </div>
  );
}

function Readback() {
  return (
    <ul className="home-bento-card home-bento-readback">
      {readback.map(([label, value]) => (
        <li key={label}>
          <CheckCircleBold size={16} color="var(--fg-green-500)" aria-hidden="true" />
          <span>{label}</span>
          <b>{value}</b>
        </li>
      ))}
    </ul>
  );
}

function Dots({ count }: { count: number }) {
  return <i aria-hidden="true">{Array.from({ length: count }, (_, index) => <em key={index} />)}</i>;
}

function Calls() {
  return (
    <div className="home-bento-card home-bento-calls">
      <div>
        <span>逐个点选</span>
        <Dots count={16} />
        <b>16</b>
      </div>
      <div data-forge="">
        <span>set_fields</span>
        <Dots count={3} />
        <b>3</b>
      </div>
    </div>
  );
}

function Approval() {
  const [state, setState] = useState<AgentToolPart["state"]>("approval-requested");
  const part: AgentToolPart = {
    type: "tool-click",
    toolCallId: "home-archive",
    state,
    approval: { id: "home-archive", requestReason: "归档「双十二投放」后会从概览移走，需要你确认。" },
  };
  return (
    <div className="home-bento-approval">
      {state === "approval-requested" ? (
        <AgentParts size="sm" parts={[part]} status="ready" onToolApproval={response => setState(response.approved ? "output-available" : "output-denied")} />
      ) : (
        <div className="home-bento-card home-bento-result">
          <p>{state === "output-available" ? "已归档「双十二投放」。" : "好的，「双十二投放」先保留。"}</p>
          <button type="button" onClick={() => setState("approval-requested")}>再看一次</button>
        </div>
      )}
    </div>
  );
}

const tiles = [
  { title: "组件自己报状态", body: "表单和表格把当前值、能做的操作直接交给助手。", visual: <Snapshot /> },
  { title: "一次设好一整组", body: "同一张设置页，调用 16 次变 3 次，token 31k 变 12k。", visual: <Calls /> },
  { title: "要紧的事先问你", body: "归档、删除、提交这类操作，你点了允许才执行。", visual: <Approval /> },
  { title: "改完逐项核对", body: "每个字段写完再读一遍，5 轮测试 5 轮全对。", visual: <Readback /> },
];

export function HomeAgentCompare() {
  return (
    <div className="home-bento">
      {tiles.map(tile => (
        <article key={tile.title} className="home-bento-tile">
          <div className="home-bento-visual">{tile.visual}</div>
          <h3>{tile.title}</h3>
          <p>{tile.body}</p>
        </article>
      ))}
    </div>
  );
}
