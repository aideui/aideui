"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@aideui/core";
import { CopyLinear, CheckCircleLinear, RestartCircleLinear } from "@aideui/core/icons";
import { ToolCallLensDemo } from "./_lens-demo";
import styles from "./stage.module.css";
import { DocExample } from "../../components/_doc-blocks";
import { PreviewBlock } from "../../components/_preview-block";
import type { AgentEntryMeta } from "./_agent-meta";
import {
  CODE_APPROVAL_PARTS, CODE_ARTIFACT, CODE_CODE_BLOCK, CODE_CONTEXT, CODE_CONVERSATION, CODE_DIFF_TABLE, CODE_FLOW,
  CODE_INSIGHT, CODE_PARTS, CODE_RECOMMEND, CODE_SEARCH, CODE_STREAM, KIT_CODE,
} from "./_agent-data";
import { FeedbackMemoryDemo, PermissionRequestDemo, PromptLibraryDemo } from "./_memory-demos";
import { ReasoningSummaryDemo, ResponseStreamDemo, RunControlsDemo } from "./_response-demos";
import { AgentTimeSplitDemo, BeliefTrailDemo, BreakdownChartDemo, CommitTrailDemo } from "./_diagnostics-demos";
import { CompactBreakdownDemo, ConflictRadarDemo, KpiChartDemo, ModelUsageDemo } from "./_metrics-demos";
import { ParallelAttemptsDemo, RateLimitPlannerDemo, RerankListDemo, RunTransitDemo } from "./_execution-demos";
import { RunWindowDemo, TrendChartDemo, UsageMeterDemo } from "./_monitoring-demos";
import { AgentFlameGraphDemo, AgentMetroMapDemo, AgentOverlapMapDemo, AgentQueueDemo } from "./_network-demos";
import { AgentSequenceDemo, AgentStateMachineDemo, AgentTimingDemo } from "./_flow-diagram-demos";
import { BillingScheduleDemo, CostWaterfallDemo, CriticalPathDemo, ExperimentCardDemo } from "./_cost-demos";
import { FallbackChainDemo, InferenceTraceDemo, JudgeBracketDemo, LatencyRangeDemo } from "./_diagnostic-chart-demos";
import { MeteringChartDemo, ModelFitDemo, ModelPullDemo, ModelRouterDemo } from "./_model-operations-demos";
import { PetriNetDemo, RepoMapDemo, RewindBranchesDemo, RootCauseTreeDemo } from "./_graph-review-demos";
import { TaintFlowDemo, TokenBudgetDemo, TokenFlowDemo, TokenForecastDemo, ToolActivityDemo, ToolCallsNetworkDemo } from "./_usage-review-demos";
import { SetupGuideDemo, TipsPanelDemo, WritingAssistantDemo } from "./_onboarding-demos";
import { ContextCompactionDemo, ContextMapDemo, ReactionBarDemo, VoiceSessionDemo } from "./_session-demos";
import { AgentGroupDemo } from "./_agent-group-demo";
import { AgentActivityLogDemo, AgentBoardDemo, AgentCrewDemo } from "./_team-demos";
import { AgentCursorsDemo, AgentFindingsDemo } from "./_review-demos";
import { AgentFleetDemo, AgentIssueStackDemo } from "./_fleet-demos";
import { AgentMonitorDemo, AgentRecapDemo, AgentTaskQueueDemo } from "./_operations-demos";
import { CaseModelDemo, ExtractionReviewDemo, FlowBuilderDemo } from "./_workflow-demos";
import { MemoryGraphDemo, MemoryPanelDemo, ProjectTaskCardDemo } from "./_memory-controls-demos";
import { SplitterDemo, RunningNowDemo } from "./_run-workspace-demos";
import { SourceMapDemo, StatCardDemo, ToastProviderDemo } from "./_evidence-demos";
import { ToolAccessMapDemo, WorkflowRunTimelineDemo, WorkspaceTreeDemo } from "./_access-demos";
import { AgentBranchesDemo, AgentConsensusDemo, AgentFinderDemo } from "./_parallel-demos";
import { AgentGraphDemo, AgentHandoffDemo, AgentLanesDemo } from "./_routing-demos";
import { AgentLoopDemo, AgentMailroomDemo, AgentOrgChartDemo } from "./_team-flow-demos";
import { AgentRouterDemo, AgentWorkbenchDemo, CollaborationStreamDemo } from "./_support-demos";
import { AgentIslandDemo, CacheFlowDemo, ConfidenceGateDemo, MailComposeDemo, ModelCascadeDemo } from "./_automation-flow-demos";
import { AgentTaskCardDemo } from "./_agent-task-card-demo";
import { AgentSwimlaneCardDemo } from "./_agent-swimlane-card-demo";
import { DelegateBoardDemo, FanOutGridDemo, HandoffRelayDemo, HandoffRequestDemo, HandoffSwimlanesDemo } from "./_dispatch-demos";
import { MessageActionsDemo, ModelPickerDemo, PromptHistoryDemo } from "./_choice-demos";
import { IntegrationPickerDemo, IntegrationSettingsDemo } from "./_integration-demos";
import { CommentThreadDemo, CommentsPanelDemo, ComputerUseDemo, ContextRelayDemo } from "./_collaboration-demos";
import { ResearchDemo, DropzoneDemo, EmailDraftDemo } from "./_research-demos";
import { ApprovalPartsDemo, ArtifactDemo, ConversationDemo, PartsDemo } from "./_conversation-demo";
import {
  AgentCodeBlockDemo, AgentDiffTableDemo, AgentFlowchartDemo, CommandSearchDemo,
  ContextCardsDemo, InsightCardsDemo, ToolCallStatesDemo, RecommendationDemo, StreamingAnswerDocDemo,
} from "./_inline-demos";
import {
  AgentComposerDemo, AgentPlanDemo, AgentTrailDemo, DecisionLoopDemo, DecisionPipelineDemo, DecisionTableDemo, DecisionTreeDemo, DiffTimelineDemo, GuardrailFunnelDemo, ProgressTrackerDemo, ScheduledRunsDemo, SelfReviewLoopDemo, ThreatModelDemo, AIAnswerDemo, AgentSteeringDemo, AgentRoadmapDemo, PlanVsActualDemo, ReviewCenterDemo, DecisionCardDemo, ChangeSummaryDemo, DecisionInboxDemo, BlockedOnYouDemo, ApprovalGatesDemo, ApprovalDemo, AutonomyDemo, AwayDemo, CheckpointsDemo, CitedAnswerDemo,
  ComposerPartsBuildDemo, ComposerPartsDemo, ContextDemo, ConversationListDemo, HarnessCardsDemo, InboxDemo, InlineDiffDemo,
  LedgerDemo, PanelDemo, QuestionDemo, ReasoningDemo, ThinkingIndicatorDemo, TraceDemo, TreeDemo, WelcomeDemo,
} from "./_kit-demos";

