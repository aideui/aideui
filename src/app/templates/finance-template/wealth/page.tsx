"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddCircleLinear } from "@aideui/core/icons";
import {
  Button,
  CellText,
  DataTable,
  ToolbarActions,
  ToolbarShowSelect,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { useLocalList } from "../../_shared/use-local-list";
import {
  FinanceGoalCell,
  FinanceMetricCard,
  FinanceSurface,
  VisualCard,
  WalletProgressLine,
} from "@/blocks/finance-workspace/finance-workspace";
import { FinancePageHeader, FinanceTemplateShell } from "../_chrome";
import { FinanceDateFilter, matchesMonth } from "../_date-filter";
import { cards, wallets, type Wallet } from "../_data";

const pageSizeOptions = [3, 5, 10].map((size) => ({ label: String(size), value: String(size) }));
const dateValue = (text: string) => {
  const time = Date.parse(text);
  return Number.isNaN(time) ? 0 : time;
};

export default function FinanceWealthPage() {
  const router = useRouter();
  const [month, setMonth] = useState("");
  const { table, size, setSize, resetFilters } = useLocalList(wallets, {
    initialSize: 5,
    filter: (row) => matchesMonth(row.dueDate, month),
    sortBy: {
      name: (row) => row.name,
      dueDate: (row) => dateValue(row.dueDate),
    },
  });
  const walletColumns: ColumnDef<Wallet>[] = [
    {
      key: "name",
      header: "Goals",
      sortable: true,
      flex: true,
      render: (row) => <FinanceGoalCell title={row.name} color={row.color} />,
    },
    {
      key: "progress",
      header: "Progress",
      width: "w-[330px]",
      render: (row) => (
        <div className="flex items-center gap-7">
          <CellText>{row.balance}</CellText>
          <WalletProgressLine value={row.progress} color={row.color} />
        </div>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      sortable: true,
      width: "w-[150px]",
      render: (row) => <CellText>{row.dueDate}</CellText>,
    },
  ];

  return (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-5">
        <FinancePageHeader
          variant="overview"
          title="Wealth"
          current="Wealth"
        />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <FinanceMetricCard title="Total Wealth" value="$35,500" trend="10%" note="+$355 today" chartColor="blue" />
          <FinanceMetricCard title="Total Wallet" value="$14,000" trend="10%" note="+$150 today" chartColor="red" />
          <FinanceMetricCard title="Total Balance" value="$14,000" trend="10%" note="+$150 today" chartColor="green" />
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
          <FinanceSurface
            title="Card"
            eyebrow="All Your Cards"
          >
            <div className="flex max-h-[650px] flex-col gap-4 overflow-hidden">
              {cards.map((card) => (
                <VisualCard key={card.id} {...card} />
              ))}
              <Button
                color="grey"
                variant="tertiary"
                iconLeft={<AddCircleLinear size={16} />}
                onClick={() => router.push("/templates/finance-template/cards?dialog=card-add-card")}
              >
                Add New Card
              </Button>
            </div>
          </FinanceSurface>

          <DataTable<Wallet>
            title="Wallet"
            subtitle="All your wallet"
            headerActions={
              <ToolbarActions>
                <FinanceDateFilter label="Due date" dates={wallets.map((row) => row.dueDate)} value={month} onChange={(next) => { setMonth(next); resetFilters(); }} />
                <ToolbarShowSelect locale="en" value={String(size)} options={pageSizeOptions} onChange={(next) => setSize(Number(next))} />
                <Button color="grey" variant="tertiary" size="sm" onClick={() => router.push("/templates/finance-template/wallets")}>
                  See More
                </Button>
              </ToolbarActions>
            }
            locale="en"
            columns={walletColumns}
            {...table}
            showCheckbox={false}
            color="blue"
          />
        </div>
      </div>
    </FinanceTemplateShell>
  );
}
