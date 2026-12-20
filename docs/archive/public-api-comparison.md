# 主分支与迁移版本 API 对照

基准 main：e5eef08e16ec6d1c62ac7e54033aba5cace51d84。当前 HEAD：e5eef08e16ec6d1c62ac7e54033aba5cace51d84，包含本地未提交源码。

通过 TypeScript 编译器解析 core 根入口的公开组件与实际参数类型，包含继承属性。以下是静态接口核对，不代表行为、示例或浏览器验收通过。类型文字变化需人工判断是否为破坏性修改。

## 智能体与聊天相关组件

| 组件 | main 参数数 | 当前参数数 | 新增参数 | 删除参数 | 类型变化 |
|---|---:|---:|---|---|---|
| ChatBubble | 22 | 22 | — | — | — |
| ChatInputBar | 62 | 62 | — | — | — |
| TopBar | 3 | 3 | — | — | — |
| PageTitleToolbar | 13 | 13 | — | — | — |
| AppLayout | 50 | 50 | — | — | — |
| AskAi | 15 | 15 | — | — | — |
| ThinkingTrace | 11 | 11 | — | — | — |
| StreamingAnswer | 16 | 16 | — | — | — |
| ApprovalCard | 11 | 11 | — | — | — |
| ToolChips | 11 | 11 | — | — | — |
| AgentTaskRows | 5 | 5 | — | — | — |
| ContextCards | 6 | 6 | — | — | — |
| RecommendationCard | 12 | 16 | selectedAlternativeId, accepted, onUndo, compact | — | — |
| AgentDiffTable | 11 | 11 | — | — | — |
| AgentCodeBlock | 15 | 17 | highlightLines, lineNumbers | — | — |
| InsightCards | 8 | 8 | — | — | — |
| CommandSearch | 12 | 14 | menuShortcuts, onDismiss | — | — |
| AgentFlowchart | 10 | 10 | — | — | — |
| Conversation | 6 | 6 | — | — | — |
| AgentMessage | 7 | 7 | — | — | — |
| MessageActions | 11 | 15 | retrying, onReadChange, reading, confirmReason | — | — |
| PromptSuggestions | 5 | 5 | — | — | — |
| ArtifactCard | 9 | 9 | — | — | — |
| AgentParts | 8 | 8 | — | — | — |
| ThinkingIndicator | 7 | 11 | phase, loop, done, doneLabel | — | — |
| Reasoning | 13 | 14 | collapseOnDone | — | — |
| ToolCall | 22 | 22 | — | — | — |
| ToolCallGroup | 9 | 9 | — | — | — |
| Question | 12 | 12 | — | — | — |
| ChoiceCard | 9 | 9 | — | — | — |
| Approval | 19 | 20 | onEdit | — | — |
| ApprovalGates | 0 | 6 | title, requests, onDecide, busy, locale, className | — | — |
| ConfirmCard | 10 | 10 | — | — | — |
| Citation | 4 | 6 | expanded, onExpand | — | — |
| CitedAnswer | 9 | 9 | — | — | — |
| PromptQueue | 8 | 8 | — | — | — |
| RunControls | 13 | 16 | onQueue, mode, onModeChange | — | — |
| AttachmentList | 6 | 6 | — | — | — |
| AgentWelcome | 6 | 6 | — | — | — |
| AgentPanel | 17 | 17 | — | — | — |
| AgentPlan | 13 | 13 | — | — | — |
| AgentTrail | 6 | 6 | — | — | — |
| RunProgress | 2 | 2 | — | — | — |
| ChangeLedger | 7 | 8 | onRedo | — | — |
| AgentCheckpoints | 7 | 7 | — | — | — |
| AutonomySelector | 7 | 7 | — | — | — |
| AgentInbox | 10 | 11 | view | — | — |
| RunningNow | 4 | 6 | onPausedChange, onOpenTasks | — | tasks |
| AwaySummary | 6 | 7 | limit | — | — |
| ContextUsage | 10 | 13 | compacting, model, onNewChat | — | variant |
| TraceWaterfall | 9 | 10 | windowMs | — | — |
| AgentTree | 6 | 8 | layout, onAction | — | — |
| AgentLanes | 8 | 10 | duration, onDecision | — | lanes |
| BlockedOnYou | 0 | 10 | title, lanes, blocks, now, windowMs, startMinute, onApprove, busy, locale, className | — | — |
| ChangeSummary | 0 | 6 | items, title, period, locale, motion, className | — | — |
| DecisionInbox | 0 | 5 | items, onAnswer, locale, motion, className | — | — |
| DecisionLoop | 0 | 12 | title, autoPlay, motion, locale, className, event, model, choices, threshold, checks, review, feedback | — | — |
| DecisionPipeline | 0 | 6 | title, autoPlay, motion, locale, className, runs | — | — |
| DecisionTable | 0 | 8 | title, autoPlay, motion, locale, className, request, inputs, rules | — | — |
| DecisionTree | 0 | 6 | title, nodes, onConfirm, busy, locale, className | — | — |
| DiffTimeline | 0 | 6 | edits, title, autoPlay, motion, locale, className | — | — |
| GuardrailFunnel | 0 | 5 | ranges, onAllowOnce, title, locale, className | — | — |
| ProgressTracker | 0 | 8 | items, defaultCompleted, autoPlay, onChange, title, locale, motion, className | — | — |
| ScheduledRuns | 0 | 8 | days, hours, tasks, initial, onChange, title, locale, className | — | — |
| SelfReviewLoop | 0 | 7 | rounds, threshold, limit, title, motion, locale, className | — | — |
| ThreatModel | 0 | 6 | zones, flows, onMarkFixed, title, locale, className | — | — |
| AIAnswer | 0 | 12 | question, text, sources, wordsPerSecond, followUps, onFollowUp, onFeedback, onRegenerate, onCopy, motion, locale, className | — | — |
| DeepResearchProgress | 0 | 8 | sources, sections, completed, stopped, onStop, title, locale, className | — | — |
| EmailDraft | 0 | 8 | subject, recipients, tones, compose, attachments, onSend, locale, className | — | — |
| FeedbackMemory | 0 | 6 | feedback, rules, limit, onDecide, locale, className | — | — |
| PermissionRequest | 0 | 11 | requester, action, reason, effect, outcome, onAllow, onDeny, onRevoke, busy, locale, className | — | — |
| PromptLibrary | 0 | 5 | prompts, onUse, onCopy, locale, className | — | — |
| ReasoningSummary | 0 | 3 | steps, locale, className | — | — |
| ResponseStream | 0 | 20 | status, activity, startedAt, duration, error, onStop, onResume, onRetry, onDismiss, onQueue, mode, onModeChange, onSteer, locale, motion, className, question, text, queue, onRemove | — | — |
| CommentThread | 0 | 6 | comments, onClose, locale, className, assistant, onReply | — | — |
| CommentsPanel | 0 | 7 | comments, onClose, locale, className, onComment, onResolve, onRunEdit | — | — |
| ComputerUse | 0 | 9 | title, location, fields, current, manual, onManualChange, onChange, locale, className | — | — |
| SetupGuide | 0 | 7 | groups, onToggle, title, onEdit, onClose, locale, className | — | — |
| TipsPanel | 0 | 5 | tips, onAction, onClose, locale, className | — | — |
| AgentTimeSplit | 0 | 7 | title, minutes, href, onOpen, locale, motion, className | — | — |
| BeliefTrail | 0 | 6 | question, sources, read, locale, motion, className | — | — |
| BreakdownChart | 0 | 5 | title, records, locale, motion, className | — | — |
| CommitTrail | 0 | 7 | branch, commits, committing, defaultExpanded, locale, motion, className | — | — |
| CompactBreakdown | 0 | 8 | title, periods, defaultPeriod, formatOptions, onPeriodChange, locale, motion, className | — | — |
| ConflictRadar | 0 | 10 | title, agents, files, pending, choices, onChoose, onMerge, disabled, locale, className | — | — |
| KpiChart | 0 | 8 | title, value, change, dates, series, formatOptions, locale, className | — | — |
| ModelUsage | 0 | 7 | title, records, currency, previous, locale, motion, className | — | — |
| ParallelAttempts | 0 | 8 | task, attempts, selected, onSelect, currency, locale, motion, className | — | — |
| RateLimitPlanner | 0 | 8 | title, runs, limit, onChange, onAdd, locale, motion, className | — | — |
| RerankList | 0 | 9 | query, chunks, keep, evaluated, paused, onPauseChange, locale, motion, className | — | — |
| RunTransit | 0 | 10 | title, from, to, progress, remaining, state, href, locale, motion, className | — | — |
| RunWindow | 0 | 11 | title, label, range, value, step, now, onChange, href, locale, motion, className | — | — |
| TrendChart | 0 | 9 | label, points, variant, activeIndex, onActiveIndexChange, formatOptions, locale, motion, className | — | — |
| UsageMeter | 0 | 9 | title, subtitle, periods, threshold, onPeriodChange, onUpgrade, locale, motion, className | — | — |
| AgentFlameGraph | 0 | 5 | title, root, onRetry, locale, className | — | — |
| AgentMetroMap | 0 | 7 | title, stops, lines, onDecision, locale, motion, className | — | — |
| AgentOverlapMap | 0 | 5 | title, agents, conflicts, locale, className | — | — |
| AgentQueue | 0 | 14 | title, jobs, workers, maxWorkers, paused, onReplay, onPausedChange, onWorkersChange, depth, throughput, waitP95, locale, motion, className | — | — |
| AgentSequence | 0 | 5 | title, participants, messages, locale, className | — | — |
| AgentStateMachine | 0 | 7 | title, states, transitions, current, onDecision, locale, className | — | — |
| AgentTiming | 0 | 7 | title, lanes, handoffs, now, duration, locale, className | — | — |
| BillingSchedule | 0 | 6 | title, value, onChange, currency, locale, className | — | — |
| CostWaterfall | 0 | 5 | title, steps, locale, className, motion | — | — |
| CriticalPath | 0 | 5 | title, spans, step, locale, className | — | — |
| ExperimentCard | 0 | 9 | title, subtitle, metrics, variants, winner, onWinnerChange, locale, motion, className | — | — |
| FallbackChain | 0 | 5 | title, attempts, response, locale, className | — | — |
| InferenceTrace | 0 | 11 | title, subtitle, stages, elapsed, firstToken, tokens, duration, finished, motion, locale, className | — | — |
| JudgeBracket | 0 | 5 | title, answers, verdicts, locale, className | — | — |
| LatencyRange | 0 | 8 | title, samples, target, windowSize, onOpen, locale, motion, className | — | — |
| MeteringChart | 0 | 7 | title, days, currency, live, motion, locale, className | — | — |
| ModelFit | 0 | 9 | title, total, available, models, quantizations, initialQuantization, onQuantizationChange, locale, className | — | — |
| ModelPull | 0 | 9 | title, layers, stage, bytesPerSecond, error, onRun, onRetry, locale, className | — | — |
| ModelRouter | 0 | 9 | title, routes, policies, initialPolicy, initialFallback, onDeploy, locale, motion, className | — | — |
| PetriNet | 0 | 10 | title, places, steps, paused, intervalMs, onPauseChange, onReset, onFire, locale, className | — | — |
| RepoMap | 0 | 5 | title, files, agents, locale, className | — | — |
| RewindBranches | 0 | 7 | title, attempts, now, duration, capacity, locale, className | — | — |
| RootCauseTree | 0 | 4 | title, root, locale, className | — | — |
| TaintFlow | 0 | 5 | title, actors, messages, locale, className | — | — |
| TokenBudget | 0 | 6 | title, runs, limit, action, locale, className | — | — |
| TokenFlow | 0 | 4 | title, routes, locale, className | — | — |
| TokenForecast | 0 | 5 | title, history, forecast, locale, className | — | — |
| ToolActivity | 0 | 6 | title, days, tools, action, locale, className | — | — |
| ToolCallsNetwork | 0 | 5 | title, calls, live, locale, className | — | — |
| WritingAssistant | 0 | 8 | turns, suggestions, onSend, onDictate, title, welcome, locale, className | — | — |
| ContextCompaction | 0 | 8 | title, items, limit, threshold, compacting, onCompact, locale, className | — | — |
| ContextMap | 0 | 6 | agents, value, onChange, onRemove, locale, className | — | — |
| ReactionBar | 0 | 5 | counts, active, onToggle, locale, className | — | — |
| VoiceSession | 0 | 13 | title, turn, phase, user, assistant, pauseMs, latency, budgetMs, paused, onPauseChange, onInterrupt, locale, className | — | — |
| AgentActivityLog | 0 | 5 | title, entries, onDecision, locale, className | — | — |
| AgentBoard | 0 | 7 | agents, projects, outputs, onOpen, onReview, locale, className | — | — |
| AgentCrew | 0 | 7 | projects, value, onChange, onSteer, handoff, locale, className | — | — |
| AgentCursors | 0 | 7 | title, suggestions, layout, preview, onAccept, locale, className | — | — |
| AgentFindings | 0 | 5 | agents, findings, limit, locale, className | — | — |
| AgentFleet | 0 | 5 | agents, onTaskAction, onAnswer, locale, className | — | — |
| AgentIssueStack | 0 | 5 | issues, variant, onChange, locale, className | — | — |
| AgentMonitor | 0 | 9 | name, model, cost, completed, total, run, onAction, locale, className | — | — |
| AgentRecap | 0 | 6 | start, end, events, onAction, locale, className | — | — |
| AgentTaskQueue | 0 | 8 | agent, current, waiting, completedToday, onRemove, onReorder, locale, className | — | — |
| CaseModel | 0 | 6 | stages, completed, planned, onAction, locale, className | — | — |
| ExtractionReview | 0 | 4 | documents, onReview, locale, className | — | — |
| FlowBuilder | 0 | 7 | title, trigger, steps, onChange, onTestStep, locale, className | — | — |
| MemoryGraph | 0 | 14 | agent, memories, tools, activeTool, disabledMemories, disabledTools, onToggleMemory, onToggleTool, onForget, onFiles, onConnect, onSelectTool, locale, className | — | — |
| MemoryPanel | 0 | 7 | items, enabled, onEnabledChange, onChange, onAdd, locale, className | — | — |
| ProjectTaskCard | 0 | 9 | title, due, tasks, status, onStatusChange, onToggle, onOpen, locale, className | — | — |
| SourceMap | 0 | 5 | title, text, fields, locale, className | — | — |
| ToolAccessMap | 0 | 4 | agents, onReplay, locale, className | — | — |
| WorkflowRunTimeline | 0 | 7 | start, end, now, tracks, onReview, locale, className | — | — |
| AgentBranches | 0 | 9 | title, lead, leadTokens, contextLimit, duration, elapsed, groups, locale, className | — | — |
| AgentConsensus | 0 | 6 | question, agents, options, rounds, locale, className | — | — |
| AgentFinder | 0 | 6 | title, entries, onAction, description, locale, className | — | — |
| AgentGraph | 0 | 8 | nodes, connections, event, callsPerMinute, cost, onReview, locale, className | — | — |
| AgentHandoff | 0 | 6 | agents, waiting, onAssign, transfers, locale, className | — | — |
| AgentLoop | 0 | 8 | title, stages, visits, returns, artifacts, complete, locale, className | — | — |
| AgentMailroom | 0 | 6 | items, teams, movedId, onAssign, locale, className | — | — |
| AgentOrgChart | 0 | 6 | title, root, onResolve, onEscalate, locale, className | — | — |
| AgentRouter | 0 | 10 | title, count, request, model, confidence, threshold, destination, agents, locale, className | — | — |
| AgentWorkbench | 0 | 10 | requester, avatar, prompt, assistant, files, tools, steps, complete, locale, className | — | — |
| CollaborationStream | 0 | 6 | members, messages, live, onSend, locale, className | — | — |
| DelegateBoard | 0 | 6 | tasks, agents, startMinute, onChange, locale, className | — | — |
| FanOutGrid | 0 | 7 | title, tasks, cost, secondsLeft, onRetry, locale, className | — | — |
| HandoffRelay | 0 | 6 | title, agents, events, intervalMs, locale, className | — | — |
| HandoffSwimlanes | 0 | 6 | title, lanes, steps, onDecision, locale, className | — | — |
| ModelPicker | 0 | 9 | models, value, onChange, effort, onEffortChange, webSearch, onWebSearchChange, locale, className | — | — |
| PromptHistory | 0 | 7 | title, items, summary, onSelect, onResend, locale, className | — | — |
| IntegrationPicker | 0 | 6 | services, onToggle, onExplore, host, locale, className | — | — |
| IntegrationSettings | 0 | 9 | name, icon, connectedAt, saved, timezones, onSave, onGenerate, locale, className | — | — |
| ContextRelay | 0 | 9 | tasks, completed, splitAt, limit, note, transferred, agent, locale, className | — | — |
| AgentSteering | 0 | 11 | steps, current, paused, queue, onPauseChange, onQueue, onInterrupt, onRemove, title, locale, className | — | — |
| AgentRoadmap | 0 | 5 | tasks, today, title, locale, className | — | — |
| PlanVsActual | 0 | 7 | title, steps, now, cost, locale, motion, className | — | — |
| ReviewCenter | 0 | 8 | title, pending, reviewed, onReview, onUndo, busy, locale, className | — | — |
| DecisionCard | 0 | 6 | pending, onAnswer, onLater, reveal, locale, className | — | — |
| Composer | 22 | 22 | — | — | — |
| ComposerHeader | 2 | 2 | — | — | — |
| ComposerInput | 5 | 5 | — | — | — |
| ComposerToolbar | 2 | 2 | — | — | — |
| ComposerAction | 7 | 7 | — | — | — |
| ComposerModelMenu | 4 | 4 | — | — | — |
| ComposerSend | 3 | 3 | — | — | — |
| ConversationList | 12 | 12 | — | — | — |
| InlineDiff | 8 | 8 | — | — | — |

