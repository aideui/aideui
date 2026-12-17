import { Panel } from "@aideui/core";
import type { ReactNode } from "react";
import { UsersGroupTwoRoundedBoldDuotone } from "@aideui/core/icons";
import { DescriptionItem, LineChartStatCard, SurfaceCard } from "@aideui/core";

export function CrmSurface({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const padding = className.includes("p-0") ? "none" : "sm";
  const shellClassName = className.replace(/\bp-0\b/g, "").trim();

  return (
    <SurfaceCard title={title} subtitle={subtitle} action={action} padding={padding} className={shellClassName}>
      {children}
    </SurfaceCard>
  );
}

export function CrmStat({
  title,
  value,
  tone = "purple",
  bars,
}: {
  title: string;
  value: string;
  tone?: "purple" | "green" | "blue";
  bars: number[];
}) {
  return (
    <LineChartStatCard
      title={title}
      value={value}
      trend="10%"
      subtitle="+150 today"
      theme={tone === "purple" ? "purple" : "white"}
      chartColor={tone === "purple" ? "purple" : tone}
      series={bars}
      width="full"
    />
  );
}

export function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <DescriptionItem
      label={label}
      content={<span className="text-sm font-medium text-fg-grey-900">{value}</span>}
      className="border-b border-fg-grey-100 py-3 last:border-b-0"
    />
  );
}

export function CrmMetricCard({
  title,
  date,
  value,
  trend,
  trendDirection = "up",
  note,
  icon = <UsersGroupTwoRoundedBoldDuotone size={20} />,
  iconClassName = "bg-fg-violet-100 text-fg-violet",
  footer,
}: {
  title: string;
  date: string;
  value: string;
  trend: string;
  trendDirection?: "up" | "down";
  note: string;
  icon?: ReactNode;
  iconClassName?: string;
  footer: ReactNode;
}) {
  return (
    <Panel variant="custom" className="flex h-52 min-w-0 flex-col justify-between overflow-hidden rounded-[20px] bg-background p-4 outline outline-1 outline-offset-[-1px] outline-fg-grey-200 @max-4xl/crm-metrics:h-auto @max-4xl/crm-metrics:gap-1 @max-4xl/crm-metrics:rounded-2xl @max-4xl/crm-metrics:p-3">
      <div className="flex items-start gap-3 @max-4xl/crm-metrics:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-2 @max-4xl/crm-metrics:gap-0">
          <p className="truncate text-lg font-semibold leading-7 tracking-fg text-fg-black @max-4xl/crm-metrics:text-sm">{title}</p>
          <p className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700 @max-4xl/crm-metrics:text-xs">{date}</p>
        </div>
        <div className={`grid size-10 shrink-0 place-items-center rounded-full @max-4xl/crm-metrics:size-8 ${iconClassName}`}>
          {icon}
        </div>
      </div>
      <div className="flex items-end gap-4">
        <div className="flex min-w-36 flex-1 flex-col gap-3 @max-4xl/crm-metrics:min-w-0 @max-4xl/crm-metrics:gap-0.5">
          <p className="text-2xl font-semibold tracking-fg text-fg-black @max-4xl/crm-metrics:wrap-anywhere @max-4xl/crm-metrics:text-xl">{value}</p>
          <div className="flex items-center gap-1 text-sm leading-5 tracking-fg @max-4xl/crm-metrics:text-xs">
            <span className={trendDirection === "down" ? "font-bold text-fg-red" : "font-bold text-fg-green-500"}>
              {trend}
            </span>
            <span className={trendDirection === "down" ? "text-fg-red" : "text-fg-green-500"}>
              {trendDirection === "down" ? "v" : "^"}
            </span>
            <span className="font-medium text-fg-grey-700">{note}</span>
          </div>
        </div>
        <div className="flex min-w-20 flex-1 items-end justify-end overflow-hidden @max-4xl/crm-metrics:hidden">
          {footer}
        </div>
      </div>
    </Panel>
  );
}