/** The live demo and code for each entry in _agent-meta.ts, keyed by slug. */
export const AGENT_DEMOS: Record<string, { demo: () => ReactNode; code: string; minHeight: number }> = {
  "chat-input-bar": { demo: AgentComposerDemo, code: KIT_CODE.composerBar, minHeight: 420 },
  composer: { demo: ComposerPartsBuildDemo, code: KIT_CODE.composerParts, minHeight: 380 },
  conversation: { demo: ConversationDemo, code: CODE_CONVERSATION, minHeight: 460 },
  "agent-welcome": { demo: WelcomeDemo, code: KIT_CODE.welcome, minHeight: 200 },
  "agent-panel": { demo: PanelDemo, code: KIT_CODE.panel, minHeight: 120 },
  "conversation-list": { demo: ConversationListDemo, code: KIT_CODE.conversations, minHeight: 580 },
  "artifact-card": { demo: ArtifactDemo, code: CODE_ARTIFACT, minHeight: 260 },
  reasoning: { demo: ReasoningDemo, code: KIT_CODE.reasoning, minHeight: 520 },
  "thinking-indicator": { demo: ThinkingIndicatorDemo, code: KIT_CODE.indicator, minHeight: 120 },
  "tool-call": { demo: ToolCallStatesDemo, code: KIT_CODE.toolCall, minHeight: 580 },
  question: { demo: QuestionDemo, code: KIT_CODE.question, minHeight: 300 },
  "decision-loop": { demo: DecisionLoopDemo, code: KIT_CODE.decisionloop, minHeight: 543 },
  "decision-pipeline": { demo: DecisionPipelineDemo, code: KIT_CODE.decisionpipeline, minHeight: 600 },
  "decision-table": { demo: DecisionTableDemo, code: KIT_CODE.decisiontable, minHeight: 640 },
  "decision-tree": { demo: DecisionTreeDemo, code: KIT_CODE.decisiontree, minHeight: 640 },
  "diff-timeline": { demo: DiffTimelineDemo, code: KIT_CODE.difftimeline, minHeight: 640 },
  "guardrail-funnel": { demo: GuardrailFunnelDemo, code: KIT_CODE.guardrailfunnel, minHeight: 640 },
  "progress-tracker": { demo: ProgressTrackerDemo, code: KIT_CODE.progresstracker, minHeight: 520 },
  "scheduled-runs": { demo: ScheduledRunsDemo, code: KIT_CODE.scheduledruns, minHeight: 640 },
  "self-review-loop": { demo: SelfReviewLoopDemo, code: KIT_CODE.selfreviewloop, minHeight: 520 },
  "threat-model": { demo: ThreatModelDemo, code: KIT_CODE.threatmodel, minHeight: 640 },
  "ai-answer": { demo: AIAnswerDemo, code: KIT_CODE.aianswer, minHeight: 440 },
  "deep-research-progress": { demo: ResearchDemo, code: KIT_CODE.deepresearchprogress, minHeight: 640 },
  "dropzone": { demo: DropzoneDemo, code: KIT_CODE.dropzone, minHeight: 640 },
  "email-draft": { demo: EmailDraftDemo, code: KIT_CODE.emaildraft, minHeight: 520 },
  "feedback-memory": { demo: FeedbackMemoryDemo, code: KIT_CODE.feedbackmemory, minHeight: 520 },
  "permission-request": { demo: PermissionRequestDemo, code: KIT_CODE.permissionrequest, minHeight: 620 },
  "prompt-library": { demo: PromptLibraryDemo, code: KIT_CODE.promptlibrary, minHeight: 480 },
  "reasoning-summary": { demo: ReasoningSummaryDemo, code: KIT_CODE.reasoningsummary, minHeight: 720 },
  "response-stream": { demo: ResponseStreamDemo, code: KIT_CODE.responsestream, minHeight: 460 },
  "run-controls": { demo: RunControlsDemo, code: KIT_CODE.runcontrols, minHeight: 600 },
  "comment-thread": { demo: CommentThreadDemo, code: KIT_CODE.commentthread, minHeight: 440 },
  "comments-panel": { demo: CommentsPanelDemo, code: KIT_CODE.commentspanel, minHeight: 440 },
  "computer-use": { demo: ComputerUseDemo, code: KIT_CODE.computeruse, minHeight: 520 },
  "message-actions": { demo: MessageActionsDemo, code: KIT_CODE.messageactions, minHeight: 330 },
  "setup-guide": { demo: SetupGuideDemo, code: KIT_CODE.setupguide, minHeight: 520 },
  "tips-panel": { demo: TipsPanelDemo, code: KIT_CODE.tipspanel, minHeight: 520 },
  "writing-assistant": { demo: WritingAssistantDemo, code: KIT_CODE.writingassistant, minHeight: 480 },
  "context-compaction": { demo: ContextCompactionDemo, code: KIT_CODE.contextcompaction, minHeight: 640 },
  "context-map": { demo: ContextMapDemo, code: KIT_CODE.contextmap, minHeight: 500 },
  "reaction-bar": { demo: ReactionBarDemo, code: KIT_CODE.reactionbar, minHeight: 520 },
  "voice-session": { demo: VoiceSessionDemo, code: KIT_CODE.voicesession, minHeight: 640 },
  "agent-activity-log": { demo: AgentActivityLogDemo, code: KIT_CODE.agentactivitylog, minHeight: 470 },
  "agent-board": { demo: AgentBoardDemo, code: KIT_CODE.agentboard, minHeight: 470 },
  "agent-group": { demo: AgentGroupDemo, code: KIT_CODE.agentgroup, minHeight: 520 },
  "agent-crew": { demo: AgentCrewDemo, code: KIT_CODE.agentcrew, minHeight: 520 },
  "agent-cursors": { demo: AgentCursorsDemo, code: KIT_CODE.agentcursors, minHeight: 560 },
  "agent-findings": { demo: AgentFindingsDemo, code: KIT_CODE.agentfindings, minHeight: 460 },
  "agent-fleet": { demo: AgentFleetDemo, code: KIT_CODE.agentfleet, minHeight: 660 },
  "agent-issue-stack": { demo: AgentIssueStackDemo, code: KIT_CODE.agentissuestack, minHeight: 360 },
  "agent-monitor": { demo: AgentMonitorDemo, code: KIT_CODE.agentmonitor, minHeight: 430 },
  "agent-recap": { demo: AgentRecapDemo, code: KIT_CODE.agentrecap, minHeight: 640 },
  "agent-task-queue": { demo: AgentTaskQueueDemo, code: KIT_CODE.agenttaskqueue, minHeight: 520 },
  "case-model": { demo: CaseModelDemo, code: KIT_CODE.casemodel, minHeight: 640 },
  "extraction-review": { demo: ExtractionReviewDemo, code: KIT_CODE.extractionreview, minHeight: 520 },
  "flow-builder": { demo: FlowBuilderDemo, code: KIT_CODE.flowbuilder, minHeight: 640 },
  "memory-graph": { demo: MemoryGraphDemo, code: KIT_CODE.memorygraph, minHeight: 730 },
  "memory-panel": { demo: MemoryPanelDemo, code: KIT_CODE.memorypanel, minHeight: 660 },
  "project-task-card": { demo: ProjectTaskCardDemo, code: KIT_CODE.projecttaskcard, minHeight: 480 },
  "resizable": { demo: SplitterDemo, code: KIT_CODE.splitter, minHeight: 480 },
  "running-now": { demo: RunningNowDemo, code: KIT_CODE.runningnow, minHeight: 560 },
  "source-map": { demo: SourceMapDemo, code: KIT_CODE.sourcemap, minHeight: 600 },
  "stat-card": { demo: StatCardDemo, code: KIT_CODE.statcard, minHeight: 520 },
  "toaster": { demo: ToastProviderDemo, code: KIT_CODE.toastprovider, minHeight: 560 },
  "tool-access-map": { demo: ToolAccessMapDemo, code: KIT_CODE.toolaccessmap, minHeight: 560 },
  "workflow-run-timeline": { demo: WorkflowRunTimelineDemo, code: KIT_CODE.workflowruntimeline, minHeight: 520 },
  "tree-view": { demo: WorkspaceTreeDemo, code: KIT_CODE.workspacetree, minHeight: 480 },
  "agent-branches": { demo: AgentBranchesDemo, code: KIT_CODE.agentbranches, minHeight: 510 },
  "agent-consensus": { demo: AgentConsensusDemo, code: KIT_CODE.agentconsensus, minHeight: 490 },
  "agent-finder": { demo: AgentFinderDemo, code: KIT_CODE.agentfinder, minHeight: 490 },
  "agent-graph": { demo: AgentGraphDemo, code: KIT_CODE.agentgraph, minHeight: 650 },
  "agent-handoff": { demo: AgentHandoffDemo, code: KIT_CODE.agenthandoff, minHeight: 600 },
  "agent-lanes": { demo: AgentLanesDemo, code: KIT_CODE.agentlanes, minHeight: 480 },
  "agent-loop": { demo: AgentLoopDemo, code: KIT_CODE.agentloop, minHeight: 540 },
  "agent-mailroom": { demo: AgentMailroomDemo, code: KIT_CODE.agentmailroom, minHeight: 530 },
  "agent-org-chart": { demo: AgentOrgChartDemo, code: KIT_CODE.agentorgchart, minHeight: 500 },
  "agent-router": { demo: AgentRouterDemo, code: KIT_CODE.agentrouter, minHeight: 760 },
  "agent-workbench": { demo: AgentWorkbenchDemo, code: KIT_CODE.agentworkbench, minHeight: 638 },
  "collaboration-stream": { demo: CollaborationStreamDemo, code: KIT_CODE.collaborationstream, minHeight: 764 },
  "delegate-board": { demo: DelegateBoardDemo, code: KIT_CODE.delegateboard, minHeight: 720 },
  "fan-out-grid": { demo: FanOutGridDemo, code: KIT_CODE.fanoutgrid, minHeight: 380 },
  "agent-island": { demo: AgentIslandDemo, code: KIT_CODE.agentisland, minHeight: 520 },
  "cache-flow": { demo: CacheFlowDemo, code: KIT_CODE.cacheflow, minHeight: 589 },
  "confidence-gate": { demo: ConfidenceGateDemo, code: KIT_CODE.confidencegate, minHeight: 520 },
  "mail-compose": { demo: MailComposeDemo, code: KIT_CODE.mailcompose, minHeight: 560 },
  "model-cascade": { demo: ModelCascadeDemo, code: KIT_CODE.modelcascade, minHeight: 559 },
  "agent-task-card": { demo: AgentTaskCardDemo, code: KIT_CODE.agenttaskcard, minHeight: 520 },
  "handoff-relay": { demo: HandoffRelayDemo, code: KIT_CODE.handoffrelay, minHeight: 520 },
  "agent-swimlane-card": { demo: AgentSwimlaneCardDemo, code: KIT_CODE.agentswimlanecard, minHeight: 520 },
  "handoff-swimlanes": { demo: HandoffSwimlanesDemo, code: KIT_CODE.handoffswimlanes, minHeight: 520 },
  "model-picker": { demo: ModelPickerDemo, code: KIT_CODE.modelpicker, minHeight: 480 },
  "prompt-history": { demo: PromptHistoryDemo, code: KIT_CODE.prompthistory, minHeight: 560 },
  "integration-picker": { demo: IntegrationPickerDemo, code: KIT_CODE.integrationpicker, minHeight: 540 },
  "integration-settings": { demo: IntegrationSettingsDemo, code: KIT_CODE.integrationsettings, minHeight: 520 },
  "context-relay": { demo: ContextRelayDemo, code: KIT_CODE.contextrelay, minHeight: 665 },
  "agent-steering": { demo: AgentSteeringDemo, code: KIT_CODE.agentsteering, minHeight: 600 },
  "agent-roadmap": { demo: AgentRoadmapDemo, code: KIT_CODE.agentroadmap, minHeight: 616 },
  "agent-time-split": { demo: AgentTimeSplitDemo, code: KIT_CODE.agenttimesplit, minHeight: 520 },
  "belief-trail": { demo: BeliefTrailDemo, code: KIT_CODE.belieftrail, minHeight: 520 },
  "breakdown-chart": { demo: BreakdownChartDemo, code: KIT_CODE.breakdownchart, minHeight: 800 },
  "commit-trail": { demo: CommitTrailDemo, code: KIT_CODE.committrail, minHeight: 620 },
  "compact-breakdown": { demo: CompactBreakdownDemo, code: KIT_CODE.compactbreakdown, minHeight: 480 },
  "conflict-radar": { demo: ConflictRadarDemo, code: KIT_CODE.conflictradar, minHeight: 600 },
  "kpi-chart": { demo: KpiChartDemo, code: KIT_CODE.kpichart, minHeight: 520 },
  "model-usage": { demo: ModelUsageDemo, code: KIT_CODE.modelusage, minHeight: 640 },
  "parallel-attempts": { demo: ParallelAttemptsDemo, code: KIT_CODE.parallelattempts, minHeight: 420 },
  "rate-limit-planner": { demo: RateLimitPlannerDemo, code: KIT_CODE.ratelimitplanner, minHeight: 640 },
  "rerank-list": { demo: RerankListDemo, code: KIT_CODE.reranklist, minHeight: 600 },
  "run-transit": { demo: RunTransitDemo, code: KIT_CODE.runtransit, minHeight: 520 },
  "run-window": { demo: RunWindowDemo, code: KIT_CODE.runwindow, minHeight: 520 },
  "trend-chart": { demo: TrendChartDemo, code: KIT_CODE.trendchart, minHeight: 560 },
  "usage-meter": { demo: UsageMeterDemo, code: KIT_CODE.usagemeter, minHeight: 580 },
  "agent-flame-graph": { demo: AgentFlameGraphDemo, code: KIT_CODE.agentflamegraph, minHeight: 400 },
  "agent-metro-map": { demo: AgentMetroMapDemo, code: KIT_CODE.agentmetromap, minHeight: 500 },
  "agent-overlap-map": { demo: AgentOverlapMapDemo, code: KIT_CODE.agentoverlapmap, minHeight: 523 },
  "agent-queue": { demo: AgentQueueDemo, code: KIT_CODE.agentqueue, minHeight: 700 },
  "agent-sequence": { demo: AgentSequenceDemo, code: KIT_CODE.agentsequence, minHeight: 790 },
  "agent-state-machine": { demo: AgentStateMachineDemo, code: KIT_CODE.agentstatemachine, minHeight: 700 },
  "agent-timing": { demo: AgentTimingDemo, code: KIT_CODE.agenttiming, minHeight: 600 },
  "billing-schedule": { demo: BillingScheduleDemo, code: KIT_CODE.billingschedule, minHeight: 520 },
  "cost-waterfall": { demo: CostWaterfallDemo, code: KIT_CODE.costwaterfall, minHeight: 720 },
  "critical-path": { demo: CriticalPathDemo, code: KIT_CODE.criticalpath, minHeight: 560 },
  "experiment-card": { demo: ExperimentCardDemo, code: KIT_CODE.experimentcard, minHeight: 500 },
  "fallback-chain": { demo: FallbackChainDemo, code: KIT_CODE.fallbackchain, minHeight: 680 },
  "inference-trace": { demo: InferenceTraceDemo, code: KIT_CODE.inferencetrace, minHeight: 520 },
  "judge-bracket": { demo: JudgeBracketDemo, code: KIT_CODE.judgebracket, minHeight: 800 },
  "latency-range": { demo: LatencyRangeDemo, code: KIT_CODE.latencyrange, minHeight: 520 },
  "metering-chart": { demo: MeteringChartDemo, code: KIT_CODE.meteringchart, minHeight: 520 },
  "model-fit": { demo: ModelFitDemo, code: KIT_CODE.modelfit, minHeight: 520 },
  "model-pull": { demo: ModelPullDemo, code: KIT_CODE.modelpull, minHeight: 520 },
  "model-router": { demo: ModelRouterDemo, code: KIT_CODE.modelrouter, minHeight: 720 },
  "petri-net": { demo: PetriNetDemo, code: KIT_CODE.petrinet, minHeight: 640 },
  "repo-map": { demo: RepoMapDemo, code: KIT_CODE.repomap, minHeight: 560 },
  "rewind-branches": { demo: RewindBranchesDemo, code: KIT_CODE.rewindbranches, minHeight: 560 },
  "root-cause-tree": { demo: RootCauseTreeDemo, code: KIT_CODE.rootcausetree, minHeight: 800 },
  "taint-flow": { demo: TaintFlowDemo, code: KIT_CODE.taintflow, minHeight: 700 },
  "token-budget": { demo: TokenBudgetDemo, code: KIT_CODE.tokenbudget, minHeight: 520 },
  "token-flow": { demo: TokenFlowDemo, code: KIT_CODE.tokenflow, minHeight: 620 },
  "token-forecast": { demo: TokenForecastDemo, code: KIT_CODE.tokenforecast, minHeight: 594 },
  "tool-activity": { demo: ToolActivityDemo, code: KIT_CODE.toolactivity, minHeight: 520 },
  "tool-call-lens": { demo: ToolCallLensDemo, code: KIT_CODE.toolcalllens, minHeight: 622.5 },
  "tool-calls-network": { demo: ToolCallsNetworkDemo, code: KIT_CODE.toolcallsnetwork, minHeight: 640 },
  "plan-vs-actual": { demo: PlanVsActualDemo, code: KIT_CODE.planvsactual, minHeight: 520 },
  "review-center": { demo: ReviewCenterDemo, code: KIT_CODE.reviewcenter, minHeight: 670 },
  "decision-card": { demo: DecisionCardDemo, code: KIT_CODE.decisionCard, minHeight: 620 },
  "approval-gates": { demo: ApprovalGatesDemo, code: KIT_CODE.gates, minHeight: 720 },
  approval: { demo: ApprovalDemo, code: KIT_CODE.approval, minHeight: 300 },
  "choice-card": { demo: HarnessCardsDemo, code: KIT_CODE.harness, minHeight: 240 },
  "tool-approval": { demo: ApprovalPartsDemo, code: CODE_APPROVAL_PARTS, minHeight: 300 },
  "recommendation-card": { demo: RecommendationDemo, code: CODE_RECOMMEND, minHeight: 520 },
  "agent-parts": { demo: PartsDemo, code: CODE_PARTS, minHeight: 420 },
  "streaming-answer": { demo: StreamingAnswerDocDemo, code: CODE_STREAM, minHeight: 360 },
  "cited-answer": { demo: CitedAnswerDemo, code: KIT_CODE.cited, minHeight: 220 },
  "inline-diff": { demo: InlineDiffDemo, code: KIT_CODE.inlineDiff, minHeight: 440 },
  "context-cards": { demo: ContextCardsDemo, code: CODE_CONTEXT, minHeight: 200 },
  "insight-cards": { demo: InsightCardsDemo, code: CODE_INSIGHT, minHeight: 280 },
  "agent-code-block": { demo: AgentCodeBlockDemo, code: CODE_CODE_BLOCK, minHeight: 280 },
  "agent-diff-table": { demo: AgentDiffTableDemo, code: CODE_DIFF_TABLE, minHeight: 280 },
  "agent-flowchart": { demo: AgentFlowchartDemo, code: CODE_FLOW, minHeight: 360 },
  "command-search": { demo: CommandSearchDemo, code: CODE_SEARCH, minHeight: 536 },
  "agent-plan": { demo: AgentPlanDemo, code: KIT_CODE.plan, minHeight: 620 },
  "agent-trail": { demo: AgentTrailDemo, code: KIT_CODE.trail, minHeight: 520 },
  "agent-checkpoints": { demo: CheckpointsDemo, code: KIT_CODE.checkpoints, minHeight: 200 },
  "change-ledger": { demo: LedgerDemo, code: KIT_CODE.ledger, minHeight: 360 },
  "autonomy-selector": { demo: AutonomyDemo, code: KIT_CODE.autonomy, minHeight: 740 },
  "change-summary": { demo: ChangeSummaryDemo, code: KIT_CODE.changes, minHeight: 520 },
  "decision-inbox": { demo: DecisionInboxDemo, code: KIT_CODE.decisions, minHeight: 520 },
  "handoff-request": { demo: HandoffRequestDemo, code: KIT_CODE.handoffrequest, minHeight: 520 },
  "agent-inbox": { demo: InboxDemo, code: KIT_CODE.inbox, minHeight: 380 },
  "away-summary": { demo: AwayDemo, code: KIT_CODE.away, minHeight: 720 },
  "context-usage": { demo: ContextDemo, code: KIT_CODE.context, minHeight: 560 },
  "blocked-on-you": { demo: BlockedOnYouDemo, code: KIT_CODE.blocked, minHeight: 520 },
  "agent-tree": { demo: TreeDemo, code: KIT_CODE.tree, minHeight: 760 },
  "trace-waterfall": { demo: TraceDemo, code: KIT_CODE.trace, minHeight: 800 },
};

