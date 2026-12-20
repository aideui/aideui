"use client";

import type { ReactNode } from "react";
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
import { DelegateBoardDemo, FanOutGridDemo, HandoffRelayDemo, HandoffSwimlanesDemo } from "./_dispatch-demos";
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
  "conversation-list": { demo: ConversationListDemo, code: KIT_CODE.conversations, minHeight: 420 },
  "artifact-card": { demo: ArtifactDemo, code: CODE_ARTIFACT, minHeight: 260 },
  reasoning: { demo: ReasoningDemo, code: KIT_CODE.reasoning, minHeight: 220 },
  "thinking-indicator": { demo: ThinkingIndicatorDemo, code: KIT_CODE.indicator, minHeight: 120 },
  "tool-call": { demo: ToolCallStatesDemo, code: KIT_CODE.toolCall, minHeight: 300 },
  question: { demo: QuestionDemo, code: KIT_CODE.question, minHeight: 300 },
  "decision-loop": { demo: DecisionLoopDemo, code: KIT_CODE.decisionloop, minHeight: 500 },
  "decision-pipeline": { demo: DecisionPipelineDemo, code: KIT_CODE.decisionpipeline, minHeight: 500 },
  "decision-table": { demo: DecisionTableDemo, code: KIT_CODE.decisiontable, minHeight: 500 },
  "decision-tree": { demo: DecisionTreeDemo, code: KIT_CODE.decisiontree, minHeight: 380 },
  "diff-timeline": { demo: DiffTimelineDemo, code: KIT_CODE.difftimeline, minHeight: 460 },
  "guardrail-funnel": { demo: GuardrailFunnelDemo, code: KIT_CODE.guardrailfunnel, minHeight: 460 },
  "progress-tracker": { demo: ProgressTrackerDemo, code: KIT_CODE.progresstracker, minHeight: 460 },
  "scheduled-runs": { demo: ScheduledRunsDemo, code: KIT_CODE.scheduledruns, minHeight: 480 },
  "self-review-loop": { demo: SelfReviewLoopDemo, code: KIT_CODE.selfreviewloop, minHeight: 480 },
  "threat-model": { demo: ThreatModelDemo, code: KIT_CODE.threatmodel, minHeight: 480 },
  "ai-answer": { demo: AIAnswerDemo, code: KIT_CODE.aianswer, minHeight: 440 },
  "deep-research-progress": { demo: ResearchDemo, code: KIT_CODE.deepresearchprogress, minHeight: 440 },
  "dropzone": { demo: DropzoneDemo, code: KIT_CODE.dropzone, minHeight: 440 },
  "email-draft": { demo: EmailDraftDemo, code: KIT_CODE.emaildraft, minHeight: 440 },
  "feedback-memory": { demo: FeedbackMemoryDemo, code: KIT_CODE.feedbackmemory, minHeight: 380 },
  "permission-request": { demo: PermissionRequestDemo, code: KIT_CODE.permissionrequest, minHeight: 380 },
  "prompt-library": { demo: PromptLibraryDemo, code: KIT_CODE.promptlibrary, minHeight: 380 },
  "reasoning-summary": { demo: ReasoningSummaryDemo, code: KIT_CODE.reasoningsummary, minHeight: 380 },
  "response-stream": { demo: ResponseStreamDemo, code: KIT_CODE.responsestream, minHeight: 380 },
  "run-controls": { demo: RunControlsDemo, code: KIT_CODE.runcontrols, minHeight: 380 },
  "comment-thread": { demo: CommentThreadDemo, code: KIT_CODE.commentthread, minHeight: 440 },
  "comments-panel": { demo: CommentsPanelDemo, code: KIT_CODE.commentspanel, minHeight: 440 },
  "computer-use": { demo: ComputerUseDemo, code: KIT_CODE.computeruse, minHeight: 440 },
  "message-actions": { demo: MessageActionsDemo, code: KIT_CODE.messageactions, minHeight: 330 },
  "setup-guide": { demo: SetupGuideDemo, code: KIT_CODE.setupguide, minHeight: 360 },
  "tips-panel": { demo: TipsPanelDemo, code: KIT_CODE.tipspanel, minHeight: 460 },
  "writing-assistant": { demo: WritingAssistantDemo, code: KIT_CODE.writingassistant, minHeight: 480 },
  "context-compaction": { demo: ContextCompactionDemo, code: KIT_CODE.contextcompaction, minHeight: 410 },
  "context-map": { demo: ContextMapDemo, code: KIT_CODE.contextmap, minHeight: 460 },
  "reaction-bar": { demo: ReactionBarDemo, code: KIT_CODE.reactionbar, minHeight: 270 },
  "voice-session": { demo: VoiceSessionDemo, code: KIT_CODE.voicesession, minHeight: 470 },
  "agent-activity-log": { demo: AgentActivityLogDemo, code: KIT_CODE.agentactivitylog, minHeight: 470 },
  "agent-board": { demo: AgentBoardDemo, code: KIT_CODE.agentboard, minHeight: 470 },
  "agent-crew": { demo: AgentCrewDemo, code: KIT_CODE.agentcrew, minHeight: 520 },
  "agent-cursors": { demo: AgentCursorsDemo, code: KIT_CODE.agentcursors, minHeight: 560 },
  "agent-findings": { demo: AgentFindingsDemo, code: KIT_CODE.agentfindings, minHeight: 460 },
  "agent-fleet": { demo: AgentFleetDemo, code: KIT_CODE.agentfleet, minHeight: 660 },
  "agent-issue-stack": { demo: AgentIssueStackDemo, code: KIT_CODE.agentissuestack, minHeight: 360 },
  "agent-monitor": { demo: AgentMonitorDemo, code: KIT_CODE.agentmonitor, minHeight: 430 },
  "agent-recap": { demo: AgentRecapDemo, code: KIT_CODE.agentrecap, minHeight: 620 },
  "agent-task-queue": { demo: AgentTaskQueueDemo, code: KIT_CODE.agenttaskqueue, minHeight: 420 },
  "case-model": { demo: CaseModelDemo, code: KIT_CODE.casemodel, minHeight: 650 },
  "extraction-review": { demo: ExtractionReviewDemo, code: KIT_CODE.extractionreview, minHeight: 520 },
  "flow-builder": { demo: FlowBuilderDemo, code: KIT_CODE.flowbuilder, minHeight: 870 },
  "memory-graph": { demo: MemoryGraphDemo, code: KIT_CODE.memorygraph, minHeight: 640 },
  "memory-panel": { demo: MemoryPanelDemo, code: KIT_CODE.memorypanel, minHeight: 660 },
  "project-task-card": { demo: ProjectTaskCardDemo, code: KIT_CODE.projecttaskcard, minHeight: 440 },
  "resizable": { demo: SplitterDemo, code: KIT_CODE.splitter, minHeight: 470 },
  "running-now": { demo: RunningNowDemo, code: KIT_CODE.runningnow, minHeight: 490 },
  "source-map": { demo: SourceMapDemo, code: KIT_CODE.sourcemap, minHeight: 520 },
  "stat-card": { demo: StatCardDemo, code: KIT_CODE.statcard, minHeight: 620 },
  "toaster": { demo: ToastProviderDemo, code: KIT_CODE.toastprovider, minHeight: 460 },
  "tool-access-map": { demo: ToolAccessMapDemo, code: KIT_CODE.toolaccessmap, minHeight: 600 },
  "workflow-run-timeline": { demo: WorkflowRunTimelineDemo, code: KIT_CODE.workflowruntimeline, minHeight: 560 },
  "tree-view": { demo: WorkspaceTreeDemo, code: KIT_CODE.workspacetree, minHeight: 520 },
  "agent-branches": { demo: AgentBranchesDemo, code: KIT_CODE.agentbranches, minHeight: 510 },
  "agent-consensus": { demo: AgentConsensusDemo, code: KIT_CODE.agentconsensus, minHeight: 490 },
  "agent-finder": { demo: AgentFinderDemo, code: KIT_CODE.agentfinder, minHeight: 490 },
  "agent-graph": { demo: AgentGraphDemo, code: KIT_CODE.agentgraph, minHeight: 650 },
  "agent-handoff": { demo: AgentHandoffDemo, code: KIT_CODE.agenthandoff, minHeight: 600 },
  "agent-lanes": { demo: AgentLanesDemo, code: KIT_CODE.agentlanes, minHeight: 480 },
  "agent-loop": { demo: AgentLoopDemo, code: KIT_CODE.agentloop, minHeight: 540 },
  "agent-mailroom": { demo: AgentMailroomDemo, code: KIT_CODE.agentmailroom, minHeight: 530 },
  "agent-org-chart": { demo: AgentOrgChartDemo, code: KIT_CODE.agentorgchart, minHeight: 500 },
  "agent-router": { demo: AgentRouterDemo, code: KIT_CODE.agentrouter, minHeight: 580 },
  "agent-workbench": { demo: AgentWorkbenchDemo, code: KIT_CODE.agentworkbench, minHeight: 430 },
  "collaboration-stream": { demo: CollaborationStreamDemo, code: KIT_CODE.collaborationstream, minHeight: 540 },
  "delegate-board": { demo: DelegateBoardDemo, code: KIT_CODE.delegateboard, minHeight: 590 },
  "fan-out-grid": { demo: FanOutGridDemo, code: KIT_CODE.fanoutgrid, minHeight: 390 },
  "handoff-relay": { demo: HandoffRelayDemo, code: KIT_CODE.handoffrelay, minHeight: 510 },
  "handoff-swimlanes": { demo: HandoffSwimlanesDemo, code: KIT_CODE.handoffswimlanes, minHeight: 640 },
  "model-picker": { demo: ModelPickerDemo, code: KIT_CODE.modelpicker, minHeight: 480 },
  "prompt-history": { demo: PromptHistoryDemo, code: KIT_CODE.prompthistory, minHeight: 330 },
  "integration-picker": { demo: IntegrationPickerDemo, code: KIT_CODE.integrationpicker, minHeight: 410 },
  "integration-settings": { demo: IntegrationSettingsDemo, code: KIT_CODE.integrationsettings, minHeight: 410 },
  "context-relay": { demo: ContextRelayDemo, code: KIT_CODE.contextrelay, minHeight: 440 },
  "agent-steering": { demo: AgentSteeringDemo, code: KIT_CODE.agentsteering, minHeight: 440 },
  "agent-roadmap": { demo: AgentRoadmapDemo, code: KIT_CODE.agentroadmap, minHeight: 600 },
  "agent-time-split": { demo: AgentTimeSplitDemo, code: KIT_CODE.agenttimesplit, minHeight: 280 },
  "belief-trail": { demo: BeliefTrailDemo, code: KIT_CODE.belieftrail, minHeight: 420 },
  "breakdown-chart": { demo: BreakdownChartDemo, code: KIT_CODE.breakdownchart, minHeight: 610 },
  "commit-trail": { demo: CommitTrailDemo, code: KIT_CODE.committrail, minHeight: 510 },
  "compact-breakdown": { demo: CompactBreakdownDemo, code: KIT_CODE.compactbreakdown, minHeight: 420 },
  "conflict-radar": { demo: ConflictRadarDemo, code: KIT_CODE.conflictradar, minHeight: 720 },
  "kpi-chart": { demo: KpiChartDemo, code: KIT_CODE.kpichart, minHeight: 420 },
  "model-usage": { demo: ModelUsageDemo, code: KIT_CODE.modelusage, minHeight: 500 },
  "parallel-attempts": { demo: ParallelAttemptsDemo, code: KIT_CODE.parallelattempts, minHeight: 450 },
  "rate-limit-planner": { demo: RateLimitPlannerDemo, code: KIT_CODE.ratelimitplanner, minHeight: 490 },
  "rerank-list": { demo: RerankListDemo, code: KIT_CODE.reranklist, minHeight: 550 },
  "run-transit": { demo: RunTransitDemo, code: KIT_CODE.runtransit, minHeight: 280 },
  "run-window": { demo: RunWindowDemo, code: KIT_CODE.runwindow, minHeight: 280 },
  "trend-chart": { demo: TrendChartDemo, code: KIT_CODE.trendchart, minHeight: 450 },
  "usage-meter": { demo: UsageMeterDemo, code: KIT_CODE.usagemeter, minHeight: 540 },
  "agent-flame-graph": { demo: AgentFlameGraphDemo, code: KIT_CODE.agentflamegraph, minHeight: 400 },
  "agent-metro-map": { demo: AgentMetroMapDemo, code: KIT_CODE.agentmetromap, minHeight: 500 },
  "agent-overlap-map": { demo: AgentOverlapMapDemo, code: KIT_CODE.agentoverlapmap, minHeight: 510 },
  "agent-queue": { demo: AgentQueueDemo, code: KIT_CODE.agentqueue, minHeight: 570 },
  "agent-sequence": { demo: AgentSequenceDemo, code: KIT_CODE.agentsequence, minHeight: 540 },
  "agent-state-machine": { demo: AgentStateMachineDemo, code: KIT_CODE.agentstatemachine, minHeight: 550 },
  "agent-timing": { demo: AgentTimingDemo, code: KIT_CODE.agenttiming, minHeight: 500 },
  "billing-schedule": { demo: BillingScheduleDemo, code: KIT_CODE.billingschedule, minHeight: 410 },
  "cost-waterfall": { demo: CostWaterfallDemo, code: KIT_CODE.costwaterfall, minHeight: 510 },
  "critical-path": { demo: CriticalPathDemo, code: KIT_CODE.criticalpath, minHeight: 590 },
  "experiment-card": { demo: ExperimentCardDemo, code: KIT_CODE.experimentcard, minHeight: 360 },
  "fallback-chain": { demo: FallbackChainDemo, code: KIT_CODE.fallbackchain, minHeight: 520 },
  "inference-trace": { demo: InferenceTraceDemo, code: KIT_CODE.inferencetrace, minHeight: 570 },
  "judge-bracket": { demo: JudgeBracketDemo, code: KIT_CODE.judgebracket, minHeight: 600 },
  "latency-range": { demo: LatencyRangeDemo, code: KIT_CODE.latencyrange, minHeight: 350 },
  "metering-chart": { demo: MeteringChartDemo, code: KIT_CODE.meteringchart, minHeight: 400 },
  "model-fit": { demo: ModelFitDemo, code: KIT_CODE.modelfit, minHeight: 490 },
  "model-pull": { demo: ModelPullDemo, code: KIT_CODE.modelpull, minHeight: 455 },
  "model-router": { demo: ModelRouterDemo, code: KIT_CODE.modelrouter, minHeight: 605 },
  "petri-net": { demo: PetriNetDemo, code: KIT_CODE.petrinet, minHeight: 510 },
  "repo-map": { demo: RepoMapDemo, code: KIT_CODE.repomap, minHeight: 520 },
  "rewind-branches": { demo: RewindBranchesDemo, code: KIT_CODE.rewindbranches, minHeight: 510 },
  "root-cause-tree": { demo: RootCauseTreeDemo, code: KIT_CODE.rootcausetree, minHeight: 550 },
  "taint-flow": { demo: TaintFlowDemo, code: KIT_CODE.taintflow, minHeight: 520 },
  "token-budget": { demo: TokenBudgetDemo, code: KIT_CODE.tokenbudget, minHeight: 320 },
  "token-flow": { demo: TokenFlowDemo, code: KIT_CODE.tokenflow, minHeight: 600 },
  "token-forecast": { demo: TokenForecastDemo, code: KIT_CODE.tokenforecast, minHeight: 470 },
  "tool-activity": { demo: ToolActivityDemo, code: KIT_CODE.toolactivity, minHeight: 310 },
  "tool-calls-network": { demo: ToolCallsNetworkDemo, code: KIT_CODE.toolcallsnetwork, minHeight: 550 },
  "plan-vs-actual": { demo: PlanVsActualDemo, code: KIT_CODE.planvsactual, minHeight: 380 },
  "review-center": { demo: ReviewCenterDemo, code: KIT_CODE.reviewcenter, minHeight: 380 },
  "decision-card": { demo: DecisionCardDemo, code: KIT_CODE.decisionCard, minHeight: 420 },
  "approval-gates": { demo: ApprovalGatesDemo, code: KIT_CODE.gates, minHeight: 420 },
  approval: { demo: ApprovalDemo, code: KIT_CODE.approval, minHeight: 300 },
  "choice-card": { demo: HarnessCardsDemo, code: KIT_CODE.harness, minHeight: 240 },
  "tool-approval": { demo: ApprovalPartsDemo, code: CODE_APPROVAL_PARTS, minHeight: 300 },
  "recommendation-card": { demo: RecommendationDemo, code: CODE_RECOMMEND, minHeight: 240 },
  "agent-parts": { demo: PartsDemo, code: CODE_PARTS, minHeight: 420 },
  "streaming-answer": { demo: StreamingAnswerDocDemo, code: CODE_STREAM, minHeight: 360 },
  "cited-answer": { demo: CitedAnswerDemo, code: KIT_CODE.cited, minHeight: 220 },
  "inline-diff": { demo: InlineDiffDemo, code: KIT_CODE.inlineDiff, minHeight: 280 },
  "context-cards": { demo: ContextCardsDemo, code: CODE_CONTEXT, minHeight: 200 },
  "insight-cards": { demo: InsightCardsDemo, code: CODE_INSIGHT, minHeight: 280 },
  "agent-code-block": { demo: AgentCodeBlockDemo, code: CODE_CODE_BLOCK, minHeight: 280 },
  "agent-diff-table": { demo: AgentDiffTableDemo, code: CODE_DIFF_TABLE, minHeight: 280 },
  "agent-flowchart": { demo: AgentFlowchartDemo, code: CODE_FLOW, minHeight: 360 },
  "command-search": { demo: CommandSearchDemo, code: CODE_SEARCH, minHeight: 280 },
  "agent-plan": { demo: AgentPlanDemo, code: KIT_CODE.plan, minHeight: 360 },
  "agent-trail": { demo: AgentTrailDemo, code: KIT_CODE.trail, minHeight: 360 },
  "agent-checkpoints": { demo: CheckpointsDemo, code: KIT_CODE.checkpoints, minHeight: 200 },
  "change-ledger": { demo: LedgerDemo, code: KIT_CODE.ledger, minHeight: 360 },
  "autonomy-selector": { demo: AutonomyDemo, code: KIT_CODE.autonomy, minHeight: 260 },
  "change-summary": { demo: ChangeSummaryDemo, code: KIT_CODE.changes, minHeight: 290 },
  "decision-inbox": { demo: DecisionInboxDemo, code: KIT_CODE.decisions, minHeight: 320 },
  "agent-inbox": { demo: InboxDemo, code: KIT_CODE.inbox, minHeight: 380 },
  "away-summary": { demo: AwayDemo, code: KIT_CODE.away, minHeight: 320 },
  "context-usage": { demo: ContextDemo, code: KIT_CODE.context, minHeight: 320 },
  "blocked-on-you": { demo: BlockedOnYouDemo, code: KIT_CODE.blocked, minHeight: 340 },
  "agent-tree": { demo: TreeDemo, code: KIT_CODE.tree, minHeight: 380 },
  "trace-waterfall": { demo: TraceDemo, code: KIT_CODE.trace, minHeight: 510 },
};

export function AgentExample({ entry }: { entry: AgentEntryMeta }) {
  const { demo: Demo, code, minHeight } = AGENT_DEMOS[entry.slug];
  return <DocExample id={entry.id} title={entry.title} summary={entry.summary} code={code} minHeight={minHeight}><Demo /></DocExample>;
}

/** The demo and its code without the heading, for the component's own page. */
export function AgentPreview({ slug }: { slug: string }) {
  const { demo: Demo, code, minHeight } = AGENT_DEMOS[slug];
  return <>
    <PreviewBlock code={code} minHeight={minHeight}><Demo /></PreviewBlock>
    {slug === "run-controls" && <><h3 className="mt-6 text-sm font-medium">队列调序与附件管理</h3>
      <PreviewBlock code={KIT_CODE.composer} minHeight={320}><ComposerPartsDemo /></PreviewBlock></>}
  </>;
}
