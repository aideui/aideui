"use client";

import { Suspense } from "react";
import {
  AddCircleLinear,
  CalendarMinimalisticLinear,
  DocumentTextLinear,
  UsersGroupRoundedLinear,
  VideocameraRecordLinear,
} from "@aideui/core/icons";
import { Avatar, EmptyState, FileTypeIcon, HistoryItem, Panel, StatusBadge, TabBar } from "@aideui/core";
import { ProtaskActivityDialog } from "../../../_shared/protask-actions";
import { CrmSurface, DetailLine } from "@/blocks/crm-summary/crm-summary";
import { leadStatusColor } from "../../_chrome";
import { activities, leads as sampleLeads, type Activity, type Lead } from "../../_data";
import { useCrmCollection } from "../../_records";
import { activityContextKey, addLocalActivity, localActivityMeta, useLocalActivities, type LocalActivity } from "../../_activity-store";
import {
  RecordDetailHeader,
  RecordDetailLayout,
  RecordNotFound,
  RecordNotes,
  useCrmRecord,
  useDetailQuery,
  useRecordDeletion,
} from "../../_record-detail";

const leadTabs = ["Activity", "Call", "Meet", "Attachment", "Notes"] as const;
type LeadTab = (typeof leadTabs)[number];

const tabAliases: Record<string, LeadTab> = {
  activity: "Activity",
  call: "Call",
  meet: "Meet",
  attachment: "Attachment",
  attachments: "Attachment",
  notes: "Notes",
};

const leadDialogs = new Set(["add-call-schedule", "add-call-log", "add-meet-schedule", "add-meet-log", "add-notes"]);

const addDialogByTab: Record<LeadTab, string> = {
  Activity: "add-call-schedule",
  Call: "add-call-schedule",
  Meet: "add-meet-schedule",
  Attachment: "add-call-schedule",
  Notes: "add-notes",
};

const leadFiles = ["Lead Brief.pdf", "File Name.mp4", "Contract Draft.doc"] as const;

export default function CrmLeadDetailPage() {
  return (
    <Suspense fallback={null}>
      <CrmLeadDetailContent />
    </Suspense>
  );
}

function CrmLeadDetailContent() {
  const { rows, remove } = useCrmCollection("leads");
  const { id, record } = useCrmRecord(rows);
  if (!record) return <RecordNotFound kind="leads" id={id} />;
  return <LeadDetail key={record.id} lead={record} remove={remove} />;
}

function LeadDetail({ lead, remove }: { lead: Lead; remove: (id: string) => void }) {
  const query = useDetailQuery(leadTabs, tabAliases);
  const deletion = useRecordDeletion("leads", lead.id, lead.name, remove);
  const leadActivities = activities.filter((activity) => activity.leadId === lead.id);
  const contextKey = activityContextKey("leads", lead.id);
  const localActivities = useLocalActivities(contextKey);

  return (
    <RecordDetailLayout
      layout="side-start"
      header={
        <RecordDetailHeader
          kind="leads"
          id={lead.id}
          editLabel="Edit Leads"
          onDelete={deletion.request}
          primaryAction={{ label: "Add Activity", icon: <AddCircleLinear size={18} />, onClick: () => query.openDialog(addDialogByTab[query.activeTab]) }}
        />
      }
      side={
        <aside className="flex min-w-0 flex-col gap-5">
          <CrmSurface>
            <div className="flex min-w-0 flex-col items-center text-center">
              <Avatar src={lead.avatar} alt={lead.name} size="lg" />
              <h2 className="mt-4 max-w-full break-words text-xl font-semibold text-fg-black">{lead.name}</h2>
              <p className="mt-1 max-w-full break-all text-sm font-medium text-fg-grey-500">{lead.email}</p>
              <div className="mt-4">
                <StatusBadge label={lead.status} color={leadStatusColor[lead.status]} />
              </div>
            </div>
          </CrmSurface>
          <CrmSurface title="Lead Information">
            <DetailLine label="Phone" value={lead.phone} />
            <DetailLine label="Company" value={lead.company} />
            <DetailLine label="Source" value={lead.source} />
            <DetailLine label="Added" value={lead.added} />
          </CrmSurface>
          <RecordNotes notes={lead.notes} />
        </aside>
      }
      dialogs={
        <>
          <ProtaskActivityDialog
            open={leadDialogs.has(query.dialogId)}
            dialogId={query.dialogId}
            onClose={query.closeDialog}
            onSubmit={(draft) => addLocalActivity(contextKey, draft, lead.name)}
          />
          {deletion.dialog}
        </>
      }
    >
      <CrmSurface className="p-0">
        <div className="min-w-0 overflow-x-auto">
          <TabBar
            color="blue"
            surface="page"
            tabs={leadTabs.map((label) => ({ label, active: label === query.activeTab }))}
            onChange={(index) => query.setTab(leadTabs[index])}
            className="min-w-max"
          />
        </div>
        <div className="p-5">
          <LeadTabContent tab={query.activeTab} lead={lead} leadActivities={leadActivities} localActivities={localActivities} />
        </div>
      </CrmSurface>
    </RecordDetailLayout>
  );
}

