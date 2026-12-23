"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TabBar } from "@aideui/core";
import { ArrowRightLinear } from "@aideui/core/icons";
import { CodeBlock } from "../components/_api-table";
import { AGENT_DEMOS } from "./_kit/_agent-entries";
import { AgentGroupDemo } from "./_kit/_agent-group-demo";
import { AgentActivityLogPreview, AgentBoardPreview, AgentCrewPreview } from "./_kit/_team-demos";
import { AgentFleetPreview, AgentIssueStackPreview } from "./_kit/_fleet-demos";
import { AgentGraphPreview, AgentHandoffPreview, AgentLanesPreview } from "./_kit/_routing-demos";
import { AgentSequencePreview, AgentStateMachinePreview, AgentTimingPreview } from "./_kit/_flow-diagram-demos";
import { IntegrationPickerDemo, IntegrationSettingsDemo } from "./_kit/_integration-demos";
import { FallbackChainDemo, InferenceTraceDemo, JudgeBracketDemo, LatencyRangeDemo } from "./_kit/_diagnostic-chart-demos";
import { CriticalPathDemo, BillingSchedulePreview, CostWaterfallPreview, ExperimentCardDemo } from "./_kit/_cost-demos";
import { AgentTaskCardPreview } from "./_kit/_agent-task-card-demo";
import { ContextCompactionDemo, ContextMapDemo, ReactionBarDemo } from "./_kit/_session-demos";
import { ModelUsageDemo, CompactBreakdownPreview, ConflictRadarDemo, KpiChartDemo } from "./_kit/_metrics-demos";
import { CommentThreadDemo, CommentsPanelDemo, ComputerUsePreview, ContextRelayPreview } from "./_kit/_collaboration-demos";
import { ModelPullDemo, ModelRouterDemo, ModelFitDemo, MeteringChartDemo } from "./_kit/_model-operations-demos";
import { PromptHistoryDemo, ModelPickerDemo, MessageActionsDemo } from "./_kit/_choice-demos";
import { ProjectTaskCardDemo, MemoryGraphDemo, MemoryPanelDemo } from "./_kit/_memory-controls-demos";
import { AgentIslandDemo, CacheFlowDemo, ModelCascadeDemo, ConfidenceGatePreview, MailComposeDemo } from "./_kit/_automation-flow-demos";
import { ExtractionReviewDemo, CaseModelPreview, FlowBuilderDemo } from "./_kit/_workflow-demos";
import { AgentTimeSplitPreview, BeliefTrailPreview, BreakdownChartPreview, CommitTrailPreview } from "./_kit/_diagnostics-demos";
import { AgentRouterPreview, AgentWorkbenchPreview, CollaborationStreamPreview } from "./_kit/_support-demos";
import { AgentMonitorPreview, AgentRecapPreview, AgentTaskQueuePreview } from "./_kit/_operations-demos";
import { AgentFlameGraphPreview, AgentMetroMapPreview, AgentOverlapMapPreview, AgentQueuePreview } from "./_kit/_network-demos";
import { AgentCursorsPreview, AgentFindingsPreview } from "./_kit/_review-demos";
import { AgentBranchesPreview, AgentConsensusPreview, AgentFinderPreview } from "./_kit/_parallel-demos";
import { VoiceSessionPreview } from "./_kit/_session-demos";
import { ToolAccessMapDemo, WorkflowRunTimelinePreview, WorkspaceTreePreview } from "./_kit/_access-demos";
import { AgentLoopPreview, AgentMailroomPreview, AgentOrgChartPreview } from "./_kit/_team-flow-demos";
import { ApprovalPartsDemo, PartsDemo, ArtifactDemo, ConversationDemo } from "./_kit/_conversation-demo";
import { ChangeSummaryDemo, DecisionInboxDemo, DecisionTreeDemo, QuestionDemo, HarnessCardsDemo, WelcomeDemo, PanelDemo, ConversationListDemo, ComposerPartsBuildDemo, CitedAnswerDemo, ApprovalDemo, AIAnswerDemo, AgentComposerDemo, CheckpointsDemo, ReasoningDemo, ThreatModelDemo, ScheduledRunsDemo, SelfReviewLoopDemo, ReviewCenterDemo, PlanVsActualDemo, ProgressTrackerDemo, AgentPlanPreview, AgentRoadmapPreview, AgentSteeringPreview, AgentTrailPreview, AgentTreePreview, ApprovalGatesPreview, AutonomyPreview, AwaySummaryPreview, BlockedOnYouPreview, ContextUsagePreview, DecisionCardDemo, DecisionLoopDemo, DecisionPipelineDemo, DecisionTableDemo, DiffTimelineDemo, GuardrailFunnelDemo, InlineDiffDemo, InboxPreview, LedgerPreview, TracePreview } from "./_kit/_kit-demos";
import { DropzoneDemo, EmailDraftDemo, ResearchDemo } from "./_kit/_research-demos";
import { TrendChartDemo, UsageMeterDemo, RunWindowDemo } from "./_kit/_monitoring-demos";
import { RunTransitDemo, RerankListDemo, RateLimitPlannerDemo, ParallelAttemptsDemo } from "./_kit/_execution-demos";
import { RunningNowDemo, SplitterDemo } from "./_kit/_run-workspace-demos";
import { RunControlsDemo, ReasoningSummaryDemo, ResponseStreamDemo } from "./_kit/_response-demos";
import { RewindBranchesDemo, RootCauseTreeDemo, PetriNetDemo, RepoMapDemo } from "./_kit/_graph-review-demos";
import { PromptLibraryDemo, PermissionRequestDemo, FeedbackMemoryDemo } from "./_kit/_memory-demos";
import { AgentSwimlaneCardDemo } from "./_kit/_agent-swimlane-card-demo";
import { DelegateBoardDemo, FanOutGridDemo, HandoffRelayDemo, HandoffRequestDemo, HandoffSwimlanesDemo } from "./_kit/_dispatch-demos";
import { ToolCallLensDemo } from "./_kit/_lens-demo";
import { ToolActivityDemo, TokenForecastDemo, TokenBudgetDemo, TokenFlowDemo, TaintFlowDemo, ToolCallsNetworkPreview } from "./_kit/_usage-review-demos";
import { WritingAssistantDemo, TipsPanelDemo, SetupGuideDemo } from "./_kit/_onboarding-demos";
import { ToastProviderDemo, StatCardDemo, SourceMapDemo } from "./_kit/_evidence-demos";
import { AgentDiffTableDemo, AgentFlowchartDemo, ContextCardsDemo, InsightCardsDemo, AgentCodeBlockDemo, StreamingAnswerDocDemo, RecommendationDemo, CommandSearchPreview, ToolCallPreview } from "./_kit/_inline-demos";
import { GALLERY_PREVIEWS } from "./_kit/_gallery-previews";
import { AGENT_ENTRIES, AGENT_GROUPS, AGENT_PURPOSE, type AgentEntryMeta } from "./_kit/_agent-meta";
import { HeroRun } from "./scenarios/_scenarios";