export function AgentExample({ entry }: { entry: AgentEntryMeta }) {
  const { demo: Demo, code, minHeight } = AGENT_DEMOS[entry.slug];
  return <DocExample id={entry.id} title={entry.title} summary={entry.summary} code={code} minHeight={minHeight}><Demo /></DocExample>;
}

/** The demo and its code without the heading, for the component's own page. */
export function AgentPreview({ slug }: { slug: string }) {
  const { demo: Demo, code, minHeight } = AGENT_DEMOS[slug];
  const [source, setSource] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  async function copyExample() {
    try {
      await navigator.clipboard.writeText(code);
      setCopy("copied");
    } catch {
      setSource(true);
      setCopy("failed");
    }
  }
  const stageHeights: Record<string, number> = {
    question: 440, "choice-card": 400, "tool-approval": 500, "agent-parts": 580, "streaming-answer": 780,
    "agent-code-block": 460, "agent-diff-table": 440, "agent-flowchart": 640, "insight-cards": 420,
    "prompt-library": 480, "resizable": 480, "response-stream": 460,
    "project-task-card": 480, "parallel-attempts": 420, "inline-diff": 440, "experiment-card": 500, "fan-out-grid": 380,
    "agent-metro-map": 720, "agent-monitor": 600, "agent-org-chart": 800,
    "change-ledger": 660, "agent-loop": 600, "agent-mailroom": 520,
    "agent-inbox": 720, "agent-issue-stack": 520, "agent-lanes": 520,
    "agent-fleet": 680, "agent-graph": 680, "agent-handoff": 700,
    "agent-finder": 600, "agent-findings": 600, "agent-flame-graph": 520,
    "agent-consensus": 520, "agent-crew": 700, "agent-cursors": 790,
    "agent-activity-log": 667, "agent-board": 546, "agent-branches": 560,
    "ai-answer": 780, "cited-answer": 740,
    "agent-welcome": 580, "conversation-list": 560, "chat-input-bar": 520, "writing-assistant": 520, "tree-view": 480, "agent-checkpoints": 560, approval: 500, "model-picker": 600,
    "context-map": 500, "compact-breakdown": 480, "message-actions": 480, "thinking-indicator": 420,
  };
  const topAligned = ["agent-swimlane-card", "streaming-answer", "tool-approval", "agent-parts", "context-cards", "approval", "cache-flow", "agent-checkpoints", "workflow-run-timeline", "voice-session", "usage-meter", "trend-chart", "tree-view", "tool-calls-network", "tool-call", "tool-activity", "tool-access-map", "token-forecast", "token-flow", "token-budget", "toaster", "reasoning", "threat-model", "tips-panel", "stat-card", "thinking-indicator", "setup-guide", "recommendation-card", "source-map", "running-now", "scheduled-runs", "self-review-loop", "run-controls", "run-transit", "run-window", "review-center", "rewind-branches", "root-cause-tree", "rerank-list", "resizable", "response-stream", "reasoning-summary", "repo-map", "prompt-history", "prompt-library", "rate-limit-planner", "project-task-card", "progress-tracker", "plan-vs-actual", "parallel-attempts", "permission-request", "model-pull", "model-cascade", "memory-panel", "message-actions", "memory-graph", "integration-settings", "judge-bracket", "handoff-swimlanes", "fan-out-grid", "fallback-chain", "extraction-review", "dropzone", "delegate-board", "commit-trail", "command-search", "agent-task-card", "breakdown-chart", "case-model", "blocked-on-you", "approval-gates", "autonomy-selector", "away-summary", "agent-trail", "agent-tree", "agent-workbench", "agent-task-queue", "agent-time-split", "agent-timing", "agent-sequence", "agent-state-machine", "agent-steering", "agent-roadmap", "agent-recap", "agent-router", "agent-plan", "agent-queue", "agent-mailroom", "agent-inbox", "agent-fleet", "agent-graph", "agent-monitor", "change-ledger", "ai-answer", "cited-answer", "agent-activity-log", "agent-findings", "taint-flow", "trace-waterfall"].includes(slug);
  const stagePadding: Record<string, string> = {
    "approval": "sm:px-[45px] sm:pt-[109px] sm:pb-12",
    "cache-flow": "sm:px-[45px] sm:pt-14 sm:pb-8",
    "cited-answer": "sm:px-[45px] sm:pt-[50px] sm:pb-6",
    "streaming-answer": "sm:px-8 sm:pt-12 sm:pb-6",
    "tool-approval": "sm:px-[45px] sm:pt-[109px] sm:pb-6",
    "agent-parts": "sm:px-[45px] sm:pt-[45px] sm:pb-6",
    "context-cards": "sm:px-[45px] sm:pt-[50px] sm:pb-6",
    "ai-answer": "sm:px-8 sm:pt-12 sm:pb-6",
    reasoning: "sm:px-[45px] sm:pt-[101px] sm:pb-6",
    "threat-model": "sm:px-[45px] sm:pt-[101px] sm:pb-6",
    "tips-panel": "sm:px-[45px] sm:pt-[48.5px] sm:pb-6",
    "stat-card": "sm:px-[45px] sm:pt-[76px] sm:pb-6",
    "thinking-indicator": "sm:px-[45px] sm:pt-[167px] sm:pb-6",
    "setup-guide": "sm:px-[45px] sm:pt-[85px] sm:pb-6",
    "recommendation-card": "sm:px-[45px] sm:pt-[187px] sm:pb-6",
    "source-map": "sm:px-[45px] sm:pt-[143px] sm:pb-8",
    "running-now": "sm:px-[45px] sm:pt-[72px] sm:pb-6",
    "scheduled-runs": "sm:px-[45px] sm:pt-[45px] sm:pb-6",
    "self-review-loop": "sm:px-[45px] sm:pt-[130px] sm:pb-8",
    "run-controls": "sm:px-[45px] sm:pt-[105px] sm:pb-6",
    "run-transit": "sm:px-[45px] sm:pt-[159px] sm:pb-8",
    "run-window": "sm:px-[45px] sm:pt-[159px] sm:pb-8",
    "review-center": "sm:px-[45px] sm:pt-[45px] sm:pb-6",
    "rewind-branches": "sm:px-[45px] sm:pt-[98px] sm:pb-8",
    "root-cause-tree": "sm:px-[45px] sm:pt-[57px] sm:pb-6",
    "rerank-list": "sm:px-[45px] sm:pt-20 sm:pb-8",
    resizable: "sm:px-6 sm:pt-[70px] sm:pb-8",
    "response-stream": "sm:px-[45px] sm:pt-[65px] sm:pb-6",
    "reasoning-summary": "sm:px-[45px] sm:pt-[120px] sm:pb-8",
    "repo-map": "sm:px-[45px] sm:pt-[76px] sm:pb-6",
    "prompt-history": "sm:px-[45px] sm:pt-[109px] sm:pb-8",
    "prompt-library": "sm:px-[45px] sm:pt-[70px] sm:pb-8",
    "rate-limit-planner": "sm:px-[45px] sm:pt-[84px] sm:pb-6",
    "fan-out-grid": "sm:px-[45px] sm:pt-[95px] sm:pb-5",
    "dropzone": "sm:px-8 sm:py-12",
    "delegate-board": "sm:px-[45px] sm:pt-[95.4px] sm:pb-[45px]",
    "tool-call-lens": "sm:px-[45px] sm:pt-14 sm:pb-[47px]",
    "decision-loop": "sm:px-[45px] sm:pt-14 sm:pb-[47px]",
    "commit-trail": "sm:px-[45px] sm:pt-[81px] sm:pb-5",
    "command-search": "sm:px-8 sm:pt-12 sm:pb-10",
    "agent-swimlane-card": "sm:px-[45px] sm:pt-[130px] sm:pb-3",
    "agent-task-card": "sm:px-[45px] sm:pt-[45px] sm:pb-[35px]",
    "breakdown-chart": "sm:px-[45px] sm:pt-[69px] sm:pb-8",
    "case-model": "sm:px-[45px] sm:pt-[101px] sm:pb-8",
    "blocked-on-you": "sm:px-8 sm:pt-[93px] sm:pb-8",
    "approval-gates": "sm:px-[45px] sm:pt-[85px] sm:pb-8",
    "autonomy-selector": "sm:pl-[45px] sm:pr-[53px] sm:pt-[85px] sm:pb-5",
    "away-summary": "sm:px-[45px] sm:py-6",
    "agent-trail": "sm:px-[45px] sm:pt-[125px] sm:pb-4",
    "agent-tree": "sm:px-[45px] sm:pt-[85px] sm:pb-5",
    "agent-workbench": "sm:px-[45px] sm:pt-[45px] sm:pb-5",
    "agent-task-queue": "sm:px-[45px] sm:pt-[71px] sm:pb-2",
    "agent-time-split": "sm:px-[45px] sm:pt-[159px] sm:pb-5",
    "agent-timing": "sm:px-[45px] sm:pt-[69px] sm:pb-5",
    "agent-sequence": "sm:px-[45px] sm:pt-[45px] sm:pb-2",
    "agent-state-machine": "sm:px-[45px] sm:pt-[124px] sm:pb-5",
    "agent-steering": "sm:px-[45px] sm:pt-[109px] sm:pb-5",
    "agent-recap": "sm:px-[45px] sm:pt-[54px] sm:pb-5",
    "agent-roadmap": "sm:px-[45px] sm:pt-14 sm:pb-5",
    "agent-router": "sm:px-[45px] sm:pt-[52px] sm:pb-5",
    "agent-plan": "sm:px-[45px] sm:pt-[101px] sm:pb-5",
    "agent-queue": "sm:px-[45px] sm:pt-[85px] sm:pb-5",
    "agent-monitor": "sm:px-[45px] sm:pt-[110px] sm:pb-5",
    "agent-inbox": "sm:px-[45px] sm:pt-20 sm:pb-6",
    "agent-fleet": "sm:px-[45px] sm:pt-[109px] sm:pb-5",
    "agent-graph": "sm:px-[45px] sm:pt-[47px] sm:pb-5",
    "agent-findings": "sm:px-[45px] sm:pt-11 sm:pb-8",
    "agent-board": "sm:px-[45px] sm:pt-14 sm:pb-4",
    "workflow-run-timeline": "sm:px-[45px] sm:pt-[41.5px] sm:pb-2",
    "voice-session": "sm:px-[45px] sm:pt-[61.7px] sm:pb-6",
    "agent-checkpoints": "sm:px-[45px] sm:pt-[109px] sm:pb-6",
    "agent-loop": "sm:p-7",
    "extraction-review": "sm:px-[45px] sm:pt-[45px] sm:pb-0",
    "fallback-chain": "sm:px-[45px] sm:pt-[45px] lg:pt-[164px] sm:pb-6",
    "plan-vs-actual": "sm:px-[45px] sm:pt-[88px] sm:pb-4",
    "progress-tracker": "sm:px-[45px] sm:pt-[133px] sm:pb-4",
    "project-task-card": "sm:px-[45px] sm:pt-[90px] sm:pb-4",
    "parallel-attempts": "sm:px-[45px] sm:pt-[91px] sm:pb-4",
    "permission-request": "sm:px-[45px] sm:pt-[115px] sm:pb-4",
    "model-pull": "sm:px-[45px] sm:pt-[91px] sm:pb-4",
    "model-cascade": "sm:px-[45px] sm:pt-[56px] sm:pb-4",
    "message-actions": "sm:px-[45px] sm:pt-[75px] sm:pb-4",
    "memory-panel": "sm:px-[45px] sm:pt-[45px] sm:pb-4",
    "memory-graph": "sm:px-[45px] sm:pt-[45px] sm:pb-4",
    "change-ledger": "sm:px-[45px] sm:pt-[93px] sm:pb-5",
    "agent-mailroom": "sm:px-[45px] sm:pt-[45px] sm:pb-5",
    "integration-settings": "sm:px-[45px] sm:pt-[58.5px] sm:pb-6",
    "judge-bracket": "sm:px-[45px] sm:pt-[57px] sm:pb-4",
    "handoff-swimlanes": "sm:px-[45px] sm:pt-[51.3px] sm:pb-3",
    "taint-flow": "sm:px-8 sm:pt-14",
    "token-forecast": "sm:px-[45px] sm:pt-[56px] sm:pb-6",
    "tool-access-map": "sm:px-[45px] sm:pt-[117px] sm:pb-6",
    "tool-activity": "sm:px-[45px] sm:pt-[159px] sm:pb-6",
    "tree-view": "sm:px-8 sm:pt-[50px] sm:pb-6",
    "trend-chart": "sm:px-[45px] sm:pt-[76px] sm:pb-6",
    "usage-meter": "sm:px-8 sm:pt-12 sm:pb-6",
    toaster: "sm:px-[45px] sm:pt-[56px] sm:pb-6",
    "token-budget": "sm:px-[45px] sm:pt-[159px] sm:pb-6",
    "token-flow": "sm:px-[45px] sm:pt-[45px] sm:pb-6",
    "tool-call": "sm:px-[45px] sm:pt-[45px] sm:pb-6",
    "tool-calls-network": "sm:px-[45px] sm:pt-[60.7px] sm:pb-6",
    "trace-waterfall": "sm:px-[45px] sm:pt-[85px] sm:pb-8",
  };
  const stageHeight = stageHeights[slug] ?? Math.max(minHeight ?? 0, 520);
  return <>
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="查看方式" className="flex gap-4">
          {["预览", "代码"].map((label, index) => (
            <Button key={label} variant="unstyled" aria-pressed={source === Boolean(index)}
              onClick={() => setSource(Boolean(index))}
              className="border-b-2 border-transparent py-2 text-sm font-medium text-fg-grey-700 hover:text-fg-black aria-pressed:border-fg-black aria-pressed:text-fg-black">
              {label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {!source && <Button variant="unstyled" className="inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-[13px] text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black"
          onClick={() => setEpoch(value => value + 1)}><RestartCircleLinear size={15} /><span className="sr-only sm:not-sr-only">重新演示</span></Button>}
          <Button variant="unstyled" onClick={copyExample} onBlur={() => setCopy("idle")}
            className="flex items-center gap-1.5 rounded-md bg-foreground px-3 py-2 text-[13px] font-medium text-background">
            {copy === "copied" ? <CheckCircleLinear size={14} /> : <CopyLinear size={14} />}
            <span aria-live="polite">{copy === "copied" ? "已复制" : copy === "failed" ? "请手动复制" : "复制代码"}</span>
          </Button>
        </div>
      </div>
      <div hidden={source}>
        <div className={`${styles.stage} flex min-w-0 ${topAligned ? "items-start" : "items-center"} justify-center overflow-x-auto rounded-[18px] px-3 py-8 text-[13px] ring-1 ring-fg-grey-200 ring-inset ${stagePadding[slug] ?? "sm:p-[45px]"}`}
          style={{ minHeight: `min(${stageHeight}px, max(360px, 85vw))` }}>
          <Demo key={epoch} />
        </div>
      </div>
      {source && <PreviewBlock codeOnly code={code} />}
    </div>
    {slug === "run-controls" && <><h3 className="mt-6 text-sm font-medium">队列调序与附件管理</h3>
      <PreviewBlock code={KIT_CODE.composer} minHeight={320}><ComposerPartsDemo /></PreviewBlock></>}
  </>;
}