## 全部公开组件

| 组件 | main 参数数 | 当前参数数 | 新增参数 | 删除参数 | 类型变化 |
|---|---:|---:|---|---|---|
| NotificationBadge | 2 | 4 | max, className | — | — |
| Label | 4 | 7 | dot, icon, className | — | — |
| CircleIcon | 4 | 4 | — | — | — |
| ArtisticIcon | 3 | 3 | — | — | — |
| Button | 305 | 305 | — | — | — |
| PlusIcon | 1 | 1 | — | — | — |
| CloseIcon | 1 | 1 | — | — | — |
| CheckIcon | 1 | 1 | — | — | — |
| IconButton | 297 | 297 | — | — | — |
| StyledLink | 9 | 9 | — | — | — |
| ProgressBar | 14 | 14 | — | — | — |
| Checkbox | 292 | 292 | — | — | — |
| Checklist | 8 | 8 | — | — | — |
| ChecklistItem | 10 | 10 | — | — | — |
| Avatar | 6 | 9 | status, shape, mark | — | color |
| AvatarGroup | 2 | 3 | max | — | — |
| SurfaceCard | 287 | 288 | activation | — | — |
| StatCard | 18 | 22 | lowerIsBetter, chart, chartPosition, href | — | — |
| ProjectCard | 13 | 13 | — | — | — |
| TaskCard | 14 | 14 | — | — | — |
| UserCard | 11 | 11 | — | — | — |
| ProgressStatCard | 15 | 15 | — | — | — |
| LineChartStatCard | 18 | 18 | — | — | — |
| WheelChartStatCard | 13 | 13 | — | — | — |
| BarChartStatCard | 12 | 12 | — | — | — |
| BalanceCard | 14 | 14 | — | — | — |
| DebitCard | 9 | 9 | — | — | — |
| CreditCard | 10 | 10 | — | — | — |
| ImageStatCard | 16 | 16 | — | — | — |
| HighlightCard | 8 | 8 | — | — | — |
| ProgressCard | 10 | 10 | — | — | — |
| ActivityCard | 8 | 8 | — | — | — |
| ContactItem | 11 | 11 | — | — | — |
| ChatBubble | 22 | 22 | — | — | — |
| ChatInputBar | 62 | 62 | — | — | — |
| CommentItem | 9 | 9 | — | — | — |
| ReviewItem | 14 | 14 | — | — | — |
| FilterGroup | 5 | 5 | — | — | — |
| FilterTrigger | 6 | 6 | — | — | — |
| FilterPanel | 10 | 10 | — | — | — |
| HistoryItem | 11 | 11 | — | — | — |
| HistoryGrouped | 8 | 8 | — | — | — |
| EventTag | 7 | 7 | — | — | — |
| CalendarDayCell | 9 | 10 | onDayClick | — | — |
| CalendarWeekRow | 3 | 3 | — | — | — |
| EventCard | 7 | 7 | — | — | — |
| SmallCalendar | 7 | 7 | — | — | — |
| SmallDailyCalendar | 7 | 7 | — | — | — |
| FullCalendar | 12 | 15 | enableYearView, schedule, now | — | view, onViewChange |
| MeterChart | 7 | 7 | — | — | — |
| HalfDonutChart | 7 | 7 | — | — | — |
| DashedHalfDonutChart | 7 | 7 | — | — | — |
| DonutChart | 15 | 15 | — | — | — |
| PieChart | 4 | 4 | — | — | — |
| MultilayerDonutChart | 10 | 10 | — | — | — |
| BubbleChart | 3 | 3 | — | — | — |
| BarChart | 19 | 19 | — | — | — |
| BarHorizontalChart | 15 | 15 | — | — | — |
| BarUpsideDownChart | 12 | 12 | — | — | — |
| SmoothLineChart | 18 | 18 | — | — | — |
| ChartTooltip | 2 | 2 | — | — | — |
| ChartCard | 10 | 10 | — | — | — |
| ChartListItem | 7 | 7 | — | — | — |
| ChartLegendItem | 5 | 5 | — | — | — |
| ChartValueRow | 5 | 5 | — | — | — |
| ChartStatFooter | 2 | 2 | — | — | — |
| ListItem | 12 | 12 | — | — | — |
| DescriptionItem | 5 | 5 | — | — | — |
| ListGroup | 13 | 13 | — | — | — |
| MapCard | 9 | 9 | — | — | — |
| MenuItem | 15 | 15 | — | — | — |
| DropdownPanel | 5 | 5 | — | — | — |
| FilterMenu | 0 | 7 | groups, value, onChange, defaultExpanded, disabled, locale, className | — | — |
| HoverCard | 0 | 9 | trigger, children, delay, closeDelay, side, align, onOpenChange, className, motion | — | — |
| DropdownMenu | 11 | 12 | glide | — | — |
| ContextMenu | 9 | 10 | areaLabel | — | — |
| IconTrigger | 15 | 15 | — | — | — |
| ProfileCard | 8 | 8 | — | — | — |
| NotificationStack | 0 | 6 | items, onDismiss, empty, locale, motion, className | — | — |
| NotificationItem | 10 | 10 | — | — | — |
| KebabMenu | 6 | 6 | — | — | — |
| SidebarMenu | 16 | 16 | — | — | — |
| TextField | 323 | 323 | — | — | height |
| TextArea | 301 | 301 | — | — | — |
| SelectOption | 16 | 16 | — | — | — |
| MediaUpload | 8 | 8 | — | — | — |
| ProfileImgUpload | 6 | 6 | — | — | — |
| FileUpload | 9 | 10 | dropzone | — | — |
| FileCard | 6 | 6 | — | — | — |
| FileTypeIcon | 3 | 3 | — | — | — |
| Datepicker | 19 | 23 | disabledDate, weekStartsOn, periodComparison, onComparisonChange | — | — |
| Toggle | 12 | 13 | descriptionId | — | — |
| RadioButton | 5 | 5 | — | — | — |
| RadioWithLabel | 9 | 9 | — | — | — |
| CheckboxControl | 292 | 292 | — | — | — |
| CheckboxWithLabel | 13 | 16 | description, errorMessage, card | — | — |
| IconSelector | 8 | 8 | — | — | — |
| IconPicker | 6 | 6 | — | — | — |
| ColorPicker | 4 | 4 | — | — | — |
| TextFieldSelectSuffix | 5 | 5 | — | — | — |
| Combobox | 18 | 21 | onCreate, highlightMatches, footer | — | — |
| Autocomplete | 19 | 19 | — | — | — |
| NumberField | 19 | 21 | largeStep, controls | — | — |
| Slider | 17 | 17 | — | — | — |
| Form | 5 | 5 | — | — | — |
| FormField | 8 | 10 | marker, count | — | — |
| Fieldset | 4 | 4 | — | — | — |
| RadioGroup | 11 | 11 | — | — | — |
| CheckboxGroup | 12 | 12 | — | — | — |
| ToggleGroup | 9 | 10 | variant | — | — |
| Cascader | 18 | 18 | — | — | — |
| TimePicker | 17 | 17 | — | — | — |
| TimeCombobox | 0 | 14 | label, value, defaultValue, onChange, min, max, step, locale, hour12, placeholder, name, disabled, motion, className | — | — |
| TagInput | 15 | 17 | pasteWhitespace, keyboardSelection | — | — |
| Transfer | 10 | 10 | — | — | — |
| DateTimePicker | 19 | 19 | — | — | — |
| PeriodPicker | 18 | 18 | — | — | — |
| TreeSelect | 19 | 19 | — | — | — |
| ConfirmationDialog | 13 | 13 | — | — | — |
| Popover | 14 | 14 | — | — | — |
| PreviewCard | 11 | 11 | — | — | — |
| Collapsible | 8 | 8 | — | — | — |
| Menubar | 5 | 5 | — | — | — |
| NavigationMenu | 4 | 4 | — | — | — |
| ScrollArea | 7 | 9 | fadeEdges, focusOnOverflow | — | — |
| Tooltip | 8 | 9 | shortcut | — | — |
| TooltipBubble | 3 | 3 | — | — | — |
| TooltipAnchor | 290 | 290 | — | — | — |
| TooltipGroup | 3 | 3 | — | — | — |
| PageDot | 5 | 5 | — | — | — |
| Pagination | 7 | 8 | boundaries | — | — |
| StepperForm | 0 | 6 | steps, onComplete, success, locale, motion, className | — | — |
| Stepper | 9 | 9 | — | — | — |
| TabBar | 9 | 9 | — | — | — |
| ButtonGroup | 8 | 10 | draggable, variant | — | — |
| SplitButton | 305 | 305 | — | — | — |
| TopBar | 3 | 3 | — | — | — |
| PageHeader | 56 | 56 | — | — | — |
| ColorPopover | 0 | 10 | label, value, defaultValue, alpha, presets, onPreview, onChange, disabled, locale, className | — | — |
| Breadcrumbs | 8 | 9 | maxItemWidth | — | — |
| Toolbar | 6 | 6 | — | — | — |
| ToolbarSearchInput | 7 | 7 | — | — | — |
| ToolbarSelectDropdown | 9 | 9 | — | — | — |
| ToolbarDatepicker | 5 | 5 | — | — | — |
| ToolbarFilterButton | 4 | 4 | — | — | — |
| ToolbarShowSelect | 6 | 6 | — | — | — |
| ToolbarActions | 2 | 2 | — | — | — |
| ToolbarKebabButton | 3 | 3 | — | — | — |
| ToolbarFavoriteButton | 2 | 2 | — | — | — |
| ToolbarPillTabs | 5 | 5 | — | — | — |
| PageTitleToolbar | 13 | 13 | — | — | — |
| CurrencyConverter | 20 | 20 | — | — | — |
| ProfileMenu | 0 | 9 | name, email, trigger, motion, avatar, items, setup, locale, className | — | — |
| RatingStars | 11 | 12 | clearable | — | — |
| RatingThumbs | 0 | 4 | value, onChange, disabled, locale | — | — |
| ImageGrid | 5 | 5 | — | — | — |
| ProductRow | 5 | 5 | — | — | — |
| SpreadsheetTable | 0 | 6 | title, headers, defaultRows, onChange, renderCell, locale | — | — |
| TableCell | 10 | 10 | — | — | — |
| DataTable | 45 | 45 | — | — | — |
| FullWidthTable | 50 | 50 | — | — | — |
| StatusBadge | 3 | 3 | — | — | — |
| ProgressBadge | 2 | 2 | — | — | — |
| CellText | 1 | 1 | — | — | — |
| CellTextSubtitle | 2 | 2 | — | — | — |
| CellMuted | 1 | 1 | — | — | — |
| CellImageText | 4 | 4 | — | — | — |
| CellProgressValue | 4 | 4 | — | — | — |
| CellKebabMenu | 1 | 1 | — | — | — |
| CellStatusDot | 3 | 3 | — | — | — |
| CellNumber | 6 | 6 | — | — | — |
| CellProgressBar | 3 | 3 | — | — | — |
| CellCode | 1 | 1 | — | — | — |
| CellRating | 2 | 2 | — | — | — |
| CellFile | 3 | 3 | — | — | — |
| CellActions | 5 | 5 | — | — | — |
| CellLink | 3 | 3 | — | — | — |
| CardGlow | 1 | 1 | — | — | — |
| CardTrend | 4 | 4 | — | — | — |
| CardIconChip | 5 | 5 | — | — | — |
| CardKebabButton | 2 | 2 | — | — | — |
| CardAvatarGroup | 4 | 4 | — | — | — |
| StatCardShell | 16 | 16 | — | — | — |
| FinancialOrbs | 2 | 2 | — | — | — |
| ColorSwatch | 4 | 4 | — | — | — |
| ColorSection | 4 | 4 | — | — | — |
| TypefaceBlock | 2 | 2 | — | — | — |
| TypographyWeightSample | 3 | 3 | — | — | — |
| TypographySizeRow | 3 | 3 | — | — | — |
| AppLayout | 50 | 50 | — | — | — |
| AskAi | 15 | 15 | — | — | — |
| ThinkingTrace | 11 | 11 | — | — | — |
| StreamingAnswer | 16 | 16 | — | — | — |
| ApprovalCard | 11 | 11 | — | — | — |
| ToolChips | 11 | 11 | — | — | — |
| AgentTaskRows | 5 | 5 | — | — | — |
| ContextCards | 6 | 6 | — | — | — |
| RecommendationCard | 12 | 16 | selectedAlternativeId, accepted, onUndo, compact | — | — |
| AgentDiffTable | 11 | 11 | — | — | — |
| AgentCodeBlock | 15 | 17 | highlightLines, lineNumbers | — | — |
| InsightCards | 8 | 8 | — | — | — |
| CommandSearch | 12 | 14 | menuShortcuts, onDismiss | — | — |
| AgentFlowchart | 10 | 10 | — | — | — |
| Conversation | 6 | 6 | — | — | — |
| AgentMessage | 7 | 7 | — | — | — |
| MessageActions | 11 | 15 | retrying, onReadChange, reading, confirmReason | — | — |
| PromptSuggestions | 5 | 5 | — | — | — |
| ArtifactCard | 9 | 9 | — | — | — |
| AgentParts | 8 | 8 | — | — | — |
| ThinkingIndicator | 7 | 11 | phase, loop, done, doneLabel | — | — |
| Reasoning | 13 | 14 | collapseOnDone | — | — |
| ToolCall | 22 | 22 | — | — | — |
| ToolCallGroup | 9 | 9 | — | — | — |
| Question | 12 | 12 | — | — | — |
| ChoiceCard | 9 | 9 | — | — | — |
| Approval | 19 | 20 | onEdit | — | — |
| ApprovalGates | 0 | 6 | title, requests, onDecide, busy, locale, className | — | — |
| ConfirmCard | 10 | 10 | — | — | — |
| Citation | 4 | 6 | expanded, onExpand | — | — |
| CitedAnswer | 9 | 9 | — | — | — |
| PromptQueue | 8 | 8 | — | — | — |
| RunControls | 13 | 16 | onQueue, mode, onModeChange | — | — |
| AttachmentList | 6 | 6 | — | — | — |
| AgentWelcome | 6 | 6 | — | — | — |
| AgentPanel | 17 | 17 | — | — | — |
| AgentPlan | 13 | 13 | — | — | — |
| AgentTrail | 6 | 6 | — | — | — |
| RunProgress | 2 | 2 | — | — | — |
| ChangeLedger | 7 | 8 | onRedo | — | — |
| AgentCheckpoints | 7 | 7 | — | — | — |
| AutonomySelector | 7 | 7 | — | — | — |
| AgentInbox | 10 | 11 | view | — | — |
| RunningNow | 4 | 6 | onPausedChange, onOpenTasks | — | tasks |
| AwaySummary | 6 | 7 | limit | — | — |
| ContextUsage | 10 | 13 | compacting, model, onNewChat | — | variant |
| TraceWaterfall | 9 | 10 | windowMs | — | — |
| AgentTree | 6 | 8 | layout, onAction | — | — |
| AgentLanes | 8 | 10 | duration, onDecision | — | lanes |
| BlockedOnYou | 0 | 10 | title, lanes, blocks, now, windowMs, startMinute, onApprove, busy, locale, className | — | — |
| ChangeSummary | 0 | 6 | items, title, period, locale, motion, className | — | — |
| DecisionInbox | 0 | 5 | items, onAnswer, locale, motion, className | — | — |
| DecisionLoop | 0 | 12 | title, autoPlay, motion, locale, className, event, model, choices, threshold, checks, review, feedback | — | — |
| DecisionPipeline | 0 | 6 | title, autoPlay, motion, locale, className, runs | — | — |
| DecisionTable | 0 | 8 | title, autoPlay, motion, locale, className, request, inputs, rules | — | — |
| DecisionTree | 0 | 6 | title, nodes, onConfirm, busy, locale, className | — | — |
| DiffTimeline | 0 | 6 | edits, title, autoPlay, motion, locale, className | — | — |
| GuardrailFunnel | 0 | 5 | ranges, onAllowOnce, title, locale, className | — | — |
| ProgressTracker | 0 | 8 | items, defaultCompleted, autoPlay, onChange, title, locale, motion, className | — | — |
| ScheduledRuns | 0 | 8 | days, hours, tasks, initial, onChange, title, locale, className | — | — |
| SelfReviewLoop | 0 | 7 | rounds, threshold, limit, title, motion, locale, className | — | — |
| ThreatModel | 0 | 6 | zones, flows, onMarkFixed, title, locale, className | — | — |
| AIAnswer | 0 | 12 | question, text, sources, wordsPerSecond, followUps, onFollowUp, onFeedback, onRegenerate, onCopy, motion, locale, className | — | — |
| DeepResearchProgress | 0 | 8 | sources, sections, completed, stopped, onStop, title, locale, className | — | — |
| EmailDraft | 0 | 8 | subject, recipients, tones, compose, attachments, onSend, locale, className | — | — |
| FeedbackMemory | 0 | 6 | feedback, rules, limit, onDecide, locale, className | — | — |
| PermissionRequest | 0 | 11 | requester, action, reason, effect, outcome, onAllow, onDeny, onRevoke, busy, locale, className | — | — |
| PromptLibrary | 0 | 5 | prompts, onUse, onCopy, locale, className | — | — |
| ReasoningSummary | 0 | 3 | steps, locale, className | — | — |
| ResponseStream | 0 | 20 | status, activity, startedAt, duration, error, onStop, onResume, onRetry, onDismiss, onQueue, mode, onModeChange, onSteer, locale, motion, className, question, text, queue, onRemove | — | — |
| CommentThread | 0 | 6 | comments, onClose, locale, className, assistant, onReply | — | — |
| CommentsPanel | 0 | 7 | comments, onClose, locale, className, onComment, onResolve, onRunEdit | — | — |
| ComputerUse | 0 | 9 | title, location, fields, current, manual, onManualChange, onChange, locale, className | — | — |
| SetupGuide | 0 | 7 | groups, onToggle, title, onEdit, onClose, locale, className | — | — |
| TipsPanel | 0 | 5 | tips, onAction, onClose, locale, className | — | — |
| AgentTimeSplit | 0 | 7 | title, minutes, href, onOpen, locale, motion, className | — | — |
| BeliefTrail | 0 | 6 | question, sources, read, locale, motion, className | — | — |
| BreakdownChart | 0 | 5 | title, records, locale, motion, className | — | — |
| CommitTrail | 0 | 7 | branch, commits, committing, defaultExpanded, locale, motion, className | — | — |
| CompactBreakdown | 0 | 8 | title, periods, defaultPeriod, formatOptions, onPeriodChange, locale, motion, className | — | — |
| ConflictRadar | 0 | 10 | title, agents, files, pending, choices, onChoose, onMerge, disabled, locale, className | — | — |
| KpiChart | 0 | 8 | title, value, change, dates, series, formatOptions, locale, className | — | — |
| ModelUsage | 0 | 7 | title, records, currency, previous, locale, motion, className | — | — |
| ParallelAttempts | 0 | 8 | task, attempts, selected, onSelect, currency, locale, motion, className | — | — |
| RateLimitPlanner | 0 | 8 | title, runs, limit, onChange, onAdd, locale, motion, className | — | — |
| RerankList | 0 | 9 | query, chunks, keep, evaluated, paused, onPauseChange, locale, motion, className | — | — |
| RunTransit | 0 | 10 | title, from, to, progress, remaining, state, href, locale, motion, className | — | — |
| RunWindow | 0 | 11 | title, label, range, value, step, now, onChange, href, locale, motion, className | — | — |
| TrendChart | 0 | 9 | label, points, variant, activeIndex, onActiveIndexChange, formatOptions, locale, motion, className | — | — |
| UsageMeter | 0 | 9 | title, subtitle, periods, threshold, onPeriodChange, onUpgrade, locale, motion, className | — | — |
| AgentFlameGraph | 0 | 5 | title, root, onRetry, locale, className | — | — |
| AgentMetroMap | 0 | 7 | title, stops, lines, onDecision, locale, motion, className | — | — |
| AgentOverlapMap | 0 | 5 | title, agents, conflicts, locale, className | — | — |
| AgentQueue | 0 | 14 | title, jobs, workers, maxWorkers, paused, onReplay, onPausedChange, onWorkersChange, depth, throughput, waitP95, locale, motion, className | — | — |
| AgentSequence | 0 | 5 | title, participants, messages, locale, className | — | — |
| AgentStateMachine | 0 | 7 | title, states, transitions, current, onDecision, locale, className | — | — |
| AgentTiming | 0 | 7 | title, lanes, handoffs, now, duration, locale, className | — | — |
| BillingSchedule | 0 | 6 | title, value, onChange, currency, locale, className | — | — |
| CostWaterfall | 0 | 5 | title, steps, locale, className, motion | — | — |
| CriticalPath | 0 | 5 | title, spans, step, locale, className | — | — |
| ExperimentCard | 0 | 9 | title, subtitle, metrics, variants, winner, onWinnerChange, locale, motion, className | — | — |
| FallbackChain | 0 | 5 | title, attempts, response, locale, className | — | — |
| InferenceTrace | 0 | 11 | title, subtitle, stages, elapsed, firstToken, tokens, duration, finished, motion, locale, className | — | — |
| JudgeBracket | 0 | 5 | title, answers, verdicts, locale, className | — | — |
| LatencyRange | 0 | 8 | title, samples, target, windowSize, onOpen, locale, motion, className | — | — |
| MeteringChart | 0 | 7 | title, days, currency, live, motion, locale, className | — | — |
| ModelFit | 0 | 9 | title, total, available, models, quantizations, initialQuantization, onQuantizationChange, locale, className | — | — |
| ModelPull | 0 | 9 | title, layers, stage, bytesPerSecond, error, onRun, onRetry, locale, className | — | — |
| ModelRouter | 0 | 9 | title, routes, policies, initialPolicy, initialFallback, onDeploy, locale, motion, className | — | — |
| PetriNet | 0 | 10 | title, places, steps, paused, intervalMs, onPauseChange, onReset, onFire, locale, className | — | — |
| RepoMap | 0 | 5 | title, files, agents, locale, className | — | — |
| RewindBranches | 0 | 7 | title, attempts, now, duration, capacity, locale, className | — | — |
| RootCauseTree | 0 | 4 | title, root, locale, className | — | — |
| TaintFlow | 0 | 5 | title, actors, messages, locale, className | — | — |
| TokenBudget | 0 | 6 | title, runs, limit, action, locale, className | — | — |
| TokenFlow | 0 | 4 | title, routes, locale, className | — | — |
| TokenForecast | 0 | 5 | title, history, forecast, locale, className | — | — |
| ToolActivity | 0 | 6 | title, days, tools, action, locale, className | — | — |
| ToolCallsNetwork | 0 | 5 | title, calls, live, locale, className | — | — |
| WritingAssistant | 0 | 8 | turns, suggestions, onSend, onDictate, title, welcome, locale, className | — | — |
| ContextCompaction | 0 | 8 | title, items, limit, threshold, compacting, onCompact, locale, className | — | — |
| ContextMap | 0 | 6 | agents, value, onChange, onRemove, locale, className | — | — |
| ReactionBar | 0 | 5 | counts, active, onToggle, locale, className | — | — |
| VoiceSession | 0 | 13 | title, turn, phase, user, assistant, pauseMs, latency, budgetMs, paused, onPauseChange, onInterrupt, locale, className | — | — |
| AgentActivityLog | 0 | 5 | title, entries, onDecision, locale, className | — | — |
| AgentBoard | 0 | 7 | agents, projects, outputs, onOpen, onReview, locale, className | — | — |
| AgentCrew | 0 | 7 | projects, value, onChange, onSteer, handoff, locale, className | — | — |
| AgentCursors | 0 | 7 | title, suggestions, layout, preview, onAccept, locale, className | — | — |
| AgentFindings | 0 | 5 | agents, findings, limit, locale, className | — | — |
| AgentFleet | 0 | 5 | agents, onTaskAction, onAnswer, locale, className | — | — |
| AgentIssueStack | 0 | 5 | issues, variant, onChange, locale, className | — | — |
| AgentMonitor | 0 | 9 | name, model, cost, completed, total, run, onAction, locale, className | — | — |
| AgentRecap | 0 | 6 | start, end, events, onAction, locale, className | — | — |
| AgentTaskQueue | 0 | 8 | agent, current, waiting, completedToday, onRemove, onReorder, locale, className | — | — |
| CaseModel | 0 | 6 | stages, completed, planned, onAction, locale, className | — | — |
| ExtractionReview | 0 | 4 | documents, onReview, locale, className | — | — |
| FlowBuilder | 0 | 7 | title, trigger, steps, onChange, onTestStep, locale, className | — | — |
| MemoryGraph | 0 | 14 | agent, memories, tools, activeTool, disabledMemories, disabledTools, onToggleMemory, onToggleTool, onForget, onFiles, onConnect, onSelectTool, locale, className | — | — |
| MemoryPanel | 0 | 7 | items, enabled, onEnabledChange, onChange, onAdd, locale, className | — | — |
| ProjectTaskCard | 0 | 9 | title, due, tasks, status, onStatusChange, onToggle, onOpen, locale, className | — | — |
| SourceMap | 0 | 5 | title, text, fields, locale, className | — | — |
| ToolAccessMap | 0 | 4 | agents, onReplay, locale, className | — | — |
| WorkflowRunTimeline | 0 | 7 | start, end, now, tracks, onReview, locale, className | — | — |
| AgentBranches | 0 | 9 | title, lead, leadTokens, contextLimit, duration, elapsed, groups, locale, className | — | — |
| AgentConsensus | 0 | 6 | question, agents, options, rounds, locale, className | — | — |
| AgentFinder | 0 | 6 | title, entries, onAction, description, locale, className | — | — |
| AgentGraph | 0 | 8 | nodes, connections, event, callsPerMinute, cost, onReview, locale, className | — | — |
| AgentHandoff | 0 | 6 | agents, waiting, onAssign, transfers, locale, className | — | — |
| AgentLoop | 0 | 8 | title, stages, visits, returns, artifacts, complete, locale, className | — | — |
| AgentMailroom | 0 | 6 | items, teams, movedId, onAssign, locale, className | — | — |
| AgentOrgChart | 0 | 6 | title, root, onResolve, onEscalate, locale, className | — | — |
| AgentRouter | 0 | 10 | title, count, request, model, confidence, threshold, destination, agents, locale, className | — | — |
| AgentWorkbench | 0 | 10 | requester, avatar, prompt, assistant, files, tools, steps, complete, locale, className | — | — |
| CollaborationStream | 0 | 6 | members, messages, live, onSend, locale, className | — | — |
| DelegateBoard | 0 | 6 | tasks, agents, startMinute, onChange, locale, className | — | — |
| FanOutGrid | 0 | 7 | title, tasks, cost, secondsLeft, onRetry, locale, className | — | — |
| HandoffRelay | 0 | 6 | title, agents, events, intervalMs, locale, className | — | — |
| HandoffSwimlanes | 0 | 6 | title, lanes, steps, onDecision, locale, className | — | — |
| ModelPicker | 0 | 9 | models, value, onChange, effort, onEffortChange, webSearch, onWebSearchChange, locale, className | — | — |
| PromptHistory | 0 | 7 | title, items, summary, onSelect, onResend, locale, className | — | — |
| IntegrationPicker | 0 | 6 | services, onToggle, onExplore, host, locale, className | — | — |
| IntegrationSettings | 0 | 9 | name, icon, connectedAt, saved, timezones, onSave, onGenerate, locale, className | — | — |
| ContextRelay | 0 | 9 | tasks, completed, splitAt, limit, note, transferred, agent, locale, className | — | — |
| AgentSteering | 0 | 11 | steps, current, paused, queue, onPauseChange, onQueue, onInterrupt, onRemove, title, locale, className | — | — |
| AgentRoadmap | 0 | 5 | tasks, today, title, locale, className | — | — |
| PlanVsActual | 0 | 7 | title, steps, now, cost, locale, motion, className | — | — |
| ReviewCenter | 0 | 8 | title, pending, reviewed, onReview, onUndo, busy, locale, className | — | — |
| DecisionCard | 0 | 6 | pending, onAnswer, onLater, reveal, locale, className | — | — |
| Composer | 22 | 22 | — | — | — |
| ComposerHeader | 2 | 2 | — | — | — |
| ComposerInput | 5 | 5 | — | — | — |
| ComposerToolbar | 2 | 2 | — | — | — |
| ComposerAction | 7 | 7 | — | — | — |
| ComposerModelMenu | 4 | 4 | — | — | — |
| ComposerSend | 3 | 3 | — | — | — |
| ConversationList | 12 | 12 | — | — | — |
| InlineDiff | 8 | 8 | — | — | — |
| Modal | 12 | 13 | mobileSheet | — | — |
| Drawer | 15 | 16 | mobileSheet | — | — |
| Accordion | 6 | 6 | — | — | — |
| TabsContent | 12 | 12 | — | — | — |
| ToastProvider | 4 | 4 | — | — | — |
| OtpInput | 19 | 20 | variant | — | — |
| CalendarCard | 11 | 11 | — | — | — |
| LiquidTabs | 14 | 14 | — | — | — |
| AddMember | 16 | 16 | — | — | — |
| Folder | 25 | 25 | — | — | — |
| FolderFloat | 6 | 6 | — | — | — |
| Panel | 285 | 285 | — | — | — |
| FileInput | 307 | 307 | — | — | — |
| WalletGoalCard | 14 | 14 | — | — | — |
| ChartHeader | 7 | 7 | — | — | — |
| ChartMetricRow | 1 | 1 | — | — | — |
| GroupedBarChart | 17 | 17 | — | — | — |
| DivergingBarChart | 9 | 9 | — | — | — |
| InfoRow | 3 | 3 | — | — | — |
| Alert | 10 | 10 | — | — | — |
| Spinner | 3 | 3 | — | — | size |
| LoadingOverlay | 4 | 4 | — | — | — |
| Loading | 0 | 6 | loading, children, fallback, delay, label, className | — | — |
| Skeleton | 5 | 5 | — | — | — |
| EmptyState | 6 | 7 | framed | — | — |
| Result | 6 | 6 | — | — | — |
| Descriptions | 7 | 7 | — | — | — |
| Timeline | 3 | 3 | — | — | — |
| Tag | 7 | 7 | — | — | — |
| Kbd | 3 | 6 | platform, combined, ariaLabel | — | keys |
| Separator | 3 | 4 | decorative | — | — |
| CopyButton | 6 | 6 | — | — | — |
| Popconfirm | 14 | 14 | — | — | — |
| Tree | 13 | 14 | guides | — | — |
| Splitter | 13 | 13 | — | — | — |
| Grid | 285 | 285 | — | — | — |
| GridItem | 282 | 282 | — | — | — |
| AppSwitcherDropdown | 6 | 6 | — | — | — |