const SETUP = [
  { title: "装包", code: `pnpm add @aideui/agent zod` },
  {
    title: "服务端接口",
    code: `// app/api/agent/route.ts
import { createAgentHandler, createOpenAICompatible } from "@aideui/agent/server";

const provider = createOpenAICompatible({ name: "my-agent", baseURL: process.env.AGENT_BASE_URL!, apiKey: process.env.AGENT_API_KEY! });

export const POST = createAgentHandler({ model: provider("qwen3.8-flash"), instructions: "你是「示例后台」的助手。" });`,
  },
  {
    title: "放上助手",
    code: `"use client";
import { AideAgent } from "@aideui/agent";

export function Assistant() {
  return <AideAgent endpoint="/api/agent" title="问助手" operate />;
}`,
  },
];

const PREVIEW_WIDTH = 600;
// Center short cards without the bottom fade used for long, cropped demos.
const THUMBNAILS: Record<string, [width: number, height: number]> = {
  "ai-answer": [640, 518],
  "chat-input-bar": [680, 173],
  "writing-assistant": [380, 401],
  "approval": [420, 298],
  "agent-island": [360, 36],
  "cache-flow": [772, 486],
  "agent-recap": [804, 532],
  "agent-roadmap": [772, 464],
  "agent-router": [760, 656],
  "agent-sequence": [760, 694],
  "agent-state-machine": [804, 452],
  "agent-steering": [460, 408],
  "agent-task-queue": [360, 406],
  "agent-time-split": [500, 202],
  "agent-timing": [720, 462],
  "approval-gates": [560, 565],
  "autonomy-selector": [432, 400],
  "away-summary": [600, 474],
  "belief-trail": [620, 332],
  "billing-schedule": [605, 355],
  "blocked-on-you": [760, 262],
  "agent-task-card": [360, 294],
  "breakdown-chart": [560, 650],
  "case-model": [756, 400],
  "change-summary": [480, 236],
  "collaboration-stream": [756, 636],
  "command-search": [600, 448],
  "comment-thread": [420, 381],
  "comments-panel": [400, 395],
  "commit-trail": [440, 344],
  "compact-breakdown": [360, 348],
  "computer-use": [600, 416],
  "confidence-gate": [772, 300],
  "conflict-radar": [560, 464],
  "context-compaction": [460, 369],
  "context-map": [680, 342],
  "context-relay": [720, 396],
  "context-usage": [360, 361],
  "cost-waterfall": [756, 241],
  "critical-path": [756, 449],
  "decision-card": [600, 438],
  "decision-inbox": [440, 269],
  "decision-loop": [772, 440],
  "decision-pipeline": [772, 372],
  "decision-table": [756, 550],
  "decision-tree": [756, 537],
  "deep-research-progress": [756, 477],
  "delegate-board": [756, 422.5],
  "diff-timeline": [580, 512],
  "dropzone": [520, 198],
  "email-draft": [520, 318],
  "experiment-card": [340, 320],
  "extraction-review": [756, 390],
  "inference-trace": [580, 370],
  "inline-diff": [520, 219],
  "integration-settings": [560, 403],
  "judge-bracket": [680, 723],
  "latency-range": [500, 202],
  "mail-compose": [560, 363],
  "memory-panel": [400, 481],
  "message-actions": [400, 201],
  "plan-vs-actual": [756, 345],
  "progress-tracker": [380, 254],
  "prompt-history": [580, 138],
  "prompt-library": [620, 294],
  "rate-limit-planner": [760, 472],
  "project-task-card": [320, 283],
  "parallel-attempts": [720, 244],
  "permission-request": [420, 428],
  "reaction-bar": [310, 38],
  "reasoning-summary": [420, 308],
  "running-now": [340, 390],
  "scheduled-runs": [804, 550],
  "run-controls": [520, 390],
  "run-transit": [500, 202],
  "run-window": [500, 202],
  "review-center": [756, 601],
  "rewind-branches": [772, 365],
  "root-cause-tree": [680, 488],
  "rerank-list": [528, 440],
  resizable: [580, 340],
  "response-stream": [520, 330],
  "repo-map": [720, 408],
  "petri-net": [756, 363],
  "model-pull": [520, 354],
  "model-router": [480, 564],
  "model-usage": [560, 439],
  "model-cascade": [804, 468],
  "model-fit": [520, 306],
  "model-picker": [360, 480],
  "metering-chart": [520, 299],
  "memory-graph": [760, 624],
  "kpi-chart": [440, 293],
  "integration-picker": [660, 444],
  "guardrail-funnel": [520, 513],
  "handoff-request": [360, 116],
  "handoff-relay": [400, 408],
  "agent-swimlane-card": [360, 252],
  "handoff-swimlanes": [804, 418],
  "fan-out-grid": [756, 190],
  "feedback-memory": [680, 392],
  "flow-builder": [620, 492],
  "fallback-chain": [740, 352],
  "agent-trail": [360, 262],
  "agent-tree": [760, 548],
  "agent-workbench": [804, 308],
  "agent-overlap-map": [720, 433],
  "agent-plan": [440, 430],
  "agent-queue": [756, 540],
  "agent-metro-map": [804, 566],
  "agent-monitor": [340, 248],
  "agent-org-chart": [804, 496],
  "change-ledger": [640, 492],
  "agent-loop": [838, 499],
  "agent-mailroom": [756, 440],
  "agent-inbox": [718, 328],
  "agent-issue-stack": [360, 288],
  "agent-lanes": [760, 293],
  "agent-fleet": [616, 452],
  "agent-graph": [756, 548],
  "agent-handoff": [804, 452],
  "agent-finder": [804, 440],
  "agent-findings": [640, 453],
  "agent-flame-graph": [756, 367],
  "agent-consensus": [640, 320],
  "agent-group": [340, 317],
  "agent-crew": [760, 500],
  "agent-cursors": [700, 654],
  "agent-activity-log": [560, 401],
  "agent-board": [772, 434],
  "agent-branches": [772, 417],
  "recommendation-card": [440, 147],
  "agent-checkpoints": [480, 198],
  reasoning: [440, 305],
  "setup-guide": [320, 299],
  "self-review-loop": [600, 261],
  "source-map": [772, 314],
  "stat-card": [640, 368],
  "taint-flow": [830, 570],
  "threat-model": [756, 342],
  "tips-panel": [720, 423],
  toaster: [324, 264],
  "token-budget": [500, 202],
  "token-flow": [756, 538],
  "token-forecast": [568, 482],
  "tool-access-map": [680, 369],
  "tool-activity": [500, 202],
  "tool-call": [460, 282],
  "tool-call-lens": [728, 520],
  "tool-calls-network": [756, 519],
  "trace-waterfall": [756, 583],
  "question": [600, 276],
  "choice-card": [600, 234],
  "tool-approval": [420, 346],
  "agent-parts": [460, 466],
  "streaming-answer": [640, 391],
  "context-cards": [440, 422],
  "insight-cards": [440, 296],
  "agent-code-block": [480, 364],
  "agent-diff-table": [520, 236],
  "agent-flowchart": [620, 492],
  composer: [680, 236],
  conversation: [420, 381],
  "cited-answer": [440, 634],
  "agent-welcome": [440, 474],
  "agent-panel": [400, 216],
  "conversation-list": [580, 396],
  "artifact-card": [360, 294],
  "trend-chart": [580, 408],
  "usage-meter": [460, 478],
  "voice-session": [480, 517],
  "workflow-run-timeline": [756, 437],
  "tree-view": [360, 380],
};

