"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AddCircleLinear,
  CalendarMinimalisticLinear,
  ChatRoundLineLinear,
  DocumentTextLinear,
  FileTextLinear,
  MenuDotsLinear,
  PhoneLinear,
  PlayCircleBold,
  VideocameraRecordLinear,
} from "@aideui/core/icons";
import {
  Avatar,
  Button,
  CellText,
  DataTable,
  EmptyState,
  FileTypeIcon,
  Pagination,
  Panel,
  StatusBadge,
  TabBar,
  Toolbar,
  ToolbarSearchInput,
} from "@aideui/core";
import { useLocalList, useLocalPage } from "../../../_shared/use-local-list";
import { ProtaskActivityDialog } from "../../../_shared/protask-actions";
import { customerStatusColor, saleStatusColor } from "../../_chrome";
import { crmAsset, customers as sampleCustomers, mainProfile, type Customer, type Sale } from "../../_data";
import { crmEditHref, crmDetailHref } from "../../_routes";
import { useCrmCollection } from "../../_records";
import {
  activityContextKey,
  addLocalActivity,
  localActivityActor,
  localActivityMeta,
  useLocalActivities,
  type LocalActivity,
} from "../../_activity-store";
import {
  RecordDetailHeader,
  RecordDetailLayout,
  RecordNotFound,
  useCrmRecord,
  useDetailQuery,
  useRecordDeletion,
} from "../../_record-detail";

const detailTabs = ["Activity", "Transactions", "Call", "Meet", "Attachment", "Notes"] as const;
type DetailTab = (typeof detailTabs)[number];
const profileTabs = ["Details", "Address"] as const;
type ProfileTab = (typeof profileTabs)[number];

const tabAliases: Record<string, DetailTab> = {
  activity: "Activity",
  transactions: "Transactions",
  transaction: "Transactions",
  call: "Call",
  meet: "Meet",
  attachment: "Attachment",
  attachments: "Attachment",
  notes: "Notes",
};

const customerDialogs = new Set([
  "add-call-schedule",
  "add-call-log",
  "add-meet-schedule",
  "add-meet-log",
  "add-notes",
]);

const addDialogByTab: Record<DetailTab, string> = {
  Activity: "add-meet-log",
  Transactions: "add-transaction",
  Call: "add-call-schedule",
  Meet: "add-meet-log",
  Attachment: "add-meet-log",
  Notes: "add-notes",
};

const ver2Variants = ["2", "ver2", "ver-2", "customer-details-ver-2"];
const transactionPageSize = 5;
const attachmentPageSize = 10;

const noteImageSrcs = [
  crmAsset("note-interior-1.png"),
  crmAsset("note-interior-2.png"),
  crmAsset("note-interior-3.png"),
  crmAsset("note-interior-4.png"),
] as const;

const files = [
  "3rd Meeting MOM.doc",
  "New Requirement.pdf",
  "CTA Promo.gif",
  "Project Presentation.ppt",
  "Brainstorming.pdf",
  "Marketing Material.ppt",
  "New Logo.png",
  "Project Alpha.pdf",
  "Banner.svg",
  "Photo Material.jpg",
] as const;

const sampleNotes = [
  { title: "Image Reference", images: 2 },
  { title: "Adjustment for Phase 2", images: 0 },
  { title: "Meeting Notes", images: 4 },
] as const;

const sampleBody =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum ut ex nunc. In porta velit at nunc blandit, ac interdum sapien accumsan.";

type EntryType = "call-schedule" | "call-log" | "meet-schedule" | "meet-log" | "notes";

const matches = (value: string, search: string) => value.toLowerCase().includes(search.trim().toLowerCase());

export default function CrmCustomerDetailPage() {
  return (
    <Suspense fallback={null}>
      <CrmCustomerDetailContent />
    </Suspense>
  );
}

function CrmCustomerDetailContent() {
  const { rows, remove } = useCrmCollection("customers");
  const { id, record } = useCrmRecord(rows);
  if (!record) return <RecordNotFound kind="customers" id={id} />;
  return <CustomerDetail key={record.id} customer={record} remove={remove} />;
}

