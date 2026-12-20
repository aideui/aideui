"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import Link from "next/link";
import { useState } from "react";
import { Button, Modal, Toggle, cn } from "@aideui/core";
import { defaultBillingInvoices, defaultBillingPlans } from "@/blocks/settings-billing/settings-billing";
import { Settings, Heading, Row, field, choices, Confirm } from "../_settings";

const plans = defaultBillingPlans.filter((p) => p.monthly > 0);
const cards = ["Visa · 4242", "Mastercard · 8888"];
export default function Billing() {
  const [active, set] = useState({ plan: plans[0], annual: false }),
    [annual, price] = useState(false),
    [extra, add] = useState(false),
    [cancelled, cancel] = useState(false);
  const [address, save] = useState("上海市浦东新区 · 示例地址"),
    [draft, edit] = useState(address),
    [card, change] = useState(cards[0]),
    [pending, select] = useState(cards[0]),
    [modal, open] = useState(false);
  const multiplier = active.annual ? 10 : 1;
  const amount = active.plan.monthly * multiplier,
    storage = extra ? 100 * (active.annual ? 12 : 1) : 0;
  const usage: [string, number, number][] = [
    ["席位", 6, 20],
    ["模型额度", 1862, active.plan === plans[0] ? 3000 : 10000],
    ["存储 GB", 42, extra ? 200 : 100],
    ["智能体任务", 84, 100],
  ];
  return (
    <Settings page="subscription" wide>
      <section className="rounded-xl border border-fg-grey-200 p-5">
        <div className="grid gap-5 @lg:grid-cols-2">
          <div>
            <Heading>
              {active.plan.name} · {active.annual ? "年付" : "月付"}
            </Heading>
            <p className="mt-2 text-fg-grey-600">¥{active.plan.monthly} / 月，按工作区计费</p>
            <Link className="mt-3 inline-block text-fg-blue" href="/templates/agent/settings-teams">
              管理成员
            </Link>
          </div>
          <div>
            <p className="text-xs text-fg-grey-600">
              {cancelled ? "本期结束后停止续费" : "下期账单 · 2027-01-01"}
            </p>
            <output className="my-2 block text-2xl font-semibold tabular-nums">
              ¥{cancelled ? 0 : amount + storage}
            </output>
            {!cancelled && (
              <details>
                <summary className="cursor-pointer">账单明细</summary>
                <p className="mt-2 text-fg-grey-600">
                  套餐 ¥{amount} + 存储 ¥{storage}
                </p>
              </details>
            )}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-fg-grey-100 pt-4 @2xl:grid-cols-4">
          {usage.map(([name, value, total]) => (
            <div key={name}>
              <p className="text-xs text-fg-grey-600">{name}</p>
              <p className="mt-1 font-medium">
                {value} / {total}
              </p>
              <progress aria-label={name} value={value} max={total} className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-auto">
            <Heading>套餐与附加项</Heading>
          </div>
          {["按月", "按年"].map((label, i) => (
            <Button variant="unstyled"
              key={label}
              aria-pressed={annual === !!i}
              onClick={() => price(!!i)}
              className="cursor-pointer rounded-lg px-3 py-2 aria-pressed:bg-fg-grey-100"
            >
              {label}
            </Button>
          ))}
        </div>
        <p className="text-xs text-fg-grey-600">年付套餐按 10 个月计价。选择后更新下期账单预览，不会实际扣款。</p>
        <div className="grid gap-4 @lg:grid-cols-2">
          {plans.map((plan) => {
            const current = active.plan === plan && active.annual === annual;
            return (
              <div
                key={plan.id}
                className={cn(
                  "space-y-4 rounded-xl border p-5",
                  current ? "border-fg-blue" : "border-fg-grey-200",
                )}
              >
                <h3 className="font-semibold">{plan.name}</h3>
                <p data-price className="text-xl font-semibold">
                  ¥{plan.monthly * (annual ? 10 : 1)} / {annual ? "年" : "月"}
                </p>
                <ul className="space-y-2 text-sm text-fg-grey-600">
                  {plan.features.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                </ul>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={current || cancelled}
                  onClick={() => set({ plan, annual })}
                >
                  {current ? "当前方案" : "选择" + plan.name}
                </Button>
              </div>
            );
          })}
        </div>
        <Row label="额外存储 100 GB" hint="每月 ¥100，年付按 12 个月结算">
          <Toggle ariaLabel="额外存储" checked={extra} disabled={cancelled} onChange={() => add(!extra)} />
        </Row>
      </section>
      <section>
        <Heading>账单资料</Heading>
        <Row label={address} hint={card}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              edit(address);
              select(card);
              open(true);
            }}
          >
            编辑账单资料
          </Button>
        </Row>
        <Modal title="账单地址与示例卡" open={modal} onOpenChange={open} mobileSheet>
          <form
            className="space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              save(draft.trim());
              change(pending);
              open(false);
            }}
          >
            <NativeInput
              aria-label="账单地址"
              className={field}
              maxLength={120}
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            <NativeSelect aria-label="示例卡" className={field} value={pending} onChange={(e) => select(e.target.value)}>
              {choices(cards)}
            </NativeSelect>
            <Button type="submit" disabled={!draft.trim()}>
              保存资料
            </Button>
          </form>
        </Modal>
      </section>
      <section>
        <Heading>发票记录</Heading>
        {defaultBillingInvoices.map((b) => (
          <Row key={b.id} label={b.period} hint={b.id}>
            <span className="mr-auto">
              ¥{b.amount} · {b.status}
            </span>
            <a
              download={b.id + ".txt"}
              className="text-fg-blue"
              href={
                "data:text/plain;charset=utf-8," +
                encodeURIComponent(["示例账单，不是正式发票", b.id, b.period, "¥" + b.amount, b.status].join("\n"))
              }
            >
              下载记录
            </a>
          </Row>
        ))}
      </section>
      {cancelled ? (
        <Button variant="secondary" onClick={() => cancel(false)}>
          恢复订阅
        </Button>
      ) : (
        <Confirm
          title="取消订阅"
          description="停止示例套餐和附加项的下期续费，本期仍可使用。"
          onConfirm={() => cancel(true)}
        />
      )}
    </Settings>
  );
}