// Show the completed example even when the gallery card is off screen.
const STATIC_PREVIEWS: Record<string, () => React.ReactNode> = {
  "agent-recap": AgentRecapPreview,
  "agent-roadmap": AgentRoadmapPreview,
  "agent-router": AgentRouterPreview,
  "agent-sequence": AgentSequencePreview,
  "agent-state-machine": AgentStateMachinePreview,
  "agent-steering": AgentSteeringPreview,
  "agent-task-queue": AgentTaskQueuePreview,
  "agent-time-split": AgentTimeSplitPreview,
  "agent-timing": AgentTimingPreview,
  "approval-gates": ApprovalGatesPreview,
  "autonomy-selector": AutonomyPreview,
  "away-summary": AwaySummaryPreview,
  "belief-trail": BeliefTrailPreview,
  "billing-schedule": BillingSchedulePreview,
  "blocked-on-you": BlockedOnYouPreview,
  "agent-task-card": AgentTaskCardPreview,
  "breakdown-chart": BreakdownChartPreview,
  "case-model": CaseModelPreview,
  "collaboration-stream": CollaborationStreamPreview,
  "comment-thread": () => <CommentThreadDemo preview />,
  "comments-panel": () => <CommentsPanelDemo preview />,
  "command-search": CommandSearchPreview,
  "commit-trail": CommitTrailPreview,
  "compact-breakdown": CompactBreakdownPreview,
  "computer-use": ComputerUsePreview,
  "confidence-gate": ConfidenceGatePreview,
  "conflict-radar": () => <ConflictRadarDemo preview />,
  "context-compaction": () => <ContextCompactionDemo preview />,
  "context-map": () => <ContextMapDemo preview />,
  "context-relay": ContextRelayPreview,
  "context-usage": ContextUsagePreview,
  "cost-waterfall": CostWaterfallPreview,
  "decision-card": () => <DecisionCardDemo preview />,
  "decision-loop": () => <DecisionLoopDemo preview />,
  "decision-pipeline": () => <DecisionPipelineDemo preview />,
  "decision-table": () => <DecisionTableDemo preview />,
  "deep-research-progress": () => <ResearchDemo preview />,
  "email-draft": () => <EmailDraftDemo preview />,
  "delegate-board": () => <DelegateBoardDemo preview />,
  "diff-timeline": () => <DiffTimelineDemo preview />,
  "dropzone": () => <DropzoneDemo preview />,
  "experiment-card": () => <ExperimentCardDemo preview />,
  "inference-trace": () => <InferenceTraceDemo preview />,
  "inline-diff": () => <InlineDiffDemo preview />,
  "integration-settings": () => <IntegrationSettingsDemo preview />,
  "judge-bracket": () => <JudgeBracketDemo preview />,
  "latency-range": () => <LatencyRangeDemo preview />,
  "mail-compose": () => <MailComposeDemo preview />,
  "memory-panel": () => <MemoryPanelDemo preview />,
  "message-actions": () => <MessageActionsDemo preview />,
  "plan-vs-actual": () => <PlanVsActualDemo preview />,
  "progress-tracker": () => <ProgressTrackerDemo preview />,
  "prompt-history": PromptHistoryDemo,
  "prompt-library": PromptLibraryDemo,
  "rate-limit-planner": () => <RateLimitPlannerDemo preview />,
  "project-task-card": () => <ProjectTaskCardDemo preview />,
  "parallel-attempts": () => <ParallelAttemptsDemo preview />,
  "permission-request": () => <PermissionRequestDemo preview />,
  "reaction-bar": ReactionBarDemo,
  "reasoning-summary": () => <ReasoningSummaryDemo preview />,
  "stat-card": () => <StatCardDemo preview />,
  "taint-flow": () => <TaintFlowDemo preview />,
  toaster: () => <ToastProviderDemo preview />,
  "token-budget": () => <TokenBudgetDemo preview />,
  "token-flow": () => <TokenFlowDemo preview />,
  "token-forecast": () => <TokenForecastDemo preview />,
  "tool-access-map": () => <ToolAccessMapDemo preview />,
  "tool-activity": () => <ToolActivityDemo preview />,
  "agent-checkpoints": () => <CheckpointsDemo preview />,
  reasoning: () => <ReasoningDemo preview />,
  "threat-model": () => <ThreatModelDemo preview />,
  "tips-panel": () => <TipsPanelDemo preview />,
  "cited-answer": () => <CitedAnswerDemo preview />,
  conversation: () => <ConversationDemo preview />,
  composer: () => <ComposerPartsBuildDemo preview />,
  "agent-welcome": () => <WelcomeDemo preview />,
  "agent-panel": () => <PanelDemo preview />,
  "conversation-list": () => <ConversationListDemo preview />,
  "artifact-card": () => <ArtifactDemo preview />,
  question: () => <QuestionDemo preview />,
  "choice-card": () => <HarnessCardsDemo preview />,
  "tool-approval": () => <ApprovalPartsDemo preview />,
  "agent-parts": () => <PartsDemo preview />,
  "streaming-answer": () => <StreamingAnswerDocDemo preview />,
  "context-cards": () => <ContextCardsDemo preview />,
  "insight-cards": () => <InsightCardsDemo preview />,
  "agent-code-block": () => <AgentCodeBlockDemo preview />,
  "agent-diff-table": () => <AgentDiffTableDemo preview />,
  "agent-flowchart": () => <AgentFlowchartDemo preview />,
  "extraction-review": () => <ExtractionReviewDemo preview />,
  "critical-path": () => <CriticalPathDemo preview />,
  "change-summary": () => <ChangeSummaryDemo preview />,
  "decision-inbox": () => <DecisionInboxDemo preview />,
  "decision-tree": () => <DecisionTreeDemo preview />,
  "approval": () => <ApprovalDemo preview />,
  "agent-island": () => <AgentIslandDemo preview />,
  "cache-flow": () => <CacheFlowDemo preview />,
  "chat-input-bar": () => <AgentComposerDemo preview />,
  "writing-assistant": () => <WritingAssistantDemo preview />,
  "ai-answer": () => <AIAnswerDemo preview />,
  "setup-guide": () => <SetupGuideDemo preview />,
  "recommendation-card": () => <RecommendationDemo preview />,
  "source-map": () => <SourceMapDemo preview />,
  "running-now": () => <RunningNowDemo preview />,
  "scheduled-runs": () => <ScheduledRunsDemo preview />,
  "self-review-loop": () => <SelfReviewLoopDemo preview />,
  "run-controls": () => <RunControlsDemo preview />,
  "run-transit": () => <RunTransitDemo preview />,
  "run-window": () => <RunWindowDemo preview />,
  "review-center": () => <ReviewCenterDemo preview />,
  "rewind-branches": () => <RewindBranchesDemo preview />,
  "root-cause-tree": () => <RootCauseTreeDemo preview />,
  "rerank-list": () => <RerankListDemo preview />,
  resizable: SplitterDemo,
  "response-stream": () => <ResponseStreamDemo preview />,
  "repo-map": () => <RepoMapDemo preview />,
  "petri-net": () => <PetriNetDemo preview />,
  "model-pull": () => <ModelPullDemo preview />,
  "model-router": () => <ModelRouterDemo preview />,
  "model-usage": () => <ModelUsageDemo preview />,
  "model-cascade": () => <ModelCascadeDemo preview />,
  "model-fit": () => <ModelFitDemo preview />,
  "model-picker": () => <ModelPickerDemo preview />,
  "metering-chart": () => <MeteringChartDemo preview />,
  "memory-graph": () => <MemoryGraphDemo preview />,
  "kpi-chart": () => <KpiChartDemo preview />,
  "integration-picker": () => <IntegrationPickerDemo preview />,
  "guardrail-funnel": () => <GuardrailFunnelDemo preview />,
  "handoff-request": () => <HandoffRequestDemo preview />,
  "handoff-relay": () => <HandoffRelayDemo preview />,
  "agent-swimlane-card": () => <AgentSwimlaneCardDemo preview />,
  "handoff-swimlanes": () => <HandoffSwimlanesDemo preview />,
  "fan-out-grid": () => <FanOutGridDemo preview />,
  "feedback-memory": () => <FeedbackMemoryDemo preview />,
  "flow-builder": () => <FlowBuilderDemo preview />,
  "fallback-chain": () => <FallbackChainDemo preview />,
  "agent-trail": AgentTrailPreview,
  "agent-tree": AgentTreePreview,
  "agent-workbench": AgentWorkbenchPreview,
  "agent-overlap-map": AgentOverlapMapPreview,
  "agent-plan": AgentPlanPreview,
  "agent-queue": AgentQueuePreview,
  "agent-metro-map": AgentMetroMapPreview,
  "agent-monitor": AgentMonitorPreview,
  "agent-org-chart": AgentOrgChartPreview,
  "change-ledger": LedgerPreview,
  "agent-loop": AgentLoopPreview,
  "agent-mailroom": AgentMailroomPreview,
  "agent-inbox": InboxPreview,
  "agent-issue-stack": AgentIssueStackPreview,
  "agent-lanes": AgentLanesPreview,
  "agent-fleet": AgentFleetPreview,
  "agent-graph": AgentGraphPreview,
  "agent-handoff": AgentHandoffPreview,
  "agent-finder": AgentFinderPreview,
  "agent-findings": AgentFindingsPreview,
  "agent-flame-graph": AgentFlameGraphPreview,
  "agent-consensus": AgentConsensusPreview,
  "agent-group": () => <AgentGroupDemo preview />,
  "agent-crew": AgentCrewPreview,
  "agent-cursors": AgentCursorsPreview,
  "agent-activity-log": AgentActivityLogPreview,
  "agent-board": AgentBoardPreview,
  "agent-branches": AgentBranchesPreview,
  "tool-call": ToolCallPreview,
  "tool-call-lens": () => <ToolCallLensDemo preview />,
  "tool-calls-network": ToolCallsNetworkPreview,
  "trace-waterfall": TracePreview,
  "voice-session": VoiceSessionPreview,
  "workflow-run-timeline": WorkflowRunTimelinePreview,
  "tree-view": WorkspaceTreePreview,
  "trend-chart": () => <TrendChartDemo preview />,
  "usage-meter": () => <UsageMeterDemo preview />,
};