function CustomerDetail({ customer, remove }: { customer: Customer; remove: (id: string) => void }) {
  const router = useRouter();
  const { rows: saleRows } = useCrmCollection("sales");
  const query = useDetailQuery(detailTabs, tabAliases);
  const deletion = useRecordDeletion("customers", customer.id, customer.name, remove);
  const [profileTab, setProfileTab] = useState<ProfileTab>("Details");
  const [search, setSearch] = useState("");
  const isVer2 = ver2Variants.includes(query.variant);
  const saleHref = `/templates/crm-template/sales/new?customerId=${encodeURIComponent(customer.id)}`;
  const customerSales = useMemo(
    () => saleRows.filter((sale) => sale.customerId === customer.id),
    [saleRows, customer.id],
  );
  const contextKey = activityContextKey("customers", customer.id);
  const localActivities = useLocalActivities(contextKey);
  return (
    <RecordDetailLayout
      layout={isVer2 ? "side-end" : "side-start"}
      header={
        <RecordDetailHeader
          kind="customers"
          id={customer.id}
          editLabel="Edit"
          onDelete={deletion.request}
          primaryAction={query.activeTab === "Attachment" ? undefined : {
            label: query.activeTab === "Transactions" ? "Add transaction" : "Add",
            icon: <AddCircleLinear size={18} />,
            onClick: () => query.activeTab === "Transactions" ? router.push(saleHref) : query.openDialog(addDialogByTab[query.activeTab]),
          }}
        />
      }
      side={
        <CustomerProfileCard
          customer={customer}
          activeTab={profileTab}
          onTabChange={setProfileTab}
          onCall={() => query.openDialog("add-call-schedule")}
          onEdit={() => router.push(crmEditHref("customers", customer.id))}
        />
      }
      dialogs={
        <>
          <ProtaskActivityDialog
            open={customerDialogs.has(query.dialogId)}
            dialogId={query.dialogId}
            onClose={query.closeDialog}
            onSubmit={(draft) => addLocalActivity(contextKey, draft, customer.name)}
          />
          {deletion.dialog}
        </>
      }
    >
      <section className="flex min-w-0 flex-col gap-6">
        {query.dialogId === "add-transaction" && <Link className="text-sm text-fg-blue" href={saleHref}>Add transaction for {customer.name}</Link>}
        <div className="min-w-0 overflow-x-auto">
          <TabBar
            color="blue"
            tabs={detailTabs.map((label) => ({ label, active: label === query.activeTab }))}
            onChange={(index) => query.setTab(detailTabs[index])}
            className="min-w-max"
          />
        </div>
        <Toolbar left={<ToolbarSearchInput placeholder="Search…" ariaLabel="Search customer records" value={search} onChange={setSearch} />} />
        <DetailContent activeTab={query.activeTab} customer={customer} sales={customerSales} search={search} localActivities={localActivities} />
      </section>
    </RecordDetailLayout>
  );
}

function CustomerProfileCard({
  customer,
  activeTab,
  onTabChange,
  onCall,
  onEdit,
}: {
  customer: Customer;
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  onCall: () => void;
  onEdit: () => void;
}) {
  const notes = customer.notes?.trim();

  return (
    <Panel variant="custom" as="aside" className="min-w-0 overflow-hidden rounded-card border border-fg-grey-200 bg-background">
      <div className="relative flex flex-col items-center gap-6 overflow-hidden p-6">
        <div className="absolute left-2 right-2 top-2 h-28 rounded-xl bg-gradient-to-br from-fg-violet via-fg-red-100 to-fg-yellow-50" />
        <div className="relative z-10 flex min-w-0 max-w-full flex-col items-center gap-3 pt-10 text-center">
          <Avatar src={customer.avatar} alt={customer.name} size="2xl" />
          <div className="flex min-w-0 max-w-full flex-col gap-1">
            <h2 className="break-words text-xl font-semibold leading-8 tracking-fg text-fg-black">{customer.name}</h2>
            <p className="break-all text-sm font-medium leading-5 tracking-fg text-fg-grey-700">
              <span className="text-fg-black">ID:</span> @{customer.id}
            </p>
          </div>
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <Button color="grey" variant="tertiary" iconLeft={<PhoneLinear size={18} />} onClick={onCall}>
            Call
          </Button>
          <Button iconLeft={<ChatRoundLineLinear size={18} />} onClick={() => window.location.assign(`mailto:${customer.email}`)}>
            Message
          </Button>
        </div>
      </div>

      <div className="border-t border-fg-grey-200 px-6 pt-4">
        <TabBar
          color="blue"
          tabs={profileTabs.map((label) => ({ label, active: activeTab === label }))}
          onChange={(index) => onTabChange(profileTabs[index])}
          className="w-full [&>button]:flex-1 [&>button]:justify-center"
        />
      </div>

      <div className="p-6">
        {activeTab === "Details" ? (
          <div className="flex flex-col gap-4">
            <ProfileField label="Client ID" value={<span className="break-all">{customer.id}</span>} />
            <ProfileField label="Company" value={customer.company} />
            <ProfileField label="Status" value={<StatusBadge label={customer.status} color={customerStatusColor[customer.status]} />} />
            <ProfileField label="Spent" value={customer.spent} />
            <ProfileField label="Email" onAction={onEdit} value={<PillValue>{customer.email}</PillValue>} />
            <ProfileField label="Phone Number" onAction={onEdit} value={<PillValue>{customer.phone}</PillValue>} />
            <ProfileField
              label="Notes"
              value={<p className={`whitespace-pre-wrap ${notes ? "" : "text-fg-grey-700"}`}>{notes || "No notes yet."}</p>}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <ProfileField label="Location" value={customer.location} />
            <ProfileField label="Company" value={customer.company} />
          </div>
        )}
      </div>
    </Panel>
  );
}