## 导出变化

删除：无。

新增：AIAnswer, AIAnswerProps, AccessCall, AccessTool, ActivityDay, AgentActivityLog, AgentActivityLogProps, AgentBoard, AgentBoardCard, AgentBoardProject, AgentBoardProps, AgentBranch, AgentBranches, AgentBranchesProps, AgentCheck, AgentConflict, AgentConsensus, AgentConsensusProps, AgentCrew, AgentCrewProps, AgentCursors, AgentCursorsProps, AgentFinder, AgentFinderProps, AgentFinding, AgentFindings, AgentFindingsProps, AgentFlameGraph, AgentFlameGraphProps, AgentFleet, AgentFleetProps, AgentGraph, AgentGraphNode, AgentGraphProps, AgentHandoff, AgentHandoffProps, AgentIssue, AgentIssueStack, AgentIssueStackProps, AgentLogEntry, AgentLoop, AgentLoopProps, AgentMailroom, AgentMailroomProps, AgentMetroMap, AgentMetroMapProps, AgentMonitor, AgentMonitorProps, AgentOrgChart, AgentOrgChartProps, AgentOverlapMap, AgentOverlapMapProps, AgentQueue, AgentQueueJob, AgentQueueProps, AgentRecap, AgentRecapProps, AgentRoadmap, AgentRoadmapProps, AgentRouter, AgentRouterProps, AgentSequence, AgentSequenceProps, AgentStateMachine, AgentStateMachineProps, AgentStateNode, AgentSteering, AgentSteeringProps, AgentTaskQueue, AgentTaskQueueProps, AgentTimeSplit, AgentTimeSplitProps, AgentTiming, AgentTimingProps, AgentTransition, AgentWorkbench, AgentWorkbenchProps, ApprovalGates, ApprovalGatesProps, BeliefSource, BeliefTrail, BeliefTrailProps, BillingItem, BillingPhase, BillingSchedule, BillingScheduleProps, BlockedOnYou, BlockedOnYouProps, BreakdownChart, BreakdownChartProps, BreakdownPeriod, BreakdownRecord, BudgetRun, BuilderPath, BuilderStep, CalendarView, CaseModel, CaseModelProps, CaseStage, CaseTask, CauseNode, ChangeSummary, ChangeSummaryProps, CollaborationMessage, CollaborationStream, CollaborationStreamProps, ColorPopover, ColorPopoverProps, CommentThread, CommentThreadProps, CommentsPanel, CommentsPanelProps, CommitEntry, CommitTrail, CommitTrailProps, CompactBreakdown, CompactBreakdownProps, ComputerField, ComputerUse, ComputerUseProps, ConflictFile, ConflictRadar, ConflictRadarProps, ConsensusVote, ContextCompaction, ContextCompactionProps, ContextMap, ContextMapAgent, ContextMapProps, ContextRelay, ContextRelayProps, ContextSlice, CostStep, CostWaterfall, CostWaterfallProps, CrewInstruction, CrewMember, CrewProject, CriticalPath, CriticalPathProps, CriticalSpan, CursorSuggestion, DecisionBranch, DecisionCall, DecisionCard, DecisionCardProps, DecisionChoice, DecisionCondition, DecisionInbox, DecisionInboxProps, DecisionLoop, DecisionLoopProps, DecisionNode, DecisionPipeline, DecisionPipelineProps, DecisionPrompt, DecisionRule, DecisionRun, DecisionTable, DecisionTableProps, DecisionTree, DecisionTreeProps, DeepResearchProgress, DeepResearchProgressProps, DelegateBoard, DelegateBoardProps, DelegateTask, DiffTimeline, DiffTimelineProps, DiscussionComment, DraftMessage, DraftRecipient, DraftTone, EmailDraft, EmailDraftProps, ExperimentCard, ExperimentCardProps, ExperimentMetric, ExperimentVariant, ExtractionDocument, ExtractionField, ExtractionReview, ExtractionReviewProps, FallbackAttempt, FallbackChain, FallbackChainProps, FanOutGrid, FanOutGridProps, FeedbackMemory, FeedbackMemoryProps, FeedbackRule, FilterMenu, FilterMenuGroup, FilterMenuProps, FinderEntry, FlameSpan, FleetAgent, FlowBuilder, FlowBuilderProps, FlowMessage, ForecastWeek, GateRequest, GuardrailFunnel, GuardrailFunnelProps, GuardrailRange, GuardrailSample, GuardrailStage, HandoffPacket, HandoffRelay, HandoffRelayProps, HandoffStep, HandoffSwimlanes, HandoffSwimlanesProps, HoverCard, HoverCardProps, InboxDecision, InferenceStage, InferenceTrace, InferenceTraceProps, IntegrationConfig, IntegrationPicker, IntegrationPickerProps, IntegrationService, IntegrationSettings, IntegrationSettingsProps, JudgeAnswer, JudgeBracket, JudgeBracketProps, JudgeVerdict, KbdProps, KpiChart, KpiChartProps, KpiSeries, LatencyRange, LatencyRangeProps, LatencySample, Loading, LoadingProps, LoopVisit, MailroomItem, MemoryFeedback, MemoryGraph, MemoryGraphProps, MemoryItem, MemoryPanel, MemoryPanelProps, MemorySource, MemoryTool, MeteringChart, MeteringChartProps, MeteringDay, MetricChange, MetroLine, MetroStop, ModelChoice, ModelEffort, ModelFit, ModelFitProps, ModelLayer, ModelPicker, ModelPickerProps, ModelProfile, ModelPull, ModelPullProps, ModelRoute, ModelRouter, ModelRouterProps, ModelUsage, ModelUsageProps, ModelUsageRecord, MonitorStep, NetworkCall, NotificationStack, NotificationStackProps, OrgAssistant, OrgPerson, OverlapAgent, PanelTip, ParallelAttempt, ParallelAttempts, ParallelAttemptsProps, PermissionDuration, PermissionOutcome, PermissionRequest, PermissionRequestProps, PetriNet, PetriNetProps, PetriPlace, PetriStep, PlanVsActual, PlanVsActualProps, PlannedRun, ProfileMenu, ProfileMenuProps, ProgressTracker, ProgressTrackerProps, ProjectTask, ProjectTaskCard, ProjectTaskCardProps, PromptHistory, PromptHistoryItem, PromptHistoryProps, PromptLibrary, PromptLibraryProps, PromptRevision, QueueJob, RateLimitPlanner, RateLimitPlannerProps, RatingThumbs, ReactionBar, ReactionBarProps, ReactionKind, ReasoningActivity, ReasoningSummary, ReasoningSummaryProps, RecapEvent, RelayTask, RepoAgent, RepoFile, RepoMap, RepoMapProps, RerankChunk, RerankList, RerankListProps, ResearchSection, ResearchSource, ResponseStream, ResponseStreamProps, ReviewCenter, ReviewCenterProps, ReviewRequest, ReviewResult, ReviewRound, RewindAttempt, RewindBranches, RewindBranchesProps, RoadmapTask, RootCauseTree, RootCauseTreeProps, RoutingPolicy, RunAllocation, RunInterval, RunTransit, RunTransitProps, RunWindow, RunWindowProps, SavedPrompt, ScheduledRuns, ScheduledRunsProps, ScheduledTask, SelfReviewLoop, SelfReviewLoopProps, SequenceMessage, SequenceParticipant, SetupGroup, SetupGuide, SetupGuideProps, SourceMap, SourceMapField, SourceMapProps, SpreadsheetTable, SpreadsheetTableProps, StackNotice, SteeringNote, SteeringStep, StepperForm, StepperFormProps, TaintFlow, TaintFlowProps, ThreatFlow, ThreatModel, ThreatModelProps, TimeCombobox, TimeComboboxProps, TimedPlanStep, TimelineEdit, TimingHandoff, TimingLane, TipsPanel, TipsPanelProps, TokenBudget, TokenBudgetProps, TokenFlow, TokenFlowProps, TokenForecast, TokenForecastProps, TokenRoute, TokenWeek, ToolAccessMap, ToolAccessMapProps, ToolActivity, ToolActivityProps, ToolCallsNetwork, ToolCallsNetworkProps, TrendChart, TrendChartProps, TrendPoint, TrustZone, UsageMeter, UsageMeterProps, UsagePeriod, VoiceSession, VoiceSessionProps, VoiceTrack, WorkflowPhase, WorkflowRunTimeline, WorkflowRunTimelineProps, WorkflowTrack, WritingAssistant, WritingAssistantProps, WritingDictation, WritingTurn。