// Live previews mount only once they scroll into view, and scale the demo to the card's width.
function LivePreview({ entry }: { entry: AgentEntryMeta }) {
  const holder = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    const resize = new ResizeObserver(([item]) => setScale(current => (current ? item.contentRect.width / PREVIEW_WIDTH : current)));
    const observer = new IntersectionObserver(([item]) => {
      if (!item.isIntersecting) return;
      setScale(node.clientWidth / PREVIEW_WIDTH);
      resize.observe(node);
      observer.disconnect();
    }, { rootMargin: "200px" });
    observer.observe(node);
    // Background tabs may hold intersection callbacks back; mount anyway after a moment.
    const fallback = setTimeout(() => setScale(current => current || node.clientWidth / PREVIEW_WIDTH), 1500);
    return () => { observer.disconnect(); resize.disconnect(); clearTimeout(fallback); };
  }, []);
  const Custom = GALLERY_PREVIEWS[entry.slug];
  const Demo = STATIC_PREVIEWS[entry.slug] ?? AGENT_DEMOS[entry.slug].demo;
  const thumbnail = THUMBNAILS[entry.slug];
  return (
    <div ref={holder} aria-hidden="true" inert className="pointer-events-none relative h-52 overflow-hidden rounded-lg bg-fg-grey-50">
      {scale > 0 && (Custom ? (
        <div className="flex h-full flex-col justify-center p-4"><Custom /></div>
      ) : thumbnail ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="shrink-0" style={{ width: thumbnail[0], transform: `scale(${Math.min(1, (scale * PREVIEW_WIDTH - 24) / thumbnail[0], 184 / thumbnail[1])})` }}>
            <Demo />
          </div>
        </div>
      ) : (
        <>
          <div className="absolute left-0 top-0 flex origin-top-left justify-center p-6" style={{ width: PREVIEW_WIDTH, transform: `scale(${scale})` }}>
            <Demo />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-fg-grey-50 to-transparent" />
        </>
      ))}
    </div>
  );
}

