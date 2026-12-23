"use client";

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { CopyPageMenu } from "../_components/copy-page-menu";
import { componentLabel } from "../components/_labels";
import { Section } from "../components/_shared";
import { AgentApi } from "./_kit/_agent-api";
import { AgentPreview } from "./_kit/_agent-entries";
import { ChatComposerDemo } from "./_kit/_chat-composer-demo";
import { ChatInputBarCases } from "./_kit/_chat-input-bar-cases";
import { ChatInputBarDocs } from "./_kit/_chat-input-bar-docs";
import { ComposerCases } from "./_kit/_composer-cases";
import { AGENT_ENTRIES, agentEntry } from "./_kit/_agent-meta";

// Inline `code` in the selection notes.
function inline(text: string): ReactNode {
  return text.split(/(`[^`]+`)/).map((piece, index) => piece.startsWith("`")
    ? <code key={index} className="rounded bg-fg-grey-100 px-1 py-0.5 text-[13px] text-fg-black">{piece.slice(1, -1)}</code>
    : <Fragment key={index}>{piece}</Fragment>);
}

function Note({ markdown }: { markdown: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={blocks.length} className="flex list-disc flex-col gap-1 pl-5 text-sm leading-6 text-fg-grey-900">{list.map((item, index) => <li key={index}>{inline(item)}</li>)}</ul>);
    list = [];
  };
  for (const line of markdown.split("\n")) {
    const text = line.trim();
    if (text.startsWith("- ")) { list.push(text.slice(2)); continue; }
    flush();
    if (!text || text.startsWith("# ")) continue;
    if (text.startsWith("#")) blocks.push(<h3 key={blocks.length} className="pt-2 text-sm font-semibold tracking-fg text-fg-black">{text.replace(/^#+\s*/, "")}</h3>);
    else blocks.push(<p key={blocks.length} className="text-sm leading-6 text-fg-grey-900">{inline(text)}</p>);
  }
  flush();
  return <div className="flex flex-col gap-2 rounded-2xl border border-fg-grey-200 bg-background p-5">{blocks}</div>;
}

export function AgentEntryView({ slug, note }: { slug: string; note?: string }) {
  const entry = agentEntry(slug)!;
  const related = AGENT_ENTRIES.filter(item => item.group === entry.group && item.slug !== slug);
  const index = AGENT_ENTRIES.findIndex(item => item.slug === slug);
  const previous = AGENT_ENTRIES[index - 1];
  const next = AGENT_ENTRIES[index + 1];
  return (
    <div className="mx-auto flex w-[min(100%,894px)] flex-col gap-8">
      <header className="flex flex-col gap-2">
        <nav aria-label="组件路径" className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-700">
          <Link href="/agent" className="hover:text-fg-black">AideUI Agent</Link>
          <span aria-hidden="true">›</span>
          <span>{entry.group}</span>
          <span aria-hidden="true">›</span>
          <span aria-current="page" className="text-fg-black">{entry.title}</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="min-w-0 text-[28px] leading-[1.375] font-semibold tracking-fg text-fg-black wrap-anywhere sm:text-[32px]">{componentLabel(entry.title)}</h1>
          <CopyPageMenu />
        </div>
        <p className="max-w-3xl text-base leading-6 text-fg-grey-800">{entry.summary}</p>
      </header>
      <AgentPreview key={slug} slug={slug} />
      {slug === "chat-input-bar" && <><Section title="工作区输入框"><ChatComposerDemo /></Section><ChatInputBarDocs /><ChatInputBarCases /></>}
      {slug === "composer" && <ComposerCases />}
      {note && <Section title="什么时候用"><Note markdown={note} /></Section>}
      {entry.apis.length > 0 && <Section title="API">{entry.apis.map(name => <AgentApi key={name} name={name} />)}</Section>}
      {related.length > 0 && (
        <Section title={`同属「${entry.group}」`}>
          <div className="grid gap-3 sm:grid-cols-2">
            {related.map(item => (
              <Link key={item.slug} href={`/agent/${item.slug}`} className="flex flex-col gap-1 rounded-2xl border border-fg-grey-200 bg-background p-4 transition-colors hover:border-fg-grey-300 hover:bg-fg-grey-50">
                <span className="text-sm font-semibold tracking-fg text-fg-black">{item.title}</span>
                <span className="line-clamp-2 text-sm leading-6 text-fg-grey-700">{item.summary}</span>
              </Link>
            ))}
          </div>
        </Section>
      )}
      <nav aria-label="上一个和下一个组件" className="grid gap-3 border-t border-fg-grey-200 pt-6 sm:grid-cols-2">
        {previous ? <Link href={`/agent/${previous.slug}`} className="flex flex-col gap-1 rounded-2xl border border-fg-grey-200 bg-background p-4 hover:bg-fg-grey-50"><span className="text-xs text-fg-grey-500">上一个</span><span className="text-sm font-semibold text-fg-black">{previous.title}</span></Link> : <span />}
        {next && <Link href={`/agent/${next.slug}`} className="flex flex-col items-end gap-1 rounded-2xl border border-fg-grey-200 bg-background p-4 text-right hover:bg-fg-grey-50"><span className="text-xs text-fg-grey-500">下一个</span><span className="text-sm font-semibold text-fg-black">{next.title}</span></Link>}
      </nav>
    </div>
  );
}
