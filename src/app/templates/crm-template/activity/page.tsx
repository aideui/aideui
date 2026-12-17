"use client";

import { Panel, Button } from "@aideui/core";
import { downloadCsv } from "../../_shared/download-csv";
import { Suspense, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AddCircleLinear,
  CalendarMinimalisticLinear,
  CloudDownloadLinear,
  DocumentTextLinear,
  UsersGroupRoundedLinear,
  VideocameraRecordLinear,
} from "@aideui/core/icons";
import {
  Avatar,
  Checkbox,
  EmptyState,
  Pagination,
  TabBar,
  Toolbar,
  ToolbarActions,
  ToolbarSearchInput,
  ToolbarShowSelect,
} from "@aideui/core";
import { ProtaskActivityDialog, normalizeProtaskActivityDialogId } from "../../_shared/protask-actions";
import { useLocalPage } from "../../_shared/use-local-list";
import { CrmPageHeader, CrmTemplateShell } from "../_chrome";
import { avatar, mainProfile } from "../_data";
import {
  ACTIVITY_PAGE_CONTEXT,
  addLocalActivity,
  localActivityActor,
  localActivityMeta,
  useLocalActivities,
  type LocalActivity,
} from "../_activity-store";

const members = [
  { name: mainProfile.name, role: mainProfile.role, avatar: mainProfile.avatar, checked: true },
  ...[
    { name: "Mary William", checked: true },
    { name: "James Matthew", checked: false },
    { name: "Eric Chan", checked: true },
    { name: "Paul Carter", checked: true },
    { name: "Roberto Davis", checked: true },
    { name: "Lisa Wang", checked: false },
    { name: "Lisa Zachary", checked: false },
    { name: "John Sandler", checked: true },
    { name: "Evelyn Walter", checked: true },
    { name: "James Lawrence", checked: false },
    { name: "Patricia Kim", checked: false },
    { name: "Alan Patrick", checked: false },
    { name: "Vincent Bradley", checked: false },
  ].map((member) => ({ ...member, role: "Salesman", avatar: avatar(`activity-${member.name.toLowerCase().replaceAll(" ", "-")}`) })),
];

type LogType = "call" | "meet" | "notes";

type LogEntry = {
  id: string;
  type: LogType;
  owner: string;
  actor: string;
  title: string;
  body: string;
  datetime: string;
  avatar: string;
  meta: Array<{ label: string; value: string; linked?: boolean }>;
  imageCount?: number;
};

const sampleBody =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum ut ex nunc. In porta velit at nunc blandit, ac interdum sapien accumsan.";

const meetSampleMeta = [
  { label: "Result", value: "Cost Agreement" },
  { label: "Record", value: "File Name.mp4", linked: true },
  { label: "Attachment", value: "File Name.mp4", linked: true },
];

const sampleLogs: LogEntry[] = [
  { id: "sample-1", type: "meet", owner: mainProfile.name, actor: `Logged meet by ${mainProfile.name}`, title: "Meeting with Linda Blair", body: sampleBody, datetime: "14 Jan 2025, 10:00", avatar: avatar("activity-log-0"), meta: meetSampleMeta },
  {
    id: "sample-2",
    type: "call",
    owner: "Mary William",
    actor: "Call schedule created by Mary William",
    title: "Call with Linda Blair",
    body: sampleBody,
    datetime: "14 Jan 2025, 10:00",
    avatar: avatar("activity-log-1"),
    meta: [
      { label: "Date", value: "14 Feb 2025, 14:00" },
      { label: "Purpose", value: "Follow Up" },
      { label: "Reminder", value: "25 min before" },
    ],
  },
  { id: "sample-3", type: "notes", owner: mainProfile.name, actor: `Notes created by ${mainProfile.name}`, title: "Meeting Notes", body: sampleBody, datetime: "14 Jan 2025, 10:00", avatar: avatar("activity-log-2"), meta: [], imageCount: 4 },
  { id: "sample-4", type: "meet", owner: mainProfile.name, actor: `Logged meet by ${mainProfile.name}`, title: "Meeting with Linda Blair", body: sampleBody, datetime: "14 Jan 2025, 10:00", avatar: avatar("activity-log-3"), meta: meetSampleMeta },
];

const toLogEntry = (entry: LocalActivity): LogEntry => ({
  id: entry.id,
  type: entry.kind,
  owner: mainProfile.name,
  actor: entry.subject ? `${localActivityActor(entry, mainProfile.name)} · ${entry.subject}` : localActivityActor(entry, mainProfile.name),
  title: entry.title,
  body: entry.description,
  datetime: entry.createdAt,
  avatar: mainProfile.avatar,
  meta: localActivityMeta(entry),
});

