"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { useRef, useState } from "react";
import type { ChatInputBarToggle, ComposerCommand, ComposerSource } from "../components/ui/chat-input-bar";
import { PlusIcon } from "../components/ui/plain-icons";
import { useInheritedScope } from "./floating";

/** Shared attachment, mention and command menu. */
export function ComposerToolsMenu({ workspaceActions, label, attachLabel, sourcesLabel, commandsLabel, onOpen, disabled, onAttach, sources, commands, onSource, onCommand, onQuickActions, quickActionsLabel }: {
  workspaceActions?: (ChatInputBarToggle & { heading?: string; description?: string })[];
  onQuickActions?: () => void; quickActionsLabel?: string;
  label: string; attachLabel: string; sourcesLabel: string; commandsLabel: string; disabled?: boolean; onOpen?: () => void; onAttach?: () => void;
  sources: ComposerSource[]; commands: ComposerCommand[];
  onSource: (item: ComposerSource) => void; onCommand: (item: ComposerCommand) => void;
}) {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<{width: number; offset: number; inset: number}>();
  const trigger = useRef<HTMLButtonElement>(null);
  const scope = useInheritedScope(trigger, open);
  if (!workspaceActions?.length && !onQuickActions && !onAttach && !sources.length && !commands.length) return null;
  const itemClass = "flex w-full cursor-pointer flex-col rounded-lg px-3 py-2 text-left text-sm text-fg-black outline-none data-highlighted:bg-fg-grey-100";
  const groupLabelClass = "px-3 py-2 text-xs text-fg-grey-500";
  const actionClass = "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] leading-5 text-foreground outline-none data-highlighted:bg-foreground/5";
  return (
    <MenuPrimitive.Root open={open && !disabled} onOpenChange={next => { if (next) {
        onOpen?.();
        const rect = trigger.current?.getBoundingClientRect();
        const shell = trigger.current?.closest(".forge-composer-surface")?.getBoundingClientRect();
        if (workspaceActions?.length && rect && shell) setPanel({width: shell.width, offset: rect.top - shell.top + 6, inset: shell.left - rect.left});
      }
      setOpen(next); }} modal={false}>
      <MenuPrimitive.Trigger ref={trigger} aria-label={label} disabled={disabled}
        className="forge-composer-plus text-foreground flex h-8 w-8 items-center justify-center rounded-full hover:bg-fg-grey-100 disabled:opacity-50">
        <PlusIcon size={20} />
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal {...scope}>
        <MenuPrimitive.Positioner side="top" align="start" sideOffset={panel?.offset ?? 6} alignOffset={panel?.inset ?? 0} collisionPadding={8} className="z-50">
          <MenuPrimitive.Popup style={panel ? {width: `min(${panel.width}px, 100vw - 16px)`} : undefined} aria-label={label} data-motion="auto"
            className={`forge-popup ${workspaceActions?.length ? "max-h-[min(500px,var(--available-height))] overscroll-contain" : "max-h-[min(224px,var(--available-height))]"} w-[min(288px,calc(100vw-16px))] overflow-y-auto rounded-xl bg-background p-2 text-foreground shadow-lg outline-none`}>
            {workspaceActions?.map(action => {
              const content = <>
                {action.icon}
                <span className="min-w-0 flex-1">{action.label}{action.description && <span className="ml-2 text-xs leading-[18px] text-fg-grey-700">{action.description}</span>}</span>
              </>;
              return <div key={action.id}>
                {action.heading && <div className="px-2 py-1.5 text-xs text-fg-grey-700">{action.heading}</div>}
                {action.active === undefined
                  ? <MenuPrimitive.Item className={actionClass} onClick={action.onClick}>{content}</MenuPrimitive.Item>
                  : <MenuPrimitive.CheckboxItem checked={action.active} className={actionClass} onCheckedChange={action.onClick}>
                      {content}<span aria-hidden className="relative h-4 w-7 rounded-full bg-foreground/15 transition-colors duration-[160ms] data-[active]:bg-foreground motion-reduce:transition-none" data-active={action.active || undefined}>
                        <span className={`absolute top-0.5 left-0.5 size-3 rounded-full bg-background shadow-sm transition-transform duration-[160ms] motion-reduce:transition-none ${action.active ? "translate-x-3" : ""}`} />
                      </span>
                    </MenuPrimitive.CheckboxItem>}
              </div>;
            })}
            {!!workspaceActions?.length && <MenuPrimitive.Separator className="my-1 h-px bg-border" />}
            {onQuickActions && <MenuPrimitive.Item className={itemClass} onClick={onQuickActions}>{quickActionsLabel}</MenuPrimitive.Item>}
            {onAttach && <MenuPrimitive.Item className={itemClass} aria-label={attachLabel} title={attachLabel} onClick={onAttach}>{attachLabel}</MenuPrimitive.Item>}
            {sources.length > 0 && (
              <MenuPrimitive.Group>
                <MenuPrimitive.GroupLabel className={groupLabelClass}>@ {sourcesLabel}</MenuPrimitive.GroupLabel>
                {sources.map(item => <MenuPrimitive.Item key={`source-${item.id}`} className={itemClass} onClick={() => onSource(item)}><span>{item.label}</span>{item.description && <span className="text-xs text-fg-grey-700">{item.description}</span>}</MenuPrimitive.Item>)}
              </MenuPrimitive.Group>
            )}
            {commands.length > 0 && (
              <MenuPrimitive.Group>
                <MenuPrimitive.GroupLabel className={groupLabelClass}>/ {commandsLabel}</MenuPrimitive.GroupLabel>
                {commands.map(item => <MenuPrimitive.Item key={`command-${item.id}`} className={itemClass} onClick={() => onCommand(item)}><span>/{item.label}</span>{item.description && <span className="text-xs text-fg-grey-700">{item.description}</span>}</MenuPrimitive.Item>)}
              </MenuPrimitive.Group>
            )}
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