export function EntryCard({ entry }: { entry: AgentEntryMeta }) {
  const name = entry.title.split(" · ")[0];
  const purpose = AGENT_PURPOSE[entry.slug];
  return (
    <div className="group relative flex flex-col gap-3 rounded-xl border border-fg-grey-200 bg-background p-1.5 transition-colors hover:border-fg-grey-400 focus-within:border-foreground">
      <LivePreview entry={entry} />
      <div className="flex flex-col gap-1 px-2 pb-2">
        <Link href={`/agent/${entry.slug}`} className="flex items-center justify-between gap-2 text-sm font-semibold tracking-fg text-fg-black after:absolute after:inset-0 after:rounded-xl after:content-['']">
          <span className="min-w-0">{name}{purpose && <span className="ml-1.5 inline-block font-normal text-fg-grey-700">{purpose}</span>}</span>
          <ArrowRightLinear size={14} color="var(--fg-grey-500)" className="shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <span className="line-clamp-1 text-[13px] leading-5 text-fg-grey-700">{entry.summary}</span>
      </div>
    </div>
  );
}

const FEATURED = [
  "ai-answer", "composer", "thinking-indicator",
  "agent-group", "latency-range", "memory-graph",
  "mail-compose", "agent-plan", "kpi-chart",
].map(slug => AGENT_ENTRIES.find(entry => entry.slug === slug)!)
  .sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
