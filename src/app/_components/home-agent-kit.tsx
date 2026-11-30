"use client";

import { EntryCard } from "../agent/_home";
import { AGENT_ENTRIES } from "../agent/_kit/_agent-meta";

const PICKS = ["reasoning", "tool-call", "insight-cards", "agent-plan", "inline-diff", "change-ledger"];

export function HomeAgentKit() {
  const entries = PICKS.flatMap(slug => AGENT_ENTRIES.filter(entry => entry.slug === slug));
  return (
    <div className="home-agent-kit">
      {entries.map(entry => <EntryCard key={entry.slug} entry={entry} />)}
    </div>
  );
}