const activityTabs = ["Activity", "Call", "Meet", "Notes"] as const;
type ActivityTab = (typeof activityTabs)[number];

const tabAliases: Record<string, ActivityTab> = {
  activity: "Activity",
  call: "Call",
  meet: "Meet",
  notes: "Notes",
};

const activityDialogs = new Set(["add-call-schedule", "add-call-log", "add-meet-schedule", "add-meet-log", "add-notes"]);
const pageSizeOptions = [5, 10, 20].map((size) => ({ label: String(size), value: String(size) }));

const includesText = (value: string, search: string) => value.toLowerCase().includes(search.trim().toLowerCase());

export default function CrmActivityPage() {
  return (
    <Suspense fallback={null}>
      <CrmActivityContent />
    </Suspense>
  );
}

function CrmActivityContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const localActivities = useLocalActivities();
  const [manualTab, setManualTab] = useState<ActivityTab | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMembers, setSelectedMembers] = useState(() => new Set(members.filter((member) => member.checked).map((member) => member.name)));
  const [logSearch, setLogSearch] = useState("");
  const [pageSize, setPageSize] = useState(5);
  const queryTab = tabAliases[(searchParams.get("tab") ?? "activity").toLowerCase()] ?? "Activity";
  const activeTab = manualTab ?? queryTab;
  const normalizedDialog = normalizeProtaskActivityDialogId(searchParams.get("dialog"));

  const visibleMembers = members.filter((member) => includesText(`${member.name} ${member.role}`, memberSearch));
  const allVisibleSelected = visibleMembers.length > 0 && visibleMembers.every((member) => selectedMembers.has(member.name));
  const visibleLogs = [...localActivities.map(toLogEntry), ...sampleLogs].filter(
    (log) =>
      (activeTab === "Activity" || log.type === activeTab.toLowerCase()) &&
      selectedMembers.has(log.owner) &&
      includesText([log.title, log.actor, log.body, ...log.meta.map((item) => item.value)].join(" "), logSearch),
  );
  const paged = useLocalPage(visibleLogs, pageSize);

  const toggleMember = (name: string, checked: boolean) =>
    setSelectedMembers((current) => {
      const next = new Set(current);
      if (checked) next.add(name);
      else next.delete(name);
      return next;
    });

  const toggleVisibleMembers = () =>
    setSelectedMembers((current) => {
      const next = new Set(current);
      visibleMembers.forEach((member) => (allVisibleSelected ? next.delete(member.name) : next.add(member.name)));
      return next;
    });

  return (
    <CrmTemplateShell>
      <div className="flex flex-col gap-5">
        <CrmPageHeader
          variant="collection"
          title="Activity"
          current="Activity"
          secondaryAction={visibleLogs.length ? {
            label: "Export filtered", icon: <CloudDownloadLinear size={18} />,
            onClick: () => downloadCsv("activities.csv", visibleLogs.map(({ id, type, owner, title, body, datetime }) => ({ id, type, owner, title, body, datetime }))),
          } : undefined}
          primaryAction={{ label: "Add New", icon: <AddCircleLinear size={18} />, onClick: () => router.push("/templates/crm-template/activity?dialog=add-call-schedule") }}
        />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
          <Panel variant="custom" as="aside" className="flex min-h-[680px] flex-col gap-5 rounded-[20px] bg-background p-4 outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
            <div className="flex items-center gap-3">
              <h2 className="flex-1 text-xl font-semibold leading-8 tracking-fg text-fg-black">Member</h2>
              <Button
                variant="unstyled"
                type="button"
                onClick={toggleVisibleMembers}
                disabled={visibleMembers.length === 0}
                className="inline-flex items-center gap-1 text-sm font-medium leading-5 tracking-fg text-fg-blue disabled:text-fg-grey-500"
              >
                <UsersGroupRoundedLinear size={18} />
                {allVisibleSelected ? "Clear All" : "Select All"}
              </Button>
            </div>
            <div className="h-px bg-fg-grey-200" />
            <ToolbarSearchInput placeholder="Search. . ." ariaLabel="Search members" value={memberSearch} onChange={setMemberSearch} className="w-full" />
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto">
              {visibleMembers.length === 0 ? (
                <EmptyState size="compact" title="No members found" description="Try a different name." />
              ) : (
                visibleMembers.map((member) => (
                  <div key={member.name} className="flex items-center gap-2.5">
                    <Checkbox checked={selectedMembers.has(member.name)} onChange={(checked) => toggleMember(member.name, checked)} aria-label={`Show activity by ${member.name}`} />
                    <Avatar src={member.avatar} alt={member.name} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium leading-5 tracking-fg text-fg-black">{member.name}</p>
                      <p className="truncate text-xs font-medium leading-4 tracking-fg text-fg-grey-700">{member.role}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Panel>
          <main className="flex min-w-0 flex-col gap-6">
            <TabBar
              tabs={activityTabs.map((label) => ({ label, active: label === activeTab }))}
              color="blue"
              onChange={(index) => { setManualTab(activityTabs[index]); paged.onPageChange(1); }}
            />
            <Toolbar
              className="flex-col gap-4 lg:flex-row lg:items-center"
              left={<ToolbarSearchInput placeholder="Search. . ." ariaLabel="Search activity" value={logSearch} onChange={value => { setLogSearch(value); paged.onPageChange(1); }} />}
              right={
                <ToolbarActions>
                  <ToolbarShowSelect locale="en" value={String(pageSize)} options={pageSizeOptions} onChange={(value) => setPageSize(Number(value))} />
                </ToolbarActions>
              }
            />
            {paged.rows.length === 0 ? (
              <Panel variant="custom" className="rounded-[20px] bg-background outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
                <EmptyState size="compact" title="No matching activity" description="Adjust the search, tab or selected members." />
              </Panel>
            ) : (
              <div className="flex flex-col gap-4">
                {paged.rows.map((log) => (
                  <ActivityLogCard key={log.id} log={log} />
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm font-medium text-fg-grey-700">{paged.paginationLabel}</p>
              {paged.totalPages > 1 ? (
                <Pagination totalPages={paged.totalPages} currentPage={paged.currentPage} onPageChange={paged.onPageChange} color="blue" locale="en" />
              ) : null}
            </div>
          </main>
        </div>
        <ProtaskActivityDialog
          open={activityDialogs.has(normalizedDialog)}
          dialogId={normalizedDialog}
          onClose={() => router.replace("/templates/crm-template/activity")}
          onSubmit={(draft) => {
            addLocalActivity(ACTIVITY_PAGE_CONTEXT, draft);
            setManualTab("Activity");
            setLogSearch("");
            setSelectedMembers(current => new Set(current).add(mainProfile.name));
            paged.onPageChange(1);
          }}
        />
      </div>
    </CrmTemplateShell>
  );
}

const iconByType: Record<LogType, { icon: ReactNode; className: string }> = {
  call: { icon: <VideocameraRecordLinear size={18} />, className: "bg-fg-yellow-50 text-fg-yellow" },
  meet: { icon: <UsersGroupRoundedLinear size={18} />, className: "bg-fg-violet-100 text-fg-violet" },
  notes: { icon: <DocumentTextLinear size={18} />, className: "bg-fg-green-50 text-fg-green-500" },
};

function ActivityLogCard({ log }: { log: LogEntry }) {
  const icon = iconByType[log.type];

  return (
    <Panel variant="custom" as="article" className="overflow-hidden rounded-[20px] bg-background outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
      <header className="flex flex-col gap-4 border-b border-fg-grey-200 p-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={`grid size-9 shrink-0 place-items-center rounded-full ${icon.className}`}>{icon.icon}</span>
          <p className="truncate text-sm font-medium leading-5 tracking-fg text-fg-grey-700">{log.actor}</p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-medium leading-4 tracking-fg text-fg-grey-700">
          <CalendarMinimalisticLinear size={18} />
          {log.datetime}
        </div>
      </header>
      <div className="flex gap-3 p-5">
        <Avatar src={log.avatar} alt="" size="sm" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-semibold leading-6 tracking-fg text-fg-black">{log.title}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm font-normal leading-5 tracking-fg text-fg-grey-700">{log.body}</p>
          {log.imageCount ? (
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-24 rounded-lg bg-fg-grey-100" />
              ))}
              <div className="grid h-24 place-items-center rounded-lg bg-fg-black/50 text-base font-semibold text-white">+{log.imageCount}</div>
            </div>
          ) : log.meta.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-fg-grey-50 p-4 outline outline-1 outline-offset-[-1px] outline-fg-grey-200 md:grid-cols-3">
              {log.meta.map((item) => (
                <ActivityMeta key={item.label} label={item.label} value={item.value} linked={item.linked} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

function ActivityMeta({ label, value, linked = false }: { label: string; value: string; linked?: boolean }) {
  return (
    <div className="min-w-0 border-fg-grey-200 md:border-r md:pr-4 md:last:border-r-0">
      <p className="text-xs font-medium leading-4 tracking-fg text-fg-grey-700">{label}</p>
      <p className={`mt-2 truncate text-sm font-medium leading-5 tracking-fg text-fg-black ${linked ? "underline" : ""}`}>{value}</p>
    </div>
  );
}