const categories = ["精选", ...AGENT_GROUPS.map(item => item.title)];

export function AgentHome() {
  const [category, setCategory] = useState(0);
  const [showExample, setShowExample] = useState(false);
  const entries = category === 0 ? FEATURED : AGENT_ENTRIES.filter(entry => entry.group === categories[category]);
  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="agent-library" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
          <div className="flex flex-col gap-2">
            <h1 id="agent-library" className="font-display text-3xl font-semibold tracking-fg text-foreground">AideUI Agent</h1>
            <p className="text-[15px] leading-6 text-fg-grey-700">构建智能体界面，从对话输入到工具调用与任务协作。</p>
          </div>
          <div className="flex items-center gap-5 text-sm font-medium">
            <Link href="/agent/scenarios" className="text-fg-grey-800 hover:text-foreground hover:underline">查看场景</Link>
            <a href="#setup" className="inline-flex h-9 items-center gap-2 rounded-lg bg-foreground px-3.5 text-background hover:opacity-90">接入指南<ArrowRightLinear size={15} /></a>
          </div>
        </div>
        <TabBar
          ariaLabel="组件分类"
          color="black"
          className="max-w-full overflow-x-auto whitespace-nowrap [scrollbar-width:thin] [&_[role=tab]]:shrink-0 [&_[role=tab]]:px-3 xl:[&_[role=tab]]:px-4 [&_.forge-tab-indicator]:bg-foreground"
          tabs={categories.map((label, index) => ({ label, active: index === category }))}
          onChange={setCategory}
        />
        <div key={category} className="forge-fade-up grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map(entry => <EntryCard key={entry.slug} entry={entry} />)}
        </div>
      </section>

      <section id="setup" className="flex scroll-mt-24 flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-3xl font-semibold tracking-fg text-fg-black">三步接入</h2>
          <p className="text-sm leading-6 text-fg-grey-700">已有页头的 <code className="rounded bg-fg-grey-100 px-1 text-[13px]">askAi</code> 入口不用改，打开的就是 AideUI Agent 面板。完整说明见 agent 包的 README。</p>
        </div>
        <details onToggle={event => setShowExample(event.currentTarget.open)} className="border-y border-fg-grey-200 py-4">
          <summary className="cursor-pointer text-sm font-medium text-foreground">运行示例 · 查询退款原因并确认处理</summary>
          {showExample && <div className="mx-auto mt-5 max-w-xl"><HeroRun /></div>}
        </details>
        <ol className="flex flex-col gap-4">
          {SETUP.map((step, index) => (
            <li key={step.title} className="grid gap-3 md:grid-cols-[180px_1fr]">
              <span className="flex items-center gap-3 text-sm font-semibold text-fg-black md:items-start md:pt-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-fg-grey-100 text-sm text-foreground">{index + 1}</span>{step.title}
              </span>
              <CodeBlock code={step.code} />
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { href: "/agent/scenarios", title: "场景", body: "经营分析、退款处理、多步任务、文档写作、后台任务、多智能体协作。" },
          { href: "/agent/motion", title: "动效", body: "逐字淡入、发送与停止、快捷卡片、思考扫光，组件里都已内置。" },
          { href: "/templates/agent", title: "智能体模板", body: "一整套可运行的智能体工作台，配合 12 个 AI 页面组件。" },
        ].map(item => (
          <Link key={item.href} href={item.href} className="group flex flex-col gap-2 rounded-2xl border border-fg-grey-200 bg-background p-5 transition hover:border-fg-grey-300 hover:bg-fg-grey-50">
            <span className="flex items-center justify-between text-sm font-semibold text-fg-black">{item.title}<ArrowRightLinear size={16} color="var(--fg-grey-500)" className="transition-transform group-hover:translate-x-0.5" /></span>
            <span className="text-sm leading-6 text-fg-grey-700">{item.body}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
