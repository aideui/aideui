"use client";

import { TemplateSurface as MiscSurface } from "@/app/templates/_shared/template-surface";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear } from "@aideui/core/icons";
import { Avatar, Button, ChatBubble, ChatInputBar, Checkbox, ContactItem, ToolbarSearchInput } from "@aideui/core";
import { Modal } from "../../_shared/modal";
import { MicellaneousPageHeader, MicellaneousTemplateShell } from "../_chrome";
import { contacts, designTeamMemberCount } from "../_data";

type ChatMessage = { id: string; type: "received" | "sent"; variant?: "text" | "file" | "voice"; content?: string; time: string };

const seedMessages: ChatMessage[] = [
  { id: "seed-1", type: "received", content: "Can you check the latest CRM customer table spacing?", time: "09:30" },
  { id: "seed-2", type: "sent", content: "Yes. I will compare it against the design preview and the AideUI DataTable.", time: "09:31" },
  { id: "seed-3", type: "received", variant: "file", time: "09:32" },
  { id: "seed-4", type: "sent", variant: "voice", time: "09:35" },
];

const teamContact = contacts.find((contact) => contact.id === "team") ?? contacts[0];
const chatPath = "/templates/micellaneous-template/chat";

export default function MicellaneousChatPage() {
  return (
    <Suspense fallback={null}>
      <MicellaneousChatContent />
    </Suspense>
  );
}

function MicellaneousChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showDetails = searchParams.get("details") === "1";
  const addMemberOpen = searchParams.get("dialog") === "add-member";
  const chatParam = addMemberOpen || searchParams.get("chat") === "team" ? "team" : "person";
  const [selection, setSelection] = useState<{ param: string; id: string } | null>(null);
  const [contactQuery, setContactQuery] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [draftMembers, setDraftMembers] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [members, setMembers] = useState<Record<string, string[]>>({});
  const [sentMessages, setSentMessages] = useState<Record<string, ChatMessage[]>>({});

  const defaultId = chatParam === "team" ? teamContact.id : contacts[0].id;
  const activeId = !addMemberOpen && selection && selection.param === chatParam ? selection.id : defaultId;
  const active = contacts.find((contact) => contact.id === activeId) ?? contacts[0];
  const isTeam = active.id === "team";
  const teamSize = `${designTeamMemberCount + (members[teamContact.id]?.length ?? 0)} Members`;
  const messages = [...(active.id === defaultId ? seedMessages : []), ...(sentMessages[active.id] ?? [])];
  const lastTime = messages.at(-1)?.time;
  const currentMemberIds = members[active.id] ?? [];
  const addedMembers = currentMemberIds.flatMap((id) => contacts.find((contact) => contact.id === id) ?? []);

  const normalizedContactQuery = contactQuery.trim().toLowerCase();
  const visibleContacts = contacts.filter((contact) => !normalizedContactQuery || `${contact.name} ${contact.id === teamContact.id ? teamSize : contact.role}`.toLowerCase().includes(normalizedContactQuery));

  const normalizedMemberQuery = memberQuery.trim().toLowerCase();
  const candidates = contacts.filter((contact) => contact.id !== active.id && !currentMemberIds.includes(contact.id));
  const visibleCandidates = candidates.filter((contact) => !normalizedMemberQuery || `${contact.id} ${contact.name} ${contact.role}`.toLowerCase().includes(normalizedMemberQuery));

  const closeAddMember = () => {
    setMemberQuery("");
    setDraftMembers([]);
    if (addMemberOpen) router.replace(`${chatPath}?chat=team&details=1`);
  };
  const applyAddMember = () => {
    const chosen = draftMembers.filter((id) => candidates.some((contact) => contact.id === id));
    if (chosen.length) setMembers((current) => ({ ...current, [active.id]: [...(current[active.id] ?? []), ...chosen] }));
    closeAddMember();
  };
  const sendMessage = (text: string) => {
    const content = text.trim();
    if (!content) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setSentMessages((current) => {
      const thread = current[active.id] ?? [];
      return { ...current, [active.id]: [...thread, { id: `sent-${active.id}-${thread.length}`, type: "sent", content, time }] };
    });
    setDrafts((current) => ({ ...current, [active.id]: "" }));
  };

  return (
    <MicellaneousTemplateShell>
      <div className="flex flex-col gap-5">
        <MicellaneousPageHeader
          variant="collection"
          title="Chat"
          current={isTeam ? "Chat Team" : "Chat Person"}
          primaryAction={{
            label: "Add Member",
            icon: <AddCircleLinear size={18} />,
            onClick: () => {
              setSelection({ param: "team", id: teamContact.id });
              router.push(`${chatPath}?chat=team&details=1&dialog=add-member`);
            },
          }}
        />
        <div className={showDetails ? "grid min-h-[660px] grid-cols-1 gap-5 xl:grid-cols-[300px_minmax(0,1fr)_280px]" : "grid min-h-[660px] grid-cols-1 gap-5 xl:grid-cols-[300px_minmax(0,1fr)]"}>
          <MiscSurface className="p-0">
            <div className="border-b border-fg-grey-200 p-4">
              <ToolbarSearchInput placeholder="Search contacts..." className="sm:w-full sm:max-w-none" value={contactQuery} onChange={setContactQuery} ariaLabel="Search contacts" />
            </div>
            <div className="flex flex-col gap-1 p-3">
              {visibleContacts.map((contact) => (
                <Button variant="unstyled"
                  key={contact.id}
                  type="button"
                  className="block w-full rounded-xl text-left"
                  aria-current={contact.id === active.id ? "true" : undefined}
                  onClick={() => setSelection({ param: chatParam, id: contact.id })}
                >
                  <ContactItem
                    type={contact.id === "team" ? "team" : "person"}
                    avatar={contact.avatar}
                    name={contact.name}
                    message={contact.id === teamContact.id ? teamSize : contact.role}
                    online={contact.online}
                    unreadCount={contact.id === active.id ? undefined : contact.unread}
                    active={contact.id === active.id}
                    time={contact.id === active.id ? lastTime : undefined}
                  />
                </Button>
              ))}
              {visibleContacts.length === 0 && <p className="px-3 py-6 text-center text-sm font-medium text-fg-grey-500">No contacts match your search.</p>}
            </div>
          </MiscSurface>

          <MiscSurface className="flex min-w-0 flex-col p-0">
            <div className="flex items-center justify-between gap-4 border-b border-fg-grey-200 p-4">
              <div className="flex items-center gap-3">
                <Avatar src={active.avatar} size="md" />
                <div>
                  <p className="text-sm font-medium text-fg-black">{active.name}</p>
                  <p className="text-xs font-medium text-fg-green-500">{isTeam ? "12 members online" : active.online ? "Online" : "Offline"}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-4 bg-fg-grey-50 p-5">
              {messages.map((message) => message.type === "received" ? (
                <ChatBubble
                  key={message.id}
                  type="received"
                  avatar={active.avatar}
                  senderName={active.name}
                  variant={message.variant}
                  content={message.content}
                  fileName={message.variant === "file" ? "Customer_Filter.png" : undefined}
                  fileSize={message.variant === "file" ? "1.2 MB" : undefined}
                  time={message.time}
                />
              ) : (
                <ChatBubble
                  key={message.id}
                  type="sent"
                  color="blue"
                  variant={message.variant}
                  content={message.content}
                  voiceDuration={message.variant === "voice" ? "0:18" : undefined}
                  time={message.time}
                />
              ))}
              {messages.length === 0 && <p className="m-auto text-sm font-medium text-fg-grey-500">No messages yet. Say hello to {active.name}.</p>}
            </div>
            <div className="border-t border-fg-grey-200 p-4">
              <p className="mb-2 text-xs text-fg-grey-700">Messages and membership changes stay on this page and reset on reload.</p>
              <ChatInputBar
                locale="en"
                placeholder="Type a message..."
                inputLabel="Message"
                showAttachment={false}
                sendOnEnter
                value={drafts[active.id] ?? ""}
                onChange={(value) => setDrafts((current) => ({ ...current, [active.id]: value }))}
                onSend={sendMessage}
              />
            </div>
          </MiscSurface>

          {showDetails && (
            <MiscSurface title={isTeam ? "Team Details" : "Profile Details"} subtitle={isTeam ? "Chat team details" : "Chat person details"}>
              <div className="flex flex-col items-center text-center">
                <Avatar src={active.avatar} size="lg" />
                <p className="mt-4 text-xl font-semibold text-fg-black">{active.name}</p>
                <p className="mt-1 text-sm font-medium text-fg-grey-500">{isTeam ? teamSize : active.role}</p>
              </div>
              <div className="mt-6 space-y-3 text-sm">
                <Info label={isTeam ? "Members" : "Phone"} value={isTeam ? teamSize : active.id === "jane" ? "+1 987 555 909" : "—"} />
                <Info label="Email" value={`${active.id}@aideui.example`} />
                <Info label="Shared Files" value={active.id === defaultId ? "28 Files" : "—"} />
                {addedMembers.length > 0 && <Info label="Added Members" value={addedMembers.map((member) => member.name).join(", ")} />}
              </div>
            </MiscSurface>
          )}
        </div>
        <Modal open={addMemberOpen} onClose={closeAddMember} title="Add Members" width="w-[680px]">
          <div className="flex flex-col gap-5 p-6">
            <ToolbarSearchInput placeholder="Search by name or ID..." className="max-w-none" value={memberQuery} onChange={setMemberQuery} ariaLabel="Search members" />
            <div className="max-h-[520px] overflow-y-auto">
              {visibleCandidates.map((contact) => (
                <div key={contact.id} className="flex items-center justify-between gap-4 border-b border-fg-grey-100 py-3 last:border-b-0">
                  <div className="flex items-center gap-3">
                    <Avatar src={contact.avatar} size="md" />
                    <div>
                      <p className="text-sm font-medium text-fg-black">{contact.name}</p>
                      <p className="text-xs font-medium text-fg-grey-500">{contact.role} · ID: {contact.id}</p>
                    </div>
                  </div>
                  <Checkbox
                    aria-label={`Select ${contact.name}`}
                    checked={draftMembers.includes(contact.id)}
                    onChange={(checked) => setDraftMembers((current) => checked ? [...current, contact.id] : current.filter((id) => id !== contact.id))}
                  />
                </div>
              ))}
              {visibleCandidates.length === 0 && <p className="py-6 text-center text-sm font-medium text-fg-grey-500">No members available.</p>}
            </div>
          </div>
          <div className="flex justify-between gap-3 border-t border-fg-grey-200 p-6">
            <Button color="grey" variant="tertiary" onClick={closeAddMember}>Cancel</Button>
            <Button onClick={applyAddMember} disabled={draftMembers.length === 0}>Submit</Button>
          </div>
        </Modal>
      </div>
    </MicellaneousTemplateShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-fg-grey-100 pb-3">
      <span className="font-medium text-fg-grey-500">{label}</span>
      <span className="text-right font-semibold text-fg-grey-900">{value}</span>
    </div>
  );
}
