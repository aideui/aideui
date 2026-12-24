"use client";
import { Button } from "@aideui/core";
import { useState, type ReactNode } from "react";
import { cn } from "@aideui/core";
import { SidebarMinimalisticLinear } from "@aideui/core/icons";
import { usePathname } from "next/navigation";
import { IconAction, useSidebar } from "./_shell";

export function WorkspaceHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { sidebarOpen, setSidebarOpen } = useSidebar();
  return (
    <header className="flex min-h-12 shrink-0 items-center gap-2 px-3 py-1.5">
      {!sidebarOpen && (
        <IconAction label="展开侧栏" onClick={() => setSidebarOpen(true)}>
          <SidebarMinimalisticLinear size={18} />
        </IconAction>
      )}
      <h1 className="min-w-0 flex-1 truncate font-semibold">{title}</h1>
      {children}
    </header>
  );
}
export function ChatWorkspace({
  title,
  label,
  children,
  panel,
  open,
  toggle,
}: {
  title: string;
  label: string;
  children: ReactNode;
  panel: ReactNode;
  open: boolean;
  toggle: (next: boolean) => void;
}) {
  const route = usePathname();
  const connection = route.endsWith("/fix-connection");
  return (
    <section aria-label={title} className="@container flex min-w-0 flex-1 flex-col text-[13px] leading-5">
      <div className="flex min-h-0 flex-1 flex-col @[720px]:flex-row">
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-hidden bg-background",
            open && "flex-none @[720px]:flex-1",
            !connection && "md:rounded-xl md:border md:border-fg-grey-100 md:shadow-xs",
          )}
        >
          <WorkspaceHeader title={title}>
            <div className="flex rounded-lg bg-fg-grey-50 p-1 @[720px]:hidden">
              {["对话", label].map((t, i) => (
                <Button
                  variant="unstyled"
                  type="button"
                  className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-background aria-pressed:shadow-sm"
                  key={t}
                  aria-pressed={open === !!i}
                  onClick={() => toggle(!!i)}
                >
                  {t}
                </Button>
              ))}
            </div>
          </WorkspaceHeader>
          <div className={cn("min-h-0 min-w-0 flex-1 flex-col @[720px]:flex", open ? "hidden" : "flex")}>
            {children}
          </div>
        </div>
        <aside
          aria-label={label}
          className={cn(
            "min-h-0 min-w-0 flex-1 overflow-auto border-fg-grey-100 bg-background px-3.5 py-4 @[720px]:block @[720px]:flex-none",
            !open && "hidden",
            connection
              ? "@[720px]:w-[calc(100%-380px)] border-l"
              : "@[720px]:ml-1 @[720px]:rounded-xl @[720px]:border @[720px]:shadow-xs",
            !connection && (route.endsWith("/run") ? "@[720px]:w-[348px]" : "@[720px]:w-[368px]"),
          )}
        >
          {panel}
        </aside>
      </div>
    </section>
  );
}
export function FileTabs({
  files,
  current,
  select,
  close,
  add,
}: {
  files: string[];
  current: string;
  select: (file: string) => void;
  close: (file: string) => void;
  add?: () => void;
}) {
  return (
    <nav aria-label="打开的文件" className="mb-4 flex flex-wrap items-center gap-2 text-xs">
      {files.map((file, i) => (
        <span key={file} className={cn("flex items-center rounded-lg", file === current && "bg-background shadow-sm")}>
          <Button
            variant="unstyled"
            type="button"
            className="cursor-pointer p-2"
            aria-pressed={file === current}
            onClick={() => select(file)}
          >
            {file}
          </Button>
          {i > 0 && (
            <Button
              variant="unstyled"
              type="button"
              aria-label={"关闭" + file}
              className="cursor-pointer p-2"
              onClick={() => close(file)}
            >
              ×
            </Button>
          )}
        </span>
      ))}
      {add && (
        <Button
          variant="unstyled"
          type="button"
          aria-label="新建标签页"
          onClick={add}
          className="cursor-pointer rounded-md px-2 text-lg hover:bg-background"
        >
          +
        </Button>
      )}
    </nav>
  );
}

export function useFiles(home: string) {
  const [files, setFiles] = useState([home]);
  const [current, select] = useState(home);
  function open(file: string) {
    setFiles((prev) => (prev.includes(file) ? prev : [...prev, file]));
    select(file);
  }
  function close(file: string) {
    setFiles((prev) => prev.filter((t) => t !== file));
    if (file === current) select(home);
  }
  return { files, current, select, close, open };
}