function ProfileField({ label, value, onAction }: { label: string; value: ReactNode; onAction?: () => void }) {
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700">{label}</p>
        <div className="mt-1 break-words text-sm font-medium leading-5 tracking-fg text-fg-black">{value}</div>
      </div>
      {onAction ? (
        <Button
          variant="unstyled"
          type="button"
          onClick={onAction}
          className="grid size-5 place-items-center text-sm font-medium text-fg-grey-700"
          aria-label={`Edit ${label}`}
        >
          +
        </Button>
      ) : null}
    </div>
  );
}

function PillValue({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full break-all rounded-full border border-fg-grey-200 px-3 py-1.5 text-sm font-medium leading-5 tracking-fg text-fg-blue">
      {children}
    </span>
  );
}

function DetailContent({
  activeTab,
  customer,
  sales,
  search,
  localActivities,
}: {
  activeTab: DetailTab;
  customer: Customer;
  sales: Sale[];
  search: string;
  localActivities: LocalActivity[];
}) {
  if (activeTab === "Transactions") {
    return <TransactionsPanel sales={sales.filter((sale) => matches(`${sale.transaction} ${sale.invoiceId}`, search))} customerName={customer.name} />;
  }
  const hasSamples = sampleCustomers.some(row => row.id === customer.id);
  if (activeTab === "Attachment") {
    if (!hasSamples) return <NoResults title="No attachment records yet" />;
    return <AttachmentPanel files={files.filter((file) => matches(file, search))} />;
  }
  const tabLocal = activeTab === "Activity" ? localActivities : localActivities.filter((entry) => entry.kind === activeTab.toLowerCase());
  const local = tabLocal.filter((entry) => matches(`${entry.title} ${entry.description}`, search));
  if (activeTab === "Notes") return <NotesPanel customer={customer} search={search} hasSamples={hasSamples} local={local} />;
  if (!hasSamples && tabLocal.length === 0) return <NoResults title={`No ${activeTab.toLowerCase()} records yet`} />;
  if (activeTab === "Call" || activeTab === "Meet") {
    const kind = activeTab === "Call" ? "call" : "meet";
    return <ScheduleLogPanel kind={kind} customer={customer} search={search} showSamples={hasSamples} local={local} />;
  }

  const entries = hasSamples ? (["meet-log", "call-schedule", "notes"] as const).filter((type) => matches(entryTitle(type, customer.name), search)) : [];
  if (entries.length === 0 && local.length === 0) return <NoResults />;
  return (
    <div className="flex flex-col gap-4">
      {local.map((entry) => (
        <LocalActivityEntry key={entry.id} entry={entry} />
      ))}
      {entries.map((type) => (
        <ActivityEntry key={type} type={type} customer={customer} />
      ))}
    </div>
  );
}

const localEntryIcons: Record<LocalActivity["kind"], { icon: ReactNode; className: string }> = {
  call: { icon: <PhoneLinear size={16} color={"var(--fg-yellow-500)"} />, className: "bg-fg-yellow-50" },
  meet: { icon: <VideocameraRecordLinear size={16} color={"var(--fg-blue-500)"} />, className: "bg-fg-blue-50" },
  notes: { icon: <DocumentTextLinear size={16} color={"var(--fg-green-500)"} />, className: "bg-fg-green-50" },
};

