"use client";

import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { AltArrowDownLinear } from "../../icons";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";
import { Button, type ButtonColor, type ButtonSize } from "./button";
import { DropdownMenu, type DropdownMenuAccent, type DropdownMenuAlign, type DropdownMenuEntry, type DropdownMenuSide } from "./dropdown-menu";

// ============================================================
// SplitButton — main action + menu trigger joined into one control.
// The two halves are separate focusable buttons; the menu reuses DropdownMenu.
// ============================================================

export type SplitButtonVariant = "primary" | "secondary" | "tertiary";
// Re-exported rather than aliased so its printed type does not depend on where the package is installed.
export type { DropdownMenuEntry as SplitButtonEntry } from "./dropdown-menu";

/** Other native button attributes (aria-label, name, value, form, id, title, data-*) go to the main button. */
export type SplitButtonProps = {
  /** Main button label. */
  children: ReactNode;
  /** Menu entries: icon, description, disabled, danger, dividers and groups like DropdownMenu. */
  items: DropdownMenuEntry[];
  onClick?: MouseEventHandler<HTMLButtonElement>;
  color?: ButtonColor;
  variant?: SplitButtonVariant;
  size?: ButtonSize;
  iconLeft?: ReactNode;
  /** Main button only. The menu stays usable while the main action runs. */
  loading?: boolean;
  loadingLabel?: ReactNode;
  /** Main button only. */
  disabled?: boolean;
  /** Menu trigger only. */
  menuDisabled?: boolean;
  /** Accessible name of the menu trigger. */
  menuLabel?: string;
  menuSide?: DropdownMenuSide;
  menuAlign?: DropdownMenuAlign;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  accent?: DropdownMenuAccent;
  type?: "button" | "submit" | "reset";
  locale?: "zh" | "en";
  motion?: MotionPreference;
  /** Class for the outer group. */
  className?: string;
  menuClassName?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color" | "type" | "disabled" | "onClick" | "className">;

const triggerPadding: Record<ButtonSize, string> = { lg: "px-3.5!", md: "px-3!", sm: "px-2.5!" };
const chevronSize: Record<ButtonSize, number> = { lg: 16, md: 16, sm: 14 };

export function SplitButton({
  children,
  items,
  onClick,
  color = "blue",
  variant = "primary",
  size = "lg",
  iconLeft,
  loading = false,
  loadingLabel,
  disabled = false,
  menuDisabled = false,
  menuLabel,
  menuSide = "bottom",
  menuAlign = "end",
  open,
  defaultOpen,
  onOpenChange,
  accent = "blue",
  type = "button",
  locale = "zh",
  motion = "auto",
  className,
  menuClassName,
  ...mainButtonProps
}: SplitButtonProps) {
  const outlined = variant === "tertiary";
  return (
    <div role="group" data-variant={variant} className={cn("forge-split-button inline-flex items-stretch", className)}>
      <Button
        {...mainButtonProps}
        type={type}
        color={color}
        variant={variant}
        size={size}
        motion={motion}
        iconLeft={iconLeft}
        loading={loading}
        loadingLabel={loadingLabel}
        locale={locale}
        disabled={disabled}
        onClick={onClick}
        className="rounded-r-none!"
      >
        {children}
      </Button>
      <DropdownMenu
        items={items}
        accent={accent}
        side={menuSide}
        align={menuAlign}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        motion={motion}
        className={menuClassName}
        trigger={
          <Button
            color={color}
            variant={variant}
            size={size}
            motion={motion}
            disabled={menuDisabled}
            aria-label={menuLabel ?? (locale === "en" ? "More actions" : "更多操作")}
            className={cn(
              "forge-split-button-trigger relative rounded-l-none!",
              triggerPadding[size],
              // Outlined halves overlap their borders; filled halves get a divider in the text color.
              outlined ? "-ml-px" : "before:absolute before:left-0 before:top-1/4 before:bottom-1/4 before:w-px before:bg-current before:opacity-40",
            )}
          >
            <AltArrowDownLinear size={chevronSize[size]} aria-hidden className="forge-split-button-chevron" />
          </Button>
        }
      />
    </div>
  );
}
