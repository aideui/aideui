"use client";

import type { ReactNode } from "react";
import { CalendarMinimalisticLinear } from "../../icons";
import { Button } from "./button";
import { KebabMenu } from "./kebab-menu";
import { ProgressBar } from "./progress-bar";

export interface WalletGoalCardProps {
  title: string;
  date: string;
  amount: string;
  progress: number;
  progressColor: "purple" | "green" | "blue" | "red" | "orange" | "yellow" | "cyan";
  showActions?: boolean;
  onEdit?: () => void;
  onTopUp?: () => void;
  onWithdraw?: () => void;
  topUpLabel?: string;
  withdrawLabel?: string;
  editLabel?: string;
  iconBg?: string;
  icon?: ReactNode;
}

export function WalletGoalCard({
  title,
  date,
  amount,
  progress,
  progressColor,
  showActions = false,
  onEdit,
  onTopUp,
  onWithdraw,
  topUpLabel = "Top Up",
  withdrawLabel = "Withdraw",
  editLabel = "Edit",
  iconBg = "var(--fg-violet-50)",
  icon,
}: WalletGoalCardProps) {
  const percentage = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
  return (
    <div className="rounded-2xl border border-fg-grey-200 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full flex items-center justify-center" style={{ backgroundColor: iconBg }}>
            {icon ?? <CalendarMinimalisticLinear size={18} />}
          </div>
          <div>
            <div className="text-sm font-medium text-fg-black">{title}</div>
            <div className="text-xs text-fg-grey-500">{date}</div>
          </div>
        </div>
        {onEdit && <KebabMenu items={[{ label: editLabel, onSelect: onEdit }]} />}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-base font-semibold text-fg-black">{amount}</span>
        <span className="text-sm font-medium text-fg-grey-700">{percentage}%</span>
      </div>
      <ProgressBar value={percentage} color={progressColor} size="md" />
      {showActions && (onTopUp || onWithdraw) && (
        <div className="flex items-center gap-2">
          {onTopUp && <Button variant="tertiary" size="sm" className="flex-1" onClick={onTopUp}>{topUpLabel}</Button>}
          {onWithdraw && <Button variant="tertiary" size="sm" className="flex-1" onClick={onWithdraw}>{withdrawLabel}</Button>}
        </div>
      )}
    </div>
  );
}