function LocalActivityEntry({ entry }: { entry: LocalActivity }) {
  const meta = localActivityMeta(entry);
  const icon = localEntryIcons[entry.kind];
  return (
    <EntryCard
      icon={icon.icon}
      iconClassName={icon.className}
      meta={localActivityActor(entry, mainProfile.name)}
      avatar={mainProfile.avatar}
      title={entry.title}
      body={entry.description}
      datetime={entry.createdAt}
    >
      {meta.length > 0 ? (
        <div className="mt-5 grid gap-4 rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-4 md:grid-cols-3">
          {meta.map((item) => (
            <InfoBlock key={item.label} label={item.label} value={item.value} />
          ))}
        </div>
      ) : null}
    </EntryCard>
  );
}

function NoResults({ title = "No matching records", description }: { title?: string; description?: string }) {
  return (
    <Panel variant="custom" className="rounded-card border border-fg-grey-200 bg-background">
      <EmptyState size="compact" title={title} description={description ?? "Try a different search."} />
    </Panel>
  );
}

function ScheduleLogPanel({
  kind,
  customer,
  search,
  showSamples,
  local,
}: {
  kind: "call" | "meet";
  customer: Customer;
  search: string;
  showSamples: boolean;
  local: LocalActivity[];
}) {
  const schedule: EntryType = kind === "call" ? "call-schedule" : "meet-schedule";
  const log: EntryType = kind === "call" ? "call-log" : "meet-log";
  const showSchedule = showSamples && matches(entryTitle(schedule, customer.name), search);
  const showLog = showSamples && matches(entryTitle(log, customer.name), search);
  const localSchedule = local.filter((entry) => entry.mode === "schedule");
  const localLog = local.filter((entry) => entry.mode === "log");
  if (!showSchedule && !showLog && local.length === 0) return <NoResults />;

  return (
    <div className="flex flex-col gap-5">
      {showSchedule || localSchedule.length > 0 ? (
        <>
          <TimelineSectionTitle>Schedule</TimelineSectionTitle>
          {localSchedule.map((entry) => (
            <LocalActivityEntry key={entry.id} entry={entry} />
          ))}
          {showSchedule ? <ActivityEntry type={schedule} customer={customer} /> : null}
        </>
      ) : null}
      {showLog || localLog.length > 0 ? (
        <>
          <TimelineSectionTitle>Log</TimelineSectionTitle>
          {localLog.map((entry) => (
            <LocalActivityEntry key={entry.id} entry={entry} />
          ))}
          {showLog ? <ActivityEntry type={log} customer={customer} /> : null}
        </>
      ) : null}
    </div>
  );
}

function TimelineSectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <h2 className="text-2xl font-semibold leading-8 tracking-fg text-fg-black">{children}</h2>
      <span className="h-px flex-1 bg-fg-grey-200" />
    </div>
  );
}

function entryTitle(type: EntryType, name: string) {
  if (type === "notes") return "Meeting Notes";
  return type.startsWith("call") ? `Call with ${name}` : `Meeting with ${name}`;
}

function ActivityEntry({ type, customer }: { type: EntryType; customer: Customer }) {
  const isLog = type.endsWith("log");
  const author = mainProfile.name;
  const config =
    type === "notes"
      ? {
          icon: <DocumentTextLinear size={16} color={"var(--fg-green-500)"} />,
          iconClassName: "bg-fg-green-50",
          meta: `Notes created by ${author}`,
          avatar: mainProfile.avatar,
          extra: <NoteImages />,
        }
      : type.startsWith("call")
        ? {
            icon: <PhoneLinear size={16} color={"var(--fg-yellow-500)"} />,
            iconClassName: "bg-fg-yellow-50",
            meta: isLog ? `Call log added by ${author}` : `Call schedule created by ${author}`,
            avatar: isLog ? customer.avatar : mainProfile.avatar,
            extra: isLog ? <CallLogDetailGrid /> : <CallDetailGrid />,
          }
        : {
            icon: <VideocameraRecordLinear size={16} color={"var(--fg-blue-500)"} />,
            iconClassName: "bg-fg-blue-50",
            meta: isLog ? `Meet log added by ${author}` : `Meet schedule created by ${author}`,
            avatar: isLog ? mainProfile.avatar : customer.avatar,
            extra: isLog ? <MeetDetailGrid /> : <CallDetailGrid />,
          };

  return (
    <EntryCard icon={config.icon} iconClassName={config.iconClassName} meta={config.meta} avatar={config.avatar} title={entryTitle(type, customer.name)} body={sampleBody}>
      {config.extra}
    </EntryCard>
  );
}

