import type { ApiTableRow } from "../../components/_api-table";

export const CODE_IMPORT = `import {
  Reasoning,
  ToolCall,
  ToolCallGroup,
  Question,
  AgentTrail,
  StreamingAnswer,
  ContextCards,
  RecommendationCard,
  AgentDiffTable,
  AgentCodeBlock,
  InsightCards,
  CommandSearch,
  AgentFlowchart,
  Conversation,
  AgentMessage,
  MessageActions,
  PromptSuggestions,
  ArtifactCard,
  AgentParts,
} from "@aideui/core";`;

export const CODE_CONVERSATION = `<Conversation followKey={messages.length}>
  {messages.map(message => (
    <AgentMessage
      key={message.id}
      role={message.role}
      actions={message.role === "assistant" && (
        <MessageActions copyText={message.text} onRetry={() => regenerate(message.id)} onFeedback={value => rate(message.id, value)} />
      )}
    >
      {message.text}
    </AgentMessage>
  ))}
  <PromptSuggestions suggestions={["本周退款最多的商品是哪个？"]} onSelect={send} />
</Conversation>`;

export const CODE_PARTS = `// AI SDK v5：const { messages, status } = useChat();
{messages.map(message => (
  <AgentMessage key={message.id} role={message.role}>
    <AgentParts
      parts={message.parts}
      status={status}
      renderTool={{
        getInventory: part => <InventoryCard {...(part.output as Inventory)} />,
      }}
    />
  </AgentMessage>
))}`;

export const CODE_APPROVAL_PARTS = `// AI SDK 7：服务端 streamText({ toolApproval: { createPurchaseOrder: "user-approval" } })
export const { messages, status, addToolApprovalResponse } = useChat();

<AgentParts parts={message.parts} status={status} onToolApproval={addToolApprovalResponse} />`;

export const CODE_ARTIFACT = `<ArtifactCard title="十一月运营周报.md" kind="document" meta="Markdown · 4.2 KB" onOpen={open} onDownload={download} />
<ArtifactCard title="周报.md" status="generating" />
<ArtifactCard title="渠道对账.xlsx" kind="table" status="error" />`;

