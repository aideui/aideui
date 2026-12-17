"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AddCircleLinear, CloudDownloadLinear } from "@aideui/core/icons";
import { Avatar, Button, FullCalendar, SurfaceCard, TextField, SelectOption } from "@aideui/core";
import type { CalendarEvent } from "@aideui/core";
import { Modal } from "../../_shared/modal";
import { MicellaneousPageHeader, MicellaneousTemplateShell } from "../_chrome";
import { calendarEvents, contacts } from "../_data";

const initialDate = "2025-05-13";

const pad = (value: number) => String(value).padStart(2, "0");

function escapeIcsText(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function buildIcs(events: CalendarEvent[]) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AideUI//Calendar Demo//EN"];
  events.forEach((event, index) => {
    const date = `${String(event.year ?? 2025).padStart(4, "0")}${pad((event.month ?? 4) + 1)}${pad(event.day)}`;
    lines.push("BEGIN:VEVENT", `UID:aideui-demo-${index}@local`, `DTSTAMP:${date}T000000Z`);
    if (typeof event.hour === "number") {
      // A duration also covers 23:00 events without emitting an invalid 24:00 timestamp.
      lines.push(`DTSTART:${date}T${pad(event.hour)}0000`, "DURATION:PT1H");
    } else {
      lines.push(`DTSTART;VALUE=DATE:${date}`);
    }
    lines.push(`SUMMARY:${escapeIcsText(event.label)}`, "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default function MicellaneousCalendarPage() {
  return (
    <Suspense fallback={null}>
      <MicellaneousCalendarContent />
    </Suspense>
  );
}

function MicellaneousCalendarContent() {
  const searchParams = useSearchParams();
  const rawView = searchParams.get("view") ?? "week";
  const view = rawView === "month" || rawView === "day" ? rawView : "week";
  const showDetails = searchParams.get("details") === "1" || rawView.endsWith("-details");
  const [localEvents, setLocalEvents] = useState<CalendarEvent[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [date, setDate] = useState(initialDate);
  const [hour, setHour] = useState("9");

  const events = [...calendarEvents, ...localEvents];
  const [draftYear, draftMonth, draftDay] = date.split("-").map(Number);
  const canSubmit = label.trim().length > 0 && draftYear >= 1 && draftYear <= 9999 && Number.isInteger(draftYear) && Number.isInteger(draftMonth) && Number.isInteger(draftDay);

  const closeAdd = () => {
    setAddOpen(false);
    setLabel("");
    setDate(initialDate);
    setHour("9");
  };
  const submitEvent = () => {
    if (!canSubmit) return;
    setLocalEvents((current) => [...current, { year: draftYear, month: draftMonth - 1, day: draftDay, hour: Number(hour), label: label.trim(), color: "blue" }]);
    closeAdd();
  };
  const exportEvents = () => {
    const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "calendar-demo.ics";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MicellaneousTemplateShell>
      <div className="flex flex-col gap-5">
        <MicellaneousPageHeader
          variant="collection"
          title="Calendar"
          current={`Calendar ${view[0].toUpperCase()}${view.slice(1)}`}
          secondaryAction={{ label: "Export", icon: <CloudDownloadLinear size={18} />, onClick: exportEvents }}
          primaryAction={{ label: "Add Event", icon: <AddCircleLinear size={18} />, onClick: () => setAddOpen(true) }}
        />
        <FullCalendar
          view={view}
          color="blue"
          year={2025}
          month={4}
          day={13}
          events={events}
          detailPanel={showDetails ? (
            <SurfaceCard className="max-h-[520px] w-[420px] overflow-hidden shadow-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="size-4 rounded bg-fg-violet" />
                  <div>
                    <p className="text-2xl font-semibold text-fg-black">Weekly Meeting</p>
                    <p className="mt-2 text-sm font-medium text-fg-grey-500">Monday, 28 May | 08:00 - 09:00 AM</p>
                  </div>
                </div>
              </div>
              <p className="mt-6 text-sm font-medium text-fg-black">About</p>
              <p className="mt-2 text-sm font-medium leading-6 text-fg-grey-500">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras ut pulvinar lacus, tempor dictum augue.
              </p>
              <p className="mt-5 text-sm font-medium text-fg-grey-500">Meeting links are read-only in this demo.</p>
              <p className="mt-6 text-sm font-medium text-fg-black">5 guest</p>
              <div className="mt-3 flex flex-col gap-3">
                {contacts.slice(0, 5).map((contact) => (
                  <div key={contact.id} className="flex items-center gap-3">
                    <Avatar src={contact.avatar} size="sm" />
                    <span className="text-sm font-medium text-fg-grey-700">{contact.name}</span>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          ) : undefined}
        />
        <Modal open={addOpen} onClose={closeAdd} title="Add Event" width="w-[480px]">
          <div className="flex flex-col gap-4 p-6">
            <TextField locale="en" label="Event title" value={label} onChange={setLabel} placeholder="Meeting title" />
            <TextField locale="en" label="Date" type="date" max="9999-12-31" value={date} onChange={setDate} />
            <SelectOption label="Start time" width="100%" value={hour}
              onChange={value => setHour(String(value))}
              options={Array.from({ length: 24 }, (_, value) => ({ value: String(value), label: `${pad(value)}:00` }))} />
            <p className="text-xs font-medium text-fg-grey-500">Saved locally on this page only; events reset on reload.</p>
          </div>
          <div className="flex justify-between gap-3 border-t border-fg-grey-200 p-6">
            <Button color="grey" variant="tertiary" onClick={closeAdd}>Cancel</Button>
            <Button onClick={submitEvent} disabled={!canSubmit}>Add Event</Button>
          </div>
        </Modal>
      </div>
    </MicellaneousTemplateShell>
  );
}