## 智能体与聊天参数明细

### ChatBubble

源码：`core/src/components/ui/chat-bubble.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| type | `"sent" \| "received"` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| reactions | `ChatReaction[] \| undefined` | 否 | [] |
| reactionOptions | `ChatReactionOption[] \| undefined` | 否 | [] |
| onReaction | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onReply | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| replyTo | `ComposerReply \| undefined` | 否 | 未在参数解构处设置 |
| delivery | `"sent" \| "queued" \| "sending" \| "delivered" \| "failed" \| undefined` | 否 | 未在参数解构处设置 |
| variant | `"text" \| "voice" \| "file" \| "image" \| undefined` | 否 | "text" |
| color | `AccentColor \| undefined` | 否 | "blue" |
| content | `string \| undefined` | 否 | 未在参数解构处设置 |
| time | `string \| undefined` | 否 | 未在参数解构处设置 |
| avatar | `string \| undefined` | 否 | 未在参数解构处设置 |
| senderName | `string \| undefined` | 否 | 未在参数解构处设置 |
| images | `string[] \| undefined` | 否 | 未在参数解构处设置 |
| extraImageCount | `number \| undefined` | 否 | 未在参数解构处设置 |
| fileName | `string \| undefined` | 否 | 未在参数解构处设置 |
| fileSize | `string \| undefined` | 否 | 未在参数解构处设置 |
| onFileDownload | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| voiceDuration | `string \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### ChatInputBar