function EntryCard({
  icon,
  iconClassName,
  meta,
  avatar,
  title,
  body,
  datetime = "14 Jan 2025, 10:00",
  children,
}: {
  icon: ReactNode;
  iconClassName: string;
  meta: string;
  avatar: string;
  title: string;
  body: string;
  datetime?: string;
  children?: ReactNode;
}) {
  return (
    <Panel variant="custom" as="article" className="overflow-hidden rounded-card border border-fg-grey-200 bg-background">
      <div className="flex flex-col gap-3 border-b border-fg-grey-200 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`grid size-9 shrink-0 place-items-center rounded-full ${iconClassName}`}>{icon}</div>
          <p className="truncate text-sm font-medium leading-5 tracking-fg text-fg-grey-700">{meta}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium leading-4 tracking-fg text-fg-grey-700">
          <CalendarMinimalisticLinear size={18} color={"var(--fg-grey-700)"} />
          <span>{datetime}</span>
          <MenuDotsLinear size={18} color={"var(--fg-grey-700)"} />
        </div>
      </div>
      <div className="flex items-start gap-3 p-5">
        <Avatar src={avatar} size="sm" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-semibold leading-6 tracking-fg text-fg-black">{title}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm font-normal leading-5 tracking-fg text-fg-grey-700">{body}</p>
          {children}
        </div>
      </div>
    </Panel>
  );
}

function MeetDetailGrid() {
  return (
    <div className="mt-5 grid gap-4 rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-4 md:grid-cols-3">
      <InfoBlock label="Result" icon={<FileTextLinear size={18} color={"var(--fg-grey-700)"} />} value="Cost Agreement" />
      <InfoBlock label="Record" fileName="File Name.mp4" value="File Name.mp4" />
      <InfoBlock label="Attachment" fileName="File Name.doc" value="File Name.doc" />
    </div>
  );
}

function CallDetailGrid() {
  return (
    <div className="mt-5 grid gap-4 rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-4 md:grid-cols-3">
      <InfoBlock label="Date" icon={<CalendarMinimalisticLinear size={18} color={"var(--fg-grey-700)"} />} value="14 Feb 2025, 14:00" />
      <InfoBlock label="Purpose" value="Follow Up" />
      <InfoBlock label="Reminder" icon={<CalendarMinimalisticLinear size={18} color={"var(--fg-grey-700)"} />} value="25 min before" />
    </div>
  );
}

function CallLogDetailGrid() {
  return (
    <div className="mt-5 grid gap-4 rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-4 md:grid-cols-3">
      <InfoBlock label="Result" icon={<FileTextLinear size={18} color={"var(--fg-grey-700)"} />} value="Cost Agreement" />
      <div className="min-w-0 border-fg-grey-200 md:border-r md:pr-4">
        <p className="text-xs font-medium leading-4 tracking-fg text-fg-grey-700">Record</p>
        <div className="mt-2 flex min-w-0 items-center gap-2 overflow-hidden">
          <PlayCircleBold size={24} color={"var(--fg-blue-400)"} />
          <Waveform />
        </div>
      </div>
      <InfoBlock label="Attachment" fileName="File Name.doc" value="File Name.doc" />
    </div>
  );
}

function Waveform() {
  const bars = [12, 18, 8, 22, 28, 14, 24, 30, 20, 26, 12, 18, 24, 10, 16, 22];
  return (
    <div className="flex min-w-0 items-center gap-1">
      {bars.map((height, index) => (
        <span
          key={`${height}-${index}`}
          className={index < 10 ? "w-0.5 rounded-full bg-fg-blue" : "w-0.5 rounded-full bg-fg-grey-200"}
          style={{ height }}
        />
      ))}
    </div>
  );
}

function InfoBlock({ label, value, icon, fileName }: { label: string; value: string; icon?: ReactNode; fileName?: string }) {
  return (
    <div className="min-w-0 border-fg-grey-200 md:border-r md:pr-4 md:last:border-r-0">
      <p className="text-xs font-medium leading-4 tracking-fg text-fg-grey-700">{label}</p>
      <div className="mt-2 flex min-w-0 items-center gap-1.5 text-sm font-medium leading-5 tracking-fg text-fg-black">
        {fileName ? <FileTypeIcon fileName={fileName} className="size-8" /> : icon}
        <span className={fileName ? "truncate underline" : "truncate"}>{value}</span>
        {fileName ? <MenuDotsLinear size={16} color={"var(--fg-grey-700)"} /> : null}
      </div>
    </div>
  );
}