export const CONVERSATION_ROWS: ApiTableRow[] = [
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "消息列表。" },
  { attr: "followKey", type: "unknown", defaultValue: "—", description: "有新内容时变化（消息数、流式长度）。读者停在底部时自动跟随；上翻后停止跟随并出现“回到最新”。" },
  { attr: "latestLabel", type: "string", defaultValue: "回到最新", description: "回到底部按钮的文字。" },
  { attr: "locale / motion / className", type: "'zh' | 'en' / 'auto' | 'none' / string", defaultValue: "'zh' / 'auto'", description: "语言、动效偏好和外层类名。" },
];
export const MESSAGE_ROWS: ApiTableRow[] = [
  { attr: "role", type: "'user' | 'assistant'", defaultValue: "—", description: "用户消息是右侧气泡；助手回复整宽显示，带头像。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "消息内容；助手回复通常放 AgentParts。" },
  { attr: "name / time / avatar", type: "string / string / ReactNode", defaultValue: "—", description: "助手名称、时间和头像。" },
  { attr: "actions", type: "ReactNode", defaultValue: "—", description: "回复下方的操作，通常是 MessageActions。" },
];
export const ACTIONS_ROWS: ApiTableRow[] = [
  { attr: "copyText", type: "string", defaultValue: "—", description: "传了才显示复制按钮。" },
  { attr: "onRetry / retrying", type: "() => void / boolean", defaultValue: "—", description: "重新生成期间传入 retrying，阻止重复请求并显示旋转图标。" },
  { attr: "reading / onReadChange", type: "boolean / (reading: boolean) => void", defaultValue: "—", description: "显示朗读与停止操作，由调用方管理播放。" },
  { attr: "confirmReason", type: "boolean", defaultValue: "false", description: "先选择原因，再点击发送。默认点选即提交。" },
  { attr: "onFeedback / feedback", type: "(value: 'up' | 'down' | null) => void / MessageFeedback", defaultValue: "—", description: "传了才显示有帮助、没帮助；再点一次取消。传 feedback 时受控。" },
  { attr: "versions", type: "{ current: number; total: number; onChange }", defaultValue: "—", description: "重新生成过的回答显示“2/3”和上一版、下一版；current 从 0 开始。" },
  { attr: "onEdit", type: "() => void", defaultValue: "—", description: "传了才显示编辑，通常放在用户消息上，编辑后重发。" },
  { attr: "feedbackReasons / onFeedbackReason", type: "string[] / (reason: string) => void", defaultValue: "—", description: "点了没帮助后给出原因选项，例如“数据不对”“太长”。" },
  { attr: "labels / locale", type: "Partial<Record<'copy' | 'copied' | 'retry' | 'up' | 'down' | 'edit' | 'previous' | 'next', string>> / 'zh' | 'en'", defaultValue: "'zh'", description: "按钮文字和无障碍名称。" },
];
export const SUGGESTION_ROWS: ApiTableRow[] = [
  { attr: "suggestions", type: "string[]", defaultValue: "—", description: "推荐提问，空数组时不渲染。" },
  { attr: "onSelect", type: "(text: string, index: number) => void", defaultValue: "—", description: "点了某个提问。" },
  { attr: "label", type: "string", defaultValue: "—", description: "上方小标题。" },
];
export const ARTIFACT_ROWS: ApiTableRow[] = [
  { attr: "title / meta", type: "string", defaultValue: "—", description: "文件名和一行说明（格式、大小）。" },
  { attr: "kind", type: "'document' | 'code' | 'table' | 'image' | 'file'", defaultValue: "'document'", description: "决定图标。" },
  { attr: "status", type: "'generating' | 'ready' | 'error'", defaultValue: "'ready'", description: "生成中和失败时隐藏打开、下载。" },
  { attr: "onOpen / onDownload", type: "() => void", defaultValue: "—", description: "传了才显示对应按钮。" },
];
export const PARTS_ROWS: ApiTableRow[] = [
  { attr: "parts", type: "AgentMessagePart[]", defaultValue: "—", description: "AI SDK UIMessage 的 parts。text 用 Markdown 流式显示，reasoning 可折叠，连续的 tool-* 合成一组，source-url 挂在回答下，file 显示为产物卡片；未知类型忽略。" },
  { attr: "status", type: "'submitted' | 'streaming' | 'ready' | 'error'", defaultValue: "'ready'", description: "useChat 的 status；streaming 时最后一段文本逐字显示。" },
  { attr: "renderTool", type: "Record<string, (part: AgentToolPart) => ReactNode>", defaultValue: "{}", description: "按工具名把完成的工具调用换成自己的组件（生成式界面）；返回 null 时仍显示工具记录。" },
  { attr: "onOpenFile", type: "(file: { url; filename?; mediaType }) => void", defaultValue: "—", description: "点产物卡片的打开。" },
  { attr: "onToolApproval", type: "(response: { id; approved; reason? }) => void", defaultValue: "—", description: "工具需要确认（AI SDK 6 起的 approval-requested）时显示允许、拒绝；直接传 useChat 的 addToolApprovalResponse。不传时只显示“等待确认”。被拒绝的调用在工具组里标为已停止。" },
];

export const THINKING_PROPS: ApiTableRow[] = [
  { attr: "variant", type: "'steps' | 'reasoning' | 'search' | 'coding'", defaultValue: "'steps'", description: "处理过程的展示类型。" },
  { attr: "rows", type: "ThinkingRow[]", defaultValue: "内置示例", description: "覆盖默认步骤。" },
  { attr: "settled", type: "boolean", defaultValue: "false", description: "直接显示完成态。" },
  { attr: "play", type: "boolean", defaultValue: "true", description: "自动逐条展开。" },
  { attr: "onSettled", type: "() => void", defaultValue: "—", description: "全部展开后回调。" },
];

export const STREAM_PROPS: ApiTableRow[] = [
  { attr: "text", type: "string", defaultValue: "—", description: "完整正文，或持续追加的已接收正文。" },
  { attr: "streaming", type: "boolean", defaultValue: "false", description: "播放预先准备好的完整文本；接真实流时使用 status。" },
  { attr: "status", type: "'streaming' | 'complete' | 'stopped'", defaultValue: "—", description: "应用接收回答的状态。complete 等待正文呈现完毕；stopped 保留已显示内容。" },
  { attr: "format", type: "'plain' | 'markdown'", defaultValue: "'plain'", description: "纯文本保留字面内容与空白；markdown 支持标题、列表、链接、表格和代码块。" },
  { attr: "animation", type: "'fade' | 'blur'", defaultValue: "'fade'", description: "新增内容的线性淡入，或模糊渐显。" },
  { attr: "duration", type: "number", defaultValue: "500", description: "淡入时长，单位 ms；0 表示直接显示。" },
  { attr: "motion", type: "'auto' | 'none'", defaultValue: "'auto'", description: "auto 尊重系统减弱动态效果偏好；none 直接显示收到的内容。" },
  { attr: "sources", type: "StreamingSource[]", defaultValue: "[]", description: "行内来源列表。" },
  { attr: "followUps", type: "string[]", defaultValue: "[]", description: "完成后的追问。" },
  { attr: "onDone", type: "() => void", defaultValue: "—", description: "回答完成且最后一批淡入结束后回调一次，停止时不触发。" },
];

export const APPROVAL_PROPS: ApiTableRow[] = [
  { attr: "questions", type: "ApprovalQuestion[]", defaultValue: "—", description: "需要用户逐项确认的问题列表。" },
  { attr: "onSubmitted", type: "(answers) => void", defaultValue: "—", description: "全部答完或发送。" },
];

export const TASK_PROPS: ApiTableRow[] = [
  { attr: "tasks", type: "AgentTask[]", defaultValue: "—", description: "任务及子状态。" },
  { attr: "variant", type: "'list' | 'capsules'", defaultValue: "'list'", description: "列表或胶囊。" },
];

export const DIFF_PROPS: ApiTableRow[] = [
  { attr: "title", type: "string", defaultValue: "—", description: "变更标题。" },
  { attr: "columns", type: "AgentDiffColumn[]", defaultValue: "—", description: "列定义。" },
  { attr: "rows", type: "AgentDiffRow[]", defaultValue: "—", description: "未变化、删除和新增的数据行。" },
  { attr: "onApply", type: "(ids: string[]) => void", defaultValue: "—", description: "应用已勾选变更。" },
];

export const CODE_PROPS: ApiTableRow[] = [
  { attr: "highlightLines", type: "readonly number[]", defaultValue: "[]", description: "高亮的原始行号，从 1 开始。" },
  { attr: "lineNumbers", type: "boolean", defaultValue: "true", description: "是否显示代码行号，不影响复制内容。" },
  { attr: "filename", type: "string", defaultValue: "—", description: "文件名。" },
  { attr: "lines", type: "string[]", defaultValue: "—", description: "完整代码。" },
  { attr: "diff", type: "AgentCodeDiffRow[]", defaultValue: "—", description: "用于展示代码修改差异的数据行。" },
];

export const INSIGHT_PROPS: ApiTableRow[] = [
  { attr: "cards", type: "InsightCard[]", defaultValue: "—", description: "洞察页。" },
  { attr: "onAsk", type: "(prompt, card) => void", defaultValue: "—", description: "点击建议问句。" },
];

export const SEARCH_PROPS: ApiTableRow[] = [
  { attr: "items", type: "CommandSearchItem[]", defaultValue: "—", description: "可搜索命令。" },
  { attr: "onSelect", type: "(item) => void", defaultValue: "—", description: "选中命令。" },
  { attr: "menuShortcuts", type: "boolean", defaultValue: "false", description: "Tab 或 Shift + Tab 在分组间移动。聚焦时用 ⌘ 或 Ctrl 加 1 至 5 执行首组当前可见建议。" },
  { attr: "onDismiss", type: "() => void", defaultValue: "—", description: "Esc 先清空查询，查询为空时请求关闭。" },
  { attr: "items[].icon / shortcut", type: "ReactNode / string", defaultValue: "—", description: "可选图标和快捷键提示；启用 menuShortcuts 时首组前五项自动显示数字快捷键。" },
  { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "默认提示文字的语言，支持单独覆盖文案。" },
  { attr: "color / motion", type: "'blue' | 'purple' | 'black' / 'auto' | 'none'", defaultValue: "'blue' / 'auto'", description: "选中反馈的主题与动效偏好。" },
  { attr: "autoFocus", type: "boolean", defaultValue: "false", description: "挂载时聚焦搜索框，可用于弹窗内搜索。" },
];

export const FLOW_PROPS: ApiTableRow[] = [
  { attr: "nodes", type: "AgentFlowNode[]", defaultValue: "—", description: "触发、操作和条件节点。" },
  { attr: "edges", type: "AgentFlowEdge[]", defaultValue: "[]", description: "节点连线。" },
];

export const DIFF_ROWS = [
  { id: "pistachio", change: "keep" as const, cells: { flavor: "开心果", scoops: "186", action: "保留周末时段" } },
  { id: "rocky", change: "remove" as const, cells: { flavor: "坚果巧克力", scoops: "28", action: "从冷柜下架" } },
  { id: "mint", change: "add" as const, cells: { flavor: "薄荷巧克力", scoops: "94", action: "添加周六时段" } },
];

export const CODE_LINES = [
  "export async function scoreStockout(sku: string) {",
  "  const velocity = await readVelocity(sku);",
  "  return velocity.weekend > 80 ? 'reorder' : 'hold';",
  "}",
];

export const CODE_DIFF = [
  { old: 1, cur: 1, type: "ctx" as const, pieces: [{ text: "export async function scoreStockout(sku: string) {" }] },
  { old: 2, cur: null, type: "del" as const, pieces: [{ text: "  const velocity = await readVelocity(sku);", change: "del" as const }] },
  { old: null, cur: 2, type: "add" as const, pieces: [{ text: "  const velocity = await readVelocity(sku, { window: 'weekend' });", change: "add" as const }] },
  { old: 3, cur: 3, type: "ctx" as const, pieces: [{ text: "  return velocity.weekend > 80 ? 'reorder' : 'hold';" }] },
  { old: 4, cur: 4, type: "ctx" as const, pieces: [{ text: "}" }] },
];

export const CODE_STREAM = `<StreamingAnswer
  text="开心果口味增长最快，本月销量提升了 23%。"
  sources={[{ name: "销量数据", domain: "scoopdata.io" }]}
  followUps={["冬季哪些口味最畅销"]}
/>

<StreamingAnswer
  key={message.id}
  text={message.text}
  status={message.status}
  format="markdown"
  onDone={() => showMessageActions(message.id)}
/>`;

export const CODE_CONTEXT = `<ContextCards chunks={chunks} total={32} />`;

export const CODE_RECOMMEND = `<RecommendationCard compact title={choice.label} body={choice.hint} confidence={choice.confidence} alternatives={others} onSelectAlternative={select} accepted={accepted} onAccept={() => accept(true)} onUndo={() => accept(false)} />`;

export const CODE_DIFF_TABLE = `<AgentDiffTable title="口味排期" columns={...} rows={...} />`;

export const CODE_CODE_BLOCK = `<AgentCodeBlock filename="lib/reorder.ts" lines={...} diff={...} />`;

export const CODE_INSIGHT = `<InsightCards cards={[{ title, body, chart }]} />`;

export const CODE_SEARCH = `<CommandSearch menuShortcuts items={items} onSelect={runCommand} onDismiss={closeMenu} />`;

export const CODE_FLOW = `<AgentFlowchart nodes={...} edges={...} />`;


export const KIT_CODE = {
  reasoning: `<Reasoning status={thinking ? "thinking" : "done"} startedAt={startedAt} duration={duration}
  steps={[{ id: "1", label: "读取本月退款单", sources: [{ title: "退款单列表", domain: "订单中心" }] }]} />`,
  indicator: `<ThinkingIndicator phases={["读取订单", "查询物流", "整理配送进度"]} loop done={done} doneLabel="已查到配送进度" />`,
  toolCall: `// 一次调用：状态由宿主驱动，失败可重试，需要确认时就地允许或拒绝
<ToolCall name="export_excel" summary="11 月退款明细" status={status} startedAt={startedAt}
  args={args} result={result} error={error} onRetry={retry} />
<ToolCall name="create_refund" title="发起退款" status="awaiting-approval" approvalReason="金额超过 500 元"
  onApprove={allow} onDeny={deny} />

// 一轮里的多次调用折成一行
<ToolCallGroup count={3} status="error">
  <ToolCall variant="row" name="search_orders" status="success" duration={1240} />
  <ToolCall variant="row" name="export_excel" status="error" error="导出服务超时" onRetry={retry} />
</ToolCallGroup>`,
  question: `<Question
  questions={[
    { id: "range", title: "统计哪段时间？", options: [{ id: "month", label: "本月", recommended: true }] },
    { id: "split", title: "按什么拆分？", multiple: true, options },
  ]}
  answers={answers}
  onSubmit={setAnswers}
/>`,
  changes: `<ChangeSummary period="本周" items={[
  { id: "churn", label: "流失率", direction: "down", impact: "positive", description: "从 2.6% 降至 2.1%" },
]} />`,
  decisions: `<DecisionInbox items={items} onAnswer={(id, answer) =>
  setItems(rows => rows.map(row => row.id === id ? { ...row, answer } : row))} />`,
  blocked: `<BlockedOnYou lanes={lanes} blocks={blocks} now={now}
  startMinute={540} windowMs={180 * 60000}
  onApprove={id => setBlocks(items => items.map(item =>
    item.id === id ? { ...item, end: now } : item))} />`,
  decisionloop: `<DecisionLoop event="发票重复" model="工单分类" choices={choices} threshold={0.85} checks={checks} review="转人工" feedback="记录处理结果" />`,
  decisionpipeline: `<DecisionPipeline runs={runs} />`,
  decisiontable: `<DecisionTable request="报销申请" inputs={inputs} rules={rules} />`,
  decisiontree: `<DecisionTree nodes={nodes} onConfirm={(path, custom) => savePlan(path, custom)} />`,
  difftimeline: `<DiffTimeline title="前端助手 · PR #214" edits={edits} />`,
  guardrailfunnel: `<GuardrailFunnel ranges={ranges} onAllowOnce={approveRequest} />`,
  progresstracker: `<ProgressTracker items={tasks} defaultCompleted={["connect"]} onChange={saveProgress} />`,
  scheduledruns: `<ScheduledRuns days={days} tasks={tasks} initial={allocations} onChange={saveSchedule} />`,
  selfreviewloop: `<SelfReviewLoop rounds={rounds} threshold={85} limit={3} />`,
  threatmodel: `<ThreatModel zones={zones} flows={flows} onMarkFixed={markFixed} />`,
  aianswer: `<AIAnswer question={question} text={answer} sources={sources} followUps={questions} onFollowUp={ask} onFeedback={rate} onRegenerate={retry} />`,
  deepresearchprogress: `<DeepResearchProgress sources={sources} sections={sections} completed={readCount} stopped={stopped} onStop={stop} />`,
  dropzone: `<FileUpload dropzone files={files} onUpload={enqueue} onRetry={retry} onRemove={remove} />`,
  emaildraft: `<EmailDraft subject={subject} recipients={recipients} tones={tones} compose={compose} attachments={files} onSend={send} />`,
  feedbackmemory: `<FeedbackMemory feedback={feedback} rules={rules} limit={4} onDecide={decide} />`,
  permissionrequest: `<PermissionRequest requester={agent} action={action} reason={reason} effect={effect} outcome={outcome} onAllow={allow} onDeny={deny} onRevoke={revoke} />`,
  promptlibrary: `<PromptLibrary prompts={[{ id: "summary", title: "季度摘要", template: "整理{项目}的{季度}摘要。" }]} onUse={usePrompt} />`,
  reasoningsummary: `<ReasoningSummary steps={activities} />`,
  responsestream: `<ResponseStream question={question} text={received} status={status} onStop={stop} onResume={resume} onRetry={retry} onSteer={steer} queue={queue} onQueue={enqueue} />`,
  runcontrols: `<RunControls status={status} mode={mode} onModeChange={setMode} onSteer={steer} onQueue={enqueue} onStop={stop} onResume={resume} onRetry={retry} onDismiss={dismiss} />`,
  commentthread: `<CommentThread comments={comments} assistant="Atlas" onReply={reply} onClose={close} />`,
  commentspanel: `<CommentsPanel comments={comments} onComment={addComment} onResolve={resolveComment} onRunEdit={applyEdit} onClose={close} />`,
  computeruse: `<ComputerUse title="表单助手" location={page} fields={fields} current={step} manual={manual} onManualChange={setManual} onChange={editField} />`,
  messageactions: `<MessageActions copyText={text} onRetry={retry} retrying={busy} versions={versions} onFeedback={vote} feedbackReasons={reasons} confirmReason onFeedbackReason={submit} reading={reading} onReadChange={read} />`,
  setupguide: `<SetupGuide groups={groups} onToggle={toggleTask} onClose={close} />`,
  tipspanel: `<TipsPanel tips={tips} onAction={runTip} onClose={close} />`,
  writingassistant: `<WritingAssistant turns={turns} suggestions={suggestions} onSend={send} onDictate={dictate} />`,
  contextcompaction: `<ContextCompaction title="订单核对" items={items} limit={200000} threshold={180000} compacting={busy} onCompact={compact} />`,
  contextmap: `<ContextMap agents={agents} value={agent} onChange={setAgent} onRemove={remove} />`,
  reactionbar: `<ReactionBar counts={counts} active={active} onToggle={toggle} />`,
  voicesession: `<VoiceSession title="账单支持" turn={5} phase={phase} user={user} assistant={assistant} pauseMs={pauseMs} latency={latency} budgetMs={800} paused={paused} onPauseChange={setPaused} onInterrupt={interrupt} />`,
  agentactivitylog: `<AgentActivityLog title="更新定价页" entries={entries} onDecision={decide} />`,
  agentboard: `<AgentBoard agents={agents} projects={projects} outputs={outputs} onOpen={open} onReview={review} />`,
  agentcrew: `<AgentCrew projects={projects} value={project} onChange={setProject} handoff={handoff} onSteer={steer} />`,
  agentcursors: `<AgentCursors title="简报" suggestions={suggestions} onAccept={accept} />`,
  agentfindings: `<AgentFindings agents={agents} findings={findings} />`,
  agentfleet: `<AgentFleet agents={agents} onAnswer={reply} />`,
  agentissuestack: `<AgentIssueStack issues={issues} variant="cycle" />`,
  agentmonitor: `<AgentMonitor name="发布助手" model={model} run={run} total={4} completed={steps} cost={cost} onAction={handleAction} />`,
  agentrecap: `<AgentRecap start="18:40" end="08:10" events={events} onAction={handleAction} />`,
  agenttaskqueue: `<AgentTaskQueue agent="客服助手" current={current} waiting={waiting} completedToday={7} onReorder={setWaiting} />`,
  casemodel: `<CaseModel stages={stages} completed={completed} planned={planned} onAction={handleAction} />`,
  extractionreview: `<ExtractionReview documents={documents} onReview={review} />`,
  flowbuilder: `<FlowBuilder title="新用户入驻" trigger={trigger} steps={steps} onChange={setSteps} />`,
  memorygraph: `<MemoryGraph agent="项目助手" memories={memories} tools={tools} activeTool={tool} onSelectTool={selectTool} />`,
  memorypanel: `<MemoryPanel items={items} enabled={enabled} onEnabledChange={setEnabled} onChange={setItems} onAdd={addMemory} />`,
  projecttaskcard: `<ProjectTaskCard title="新用户引导" due={due} tasks={tasks} status={status} onStatusChange={setStatus} onToggle={toggleTask} />`,
  splitter: `<Splitter collapsible="start" defaultSize={35} children={[list, outputAndLog]} />`,
  runningnow: `<RunningNow tasks={tasks} onPausedChange={setPaused} onOpen={openTask} onOpenTasks={openList} />`,
  sourcemap: `<SourceMap title="账单" text={email} fields={fields} />`,
  statcard: `<StatCard title="平均延迟" value={seconds} animateValue trend="6.1%" trendDirection="down" lowerIsBetter chart={sparkline} />`,
  toastprovider: `<ToastProvider stacked><ReportActions /></ToastProvider>`,
  toolaccessmap: `<ToolAccessMap agents={agents} onReplay={replay} />`,
  workflowruntimeline: `<WorkflowRunTimeline tracks={tracks} start={start} end={end} now={now} onReview={openReview} />`,
  workspacetree: `<Tree nodes={nodes} guides ariaLabel="工作区文件" selectedId={id} onSelect={setId} />`,
  agentbranches: `<AgentBranches title="季度报告" lead="主笔" leadTokens={7200} contextLimit={8000} duration={64} elapsed={elapsed} groups={groups} />`,
  agentconsensus: `<AgentConsensus question={question} agents={agents} options={options} rounds={rounds} />`,
  agentfinder: `<AgentFinder title="发布记录" entries={entries} />`,
  agentgraph: `<AgentGraph nodes={nodes} connections={connections} event={event} onReview={review} />`,
  agenthandoff: `<AgentHandoff agents={agents} transfers={transfers} />`,
  agentlanes: `<AgentLanes lanes={lanes} blocks={blocks} now={elapsed} duration={windowMs} onDecision={decide} />`,
  agentloop: `<AgentLoop title="版本开发" stages={stages} visits={visits} returns={routes} artifacts={artifacts} />`,
  agentmailroom: `<AgentMailroom items={items} teams={teams} movedId={latestId} onAssign={assign} />`,
  agentorgchart: `<AgentOrgChart title="运营团队" root={root} onEscalate={escalate} />`,
  agentrouter: `<AgentRouter title="支持中心" count={count} request={request} model="Claude Haiku" confidence={score} agents={agents} destination={id} />`,
  agentworkbench: `<AgentWorkbench requester="林悦" prompt={prompt} assistant="办公助手" steps={steps} tools={tools} files={files} />`,
  collaborationstream: `<CollaborationStream members={members} messages={messages} onSend={send} />`,
  delegateboard: `<DelegateBoard agents={agents} tasks={tasks} startMinute={545} onChange={setTasks} />`,
  fanoutgrid: `<FanOutGrid title="补全客户线索" tasks={tasks} cost={cost} secondsLeft={eta} onRetry={retry} />`,
  handoffrelay: `<HandoffRelay title="分析客户流失" agents={agents} events={events} />`,
  handoffswimlanes: `<HandoffSwimlanes title="发布账单修复" lanes={lanes} steps={steps} onDecision={decide} />`,
  modelpicker: `<ModelPicker models={models} value={model} onChange={setModel} effort={effort} onEffortChange={setEffort} webSearch={web} onWebSearchChange={setWeb} />`,
  prompthistory: `<PromptHistory title="新版发布邮件" items={items} onSelect={select} onResend={branch} />`,
  integrationpicker: `<IntegrationPicker services={services} onToggle={toggle} />`,
  integrationsettings: `<IntegrationSettings name="Shopify" connectedAt="已连接" saved={config} timezones={zones} onSave={save} />`,
  contextrelay: `<ContextRelay tasks={tasks} completed={completed} splitAt={3} limit={100000} note={note} transferred={received} />`,
  agentsteering: `<AgentSteering steps={steps} current={current} paused={paused} queue={queue} onPauseChange={setPaused} onQueue={enqueue} onInterrupt={interrupt} onRemove={remove} />`,
  agentroadmap: `<AgentRoadmap today="2026-06-09" tasks={[
  { id: "extract", label: "提取季报", start: "2026-05-01", due: "2026-06-10", forecast: "2026-06-15", progress: 75 },
  { id: "review", label: "复核指标", start: "2026-06-16", due: "2026-07-01", progress: 0, dependsOn: ["extract"], waitingFor: "确定复核人" },
]} />`,
  agenttimesplit: `<AgentTimeSplit title="客服助手 · 本周" minutes={{ working: 1489, tools: 381, waiting: 641, idle: 219 }} onOpen={openRuns} />`,
  belieftrail: `<BeliefTrail question="可以发布吗？" sources={sources} read={read} />`,
  breakdownchart: `<BreakdownChart title="迭代 24" records={records} />`,
  committrail: `<CommitTrail branch="main" commits={commits} committing={pending} />`,
  compactbreakdown: `<CompactBreakdown title="渠道收入" periods={periods} defaultPeriod="30 天" />`,
  conflictradar: `<ConflictRadar title="并行开发" agents={agents} files={files} choices={choices} onChoose={choose} onMerge={merge} />`,
  kpichart: `<KpiChart title="渠道收入" value={total} change={delta} dates={dates} series={series} />`,
  modelusage: `<ModelUsage title="本周" records={records} />`,
  parallelattempts: `<ParallelAttempts task="修复测试" attempts={attempts} selected={selected} onSelect={setSelected} />`,
  ratelimitplanner: `<RateLimitPlanner runs={runs} limit={120000} onChange={setRuns} onAdd={addRun} />`,
  reranklist: `<RerankList query={question} chunks={chunks} keep={3} evaluated={read} paused={paused} onPauseChange={setPaused} />`,
  runtransit: `<RunTransit title="客户资料迁移" from={source} to={target} progress={progress} remaining={seconds} />`,
  runwindow: `<RunWindow title="重建索引" label="索引任务" range={{ start: 510, end: 690 }} value={windowValue} onChange={setWindowValue} now={555} />`,
  trendchart: `<TrendChart label="每日费用" points={points} variant="area" activeIndex={index} onActiveIndexChange={setIndex} />`,
  usagemeter: `<UsageMeter title="工作区用量" periods={periods} onUpgrade={showPlans} />`,
  agentflamegraph: `<AgentFlameGraph title="发布任务" root={root} onRetry={retry} />`,
  agentmetromap: `<AgentMetroMap title="发布任务" stops={stops} lines={lines} onDecision={decide} />`,
  agentoverlapmap: `<AgentOverlapMap title="协作冲突" agents={agents} conflicts={conflicts} />`,
  agentqueue: `<AgentQueue title="智能体作业" jobs={jobs} workers={workers} onWorkersChange={setWorkers} paused={paused} onPausedChange={setPaused} depth={depth} throughput={rate} waitP95={p95} />`,
  agentsequence: `<AgentSequence title="修复结算" participants={participants} messages={messages} />`,
  agentstatemachine: `<AgentStateMachine title="代码助手" states={states} transitions={transitions} current={current} onDecision={decide} />`,
  agenttiming: `<AgentTiming title="修复结算" lanes={lanes} handoffs={handoffs} now={now} duration={40000} />`,
  billingschedule: `<BillingSchedule title="计费计划" value={phase} onChange={setPhase} />`,
  costwaterfall: `<CostWaterfall title="报告生成成本" steps={steps} />`,
  criticalpath: `<CriticalPath title="发布任务" spans={spans} />`,
  experimentcard: `<ExperimentCard title="按钮文案" metrics={metrics} variants={variants} winner={winner} onWinnerChange={setWinner} />`,
  fallbackchain: `<FallbackChain title="归纳工单" attempts={attempts} response={response} />`,
  inferencetrace: `<InferenceTrace title="本地模型" stages={stages} elapsed={elapsed} firstToken={firstToken} tokens={tokens} />`,
  judgebracket: `<JudgeBracket title="方案评审" answers={answers} verdicts={verdicts} />`,
  latencyrange: `<LatencyRange title="响应延迟" samples={samples} target={2500} />`,
  meteringchart: `<MeteringChart title="API 调用" days={days} live />`,
  modelfit: `<ModelFit title="工作站" models={models} quantizations={formats} total={36} available={28} />`,
  modelpull: `<ModelPull title="本地模型" layers={layers} stage={stage} onRetry={retry} onRun={run} />`,
  modelrouter: `<ModelRouter title="模型网关" routes={routes} policies={policies} onDeploy={deploy} />`,
  petrinet: `<PetriNet title="发布" places={places} steps={steps} paused={paused} onPauseChange={setPaused} onReset={reset} onFire={fire} />`,
  repomap: `<RepoMap title="项目" files={files} agents={agents} />`,
  rewindbranches: `<RewindBranches title="迁移" attempts={attempts} now={now} duration={36000} capacity={32000} />`,
  rootcausetree: `<RootCauseTree title="排查" root={root} />`,
  taintflow: `<TaintFlow title="外部资料" actors={actors} messages={messages} />`,
  tokenbudget: `<TokenBudget title="研究助手" runs={runs} limit={250000} />`,
  tokenflow: `<TokenFlow title="费用分析" routes={routes} />`,
  tokenforecast: `<TokenForecast title="用量预测" history={history} forecast={forecast} />`,
  toolactivity: `<ToolActivity title="研究助手" tools={tools} days={days} />`,
  toolcallsnetwork: `<ToolCallsNetwork title="执行记录" calls={calls} live />`,
  planvsactual: `<PlanVsActual title="上线定价页" steps={steps} now={elapsedMs} />`,
  reviewcenter: `<ReviewCenter pending={queue} reviewed={history.length}
  onReview={recordReview} onUndo={history.length ? undoLast : undefined} />`,
  decisionCard: `<DecisionCard pending={pending} reveal={reveal}
  onAnswer={(id, answer) => recordAnswer(id, answer)} />`,
  gates: `<ApprovalGates title="新版看板发布演练" requests={requests}
  onDecide={(id, decision, message) => setRequests(items => items.map(item =>
    item.id === id && !item.decision ? { ...item, decision, message } : item))} />`,
  approval: `<Approval requester="邮件助手" title="发送本月产品简报" risk="medium"
  preview={preview} scopes={[always ? "always" : "once"]} askDenyReason expiresIn={60}
  state={state} onEdit={edit} onApprove={approve} onDeny={deny}
  onExpire={() => deny("审批超时，未发送")} />`,
  harness: `<ChoiceCard title="找到两个张三，改哪一个？" options={candidates} answered={picked} onAnswer={reply} />
<ConfirmCard title="修改张三的角色" fields={[{ label: "角色", before: "成员", after: "管理员" }]} state={state} result={receipt} onConfirm={confirm} onCancel={cancel} />`,
  cited: `<CitedAnswer text="本月退款 128 笔，比上月多 18%[1]。" sources={[{ id: 1, title: "11 月退款单汇总", quote: "退款 128 笔，环比 +18%。", matches: ["128 笔", "18%"] }]} />`,
  composer: `<RunControls status={status} activity="正在核对第 3 张发票" startedAt={startedAt} onStop={stop} onResume={resume} onRetry={retry} onSteer={note => steer(note)} />
<PromptQueue items={queue} onMove={move} onEdit={edit} onSendNow={sendNext} onRemove={remove} />
<AttachmentList items={files} onRemove={remove} onRetry={retryUpload} />`,
  composerBar: `<ChatInputBar
  quickActions={[{ id: "report", label: "生成报表", kind: "docs", placeholder: "要哪段时间、看哪些指标？" }, …]}
  hasMessages={messages.length > 0}
  onSend={send}
/>`,
  composerParts: `<Composer quickActions={quickActions} hasMessages={messages.length > 0} onSend={send}>
  <ComposerHeader><AttachmentList items={files} /></ComposerHeader>
  <ComposerInput />
  <ComposerToolbar>
    <ComposerAction label="快捷操作" toggleQuickActions />
    <ComposerAction label="联网搜索" showLabel active={search} onClick={toggleSearch} />
    <span className="ml-auto flex items-center gap-2">
      <ComposerModelMenu models={models} model={model} onModelChange={setModel} />
      <ComposerSend />
    </span>
  </ComposerToolbar>
</Composer>`,
  conversations: `<ConversationList items={sessions} currentId={current} onSelect={open} onNew={newChat}
  onRename={rename} onDelete={remove} onPin={pin} />`,
  inlineDiff: `<InlineDiff
  segments={[{ type: "same", text: "本月退款" }, { type: "change", id: "1", before: "比较多", after: "128 笔", reason: "用数字" }]}
  onApply={text => save(text)}
/>`,
  welcome: `<AgentWelcome title="你好，我是运营助手" description="改数据前都会先问你。" />
<ChatInputBar quickActions={quickActions} hasMessages={false} onSend={send} />`,
  panel: `<AgentPanel title="AideUI Agent" open={open} onOpenChange={setOpen} sessions={sessions} onNewChat={newChat}
  empty={<AgentWelcome size="sm" title="有什么可以帮你？" />} composer={{ onSend: send }}>
  {turns}
</AgentPanel>`,
  plan: `<AgentPlan title="11 月退款分析" steps={steps} mode={mode} onChange={setSteps} onApprove={run} onRetryFrom={retryFrom} />`,
  trail: `<AgentTrail title="月末对账 · 11 月" steps={[
  { id: "3", title: "核对差异", status: "running", activity: "第 3 张发票", startedAt, substeps },
  { id: "4", title: "提交对账结果", status: "waiting", waiting: <Approval … /> },
]} />
<RunProgress steps={harnessSteps} />`,
  checkpoints: `<AgentCheckpoints
  checkpoints={points}
  onRewind={parentId => setPoints(history => [
    ...history,
    { id: String(history.length + 1), parentId, label: "新草稿" },
  ])}
/>`,
  ledger: `<ChangeLedger entries={entries} onUndo={(id, alsoUndone) => undo([id, ...alsoUndone])} />`,
  autonomy: `<AutonomySelector value={level} onChange={setLevel} actions={[{ id: "e", label: "退款、付款", risk: "high" }]} />`,
  inbox: `<RunningNow tasks={tasks} onOpen={open} />
<AgentInbox view="board" tasks={tasks} onApprove={approve} onReject={reject} onRetry={retry} onOpen={open} />`,
  away: `<AwaySummary limit={5} awayFor={awayMs} items={[{ id: "1", title: "退款审批", kind: "needs-you", onAction: open }]} onDismiss={dismiss} />`,
  context: `<ContextUsage variant="matrix" model="Atlas" limit={200_000} segments={segments} onRemove={remove} onCompact={compact} compacting={busy} onNewChat={reset} />
<ContextUsage limit={128_000} cost={0.38} segments={segments} onRemove={remove} onCompact={compact} />
<ContextUsage variant="inline" limit={128_000} segments={segments} />`,
  trace: `<TraceWaterfall spans={[{ id: "1", name: "规划", kind: "llm", start: 0, duration: 2100, tokens: 1800, cost: 0.004 }]} windowMs={5000} now={elapsed} selectedId={selected} onSelect={select} />`,
  tree: `<AgentTree layout="tree" root={root} onSelect={select} onAction={handleAction} />
<AgentLanes lanes={lanes} blocks={blocks} now={elapsed} />`,
};

export const CHOOSE: { need: string; use: string; avoid: string }[] = [
  { need: "等模型的第一个字", use: "ThinkingIndicator", avoid: "Reasoning（还没有内容时）" },
  { need: "模型的思考过程", use: "Reasoning", avoid: "把工具调用写进思考步骤" },
  { need: "工具调用", use: "ToolCall / ToolCallGroup；AI SDK 消息直接用 AgentParts", avoid: "给最终用户看大段参数 JSON" },
  { need: "缺信息要用户选", use: "Question；运行时候选用 ChoiceCard", avoid: "开放问题（直接用文字问）" },
  { need: "改数据前确认", use: "Approval；运行时提案用 ConfirmCard", avoid: "只读查询（不需要确认）" },
  { need: "给建议和备选", use: "RecommendationCard", avoid: "需要用户确认执行时" },
  { need: "回答正文", use: "StreamingAnswer；每句要出处用 CitedAnswer", avoid: "把来源堆在正文里" },
  { need: "AI 改写一段文字", use: "InlineDiff", avoid: "表格改动（AgentDiffTable）、代码改动（AgentCodeBlock）" },
  { need: "输入框", use: "ChatInputBar；要自己排布用 Composer 系列", avoid: "评论、搜索框" },
  { need: "历史对话", use: "ConversationList（AgentPanel 已内置）", avoid: "普通导航菜单" },
  { need: "多步任务", use: "先 AgentPlan，执行中 AgentTrail", avoid: "单次工具调用" },
  { need: "撤销智能体的改动", use: "ChangeLedger；回到某一步用 AgentCheckpoints", avoid: "单次确认" },
  { need: "后台任务", use: "AgentInbox、顶栏 RunningNow、回来时 AwaySummary", avoid: "一次对话里的步骤" },
  { need: "上下文、耗时、花费", use: "ContextUsage、TraceWaterfall、AgentTree / AgentLanes", avoid: "业务指标（用 StatCard 和图表）" },
];
