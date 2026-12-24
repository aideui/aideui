"use client";
import { NativeInput, NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Modal, isEmailAddress } from "@aideui/core";
import { Mark } from "../_screen";
import { Settings, field, choices } from "../_settings";
const roles = ["管理员", "成员", "访客"],
  plans = ["基础版", "专业版", "团队版"];
const initial = ["林悦", "陈思远", "周予安", "许知夏", "叶明", "张宁"].map((name, i) => ({
  name,
  mail: ["lin", "chen", "zhou", "xu", "ye", "zhang"][i] + "@example.com",
  team: i % 2 ? "投资二组" : "投资一组",
  role: roles[Math.floor(i / 2)],
  plan: plans[2 - Math.floor(i / 2)],
  usage: [78, 43, 82, 37, 16, 0][i],
  pending: i === 5,
}));
type Member = (typeof initial)[number];
const csv = (text: string) => '"' + (/^[=+@-]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
export default function Teams() {
  const [members, set] = useState(initial),
    [teams, group] = useState(["投资一组", "投资二组"]),
    [tab, switchTo] = useState("成员");
  const [query, search] = useState(""),
    [role, filter] = useState("全部角色"),
    [team, select] = useState("全部团队"),
    [checked, check] = useState<string[]>([]);
  const [mode, open] = useState(""),
    [value, write] = useState(""),
    [inviteRole, assign] = useState("成员"),
    [inviteTeam, place] = useState(teams[0]);
  const invite = mode === "邀请成员",
    text = value.trim();
  const duplicate = invite
    ? members.some((m) => m.mail.toLowerCase() === text.toLowerCase())
    : [...teams, "全部团队"].includes(text);
  const valid = !!text && !duplicate && (!invite || (isEmailAddress(text) && members.length < 20));
  const visible = members.filter(
    (m) =>
      (team === "全部团队" || team === m.team) &&
      (role === "全部角色" || role === m.role) &&
      [m.name, m.mail].some((v) => v.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const data = [
    ["姓名", "邮箱", "角色", "团队", "套餐", "用量", "状态"],
    ...visible.map((m) => [
      m.name,
      m.mail,
      m.role,
      m.team,
      m.plan,
      m.usage + "%",
      m.pending ? "待接受" : "已加入",
    ]),
  ]
    .map((row) => row.map(csv).join(","))
    .join("\r\n");
  function reset() {
    search("");
    filter("全部角色");
    check([]);
    select("全部团队");
  }
  function update(ids: string[], patch: Partial<Member>) {
    set(members.map((m) => (ids.includes(m.mail) ? { ...m, ...patch } : m)));
    check([]);
  }
  function show(name: string) {
    write("");
    assign("成员");
    place(team === "全部团队" ? teams[0] : team);
    open(name);
  }
  return (
    <Settings page="teams">
      <div className="mb-[25px] flex gap-2">
        {["成员", "团队"].map((t) => (
          <Button variant="unstyled"
            key={t}
            aria-pressed={tab === t}
            className="h-7 cursor-pointer rounded-lg px-3 aria-pressed:bg-fg-grey-100"
            onClick={() => {
              switchTo(t);
              reset();
            }}
          >
            {t}
          </Button>
        ))}
      </div>
      <div
        data-stats
        className="mb-4 grid min-h-[92px] grid-cols-3 divide-x divide-fg-grey-100 rounded-xl border border-fg-grey-100 py-3"
      >
        {[
          ["已加入", members.filter((m) => !m.pending).length],
          ["已用席位", members.length + " / 20"],
          ["待接受", members.filter((m) => m.pending).length],
        ].map(([key, n]) => (
          <div className="px-3" key={key}>
            <p className="text-xs text-fg-grey-600">{key}</p>
            <p className="mt-2 text-lg font-semibold">{n}</p>
            {key === "已用席位" && (
              <progress aria-label="已用席位" value={members.length} max={20} className="mt-1 block h-1 w-full" />
            )}
          </div>
        ))}
      </div>
      <p className="mb-7 flex min-h-10 items-center rounded-[10px] bg-fg-grey-50 px-4 text-fg-grey-700">已用席位包含待接受的邀请，还可邀请 {20-members.length} 位成员。</p>
      {tab === "团队" ? (
        <section className="space-y-4">
          <Button size="sm" onClick={() => show("新建团队")}>
            新建团队
          </Button>
          {teams.map((t) => (
            <Button variant="unstyled"
              key={t}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-fg-grey-200 p-4 hover:bg-fg-grey-50"
              aria-label={"查看" + t}
              onClick={() => {
                select(t);
                switchTo("成员");
              }}
            >
              <span className="truncate">{t}</span>
              <span className="shrink-0">{members.filter((m) => m.team === t).length} 位成员 ›</span>
            </Button>
          ))}
        </section>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2 [&_input]:h-7 [&_input]:max-w-60 [&_input]:py-1 [&_select]:h-7 [&_select]:py-1 [&_button]:h-7">
            <NativeInput
              type="search"
              aria-label="搜索成员"
              className={field + " max-w-44"}
              placeholder="姓名或邮箱"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                check([]);
              }}
            />
            <NativeSelect
              aria-label="角色筛选"
              className={field + " max-w-32"}
              value={role}
              onChange={(e) => {
                filter(e.target.value);
                check([]);
              }}
            >
              {choices(["全部角色", ...roles])}
            </NativeSelect>
            <NativeSelect
              aria-label="团队筛选"
              className={field + " max-w-32"}
              value={team}
              onChange={(e) => {
                select(e.target.value);
                check([]);
              }}
            >
              {choices(["全部团队", ...teams])}
            </NativeSelect>
            <a
              className="ml-auto px-2"
              download="members.csv"
              href={"data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + data)}
            >
              导出
            </a>
            <Button size="sm" disabled={members.length >= 20} onClick={() => show("邀请成员")}>
              邀请成员
            </Button>
          </div>
          {!!checked.length && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-fg-grey-50 p-3">
              已选 {checked.length} 人
              <NativeSelect
                className={field + " max-w-36"}
                aria-label="批量修改角色"
                value=""
                onChange={(e) => update(checked, { role: e.target.value })}
              >
                <option value="" disabled>
                  修改角色
                </option>
                {choices(roles)}
              </NativeSelect>
              <NativeSelect
                className={field + " max-w-36"}
                aria-label="批量移动团队"
                value=""
                onChange={(e) => update(checked, { team: e.target.value })}
              >
                <option disabled value="">
                  移动团队
                </option>
                {choices(teams)}
              </NativeSelect>
            </div>
          )}
          <div className="overflow-x-auto">
            <NativeTable caption="团队成员" className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs text-fg-grey-600">
                <tr>
                  <th className="pr-3">
                    <NativeInput
                      aria-label="选择当前结果"
                      type="checkbox"
                      checked={!!visible.length && checked.length === visible.length}
                      onChange={(e) => check(e.target.checked ? visible.map((m) => m.mail) : [])}
                    />
                  </th>
                  {["成员", "角色", "团队", "套餐", "用量"].map((h) => (
                    <th className="py-3 pr-3" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((m) => (
                  <tr key={m.mail} className="h-14 border-t border-fg-grey-100">
                    <td>
                      <NativeInput
                        type="checkbox"
                        aria-label={"选择" + m.name}
                        checked={checked.includes(m.mail)}
                        onChange={(e) =>
                          check(e.target.checked ? [...checked, m.mail] : checked.filter((id) => id !== m.mail))
                        }
                      />
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex items-center gap-3">
                        <Mark name={m.name} />
                        <div className="max-w-48">
                          <p className="truncate">
                            {m.name} {m.pending && "· 待接受"}
                          </p>
                          <p className="truncate text-xs text-fg-grey-600" title={m.mail}>
                            {m.mail}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="pr-2">{m.role}</td>
                    <td className="max-w-32 truncate pr-2">{m.team}</td>
                    <td className="pr-3">
                      <NativeSelect
                        className={field}
                        aria-label={m.name + "套餐"}
                        value={m.plan}
                        onChange={(e) => update([m.mail], { plan: e.target.value })}
                      >
                        {choices(plans)}
                      </NativeSelect>
                    </td>
                    <td>
                      <progress className="mr-2 h-1 w-12" aria-label={m.name + "用量"} max={100} value={m.usage} />
                      {m.usage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </NativeTable>
            {!visible.length && <p className="p-6 text-center text-fg-grey-600">没有匹配的成员</p>}
          </div>
        </>
      )}
      <Modal
        open={!!mode}
        title={mode || "团队设置"}
        onOpenChange={(v) => {
          if (!v) open("");
        }}
        mobileSheet
      >
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            if (invite) {
              set([
                {
                  name: text.split("@")[0],
                  mail: text,
                  role: inviteRole,
                  team: inviteTeam,
                  plan: plans[0],
                  usage: 0,
                  pending: true,
                },
                ...members,
              ]);
              reset();
            } else group([...teams, text]);
            open("");
          }}
        >
          <NativeInput
            className={field}
            type={invite ? "email" : "text"}
            aria-label={invite ? "邀请邮箱" : "团队名称"}
            placeholder={invite ? "邀请邮箱" : "团队名称"}
            maxLength={invite ? 120 : 32}
            value={value}
            onChange={(e) => write(e.target.value)}
          />
          {duplicate && (
            <p role="alert" className="text-fg-red">
              已存在，请勿重复添加
            </p>
          )}
          {invite && (
            <>
              <NativeSelect
                className={field}
                aria-label="邀请角色"
                value={inviteRole}
                onChange={(e) => assign(e.target.value)}
              >
                {choices(roles)}
              </NativeSelect>
              <NativeSelect
                className={field}
                aria-label="加入团队"
                value={inviteTeam}
                onChange={(e) => place(e.target.value)}
              >
                {choices(teams)}
              </NativeSelect>
              <p className="text-xs text-fg-grey-600">待接受邀请也占用席位，不会实际发送邮件。</p>
            </>
          )}
          <Button type="submit" disabled={!valid}>
            {invite ? "模拟邀请" : "创建团队"}
          </Button>
        </form>
      </Modal>
    </Settings>
  );
}