function TransactionsPanel({ sales, customerName }: { sales: Sale[]; customerName: string }) {
  const { table } = useLocalList(sales, {
    initialSize: transactionPageSize,
    sortBy: {
      transaction: row => row.transaction,
      total: row => Number(row.total.replace(/[$,]/g, "")),
      status: row => row.status,
    },
  });
  if (!sales.length) return <NoResults title="No transactions" description={`No sales records match ${customerName} for this search.`} />;
  return (
    <DataTable<Sale>
      {...table}
      showCheckbox={false}
      tableMinWidth={640}
      columns={[
        {
          key: "transaction", header: "Transactions", sortable: true, flex: true,
          render: row => (
            <Link href={crmDetailHref("sales", row.id)} className="block truncate text-sm font-medium text-fg-blue hover:underline">
              {row.transaction}
              <span className="block truncate text-xs text-fg-grey-700">{row.invoiceId}</span>
            </Link>
          ),
        },
        { key: "date", header: "Close Date", render: row => <CellText>{row.closeDate}</CellText> },
        { key: "total", header: "Total", sortable: true, valueKind: "number", render: row => <CellText>{row.total}</CellText> },
        { key: "status", header: "Status", sortable: true, render: row => <StatusBadge label={row.status} color={saleStatusColor[row.status]} /> },
      ]}
    />
  );
}

function AttachmentPanel({ files: items }: { files: readonly string[] }) {
  const paged = useLocalPage(items, attachmentPageSize);
  if (items.length === 0) return <NoResults />;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {paged.rows.map((file) => (
          <Panel variant="custom" as="article" key={file} className="flex min-w-0 items-center gap-5 rounded-card border border-fg-grey-200 bg-background p-5">
            <FileTypeIcon fileName={file} className="size-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-semibold leading-6 tracking-fg text-fg-black">{file}</h3>
              <p className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700">100 KB</p>
            </div>
          </Panel>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="text-sm font-medium text-fg-grey-700">{paged.paginationLabel}</p>
        {paged.totalPages > 1 && <Pagination totalPages={paged.totalPages} currentPage={paged.currentPage} onPageChange={paged.onPageChange} color="blue" locale="en" />}
      </div>
    </div>
  );
}

function NotesPanel({ customer, search, hasSamples, local }: { customer: Customer; search: string; hasSamples: boolean; local: LocalActivity[] }) {
  const recordNotes = customer.notes?.trim();
  const samples = hasSamples ? sampleNotes.filter(note => matches(note.title, search)) : [];
  const showRecordNotes = !!recordNotes && matches(`Customer Notes ${recordNotes}`, search);
  if (!showRecordNotes && samples.length === 0 && local.length === 0) return <NoResults />;

  const noteIcon = <DocumentTextLinear size={16} color={"var(--fg-green-500)"} />;
  const meta = `Notes created by ${mainProfile.name}`;

  return (
    <div className="flex flex-col gap-4">
      {local.map((entry) => (
        <LocalActivityEntry key={entry.id} entry={entry} />
      ))}
      {showRecordNotes && recordNotes ? (
        <EntryCard icon={noteIcon} iconClassName="bg-fg-green-50" meta={`Notes on ${customer.name}`} avatar={customer.avatar} title="Customer Notes" body={recordNotes} />
      ) : null}
      {samples.map((note) => (
        <EntryCard key={note.title} icon={noteIcon} iconClassName="bg-fg-green-50" meta={meta} avatar={mainProfile.avatar} title={note.title} body={sampleBody}>
          {note.images > 0 ? <NoteImages count={note.images} /> : null}
        </EntryCard>
      ))}
    </div>
  );
}

function NoteImages({ count = 4 }: { count?: number }) {
  return (
    <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="relative h-24 min-w-0 overflow-hidden rounded-lg bg-fg-grey-100">
          <Image src={noteImageSrcs[index % noteImageSrcs.length]} alt="" fill sizes="(max-width: 639px) 44vw, 20vw" className="object-cover" />
          {index === count - 1 && count > 3 ? (
            <div className="absolute inset-0 grid place-items-center bg-fg-black/50 text-base font-semibold leading-6 tracking-fg text-white">+4</div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