源码：`core/src/components/ui/chat-input-bar.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| replyTo | `ComposerReply \| undefined` | 否 | 未在参数解构处设置 |
| onCancelReply | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| attachments | `ReactNode` | 否 | 未在参数解构处设置 |
| hasAttachments | `boolean \| undefined` | 否 | false |
| voiceState | `ComposerVoiceState \| undefined` | 否 | "idle" |
| voiceLevel | `number \| undefined` | 否 | 未在参数解构处设置 |
| onVoiceStart | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onVoiceEnd | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onVoiceCancel | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| quickActions | `ChatInputBarQuickAction[] \| undefined` | 否 | [] |
| quickActionsLabel | `string \| undefined` | 否 | "快捷操作" |
| hasMessages | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| defaultQuickActionsOpen | `boolean \| undefined` | 否 | true |
| removeQuickActionLabel | `string \| undefined` | 否 | "移除操作" |
| onQuickActionChange | `((action: ChatInputBarQuickAction \| null) => void) \| undefined` | 否 | 未在参数解构处设置 |
| commands | `ComposerCommand[] \| undefined` | 否 | [] |
| commandsLabel | `string \| undefined` | 否 | "命令" |
| emptyCommandsLabel | `string \| undefined` | 否 | "没有匹配的命令" |
| connectedLabel | `string \| undefined` | 否 | "已连接" |
| onDictate | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| dictateLabel | `string \| undefined` | 否 | "语音输入" |
| toolsMenuLabel | `string \| undefined` | 否 | "添加内容和工具" |
| permissions | `ComposerModel[] \| undefined` | 否 | [] |
| permission | `string \| undefined` | 否 | 未在参数解构处设置 |
| onPermissionChange | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| permissionMenuLabel | `string \| undefined` | 否 | "权限" |
| color | `AccentColor \| undefined` | 否 | 未在参数解构处设置 |
| status | `ComposerStatus \| undefined` | 否 | "idle" |
| onStop | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| stopLabel | `string \| undefined` | 否 | "停止生成" |
| stoppingLabel | `string \| undefined` | 否 | "正在停止…" |
| models | `ComposerModel[] \| undefined` | 否 | [] |
| model | `string \| undefined` | 否 | 未在参数解构处设置 |
| onModelChange | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| modelMenuLabel | `string \| undefined` | 否 | "Model" |
| placeholder | `string \| undefined` | 否 | "输入消息..." |
| value | `string \| undefined` | 否 | 未在参数解构处设置 |
| onChange | `((value: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSend | `((message: string, action?: ChatInputBarQuickAction, context?: ChatInputBarSendContext) => void) \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |
| multiline | `boolean \| undefined` | 否 | false |
| rows | `number \| undefined` | 否 | 3 |
| toggles | `ChatInputBarToggle[] \| undefined` | 否 | 未在参数解构处设置 |
| sendLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| showAttachment | `boolean \| undefined` | 否 | true |
| onAttach | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| attachLabel | `string \| undefined` | 否 | "添加附件" |
| sendOnEnter | `boolean \| undefined` | 否 | false |
| disabled | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| sendDisabled | `boolean \| undefined` | 否 | false |
| inputLabel | `string \| undefined` | 否 | "消息内容" |
| clearOnSend | `boolean \| undefined` | 否 | true |
| density | `"default" \| "compact" \| undefined` | 否 | "default" |
| sources | `ComposerSource[] \| undefined` | 否 | [] |
| selectedSources | `ComposerSource[] \| undefined` | 否 | 未在参数解构处设置 |
| defaultSelectedSources | `ComposerSource[] \| undefined` | 否 | [] |
| onSourcesChange | `((sources: ComposerSource[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| removeSourceLabel | `string \| undefined` | 否 | "移除提及" |
| sourcesLabel | `string \| undefined` | 否 | "提及" |
| emptySourcesLabel | `string \| undefined` | 否 | "没有匹配的提及对象" |

### TopBar

源码：`core/src/components/ui/topbar.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| value | `number \| undefined` | 否 | 0 |
| color | `"purple" \| "blue" \| "green" \| undefined` | 否 | "blue" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PageTitleToolbar

源码：`core/src/components/ui/toolbar.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| variant | `"overview" \| "collection" \| "detail" \| "action" \| undefined` | 否 | 未在参数解构处设置 |
| subtitle | `string \| undefined \| undefined` | 否 | 未在参数解构处设置 |
| dateAction | `PageTitleToolbarDateAction \| undefined \| undefined` | 否 | 未在参数解构处设置 |
| primaryAction | `PageTitleToolbarAction \| undefined \| PageTitleToolbarAction` | 否 | 未在参数解构处设置 |
| secondaryAction | `undefined \| PageTitleToolbarAction \| undefined \| PageTitleToolbarAction` | 否 | 未在参数解构处设置 |
| menuAction | `undefined \| PageTitleToolbarMenuAction \| undefined` | 否 | 未在参数解构处设置 |
| askAi | `AskAiProps \| undefined` | 否 | 未在参数解构处设置 |
| title | `string` | 是 | 未在参数解构处设置 |
| breadcrumbItems | `BreadcrumbItem[]` | 否 | 未在参数解构处设置 |
| color | `ToolbarColor \| undefined` | 否 | 未在参数解构处设置 |
| breadcrumbs | `ReactNode` | 否 | 未在参数解构处设置 |
| actions | `ReactNode` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AppLayout

源码：`core/src/components/layouts/app-layout.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| mode | `AppLayoutMode \| undefined` | 否 | "light" |
| profilePosition | `AppLayoutProfilePosition \| undefined` | 否 | "topbar" |
| accent | `AppLayoutAccentColor \| undefined` | 否 | "blue" |
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| logo | `ReactNode` | 否 | 未在参数解构处设置 |
| logoText | `string \| undefined` | 否 | "AideUI" |
| appName | `string \| undefined` | 否 | 未在参数解构处设置 |
| appIcon | `string \| undefined` | 否 | 未在参数解构处设置 |
| appSubtitle | `string \| undefined` | 否 | 未在参数解构处设置 |
| apps | `AppSwitcherItem[] \| undefined` | 否 | 未在参数解构处设置 |
| onAppChange | `((app: AppSwitcherItem) => void) \| undefined` | 否 | 未在参数解构处设置 |
| teamName | `string \| undefined` | 否 | 未在参数解构处设置 |
| teamAvatar | `string \| undefined` | 否 | 未在参数解构处设置 |
| teamMemberCount | `number \| undefined` | 否 | 未在参数解构处设置 |
| teamSubtitle | `string \| undefined` | 否 | 未在参数解构处设置 |
| menuSectionLabel | `string \| undefined` | 否 | "主菜单" |
| favoriteSectionLabel | `string \| undefined` | 否 | "常用项目" |
| teams | `AppSwitcherItem[] \| undefined` | 否 | 未在参数解构处设置 |
| menuItems | `AppLayoutMenuItem[] \| undefined` | 否 | 未在参数解构处设置 |
| favoriteItems | `AppLayoutMenuItem[] \| undefined` | 否 | 未在参数解构处设置 |
| menuSections | `AppLayoutMenuSection[] \| undefined` | 否 | 未在参数解构处设置 |
| profile | `AppLayoutProfile \| undefined` | 否 | 未在参数解构处设置 |
| profileMenuItems | `ProfileMenuItem[] \| undefined` | 否 | 未在参数解构处设置 |
| notifications | `number \| undefined` | 否 | 未在参数解构处设置 |
| messages | `number \| undefined` | 否 | 未在参数解构处设置 |
| language | `LanguageCode \| undefined` | 否 | 未在参数解构处设置 |
| defaultLanguage | `LanguageCode \| undefined` | 否 | "zh-CN" |
| onLanguageChange | `((language: AppLayoutLanguage) => void) \| undefined` | 否 | 未在参数解构处设置 |
| pageHeaderVariant | `AppLayoutPageHeaderVariant \| undefined` | 否 | "home" |
| askAi | `AskAiProps \| undefined` | 否 | 未在参数解构处设置 |
| onBack | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| primaryAction | `{ label: string; onClick?: () => void; } \| undefined` | 否 | 未在参数解构处设置 |
| secondaryAction | `{ label: string; onClick?: () => void; } \| undefined` | 否 | 未在参数解构处设置 |
| searchPlaceholder | `string \| undefined` | 否 | "搜索..." |
| topbarLeftMode | `"search" \| "hamburger" \| undefined` | 否 | "search" |
| topbarAccent | `AppLayoutAccentColor \| undefined` | 否 | 未在参数解构处设置 |
| pageTitle | `string \| undefined` | 否 | 未在参数解构处设置 |
| breadcrumbs | `AppLayoutBreadcrumb[] \| undefined` | 否 | 未在参数解构处设置 |
| showDatePicker | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| showKebab | `boolean \| undefined` | 否 | true |
| showFavorite | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| hideHeader | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| sidebarSlot | `ReactNode` | 否 | 未在参数解构处设置 |
| sidebarWidth | `string \| undefined` | 否 | "16rem" |
| collapsedSidebarWidth | `string \| undefined` | 否 | "5rem" |
| defaultSidebarCollapsed | `boolean \| undefined` | 否 | false |
| hideSidebarWidgets | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| teamLabels | `TeamSwitcherLabels \| undefined` | 否 | 未在参数解构处设置 |
| showTeamActions | `boolean \| undefined` | 否 | false |

### AskAi

源码：`core/src/components/ui/ask-ai.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| color | `AccentColor \| undefined` | 否 | 未在参数解构处设置 |
| label | `string \| undefined` | 否 | "AideUI Agent" |
| suggestions | `string[] \| undefined` | 否 | DEFAULT_SUGGESTIONS |
| placeholder | `string \| undefined` | 否 | "输入问题…" |
| onSend | `(message: string, request: AskAiRequest) => string \| AskAiResponse \| Promise<string \| AskAiResponse>` | 是 | 未在参数解构处设置 |
| disabled | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| messages | `ReactNode` | 否 | 未在参数解构处设置 |
| composer | `ReactNode` | 否 | 未在参数解构处设置 |
| sessions | `AskAiSessionItem[] \| undefined` | 否 | 未在参数解构处设置 |
| currentSessionId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onNewSession | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSelectSession | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| landingTitle | `string \| undefined` | 否 | 未在参数解构处设置 |
| landingDescription | `string \| undefined` | 否 | "告诉我你想了解什么，我来帮你梳理。" |

### ThinkingTrace

源码：`core/src/components/ui/agent/thinking-trace.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| variant | `ThinkingVariant \| undefined` | 否 | "steps" |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| rows | `ThinkingRow[] \| undefined` | 否 | 未在参数解构处设置 |
| activeLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| doneLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| query | `string \| undefined` | 否 | 未在参数解构处设置 |
| settled | `boolean \| undefined` | 否 | false |
| play | `boolean \| undefined` | 否 | true |
| onSettled | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### StreamingAnswer

源码：`core/src/components/ui/agent/streaming-answer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| text | `string` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| streaming | `boolean \| undefined` | 否 | false |
| status | `StreamingAnswerStatus \| undefined` | 否 | 未在参数解构处设置 |
| format | `"plain" \| "markdown" \| undefined` | 否 | "plain" |
| animation | `"fade" \| "blur" \| undefined` | 否 | "fade" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| duration | `number \| undefined` | 否 | 500 |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| sources | `StreamingSource[] \| undefined` | 否 | [] |
| sourcesLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| followUps | `string[] \| undefined` | 否 | [] |
| followUpsLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| onFollowUp | `((text: string, index: number) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDone | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### ApprovalCard

源码：`core/src/components/ui/agent/approval-card.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| questions | `ApprovalQuestion[]` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| skipLabel | `string \| undefined` | 否 | pick(locale, "跳过", "Skip") |
| skipSubmitLabel | `string \| undefined` | 否 | pick(locale, "跳过并提交", "Skip and submit") |
| continueLabel | `string \| undefined` | 否 | pick(locale, "继续", "Continue") |
| sendLabel | `string \| undefined` | 否 | pick(locale, "提交", "Send") |
| sentLabel | `string \| undefined` | 否 | pick(locale, "答案已提交", "Answers sent") |
| onSubmitted | `((answers: Record<string, string[]>) => void) \| undefined` | 否 | 未在参数解构处设置 |
| previousQuestionLabel | `string \| undefined` | 否 | pick(locale, "上一题", "Previous question") |
| nextQuestionLabel | `string \| undefined` | 否 | pick(locale, "下一题", "Next question") |
| className | `string \| undefined` | 否 | "" |

### ToolChips

源码：`core/src/components/ui/agent/tool-chips.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `ToolChipItem[]` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| state | `"idle" \| "success" \| "error" \| "running" \| "cancelled" \| undefined` | 否 | 未在参数解构处设置 |
| result | `ReactNode` | 否 | 未在参数解构处设置 |
| actions | `ReactNode` | 否 | 未在参数解构处设置 |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| defaultOpen | `boolean \| undefined` | 否 | true |
| diffs | `ToolDiffChip[] \| undefined` | 否 | [] |
| summary | `string \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### AgentTaskRows

源码：`core/src/components/ui/agent/agent-task-rows.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| tasks | `AgentTask[]` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| variant | `"list" \| "capsules" \| undefined` | 否 | "list" |
| statusLabels | `Partial<Record<AgentTaskStatus, string>> \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### ContextCards

源码：`core/src/components/ui/agent/context-cards.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| chunks | `ContextChunk[]` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| total | `number \| undefined` | 否 | 未在参数解构处设置 |
| allChunksLabel | `string \| undefined` | 否 | locale === "zh" ? "全部片段" : "All chunks" |
| charactersLabel | `string \| undefined` | 否 | locale === "zh" ? "字符" : "characters" |
| className | `string \| undefined` | 否 | "" |

### RecommendationCard

源码：`core/src/components/ui/agent/recommendation-card.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| body | `string` | 是 | 未在参数解构处设置 |
| confidence | `RecommendationConfidence \| undefined` | 否 | "high" |
| confidenceLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| alternatives | `RecommendationOption[] \| undefined` | 否 | [] |
| selectedAlternativeId | `string \| undefined` | 否 | 未在参数解构处设置 |
| acceptLabel | `string \| undefined` | 否 | locale === "zh" ? "接受建议" : "Accept" |
| accepted | `boolean \| undefined` | 否 | false |
| onUndo | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| compact | `boolean \| undefined` | 否 | false |
| onAccept | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSelectAlternative | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| confidenceLabels | `Partial<Record<RecommendationConfidence, string>> \| undefined` | 否 | 未在参数解构处设置 |
| alternativesLabel | `string \| undefined` | 否 | locale === "zh" ? "其他选项" : "Other options" |
| className | `string \| undefined` | 否 | "" |

### AgentDiffTable

源码：`core/src/components/ui/agent/agent-diff-table.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| columns | `AgentDiffColumn[]` | 是 | 未在参数解构处设置 |
| rows | `AgentDiffRow[]` | 是 | 未在参数解构处设置 |
| applyLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| appliedLabel | `string \| undefined` | 否 | locale === "zh" ? "项变更已应用" : "edits applied" |
| onApply | `((includedIds: string[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| toggleHint | `string \| undefined` | 否 | locale === "zh" ? "点击变更行可取消或重新选择" : "Click changed rows to toggle" |
| formatApplyLabel | `((count: number) => string) \| undefined` | 否 | 未在参数解构处设置 |
| formatAppliedLabel | `((count: number) => string) \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### AgentCodeBlock

源码：`core/src/components/ui/agent/agent-code-block.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| filename | `string` | 是 | 未在参数解构处设置 |
| lines | `string[] \| undefined` | 否 | 未在参数解构处设置 |
| highlightLines | `readonly number[] \| undefined` | 否 | [] |
| lineNumbers | `boolean \| undefined` | 否 | true |
| diff | `AgentCodeDiffRow[] \| undefined` | 否 | 未在参数解构处设置 |
| view | `"code" \| "diff" \| undefined` | 否 | 未在参数解构处设置 |
| onViewChange | `((view: "code" \| "diff") => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| codeLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| diffLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| copyLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| copiedLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| foldRanges | `AgentCodeFoldRange[] \| undefined` | 否 | [] |
| collapsedRangeIds | `string[] \| undefined` | 否 | 未在参数解构处设置 |
| defaultCollapsedRangeIds | `string[] \| undefined` | 否 | [] |
| onCollapsedRangeIdsChange | `((ids: string[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | "" |

### InsightCards

源码：`core/src/components/ui/agent/insight-cards.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| cards | `InsightCard[]` | 是 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| index | `number \| undefined` | 否 | 未在参数解构处设置 |
| onIndexChange | `((index: number) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onAsk | `((prompt: string, card: InsightCard) => void) \| undefined` | 否 | 未在参数解构处设置 |
| previousInsightLabel | `string \| undefined` | 否 | locale === "zh" ? "上一条洞察" : "Previous insight" |
| nextInsightLabel | `string \| undefined` | 否 | locale === "zh" ? "下一条洞察" : "Next insight" |
| className | `string \| undefined` | 否 | "" |

### CommandSearch

源码：`core/src/components/ui/agent/command-search.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `CommandSearchItem[]` | 是 | 未在参数解构处设置 |
| placeholder | `string \| undefined` | 否 | 未在参数解构处设置 |
| emptyLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| query | `string \| undefined` | 否 | 未在参数解构处设置 |
| onQueryChange | `((query: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| menuShortcuts | `boolean \| undefined` | 否 | false |
| onDismiss | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `((item: CommandSearchItem) => void) \| undefined` | 否 | 未在参数解构处设置 |
| groupLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| color | `AccentColor \| undefined` | 否 | "blue" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| autoFocus | `boolean \| undefined` | 否 | false |
| className | `string \| undefined` | 否 | "" |

### AgentFlowchart

源码：`core/src/components/ui/agent/agent-flowchart.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string \| undefined` | 否 | locale === "zh" ? "工作流程" : "Workflow" |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| nodes | `AgentFlowNode[]` | 是 | 未在参数解构处设置 |
| edges | `AgentFlowEdge[] \| undefined` | 否 | [] |
| selectedId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| kindLabels | `Partial<Record<AgentFlowKind, string>> \| undefined` | 否 | 未在参数解构处设置 |
| selectedLabel | `string \| undefined` | 否 | locale === "zh" ? "当前节点" : "Selected" |
| nextLabel | `string \| undefined` | 否 | locale === "zh" ? "下一步" : "Next" |
| className | `string \| undefined` | 否 | "" |

### Conversation

源码：`core/src/components/ui/agent/agent-conversation.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| followKey | `unknown` | 否 | 未在参数解构处设置 |
| locale | `Locale \| undefined` | 否 | "zh" |
| latestLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentMessage

源码：`core/src/components/ui/agent/agent-conversation.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| role | `AgentMessageRole` | 是 | 未在参数解构处设置 |
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| name | `string \| undefined` | 否 | 未在参数解构处设置 |
| avatar | `ReactNode` | 否 | 未在参数解构处设置 |
| time | `string \| undefined` | 否 | 未在参数解构处设置 |
| actions | `ReactNode` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### MessageActions

源码：`core/src/components/ui/agent/agent-conversation.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| copyText | `string \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| retrying | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onReadChange | `((reading: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| reading | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| confirmReason | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onFeedback | `((value: MessageFeedback) => void) \| undefined` | 否 | 未在参数解构处设置 |
| feedback | `MessageFeedback \| undefined` | 否 | 未在参数解构处设置 |
| versions | `{ current: number; total: number; onChange: (index: number) => void; } \| undefined` | 否 | 未在参数解构处设置 |
| onEdit | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| feedbackReasons | `string[] \| undefined` | 否 | [] |
| onFeedbackReason | `((reason: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `Locale \| undefined` | 否 | "zh" |
| labels | `Partial<Record<"next" \| "previous" \| "copy" \| "up" \| "down" \| "copied" \| "retry" \| "edit", string>> \| undefined` | 否 | {} |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PromptSuggestions

源码：`core/src/components/ui/agent/agent-conversation.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| suggestions | `string[]` | 是 | 未在参数解构处设置 |
| onSelect | `(text: string, index: number) => void` | 是 | 未在参数解构处设置 |
| label | `string \| undefined` | 否 | 未在参数解构处设置 |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ArtifactCard

源码：`core/src/components/ui/agent/agent-conversation.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| kind | `ArtifactKind \| undefined` | 否 | "document" |
| meta | `string \| undefined` | 否 | 未在参数解构处设置 |
| status | `ArtifactStatus \| undefined` | 否 | "ready" |
| onOpen | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDownload | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `Locale \| undefined` | 否 | "zh" |
| labels | `Partial<Record<"error" \| "open" \| "generating" \| "download", string>> \| undefined` | 否 | {} |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentParts

源码：`core/src/components/ui/agent/agent-parts.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| parts | `AgentMessagePart[]` | 是 | 未在参数解构处设置 |
| status | `"error" \| "streaming" \| "ready" \| "submitted" \| undefined` | 否 | "ready" |
| renderTool | `Record<string, (part: AgentToolPart) => ReactNode> \| undefined` | 否 | {} |
| onOpenFile | `((part: { url: string; filename?: string; mediaType: string; }) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onToolApproval | `((response: AgentToolApprovalResponse) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `"zh" \| "en" \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ThinkingIndicator

源码：`core/src/components/ui/agent/thinking.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| label | `string \| undefined` | 否 | 未在参数解构处设置 |
| phases | `string[] \| undefined` | 否 | 未在参数解构处设置 |
| phase | `number \| undefined` | 否 | 未在参数解构处设置 |
| loop | `boolean \| undefined` | 否 | false |
| done | `boolean \| undefined` | 否 | false |
| doneLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| phaseDuration | `number \| undefined` | 否 | 2200 |
| startedAt | `number \| Date \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### Reasoning

源码：`core/src/components/ui/agent/thinking.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| status | `ReasoningStatus` | 是 | 未在参数解构处设置 |
| text | `string \| undefined` | 否 | 未在参数解构处设置 |
| steps | `ReasoningStep[] \| undefined` | 否 | [] |
| startedAt | `number \| Date \| undefined` | 否 | 未在参数解构处设置 |
| duration | `number \| undefined` | 否 | 未在参数解构处设置 |
| label | `ReactNode` | 否 | 未在参数解构处设置 |
| doneLabel | `ReactNode` | 否 | 未在参数解构处设置 |
| collapseOnDone | `boolean \| undefined` | 否 | true |
| open | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onOpenChange | `((open: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ToolCall

源码：`core/src/components/ui/agent/tool-call.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| name | `string` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| summary | `ReactNode` | 否 | 未在参数解构处设置 |
| status | `ToolCallStatus` | 是 | 未在参数解构处设置 |
| args | `unknown` | 否 | 未在参数解构处设置 |
| result | `unknown` | 否 | 未在参数解构处设置 |
| error | `string \| undefined` | 否 | 未在参数解构处设置 |
| startedAt | `number \| Date \| undefined` | 否 | 未在参数解构处设置 |
| duration | `number \| undefined` | 否 | 未在参数解构处设置 |
| icon | `ReactNode` | 否 | 未在参数解构处设置 |
| details | `ReactNode` | 否 | 未在参数解构处设置 |
| onRetry | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| approvalReason | `ReactNode` | 否 | 未在参数解构处设置 |
| onApprove | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDeny | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| defaultOpen | `boolean \| undefined` | 否 | false |
| openOnError | `boolean \| undefined` | 否 | true |
| variant | `"row" \| "card" \| undefined` | 否 | "card" |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ToolCallGroup

源码：`core/src/components/ui/agent/tool-call.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| label | `ReactNode` | 否 | 未在参数解构处设置 |
| count | `number \| undefined` | 否 | 未在参数解构处设置 |
| status | `"idle" \| "success" \| "error" \| "running" \| "cancelled" \| undefined` | 否 | "success" |
| statusLabel | `ReactNode` | 否 | 未在参数解构处设置 |
| defaultOpen | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### Question

源码：`core/src/components/ui/agent/question.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| questions | `QuestionItem[]` | 是 | 未在参数解构处设置 |
| onSubmit | `(answers: Record<string, QuestionAnswer>) => void` | 是 | 未在参数解构处设置 |
| onCancel | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| skippable | `boolean \| undefined` | 否 | false |
| answers | `Record<string, QuestionAnswer> \| undefined` | 否 | 未在参数解构处设置 |
| confirm | `boolean \| undefined` | 否 | false |
| disabled | `boolean \| undefined` | 否 | false |
| submitLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| labels | `Partial<Record<"submit" \| "next" \| "previous" \| "sent" \| "skip" \| "skipSubmit" \| "continue" \| "cancel" \| "skipped", string>> \| undefined` | 否 | {} |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ChoiceCard

源码：`core/src/components/ui/agent/question.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| options | `ChoiceOption[]` | 是 | 未在参数解构处设置 |
| multiple | `boolean \| undefined` | 否 | false |
| allowText | `boolean \| undefined` | 否 | false |
| disabled | `boolean \| undefined` | 否 | false |
| answered | `ReactNode` | 否 | 未在参数解构处设置 |
| onAnswer | `(answer: ChoiceAnswer) => void` | 是 | 未在参数解构处设置 |
| onCancel | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |

### Approval

源码：`core/src/components/ui/agent/approval.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| description | `ReactNode` | 否 | 未在参数解构处设置 |
| requester | `ReactNode` | 否 | 未在参数解构处设置 |
| risk | `ApprovalRisk \| undefined` | 否 | 未在参数解构处设置 |
| fields | `ApprovalField[] \| undefined` | 否 | [] |
| preview | `ReactNode` | 否 | 未在参数解构处设置 |
| scopes | `ApprovalScope[] \| undefined` | 否 | 未在参数解构处设置 |
| state | `ApprovalState \| undefined` | 否 | "pending" |
| result | `ReactNode` | 否 | 未在参数解构处设置 |
| onEdit | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onApprove | `((scope: ApprovalScope) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDeny | `((reason?: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| askDenyReason | `boolean \| undefined` | 否 | false |
| expiresIn | `number \| undefined` | 否 | 未在参数解构处设置 |
| onExpire | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| approveLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| denyLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ApprovalGates

源码：`core/src/components/ui/agent/approval-gates.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| requests | `GateRequest[]` | 是 | 未在参数解构处设置 |
| onDecide | `(id: string, decision: "approved" \| "denied", message?: string) => void` | 是 | 未在参数解构处设置 |
| busy | `boolean \| undefined` | 否 | false |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ConfirmCard

源码：`core/src/components/ui/agent/approval.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| fields | `ApprovalField[] \| undefined` | 否 | [] |
| body | `string \| undefined` | 否 | 未在参数解构处设置 |
| confirmLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| cancelLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| state | `"done" \| "cancelled" \| "pending" \| "working" \| undefined` | 否 | "pending" |
| result | `string \| undefined` | 否 | 未在参数解构处设置 |
| onConfirm | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onCancel | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |

### Citation

源码：`core/src/components/ui/agent/cited-answer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| source | `CitationSource` | 是 | 未在参数解构处设置 |
| active | `boolean \| undefined` | 否 | false |
| expanded | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onExpand | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onActiveChange | `((active: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |

### CitedAnswer

源码：`core/src/components/ui/agent/cited-answer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| text | `string` | 是 | 未在参数解构处设置 |
| sources | `CitationSource[]` | 是 | 未在参数解构处设置 |
| hideSourceList | `boolean \| undefined` | 否 | false |
| defaultSourcesOpen | `boolean \| undefined` | 否 | true |
| sourcesLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PromptQueue

源码：`core/src/components/ui/agent/composer-parts.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `QueuedPrompt[]` | 是 | 未在参数解构处设置 |
| onRemove | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onEdit | `((id: string, text: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSendNow | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onMove | `((id: string, direction: -1 \| 1) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RunControls

源码：`core/src/components/ui/agent/composer-parts.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| status | `RunStatus` | 是 | 未在参数解构处设置 |
| activity | `string \| undefined` | 否 | 未在参数解构处设置 |
| startedAt | `number \| Date \| undefined` | 否 | 未在参数解构处设置 |
| duration | `number \| undefined` | 否 | 未在参数解构处设置 |
| error | `string \| undefined` | 否 | 未在参数解构处设置 |
| onStop | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onResume | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDismiss | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onQueue | `((note: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| mode | `"chat" \| "act" \| undefined` | 否 | "chat" |
| onModeChange | `((mode: "chat" \| "act") => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSteer | `((note: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AttachmentList

源码：`core/src/components/ui/agent/composer-parts.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `AttachmentItem[]` | 是 | 未在参数解构处设置 |
| onRemove | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onOpen | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentWelcome

源码：`core/src/components/ui/agent/agent-welcome.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| description | `ReactNode` | 否 | 未在参数解构处设置 |
| icon | `ReactNode` | 否 | 未在参数解构处设置 |
| footer | `ReactNode` | 否 | 未在参数解构处设置 |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentPanel

源码：`core/src/components/ui/agent/agent-panel.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| open | `boolean` | 是 | 未在参数解构处设置 |
| onOpenChange | `(open: boolean) => void` | 是 | 未在参数解构处设置 |
| launcher | `boolean \| undefined` | 否 | true |
| launcherLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| empty | `ReactNode` | 否 | 未在参数解构处设置 |
| followKey | `unknown` | 否 | 未在参数解构处设置 |
| children | `ReactNode` | 否 | 未在参数解构处设置 |
| onNewChat | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| sessions | `ConversationItem[] \| undefined` | 否 | 未在参数解构处设置 |
| currentSessionId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelectSession | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRenameSession | `((id: string, title: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDeleteSession | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onPinSession | `((id: string, pinned: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| notice | `ReactNode` | 否 | 未在参数解构处设置 |
| composer | `ReactNode \| { locale?: "zh" \| "en"; motion?: MotionPreference; replyTo?: ComposerReply; onCancelReply?: () => void; attachments?: ReactNode; hasAttachments?: boolean; voiceState?: ComposerVoiceState; voiceLevel?: number; onVoiceStart?: () => void; onVoiceEnd?: () => void; onVoiceCancel?: () => void; quickActions?: ChatInputBarQuickAction[]; quickActionsLabel?: string; hasMessages?: boolean; defaultQuickActionsOpen?: boolean; removeQuickActionLabel?: string; onQuickActionChange?: (action: ChatInputBarQuickAction \| null) => void; commands?: ComposerCommand[]; commandsLabel?: string; emptyCommandsLabel?: string; connectedLabel?: string; onDictate?: () => void; dictateLabel?: string; toolsMenuLabel?: string; permissions?: ComposerModel[]; permission?: string; onPermissionChange?: (id: string) => void; permissionMenuLabel?: string; color?: AccentColor; status?: ComposerStatus; onStop?: () => void; stopLabel?: string; stoppingLabel?: string; models?: ComposerModel[]; model?: string; onModelChange?: (id: string) => void; modelMenuLabel?: string; placeholder?: string; value?: string; onChange?: (value: string) => void; onSend?: (message: string, action?: ChatInputBarQuickAction, context?: ChatInputBarSendContext) => void; className?: string; multiline?: boolean; rows?: number; toggles?: ChatInputBarToggle[]; sendLabel?: string; showAttachment?: boolean; onAttach?: () => void; attachLabel?: string; sendOnEnter?: boolean; disabled?: boolean; sendDisabled?: boolean; inputLabel?: string; clearOnSend?: boolean; density?: "default" \| "compact"; sources?: ComposerSource[]; selectedSources?: ComposerSource[]; defaultSelectedSources?: ComposerSource[]; onSourcesChange?: (sources: ComposerSource[]) => void; removeSourceLabel?: string; sourcesLabel?: string; emptySourcesLabel?: string; }` | 是 | 未在参数解构处设置 |

### AgentPlan

源码：`core/src/components/ui/agent/agent-run.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| description | `ReactNode` | 否 | 未在参数解构处设置 |
| steps | `PlanStep[]` | 是 | 未在参数解构处设置 |
| mode | `"done" \| "running" \| "review" \| undefined` | 否 | "review" |
| onChange | `((steps: PlanStep[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onApprove | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onCancel | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRetryFrom | `((stepId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| approveLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentTrail

源码：`core/src/components/ui/agent/agent-run.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| steps | `TrailStep[]` | 是 | 未在参数解构处设置 |
| collapseAfter | `number \| undefined` | 否 | 4 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RunProgress

源码：`core/src/components/ui/agent/agent-run.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| steps | `ProgressStep[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |

### ChangeLedger

源码：`core/src/components/ui/agent/agent-governance.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| entries | `LedgerEntry[]` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| onRedo | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onUndo | `((id: string, alsoUndone: string[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentCheckpoints

源码：`core/src/components/ui/agent/agent-governance.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| checkpoints | `Checkpoint[]` | 是 | 未在参数解构处设置 |
| currentId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onRewind | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AutonomySelector

源码：`core/src/components/ui/agent/agent-governance.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| value | `AutonomyLevel` | 是 | 未在参数解构处设置 |
| onChange | `(value: AutonomyLevel) => void` | 是 | 未在参数解构处设置 |
| actions | `AutonomyAction[] \| undefined` | 否 | [] |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentInbox

源码：`core/src/components/ui/agent/agent-ops.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| view | `"list" \| "board" \| undefined` | 否 | "list" |
| tasks | `InboxTask[]` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| onApprove | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onReject | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onOpen | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RunningNow

源码：`core/src/components/ui/agent/agent-ops.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| tasks | `(InboxTask & { paused?: boolean; step?: number; total?: number; })[]` | 是 | 未在参数解构处设置 |
| onPausedChange | `((id: string, paused: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onOpenTasks | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onOpen | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AwaySummary

源码：`core/src/components/ui/agent/agent-ops.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| awayFor | `number` | 是 | 未在参数解构处设置 |
| items | `AwayItem[]` | 是 | 未在参数解构处设置 |
| limit | `number \| undefined` | 否 | 未在参数解构处设置 |
| onDismiss | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ContextUsage

源码：`core/src/components/ui/agent/agent-observe.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| segments | `ContextSegment[]` | 是 | 未在参数解构处设置 |
| limit | `number` | 是 | 未在参数解构处设置 |
| cost | `number \| undefined` | 否 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | 未在参数解构处设置 |
| onRemove | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onCompact | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| variant | `"inline" \| "card" \| "matrix" \| undefined` | 否 | "card" |
| compacting | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| model | `string \| undefined` | 否 | 未在参数解构处设置 |
| onNewChat | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TraceWaterfall

源码：`core/src/components/ui/agent/agent-observe.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| spans | `TraceSpan[]` | 是 | 未在参数解构处设置 |
| windowMs | `number \| undefined` | 否 | 未在参数解构处设置 |
| now | `number \| undefined` | 否 | 未在参数解构处设置 |
| selectedId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentTree

源码：`core/src/components/ui/agent/agent-observe.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| root | `TreeAgent` | 是 | 未在参数解构处设置 |
| layout | `"list" \| "tree" \| undefined` | 否 | 未在参数解构处设置 |
| onAction | `((agent: TreeAgent, action: "approve" \| "reject" \| "retry" \| "dismiss") => void) \| undefined` | 否 | 未在参数解构处设置 |
| selectedId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentLanes

源码：`core/src/components/ui/agent/agent-observe.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| lanes | `{ id: string; name: string; model?: string; icon?: ReactNode; }[]` | 是 | 未在参数解构处设置 |
| blocks | `LaneBlock[]` | 是 | 未在参数解构处设置 |
| now | `number` | 是 | 未在参数解构处设置 |
| duration | `number \| undefined` | 否 | 未在参数解构处设置 |
| onDecision | `((id: string, approved: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### BlockedOnYou

源码：`core/src/components/ui/agent/blocked-on-you.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| lanes | `{ id: string; name: string; model?: string; icon?: ReactNode; }[]` | 是 | 未在参数解构处设置 |
| blocks | `LaneBlock[]` | 是 | 未在参数解构处设置 |
| now | `number` | 是 | 未在参数解构处设置 |
| windowMs | `number \| undefined` | 否 | 未在参数解构处设置 |
| startMinute | `number \| undefined` | 否 | 0 |
| onApprove | `(id: string) => void` | 是 | 未在参数解构处设置 |
| busy | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ChangeSummary

源码：`core/src/components/ui/agent/decision-summary.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `MetricChange[]` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| period | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### DecisionInbox

源码：`core/src/components/ui/agent/decision-summary.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `InboxDecision[]` | 是 | 未在参数解构处设置 |
| onAnswer | `(id: string, choice: 0 \| 1) => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### DecisionLoop

源码：`core/src/components/ui/agent/decision-playback.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| autoPlay | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| event | `string` | 是 | 未在参数解构处设置 |
| model | `string` | 是 | 未在参数解构处设置 |
| choices | `DecisionChoice[]` | 是 | 未在参数解构处设置 |
| threshold | `number` | 是 | 未在参数解构处设置 |
| checks | `{ label: string; passed: boolean; }[] \| undefined` | 否 | [] |
| review | `string` | 是 | 未在参数解构处设置 |
| feedback | `string` | 是 | 未在参数解构处设置 |

### DecisionPipeline

源码：`core/src/components/ui/agent/decision-playback.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| autoPlay | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| runs | `DecisionRun[]` | 是 | 未在参数解构处设置 |

### DecisionTable

源码：`core/src/components/ui/agent/decision-playback.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| autoPlay | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| request | `string` | 是 | 未在参数解构处设置 |
| inputs | `{ label: string; value: string \| number; }[]` | 是 | 未在参数解构处设置 |
| rules | `DecisionRule[]` | 是 | 未在参数解构处设置 |

### DecisionTree

源码：`core/src/components/ui/agent/decision-tree.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| nodes | `DecisionNode[]` | 是 | 未在参数解构处设置 |
| onConfirm | `(path: string[], custom?: string) => void` | 是 | 未在参数解构处设置 |
| busy | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### DiffTimeline

源码：`core/src/components/ui/agent/diff-timeline.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| edits | `TimelineEdit[]` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| autoPlay | `boolean \| undefined` | 否 | false |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### GuardrailFunnel

源码：`core/src/components/ui/agent/guardrail-funnel.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| ranges | `GuardrailRange[]` | 是 | 未在参数解构处设置 |
| onAllowOnce | `((requestId: string) => Promise<void>) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ProgressTracker

源码：`core/src/components/ui/agent/progress-tracker.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `{ id: string; label: string; }[]` | 是 | 未在参数解构处设置 |
| defaultCompleted | `string[] \| undefined` | 否 | [] |
| autoPlay | `boolean \| undefined` | 否 | false |
| onChange | `((completed: string[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ScheduledRuns

源码：`core/src/components/ui/agent/scheduled-runs.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| days | `string[]` | 是 | 未在参数解构处设置 |
| hours | `number[] \| undefined` | 否 | [7, 12, 17] |
| tasks | `ScheduledTask[]` | 是 | 未在参数解构处设置 |
| initial | `RunAllocation[] \| undefined` | 否 | 未在参数解构处设置 |
| onChange | `((schedule: RunAllocation[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### SelfReviewLoop

源码：`core/src/components/ui/agent/self-review-loop.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| rounds | `ReviewRound[]` | 是 | 未在参数解构处设置 |
| threshold | `number` | 是 | 未在参数解构处设置 |
| limit | `number \| undefined` | 否 | rounds.length |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ThreatModel

源码：`core/src/components/ui/agent/threat-model.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| zones | `TrustZone[]` | 是 | 未在参数解构处设置 |
| flows | `ThreatFlow[]` | 是 | 未在参数解构处设置 |
| onMarkFixed | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AIAnswer

源码：`core/src/components/ui/agent/ai-answer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| question | `string` | 是 | 未在参数解构处设置 |
| text | `string` | 是 | 未在参数解构处设置 |
| sources | `CitationSource[]` | 是 | 未在参数解构处设置 |
| wordsPerSecond | `number \| undefined` | 否 | 未在参数解构处设置 |
| followUps | `string[] \| undefined` | 否 | 未在参数解构处设置 |
| onFollowUp | `((question: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onFeedback | `((rating: "up" \| "down" \| null) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRegenerate | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onCopy | `((content: string) => void \| Promise<void>) \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### DeepResearchProgress

源码：`core/src/components/ui/agent/deep-research-progress.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| sources | `ResearchSource[]` | 是 | 未在参数解构处设置 |
| sections | `ResearchSection[]` | 是 | 未在参数解构处设置 |
| completed | `number` | 是 | 未在参数解构处设置 |
| stopped | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onStop | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| title | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### EmailDraft

源码：`core/src/components/ui/agent/email-draft.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| subject | `string` | 是 | 未在参数解构处设置 |
| recipients | `DraftRecipient[]` | 是 | 未在参数解构处设置 |
| tones | `DraftTone[]` | 是 | 未在参数解构处设置 |
| compose | `(recipient: DraftRecipient, tone: DraftTone) => string` | 是 | 未在参数解构处设置 |
| attachments | `string[] \| undefined` | 否 | [] |
| onSend | `(message: DraftMessage) => void \| Promise<void>` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### FeedbackMemory

源码：`core/src/components/ui/agent/feedback-memory.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| feedback | `MemoryFeedback[]` | 是 | 未在参数解构处设置 |
| rules | `FeedbackRule[]` | 是 | 未在参数解构处设置 |
| limit | `number \| undefined` | 否 | 4 |
| onDecide | `(ruleId: string, decision: "kept" \| "forgotten") => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PermissionRequest

源码：`core/src/components/ui/agent/permission-request.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| requester | `string` | 是 | 未在参数解构处设置 |
| action | `string` | 是 | 未在参数解构处设置 |
| reason | `string` | 是 | 未在参数解构处设置 |
| effect | `string` | 是 | 未在参数解构处设置 |
| outcome | `PermissionOutcome` | 是 | 未在参数解构处设置 |
| onAllow | `(duration: PermissionDuration) => void` | 是 | 未在参数解构处设置 |
| onDeny | `() => void` | 是 | 未在参数解构处设置 |
| onRevoke | `() => void` | 是 | 未在参数解构处设置 |
| busy | `boolean \| undefined` | 否 | false |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PromptLibrary

源码：`core/src/components/ui/agent/prompt-library.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| prompts | `SavedPrompt[]` | 是 | 未在参数解构处设置 |
| onUse | `(text: string, prompt: SavedPrompt) => void` | 是 | 未在参数解构处设置 |
| onCopy | `((text: string) => void \| Promise<void>) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ReasoningSummary

源码：`core/src/components/ui/agent/reasoning-summary.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| steps | `ReasoningActivity[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ResponseStream

源码：`core/src/components/ui/agent/response-stream.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| status | `RunStatus` | 是 | 未在参数解构处设置 |
| activity | `string \| undefined` | 否 | 未在参数解构处设置 |
| startedAt | `number \| Date \| undefined` | 否 | 未在参数解构处设置 |
| duration | `number \| undefined` | 否 | 未在参数解构处设置 |
| error | `string \| undefined` | 否 | 未在参数解构处设置 |
| onStop | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onResume | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDismiss | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onQueue | `((note: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| mode | `"chat" \| "act" \| undefined` | 否 | 未在参数解构处设置 |
| onModeChange | `((mode: "chat" \| "act") => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSteer | `((note: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| question | `string` | 是 | 未在参数解构处设置 |
| text | `string` | 是 | 未在参数解构处设置 |
| queue | `QueuedPrompt[] \| undefined` | 否 | [] |
| onRemove | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |

### CommentThread

源码：`core/src/components/ui/agent/comment-thread.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| comments | `DiscussionComment[]` | 是 | 未在参数解构处设置 |
| onClose | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| assistant | `string \| undefined` | 否 | "Atlas" |
| onReply | `(text: string, mentioned: boolean) => void` | 是 | 未在参数解构处设置 |

### CommentsPanel

源码：`core/src/components/ui/agent/comment-thread.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| comments | `DiscussionComment[]` | 是 | 未在参数解构处设置 |
| onClose | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| onComment | `(text: string) => void` | 是 | 未在参数解构处设置 |
| onResolve | `(id: string, resolved: boolean) => void` | 是 | 未在参数解构处设置 |
| onRunEdit | `(id: string, instruction: string) => void` | 是 | 未在参数解构处设置 |

### ComputerUse

源码：`core/src/components/ui/agent/computer-use.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| location | `string` | 是 | 未在参数解构处设置 |
| fields | `ComputerField[]` | 是 | 未在参数解构处设置 |
| current | `number` | 是 | 未在参数解构处设置 |
| manual | `boolean` | 是 | 未在参数解构处设置 |
| onManualChange | `(manual: boolean) => void` | 是 | 未在参数解构处设置 |
| onChange | `(field: string, value: string) => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### SetupGuide

源码：`core/src/components/ui/agent/onboarding.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| groups | `SetupGroup[]` | 是 | 未在参数解构处设置 |
| onToggle | `(groupId: string, taskId: string, done: boolean) => void` | 是 | 未在参数解构处设置 |
| title | `string \| undefined` | 否 | 未在参数解构处设置 |
| onEdit | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onClose | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TipsPanel

源码：`core/src/components/ui/agent/onboarding.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| tips | `PanelTip[]` | 是 | 未在参数解构处设置 |
| onAction | `(id: string) => void` | 是 | 未在参数解构处设置 |
| onClose | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentTimeSplit

源码：`core/src/components/ui/agent/agent-time-split.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| minutes | `{ working: number; tools: number; waiting: number; idle: number; }` | 是 | 未在参数解构处设置 |
| href | `string \| undefined` | 否 | 未在参数解构处设置 |
| onOpen | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### BeliefTrail

源码：`core/src/components/ui/agent/belief-trail.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| question | `ReactNode` | 是 | 未在参数解构处设置 |
| sources | `BeliefSource[]` | 是 | 未在参数解构处设置 |
| read | `number \| undefined` | 否 | sources.length |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### BreakdownChart

源码：`core/src/components/ui/agent/breakdown-chart.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| records | `BreakdownRecord[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### CommitTrail

源码：`core/src/components/ui/agent/commit-trail.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| branch | `string` | 是 | 未在参数解构处设置 |
| commits | `CommitEntry[]` | 是 | 未在参数解构处设置 |
| committing | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| defaultExpanded | `string[] \| undefined` | 否 | [] |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### CompactBreakdown

源码：`core/src/components/ui/agent/compact-breakdown.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| periods | `BreakdownPeriod[]` | 是 | 未在参数解构处设置 |
| defaultPeriod | `string \| undefined` | 否 | 未在参数解构处设置 |
| formatOptions | `Intl.NumberFormatOptions \| undefined` | 否 | 未在参数解构处设置 |
| onPeriodChange | `((label: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ConflictRadar

源码：`core/src/components/ui/agent/conflict-radar.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| agents | `string[]` | 是 | 未在参数解构处设置 |
| files | `ConflictFile[]` | 是 | 未在参数解构处设置 |
| pending | `string[] \| undefined` | 否 | [] |
| choices | `Record<string, string>` | 是 | 未在参数解构处设置 |
| onChoose | `(path: string, agent: string) => void` | 是 | 未在参数解构处设置 |
| onMerge | `(resolved: Record<string, string>) => void` | 是 | 未在参数解构处设置 |
| disabled | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### KpiChart

源码：`core/src/components/ui/agent/kpi-chart.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| value | `number` | 是 | 未在参数解构处设置 |
| change | `number \| undefined` | 否 | 未在参数解构处设置 |
| dates | `string[]` | 是 | 未在参数解构处设置 |
| series | `KpiSeries[]` | 是 | 未在参数解构处设置 |
| formatOptions | `Intl.NumberFormatOptions \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ModelUsage

源码：`core/src/components/ui/agent/model-usage.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| records | `ModelUsageRecord[]` | 是 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | "USD" |
| previous | `Partial<Record<Metric, number>> \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ParallelAttempts

源码：`core/src/components/ui/agent/parallel-attempts.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| task | `ReactNode` | 是 | 未在参数解构处设置 |
| attempts | `ParallelAttempt[]` | 是 | 未在参数解构处设置 |
| selected | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | "USD" |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RateLimitPlanner

源码：`core/src/components/ui/agent/rate-limit-planner.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| runs | `PlannedRun[]` | 是 | 未在参数解构处设置 |
| limit | `number` | 是 | 未在参数解构处设置 |
| onChange | `(runs: PlannedRun[]) => void` | 是 | 未在参数解构处设置 |
| onAdd | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RerankList

源码：`core/src/components/ui/agent/rerank-list.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| query | `ReactNode` | 是 | 未在参数解构处设置 |
| chunks | `RerankChunk[]` | 是 | 未在参数解构处设置 |
| keep | `number` | 是 | 未在参数解构处设置 |
| evaluated | `number \| undefined` | 否 | chunks.length |
| paused | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onPauseChange | `((paused: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RunTransit

源码：`core/src/components/ui/agent/run-transit.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| from | `{ name: string; region?: string; }` | 是 | 未在参数解构处设置 |
| to | `{ name: string; region?: string; }` | 是 | 未在参数解构处设置 |
| progress | `number` | 是 | 未在参数解构处设置 |
| remaining | `number \| undefined` | 否 | 未在参数解构处设置 |
| state | `"failed" \| "running" \| "completed" \| undefined` | 否 | "running" |
| href | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RunWindow

源码：`core/src/components/ui/agent/run-window.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| label | `string` | 是 | 未在参数解构处设置 |
| range | `RunInterval` | 是 | 未在参数解构处设置 |
| value | `RunInterval` | 是 | 未在参数解构处设置 |
| step | `number \| undefined` | 否 | 15 |
| now | `number \| undefined` | 否 | 未在参数解构处设置 |
| onChange | `(interval: RunInterval) => void` | 是 | 未在参数解构处设置 |
| href | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TrendChart

源码：`core/src/components/ui/agent/trend-chart.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| label | `string` | 是 | 未在参数解构处设置 |
| points | `TrendPoint[]` | 是 | 未在参数解构处设置 |
| variant | `"line" \| "area" \| "bar" \| "sparkline" \| undefined` | 否 | "line" |
| activeIndex | `number \| null \| undefined` | 否 | 未在参数解构处设置 |
| onActiveIndexChange | `((index: number \| null) => void) \| undefined` | 否 | 未在参数解构处设置 |
| formatOptions | `Intl.NumberFormatOptions \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### UsageMeter

源码：`core/src/components/ui/agent/usage-meter.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| subtitle | `ReactNode` | 否 | 未在参数解构处设置 |
| periods | `UsagePeriod[]` | 是 | 未在参数解构处设置 |
| threshold | `number \| undefined` | 否 | .9 |
| onPeriodChange | `((period: UsagePeriod) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onUpgrade | `((period: UsagePeriod) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentFlameGraph

源码：`core/src/components/ui/agent/agent-flame-graph.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| root | `FlameSpan` | 是 | 未在参数解构处设置 |
| onRetry | `((span: FlameSpan) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentMetroMap

源码：`core/src/components/ui/agent/agent-metro-map.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| stops | `MetroStop[]` | 是 | 未在参数解构处设置 |
| lines | `MetroLine[]` | 是 | 未在参数解构处设置 |
| onDecision | `((stop: MetroStop, approved: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentOverlapMap

源码：`core/src/components/ui/agent/agent-overlap-map.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| agents | `OverlapAgent[]` | 是 | 未在参数解构处设置 |
| conflicts | `AgentConflict[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentQueue

源码：`core/src/components/ui/agent/agent-queue.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| jobs | `AgentQueueJob[]` | 是 | 未在参数解构处设置 |
| workers | `number` | 是 | 未在参数解构处设置 |
| maxWorkers | `number \| undefined` | 否 | 6 |
| paused | `boolean` | 是 | 未在参数解构处设置 |
| onReplay | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onPausedChange | `(paused: boolean) => void` | 是 | 未在参数解构处设置 |
| onWorkersChange | `(workers: number) => void` | 是 | 未在参数解构处设置 |
| depth | `number[]` | 是 | 未在参数解构处设置 |
| throughput | `number` | 是 | 未在参数解构处设置 |
| waitP95 | `number` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentSequence

源码：`core/src/components/ui/agent/agent-sequence.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| participants | `SequenceParticipant[]` | 是 | 未在参数解构处设置 |
| messages | `SequenceMessage[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentStateMachine

源码：`core/src/components/ui/agent/agent-state-machine.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| states | `AgentStateNode[]` | 是 | 未在参数解构处设置 |
| transitions | `AgentTransition[]` | 是 | 未在参数解构处设置 |
| current | `string` | 是 | 未在参数解构处设置 |
| onDecision | `((state: AgentStateNode, approved: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentTiming

源码：`core/src/components/ui/agent/agent-timing.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| lanes | `TimingLane[]` | 是 | 未在参数解构处设置 |
| handoffs | `TimingHandoff[]` | 是 | 未在参数解构处设置 |
| now | `number` | 是 | 未在参数解构处设置 |
| duration | `number` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### BillingSchedule

源码：`core/src/components/ui/agent/billing-schedule.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| value | `BillingPhase` | 是 | 未在参数解构处设置 |
| onChange | `(value: BillingPhase) => void` | 是 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | "USD" |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### CostWaterfall

源码：`core/src/components/ui/agent/cost-waterfall.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| steps | `CostStep[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |

### CriticalPath

源码：`core/src/components/ui/agent/critical-path.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| spans | `CriticalSpan[]` | 是 | 未在参数解构处设置 |
| step | `number \| undefined` | 否 | 1000 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ExperimentCard

源码：`core/src/components/ui/agent/experiment-card.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| subtitle | `ReactNode` | 否 | 未在参数解构处设置 |
| metrics | `ExperimentMetric[]` | 是 | 未在参数解构处设置 |
| variants | `ExperimentVariant[]` | 是 | 未在参数解构处设置 |
| winner | `string \| undefined` | 否 | 未在参数解构处设置 |
| onWinnerChange | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### FallbackChain

源码：`core/src/components/ui/agent/fallback-chain.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| attempts | `FallbackAttempt[]` | 是 | 未在参数解构处设置 |
| response | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### InferenceTrace

源码：`core/src/components/ui/agent/inference-trace.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| subtitle | `ReactNode` | 否 | 未在参数解构处设置 |
| stages | `InferenceStage[]` | 是 | 未在参数解构处设置 |
| elapsed | `number` | 是 | 未在参数解构处设置 |
| firstToken | `number \| undefined` | 否 | 未在参数解构处设置 |
| tokens | `number` | 是 | 未在参数解构处设置 |
| duration | `number \| undefined` | 否 | 未在参数解构处设置 |
| finished | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### JudgeBracket

源码：`core/src/components/ui/agent/judge-bracket.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| answers | `JudgeAnswer[]` | 是 | 未在参数解构处设置 |
| verdicts | `JudgeVerdict[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### LatencyRange

源码：`core/src/components/ui/agent/latency-range.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| samples | `LatencySample[]` | 是 | 未在参数解构处设置 |
| target | `number` | 是 | 未在参数解构处设置 |
| windowSize | `number \| undefined` | 否 | 16 |
| onOpen | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### MeteringChart

源码：`core/src/components/ui/agent/metering-chart.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| days | `MeteringDay[]` | 是 | 未在参数解构处设置 |
| currency | `string \| undefined` | 否 | "USD" |
| live | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ModelFit

源码：`core/src/components/ui/agent/model-fit.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| total | `number` | 是 | 未在参数解构处设置 |
| available | `number` | 是 | 未在参数解构处设置 |
| models | `ModelProfile[]` | 是 | 未在参数解构处设置 |
| quantizations | `string[]` | 是 | 未在参数解构处设置 |
| initialQuantization | `string \| undefined` | 否 | 未在参数解构处设置 |
| onQuantizationChange | `((value: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ModelPull

源码：`core/src/components/ui/agent/model-pull.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| layers | `ModelLayer[]` | 是 | 未在参数解构处设置 |
| stage | `"idle" \| "failed" \| "ready" \| "pull" \| "verify" \| "load"` | 是 | 未在参数解构处设置 |
| bytesPerSecond | `number \| undefined` | 否 | 0 |
| error | `string \| undefined` | 否 | 未在参数解构处设置 |
| onRun | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ModelRouter

源码：`core/src/components/ui/agent/model-router.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| routes | `ModelRoute[]` | 是 | 未在参数解构处设置 |
| policies | `RoutingPolicy[]` | 是 | 未在参数解构处设置 |
| initialPolicy | `string \| undefined` | 否 | 未在参数解构处设置 |
| initialFallback | `string \| undefined` | 否 | 未在参数解构处设置 |
| onDeploy | `((config: { policy: string; fallback: string; shares: Record<string, number>; }) => Promise<void>) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PetriNet

源码：`core/src/components/ui/agent/petri-net.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| places | `PetriPlace[]` | 是 | 未在参数解构处设置 |
| steps | `PetriStep[]` | 是 | 未在参数解构处设置 |
| paused | `boolean` | 是 | 未在参数解构处设置 |
| intervalMs | `number \| undefined` | 否 | 未在参数解构处设置 |
| onPauseChange | `(value: boolean) => void` | 是 | 未在参数解构处设置 |
| onReset | `() => void` | 是 | 未在参数解构处设置 |
| onFire | `(step: PetriStep, next: PetriPlace[]) => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RepoMap

源码：`core/src/components/ui/agent/repo-map.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| files | `RepoFile[]` | 是 | 未在参数解构处设置 |
| agents | `RepoAgent[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RewindBranches

源码：`core/src/components/ui/agent/rewind-branches.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| attempts | `RewindAttempt[]` | 是 | 未在参数解构处设置 |
| now | `number` | 是 | 未在参数解构处设置 |
| duration | `number` | 是 | 未在参数解构处设置 |
| capacity | `number` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### RootCauseTree

源码：`core/src/components/ui/agent/root-cause-tree.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| root | `CauseNode` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TaintFlow

源码：`core/src/components/ui/agent/taint-flow.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| actors | `string[]` | 是 | 未在参数解构处设置 |
| messages | `FlowMessage[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TokenBudget

源码：`core/src/components/ui/agent/token-budget.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| runs | `BudgetRun[]` | 是 | 未在参数解构处设置 |
| limit | `number` | 是 | 未在参数解构处设置 |
| action | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TokenFlow

源码：`core/src/components/ui/agent/token-flow.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| routes | `TokenRoute[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### TokenForecast

源码：`core/src/components/ui/agent/token-forecast.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| history | `TokenWeek[]` | 是 | 未在参数解构处设置 |
| forecast | `ForecastWeek[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ToolActivity

源码：`core/src/components/ui/agent/tool-activity.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| days | `ActivityDay[]` | 是 | 未在参数解构处设置 |
| tools | `string[]` | 是 | 未在参数解构处设置 |
| action | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ToolCallsNetwork

源码：`core/src/components/ui/agent/tool-calls-network.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| calls | `NetworkCall[]` | 是 | 未在参数解构处设置 |
| live | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### WritingAssistant

源码：`core/src/components/ui/agent/writing-assistant.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| turns | `WritingTurn[]` | 是 | 未在参数解构处设置 |
| suggestions | `string[]` | 是 | 未在参数解构处设置 |
| onSend | `(prompt: string) => void` | 是 | 未在参数解构处设置 |
| onDictate | `((events: WritingDictation) => { stop: () => void; abort: () => void; }) \| undefined` | 否 | 未在参数解构处设置 |
| title | `string \| undefined` | 否 | "Atlas" |
| welcome | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ContextCompaction

源码：`core/src/components/ui/agent/context-window.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| items | `ContextSlice[]` | 是 | 未在参数解构处设置 |
| limit | `number` | 是 | 未在参数解构处设置 |
| threshold | `number` | 是 | 未在参数解构处设置 |
| compacting | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onCompact | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ContextMap

源码：`core/src/components/ui/agent/context-window.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agents | `ContextMapAgent[]` | 是 | 未在参数解构处设置 |
| value | `string` | 是 | 未在参数解构处设置 |
| onChange | `(agentId: string) => void` | 是 | 未在参数解构处设置 |
| onRemove | `((agentId: string, segmentId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ReactionBar

源码：`core/src/components/ui/agent/reaction-bar.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| counts | `Partial<Record<ReactionKind, number>>` | 是 | 未在参数解构处设置 |
| active | `ReactionKind[]` | 是 | 未在参数解构处设置 |
| onToggle | `(kind: ReactionKind, next: boolean) => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### VoiceSession

源码：`core/src/components/ui/agent/voice-session.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| turn | `number` | 是 | 未在参数解构处设置 |
| phase | `"complete" \| "thinking" \| "listening" \| "speaking" \| "interrupted"` | 是 | 未在参数解构处设置 |
| user | `VoiceTrack` | 是 | 未在参数解构处设置 |
| assistant | `VoiceTrack` | 是 | 未在参数解构处设置 |
| pauseMs | `number` | 是 | 未在参数解构处设置 |
| latency | `{ label: string; ms: number; }[]` | 是 | 未在参数解构处设置 |
| budgetMs | `number` | 是 | 未在参数解构处设置 |
| paused | `boolean` | 是 | 未在参数解构处设置 |
| onPauseChange | `(paused: boolean) => void` | 是 | 未在参数解构处设置 |
| onInterrupt | `() => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentActivityLog

源码：`core/src/components/ui/agent/agent-activity-log.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| entries | `AgentLogEntry[]` | 是 | 未在参数解构处设置 |
| onDecision | `((id: string, choice: "approved" \| "deferred") => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentBoard

源码：`core/src/components/ui/agent/agent-board.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agents | `AgentBoardCard[]` | 是 | 未在参数解构处设置 |
| projects | `AgentBoardProject[]` | 是 | 未在参数解构处设置 |
| outputs | `AgentBoardCard[]` | 是 | 未在参数解构处设置 |
| onOpen | `((kind: "agent" \| "project" \| "output", id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onReview | `((projectId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentCrew

源码：`core/src/components/ui/agent/agent-crew.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| projects | `CrewProject[]` | 是 | 未在参数解构处设置 |
| value | `string` | 是 | 未在参数解构处设置 |
| onChange | `(projectId: string) => void` | 是 | 未在参数解构处设置 |
| onSteer | `((projectId: string, memberId: string, instruction: CrewInstruction) => void) \| undefined` | 否 | 未在参数解构处设置 |
| handoff | `{ id: string; target: string; } \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentCursors

源码：`core/src/components/ui/agent/agent-cursors.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| suggestions | `CursorSuggestion[]` | 是 | 未在参数解构处设置 |
| layout | `"table" \| "document" \| undefined` | 否 | "document" |
| preview | `ReactNode` | 否 | 未在参数解构处设置 |
| onAccept | `((ids: string[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentFindings

源码：`core/src/components/ui/agent/agent-findings.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agents | `AgentCheck[]` | 是 | 未在参数解构处设置 |
| findings | `AgentFinding[]` | 是 | 未在参数解构处设置 |
| limit | `number \| undefined` | 否 | 4 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentFleet

源码：`core/src/components/ui/agent/agent-fleet.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agents | `FleetAgent[]` | 是 | 未在参数解构处设置 |
| onTaskAction | `((id: string, action: "approve" \| "reject" \| "retry" \| "dismiss") => void) \| undefined` | 否 | 未在参数解构处设置 |
| onAnswer | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentIssueStack

源码：`core/src/components/ui/agent/agent-issue-stack.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| issues | `AgentIssue[]` | 是 | 未在参数解构处设置 |
| variant | `"stack" \| "cycle" \| undefined` | 否 | "stack" |
| onChange | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentMonitor

源码：`core/src/components/ui/agent/agent-monitor.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| name | `string` | 是 | 未在参数解构处设置 |
| model | `string` | 是 | 未在参数解构处设置 |
| cost | `number` | 是 | 未在参数解构处设置 |
| completed | `MonitorStep[]` | 是 | 未在参数解构处设置 |
| total | `number` | 是 | 未在参数解构处设置 |
| run | `{ status: "running" \| "paused"; step: MonitorStep; } \| { status: "approval"; step: MonitorStep; command: string; } \| { status: "done" \| "cancelled"; }` | 是 | 未在参数解构处设置 |
| onAction | `((action: "pause" \| "resume" \| "cancel" \| "approve" \| "reject") => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentRecap

源码：`core/src/components/ui/agent/agent-recap.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| start | `string` | 是 | 未在参数解构处设置 |
| end | `string` | 是 | 未在参数解构处设置 |
| events | `RecapEvent[]` | 是 | 未在参数解构处设置 |
| onAction | `((id: string, action: "approve" \| "retry" \| "undo") => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentTaskQueue

源码：`core/src/components/ui/agent/agent-task-queue.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agent | `string` | 是 | 未在参数解构处设置 |
| current | `QueueJob \| undefined` | 否 | 未在参数解构处设置 |
| waiting | `QueueJob[]` | 是 | 未在参数解构处设置 |
| completedToday | `number` | 是 | 未在参数解构处设置 |
| onRemove | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onReorder | `((jobs: QueueJob[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### CaseModel

源码：`core/src/components/ui/agent/case-model.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| stages | `CaseStage[]` | 是 | 未在参数解构处设置 |
| completed | `string[]` | 是 | 未在参数解构处设置 |
| planned | `string[]` | 是 | 未在参数解构处设置 |
| onAction | `((id: string, action: "plan" \| "complete") => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ExtractionReview

源码：`core/src/components/ui/agent/extraction-review.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| documents | `ExtractionDocument[]` | 是 | 未在参数解构处设置 |
| onReview | `((documentId: string, fieldId: string, correction: string \| null) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### FlowBuilder

源码：`core/src/components/ui/agent/flow-builder.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| trigger | `BuilderStep` | 是 | 未在参数解构处设置 |
| steps | `BuilderStep[]` | 是 | 未在参数解构处设置 |
| onChange | `((steps: BuilderStep[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onTestStep | `((step: BuilderStep) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### MemoryGraph

源码：`core/src/components/ui/agent/memory-graph.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agent | `string` | 是 | 未在参数解构处设置 |
| memories | `MemorySource[]` | 是 | 未在参数解构处设置 |
| tools | `MemoryTool[]` | 是 | 未在参数解构处设置 |
| activeTool | `string \| undefined` | 否 | 未在参数解构处设置 |
| disabledMemories | `string[] \| undefined` | 否 | [] |
| disabledTools | `string[] \| undefined` | 否 | [] |
| onToggleMemory | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onToggleTool | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onForget | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onFiles | `((files: File[]) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onConnect | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onSelectTool | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### MemoryPanel

源码：`core/src/components/ui/agent/memory-panel.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `MemoryItem[]` | 是 | 未在参数解构处设置 |
| enabled | `boolean` | 是 | 未在参数解构处设置 |
| onEnabledChange | `(enabled: boolean) => void` | 是 | 未在参数解构处设置 |
| onChange | `(items: MemoryItem[]) => void` | 是 | 未在参数解构处设置 |
| onAdd | `((text: string, category: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ProjectTaskCard

源码：`core/src/components/ui/agent/project-task-card.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| due | `string` | 是 | 未在参数解构处设置 |
| tasks | `ProjectTask[]` | 是 | 未在参数解构处设置 |
| status | `"done" \| "running" \| "planned"` | 是 | 未在参数解构处设置 |
| onStatusChange | `(status: ProjectTaskCardProps["status"]) => void` | 是 | 未在参数解构处设置 |
| onToggle | `(id: string) => void` | 是 | 未在参数解构处设置 |
| onOpen | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### SourceMap

源码：`core/src/components/ui/agent/source-map.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 是 | 未在参数解构处设置 |
| text | `string` | 是 | 未在参数解构处设置 |
| fields | `SourceMapField[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ToolAccessMap

源码：`core/src/components/ui/agent/tool-access-map.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agents | `{ id: string; name: string; model: string; task: string; tools: AccessTool[]; }[]` | 是 | 未在参数解构处设置 |
| onReplay | `((agentId: string, toolId: string, callId: string, input?: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### WorkflowRunTimeline

源码：`core/src/components/ui/agent/workflow-run-timeline.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| start | `number` | 是 | 未在参数解构处设置 |
| end | `number` | 是 | 未在参数解构处设置 |
| now | `number` | 是 | 未在参数解构处设置 |
| tracks | `WorkflowTrack[]` | 是 | 未在参数解构处设置 |
| onReview | `((trackId: string, phaseId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentBranches

源码：`core/src/components/ui/agent/agent-branches.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| lead | `string` | 是 | 未在参数解构处设置 |
| leadTokens | `number` | 是 | 未在参数解构处设置 |
| contextLimit | `number` | 是 | 未在参数解构处设置 |
| duration | `number` | 是 | 未在参数解构处设置 |
| elapsed | `number` | 是 | 未在参数解构处设置 |
| groups | `AgentBranch[][]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentConsensus

源码：`core/src/components/ui/agent/agent-consensus.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| question | `string` | 是 | 未在参数解构处设置 |
| agents | `{ id: string; name: string; }[]` | 是 | 未在参数解构处设置 |
| options | `{ id: string; name: string; hint?: string; }[]` | 是 | 未在参数解构处设置 |
| rounds | `ConsensusVote[][]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentFinder

源码：`core/src/components/ui/agent/agent-finder.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| entries | `FinderEntry[]` | 是 | 未在参数解构处设置 |
| onAction | `((entry: FinderEntry, action: "pause" \| "restart" \| "retry" \| "remove") => void) \| undefined` | 否 | 未在参数解构处设置 |
| description | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentGraph

源码：`core/src/components/ui/agent/agent-graph.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| nodes | `AgentGraphNode[]` | 是 | 未在参数解构处设置 |
| connections | `{ from: string; to: string; }[]` | 是 | 未在参数解构处设置 |
| event | `{ id: string \| number; from: string; to: string; label: string; } \| undefined` | 否 | 未在参数解构处设置 |
| callsPerMinute | `number \| undefined` | 否 | 未在参数解构处设置 |
| cost | `string \| undefined` | 否 | 未在参数解构处设置 |
| onReview | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentHandoff

源码：`core/src/components/ui/agent/agent-handoff.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| agents | `{ id: string; name: string; model: string; role: string; task?: string; cost?: string; }[]` | 是 | 未在参数解构处设置 |
| waiting | `{ id: string; title: string; }[] \| undefined` | 否 | [] |
| onAssign | `((taskId: string, agentId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| transfers | `{ from: string; to: string; packets: HandoffPacket[]; }[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentLoop

源码：`core/src/components/ui/agent/agent-loop.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| stages | `{ id: string; name: string; icon?: ReactNode; }[]` | 是 | 未在参数解构处设置 |
| visits | `LoopVisit[]` | 是 | 未在参数解构处设置 |
| returns | `{ from: string; to: string; reason: string; }[]` | 是 | 未在参数解构处设置 |
| artifacts | `{ id: string; name: string; stageId: string; preview: ReactNode; detail: string; }[]` | 是 | 未在参数解构处设置 |
| complete | `boolean \| undefined` | 否 | false |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentMailroom

源码：`core/src/components/ui/agent/agent-mailroom.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `MailroomItem[]` | 是 | 未在参数解构处设置 |
| teams | `{ id: string; name: string; }[]` | 是 | 未在参数解构处设置 |
| movedId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onAssign | `((itemId: string, teamId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentOrgChart

源码：`core/src/components/ui/agent/agent-org-chart.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| root | `OrgPerson` | 是 | 未在参数解构处设置 |
| onResolve | `((agentId: string, reply?: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onEscalate | `((agentId: string, ownerId: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentRouter

源码：`core/src/components/ui/agent/agent-router.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| count | `number` | 是 | 未在参数解构处设置 |
| request | `{ id: string; subject: string; sender: string; body: string; }` | 是 | 未在参数解构处设置 |
| model | `string` | 是 | 未在参数解构处设置 |
| confidence | `number` | 是 | 未在参数解构处设置 |
| threshold | `number \| undefined` | 否 | 0.8 |
| destination | `string \| undefined` | 否 | 未在参数解构处设置 |
| agents | `{ id: string; name: string; model: string; queue: number; activity: string; score?: number; reason?: string; }[]` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentWorkbench

源码：`core/src/components/ui/agent/agent-workbench.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| requester | `string` | 是 | 未在参数解构处设置 |
| avatar | `ReactNode` | 否 | 未在参数解构处设置 |
| prompt | `string` | 是 | 未在参数解构处设置 |
| assistant | `string` | 是 | 未在参数解构处设置 |
| files | `{ name: string; detail: string; }[]` | 是 | 未在参数解构处设置 |
| tools | `{ id: string; icon?: ReactNode; name: string; scope: string; activity: string; }[]` | 是 | 未在参数解构处设置 |
| steps | `{ label: string; toolId?: string; file?: string; }[]` | 是 | 未在参数解构处设置 |
| complete | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### CollaborationStream

源码：`core/src/components/ui/agent/collaboration-stream.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| members | `{ id: string; name: string; icon?: ReactNode; }[]` | 是 | 未在参数解构处设置 |
| messages | `CollaborationMessage[]` | 是 | 未在参数解构处设置 |
| live | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onSend | `((recipient: string, body: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### DelegateBoard

源码：`core/src/components/ui/agent/delegate-board.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| tasks | `DelegateTask[]` | 是 | 未在参数解构处设置 |
| agents | `{ id: string; name: string; model: string; perMinute: number; icon?: ReactNode; }[]` | 是 | 未在参数解构处设置 |
| startMinute | `number` | 是 | 未在参数解构处设置 |
| onChange | `(tasks: DelegateTask[]) => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### FanOutGrid

源码：`core/src/components/ui/agent/fan-out-grid.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| tasks | `{ id: string; label: string; state: keyof typeof colors; }[]` | 是 | 未在参数解构处设置 |
| cost | `number` | 是 | 未在参数解构处设置 |
| secondsLeft | `number \| undefined` | 否 | 未在参数解构处设置 |
| onRetry | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### HandoffRelay

源码：`core/src/components/ui/agent/handoff-relay.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| agents | `{ id: string; name: string; role: string; mark: string; }[]` | 是 | 未在参数解构处设置 |
| events | `{ agentId: string; label: string; seconds: number; cost: number; }[]` | 是 | 未在参数解构处设置 |
| intervalMs | `number \| undefined` | 否 | 1400 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### HandoffSwimlanes

源码：`core/src/components/ui/agent/handoff-swimlanes.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| lanes | `{ id: string; name: string; role: string; }[]` | 是 | 未在参数解构处设置 |
| steps | `HandoffStep[]` | 是 | 未在参数解构处设置 |
| onDecision | `((id: string, approve: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ModelPicker

源码：`core/src/components/ui/agent/model-picker.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| models | `ModelChoice[]` | 是 | 未在参数解构处设置 |
| value | `string` | 是 | 未在参数解构处设置 |
| onChange | `(id: string) => void` | 是 | 未在参数解构处设置 |
| effort | `ModelEffort \| null \| undefined` | 否 | 未在参数解构处设置 |
| onEffortChange | `((value: ModelEffort \| null) => void) \| undefined` | 否 | 未在参数解构处设置 |
| webSearch | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| onWebSearchChange | `((enabled: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PromptHistory

源码：`core/src/components/ui/agent/prompt-history.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `string` | 是 | 未在参数解构处设置 |
| items | `PromptHistoryItem[]` | 是 | 未在参数解构处设置 |
| summary | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `(itemId: string, versionId: string) => void` | 是 | 未在参数解构处设置 |
| onResend | `(itemId: string, sourceId: string, text: string) => void` | 是 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### IntegrationPicker

源码：`core/src/components/ui/agent/integrations.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| services | `IntegrationService[]` | 是 | 未在参数解构处设置 |
| onToggle | `(id: string, connected: boolean) => void` | 是 | 未在参数解构处设置 |
| onExplore | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| host | `string \| undefined` | 否 | "AideUI" |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### IntegrationSettings

源码：`core/src/components/ui/agent/integrations.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| name | `string` | 是 | 未在参数解构处设置 |
| icon | `ReactNode` | 否 | 未在参数解构处设置 |
| connectedAt | `string` | 是 | 未在参数解构处设置 |
| saved | `IntegrationConfig` | 是 | 未在参数解构处设置 |
| timezones | `string[]` | 是 | 未在参数解构处设置 |
| onSave | `(config: IntegrationConfig, replacementKey?: string) => void` | 是 | 未在参数解构处设置 |
| onGenerate | `(() => string) \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ContextRelay

源码：`core/src/components/ui/agent/context-relay.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| tasks | `RelayTask[]` | 是 | 未在参数解构处设置 |
| completed | `number` | 是 | 未在参数解构处设置 |
| splitAt | `number` | 是 | 未在参数解构处设置 |
| limit | `number` | 是 | 未在参数解构处设置 |
| note | `string` | 是 | 未在参数解构处设置 |
| transferred | `boolean` | 是 | 未在参数解构处设置 |
| agent | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentSteering

源码：`core/src/components/ui/agent/agent-steering.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| steps | `SteeringStep[]` | 是 | 未在参数解构处设置 |
| current | `number` | 是 | 未在参数解构处设置 |
| paused | `boolean` | 是 | 未在参数解构处设置 |
| queue | `SteeringNote[]` | 是 | 未在参数解构处设置 |
| onPauseChange | `(paused: boolean) => void` | 是 | 未在参数解构处设置 |
| onQueue | `(text: string) => void` | 是 | 未在参数解构处设置 |
| onInterrupt | `(text: string, queuedId?: string) => void` | 是 | 未在参数解构处设置 |
| onRemove | `(id: string) => void` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### AgentRoadmap

源码：`core/src/components/ui/agent/agent-roadmap.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| tasks | `RoadmapTask[]` | 是 | 未在参数解构处设置 |
| today | `string` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### PlanVsActual

源码：`core/src/components/ui/agent/plan-vs-actual.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| steps | `TimedPlanStep[]` | 是 | 未在参数解构处设置 |
| now | `number` | 是 | 未在参数解构处设置 |
| cost | `ReactNode` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ReviewCenter

源码：`core/src/components/ui/agent/review-center.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| pending | `ReviewRequest[]` | 是 | 未在参数解构处设置 |
| reviewed | `number` | 是 | 未在参数解构处设置 |
| onReview | `(result: ReviewResult) => void` | 是 | 未在参数解构处设置 |
| onUndo | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| busy | `boolean \| undefined` | 否 | false |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### DecisionCard

源码：`core/src/components/ui/agent/decision-card.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| pending | `DecisionPrompt[]` | 是 | 未在参数解构处设置 |
| onAnswer | `(id: string, answer: QuestionAnswer) => void` | 是 | 未在参数解构处设置 |
| onLater | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| reveal | `number \| undefined` | 否 | 0 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### Composer

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| onSend | `((text: string, quickAction?: ChatInputBarQuickAction) => void) \| ((text: string, quickAction?: ChatInputBarQuickAction) => Promise<unknown>)` | 是 | 未在参数解构处设置 |
| value | `string \| undefined` | 否 | 未在参数解构处设置 |
| onValueChange | `((value: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| status | `ComposerStatus \| undefined` | 否 | "idle" |
| onStop | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| disabled | `boolean \| undefined` | 否 | false |
| placeholder | `string \| undefined` | 否 | 未在参数解构处设置 |
| quickActions | `ChatInputBarQuickAction[] \| undefined` | 否 | [] |
| hasMessages | `boolean \| undefined` | 否 | false |
| keepOnSend | `boolean \| undefined` | 否 | false |
| restoreOnError | `boolean \| undefined` | 否 | true |
| hasAttachments | `boolean \| undefined` | 否 | false |
| onFiles | `((files: File[], source: ComposerFileSource) => void) \| undefined` | 否 | 未在参数解构处设置 |
| accept | `string \| undefined` | 否 | 未在参数解构处设置 |
| maxFiles | `number \| undefined` | 否 | 未在参数解构处设置 |
| maxFileSize | `number \| undefined` | 否 | 未在参数解构处设置 |
| onFilesRejected | `((rejections: ComposerFileRejection[], source: ComposerFileSource) => void) \| undefined` | 否 | 未在参数解构处设置 |
| dropLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| history | `string[] \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ComposerHeader

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ComposerInput

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| rows | `number \| undefined` | 否 | 2 |
| maxRows | `number \| undefined` | 否 | 8 |
| sendOnEnter | `boolean \| undefined` | 否 | true |
| label | `string \| undefined` | 否 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ComposerToolbar

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| children | `ReactNode` | 是 | 未在参数解构处设置 |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### ComposerAction

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| label | `string` | 是 | 未在参数解构处设置 |
| icon | `ReactNode` | 否 | 未在参数解构处设置 |
| onClick | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| toggleQuickActions | `boolean \| undefined` | 否 | false |
| pickFiles | `boolean \| undefined` | 否 | false |
| active | `boolean \| undefined` | 否 | 未在参数解构处设置 |
| showLabel | `boolean \| undefined` | 否 | false |

### ComposerModelMenu

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| models | `ComposerModel[]` | 是 | 未在参数解构处设置 |
| model | `string \| undefined` | 否 | 未在参数解构处设置 |
| onModelChange | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| label | `string \| undefined` | 否 | 未在参数解构处设置 |

### ComposerSend

源码：`core/src/components/ui/agent/composer.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| label | `string \| undefined` | 否 | 未在参数解构处设置 |
| stopLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| stoppingLabel | `string \| undefined` | 否 | 未在参数解构处设置 |

### ConversationList

源码：`core/src/components/ui/agent/conversation-list.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| items | `ConversationItem[]` | 是 | 未在参数解构处设置 |
| currentId | `string \| undefined` | 否 | 未在参数解构处设置 |
| onSelect | `(id: string) => void` | 是 | 未在参数解构处设置 |
| onNew | `(() => void) \| undefined` | 否 | 未在参数解构处设置 |
| onRename | `((id: string, title: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDelete | `((id: string) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onPin | `((id: string, pinned: boolean) => void) \| undefined` | 否 | 未在参数解构处设置 |
| searchAfter | `number \| undefined` | 否 | 8 |
| now | `number \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| motion | `MotionPreference \| undefined` | 否 | "auto" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |

### InlineDiff

源码：`core/src/components/ui/agent/inline-diff.tsx`。

| 参数 | 类型 | 是否必填 | 源码默认值 |
|---|---|---|---|
| segments | `InlineDiffSegment[]` | 是 | 未在参数解构处设置 |
| title | `ReactNode` | 否 | 未在参数解构处设置 |
| onApply | `((text: string, decisions: Record<string, InlineDiffDecision>) => void) \| undefined` | 否 | 未在参数解构处设置 |
| onDecisionsChange | `((decisions: Record<string, InlineDiffDecision>) => void) \| undefined` | 否 | 未在参数解构处设置 |
| applyLabel | `string \| undefined` | 否 | 未在参数解构处设置 |
| locale | `AgentLocale \| undefined` | 否 | "zh" |
| size | `"md" \| "sm" \| undefined` | 否 | "md" |
| className | `string \| undefined` | 否 | 未在参数解构处设置 |
