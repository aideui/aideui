"use client";

import { Button } from "@aideui/core";
import Link from "next/link";
import { useState } from "react";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { MagniferLinear } from "@aideui/core/icons";
import { pages, workspacePages } from "./_shared/screen-links";

const screens = [
  ...pages.map(([slug, title, Icon]) => ({ slug, title, Icon, group: "智能体", base: "agent" })),
  ...workspacePages.map(([slug, title, Icon]) => ({ slug, title, Icon, group: "AI 对话", base: "ai-chat" })),
].sort((a, b) => a.slug.localeCompare(b.slug, "en"));

export function ScreenDirectory() {
  const [query, search] = useState("");
  const [group, choose] = useState("全部");
  const q = query.trim().toLowerCase();
  const results = screens.filter(
    (s) =>
      (group === "全部" || group === s.group) &&
      (s.title.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        s.slug.includes(q.replace(/\s+/g, "-"))),
  );
  return (
    <section id="screens" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl font-semibold tracking-fg">
          应用屏幕{" "}
          <span aria-live="polite" className="text-sm font-normal text-fg-grey-600">
            {results.length}
          </span>
        </h2>
        <div className="flex items-center gap-1 rounded-lg bg-fg-grey-100 p-1" role="group" aria-label="屏幕类别">
          {["全部", "智能体", "AI 对话"].map((name) => (
            <Button
              variant="unstyled"
              key={name}
              type="button"
              aria-pressed={group === name}
              onClick={() => choose(name)}
              className="cursor-pointer rounded-md px-2.5 py-1 text-sm text-fg-grey-700 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
            >
              {name}
            </Button>
          ))}
        </div>
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-fg-grey-200 bg-background px-3 sm:w-56">
          <MagniferLinear size={16} />
          <NativeInput
            type="search"
            aria-label="搜索屏幕"
            placeholder="搜索屏幕…"
            value={query}
            onChange={(e) => search(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm"
          />
        </label>
      </div>
      <div className="grid gap-x-5 rounded-2xl bg-background p-3 ring-1 ring-fg-grey-100 sm:grid-cols-2 lg:grid-cols-3">
        {results.map(({ slug, title, Icon, group, base }) => (
          <Link
            key={base + slug}
            href={`/templates/${base}/${slug}`}
            prefetch={false}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm tracking-[0.04em] hover:bg-fg-grey-50"
          >
            <Icon size={17} />
            {title}
            <span className="ml-auto text-xs tracking-normal text-fg-grey-600">{group}</span>
          </Link>
        ))}
        {!results.length && <p className="col-span-full py-8 text-center text-sm text-fg-grey-600">没有匹配的屏幕</p>}
      </div>
    </section>
  );
}