function LeadTabContent({
  tab,
  lead,
  leadActivities,
  localActivities,
}: {
  tab: LeadTab;
  lead: Lead;
  leadActivities: Activity[];
  localActivities: LocalActivity[];
}) {
  if (tab === "Attachment") {
    if (!sampleLeads.some(row => row.id === lead.id)) return <EmptyState size="compact" title="No attachments yet" />;
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {leadFiles.map((file, index) => (
          <Panel variant="custom" key={file} className="min-w-0 rounded-card border border-fg-grey-200 bg-background p-5">
            <FileTypeIcon fileName={file} className="size-12" />
            <p className="mt-5 truncate text-sm font-medium text-fg-black">{file}</p>
            <p className="mt-1 text-xs font-medium text-fg-grey-500">{index + 1}.1 MB</p>
          </Panel>
        ))}
      </div>
    );
  }

  const notes = lead.notes?.trim();
  const filtered = tab === "Activity" ? leadActivities : leadActivities.filter((activity) => activity.type === tab);
  const localFiltered = tab === "Activity" ? localActivities : localActivities.filter((activity) => activity.kind === tab.toLowerCase());

  if (filtered.length === 0 && localFiltered.length === 0 && !(tab === "Notes" && notes)) {
    return (
      <EmptyState
        size="compact"
        title={tab === "Activity" ? "No activity yet" : `No ${tab.toLowerCase()} records yet`}
        description={`Use Add Activity to log the first one for ${lead.name}.`}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {tab === "Notes" && notes ? (
        <Panel variant="custom" className="min-w-0 rounded-card border border-fg-grey-200 bg-background p-5">
          <HistoryItem
            variant="badge"
            color="blue"
            icon={<DocumentTextLinear size={18} />}
            title="Lead Notes"
            description={<span className="whitespace-pre-wrap break-words text-fg-grey-700">{notes}</span>}
            datetime={lead.added}
            showConnector={false}
          />
        </Panel>
      ) : null}
      {localFiltered.map((activity) => {
        const meta = localActivityMeta(activity);
        return (
          <HistoryItem
            key={activity.id}
            variant="badge"
            color="blue"
            icon={
              activity.kind === "call" ? (
                <VideocameraRecordLinear size={18} />
              ) : activity.kind === "meet" ? (
                <UsersGroupRoundedLinear size={18} />
              ) : (
                <DocumentTextLinear size={18} />
              )
            }
            title={activity.title}
            description={
              <span className="whitespace-pre-wrap break-words text-fg-grey-700">
                {activity.description}
                {meta.length > 0 ? `\n${meta.map((item) => `${item.label}: ${item.value}`).join(" · ")}` : null}
              </span>
            }
            datetime={activity.createdAt}
            showConnector={false}
          />
        );
      })}
      {filtered.map((activity) => (
        <HistoryItem
          key={activity.id}
          variant="badge"
          color="blue"
          icon={
            activity.type === "Call" ? (
              <VideocameraRecordLinear size={18} />
            ) : activity.type === "Meet" ? (
              <UsersGroupRoundedLinear size={18} />
            ) : activity.type === "Notes" ? (
              <DocumentTextLinear size={18} />
            ) : (
              <CalendarMinimalisticLinear size={18} />
            )
          }
          title={activity.type === "Call" ? `Call with ${lead.name}` : activity.type === "Meet" ? `Meet With ${lead.name}` : activity.title}
          description={<span className="break-words text-fg-grey-700">{activity.note}</span>}
          datetime={`${activity.date}, ${activity.time}`}
          showConnector={false}
        />
      ))}
    </div>
  );
}
