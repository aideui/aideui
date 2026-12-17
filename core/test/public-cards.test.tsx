import assert from "node:assert/strict";
import { test } from "./helpers/test";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { click, press, setup, type } from "./helpers/dom";
import {
  ActivityCard, ArtisticIcon, Avatar, AvatarGroup, BalanceCard, BarChart, BarHorizontalChart,
  BarUpsideDownChart, BubbleChart, CardAvatarGroup, CardGlow, CardIconChip, CardKebabButton,
  CardTrend, ChartCard, ChartLegendItem, ChartListItem, ChartStatFooter, ChartTooltip, ChartValueRow,
  CheckIcon, CircleIcon, CloseIcon, ColorSection, ColorSwatch, CommentItem, ContactItem, CurrencyConverter,
  DashedHalfDonutChart, EventCard, EventTag, FinancialOrbs, HalfDonutChart, Label, MapCard,
  MastercardLogo, MeterChart, MultilayerDonutChart, NotificationBadge, PieChart, PlusIcon, ProductRow, ProfileCard,
  ProgressCard, ProgressStatCard, ProjectCard, StatCardShell, SurfaceCard, TypefaceBlock,
  TypographySizeRow, TypographyWeightSample, UserCard, WalletGoalCard, WheelChartStatCard,
  cardThemes, financialThemes,
} from "../src";

test("card menu buttons have names, never submit a surrounding form and omit unavailable actions", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const calls: string[] = [];
  const render = (live: boolean) => {
    const action = (id: string) => live ? () => calls.push(id) : undefined;
    return act(async () => root.render(<form onSubmit={event => { event.preventDefault(); calls.push("submit"); }}>
      <ActivityCard icon="!" headerText="event" datetime="10:30" avatar="/a" title="ticket" description="note" metadata={[]} onMenuClick={action("activity")} />
      <CardKebabButton theme={cardThemes.white} onClick={action("more")} />
      <ChartCard title="chart" onMenuClick={action("chart")}>content</ChartCard>
      <MapCard title="regions" onMenuClick={action("map")} />
      <UserCard name="Lee" onMenuClick={action("user")} />
      <ProjectCard title="Project" onMenuClick={action("project")} />
      <ProfileCard avatar="/p" name="Mo" onClick={action("profile")} />
      <CommentItem name="Kim" avatar="/k" content="message" date="today" onReply={action("comment")} />
      <BalanceCard balance="10" onTransfer={action("transfer")} onRequest={action("request")} />
    </form>));
  };
  await render(true);
  for (const button of document.querySelectorAll("button")) {
    assert.equal(button.type, "button");
    assert.ok(button.textContent?.trim() || button.getAttribute("aria-label"));
    button.focus();
    assert.equal(document.activeElement, button);
    await click(button);
  }
  assert.deepEqual(calls, ["activity","more","chart","map","user","project","profile","comment","transfer","request"]);
  await render(false);
  assert.equal(document.querySelectorAll("button:enabled").length, 0);
  assert.match(document.body.textContent!, /Mo.*message.*10/);
});

test("balance actions preserve the default layout and enable each callback independently", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const events: string[] = [];
  const transfer = () => events.push("transfer");
  const request = () => events.push("request");
  for (const actions of [{}, { onTransfer: transfer }, { onRequest: request }, { onTransfer: transfer, onRequest: request }]) {
    await act(async () => root.render(<BalanceCard balance="100" {...actions} />));
    const buttons = [...document.querySelectorAll("button")];
    assert.deepEqual(buttons.map(button => button.textContent), ["转账", "收款"]);
    assert.deepEqual(buttons.map(button => button.disabled), [!("onTransfer" in actions), !("onRequest" in actions)]);
    for (const button of buttons) await click(button);
  }
  assert.deepEqual(events, ["transfer", "request", "transfer", "request"]);
});

test("map search recovers from empty results and avatar retries on a new source", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const render = (src: string) => act(async () => root.render(<>
    <AvatarGroup overflowCount={3}><Avatar src={src} initials="AL" alt="Alice" online /></AvatarGroup>
    <MapCard variant="lg" regions={[{ name:"Tokyo", flag:"/jp", value:"50", salesLabel:"sales" }]} />
  </>));
  await render("/fail");
  await act(async () => { document.querySelector('img[alt="Alice"]')!.dispatchEvent(new Event("error")); });
  assert.match(document.body.textContent!, /AL\+3/);
  await render("/ok");
  assert.equal(document.querySelector('img[alt="Alice"]')?.getAttribute("src"), "/ok");
  const input = document.querySelector("input")!;
  await type(input, "unknown");
  assert.doesNotMatch(document.body.textContent!, /Tokyo/);
  assert.ok(document.querySelector('[role="status"]')?.textContent);
  await type(input, " tokyo ");
  assert.match(document.body.textContent!, /Tokyo/);
  assert.equal(document.activeElement, input);
});

test("currency editing has a read-only result and forwards currency and conversion actions", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const events: string[] = [];
  await act(async () => root.render(<CurrencyConverter fromValue="1" toValue="2" toCurrency="EUR" onFromChange={v=>events.push(v)} onFromCurrencyChange={()=>events.push("from")} onConvert={()=>events.push("convert")} />));
  const [from,to] = document.querySelectorAll("input");
  assert.equal(to.readOnly,true);
  await type(from,"12");
  for(const button of document.querySelectorAll("button")) await click(button);
  assert.deepEqual(events,["12","from","convert"]);
});

test("after data shrinks the bar chart still has a keyboard entry point", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const selected: number[] = [];
  await act(async () => root.render(<BarChart activeIndex={4} data={[{value:2},{value:4}]} onSelect={i=>selected.push(i)} />));
  const bars = document.querySelectorAll<HTMLElement>('[role="button"]');
  const entry = [...bars].find(b=>b.tabIndex===0);
  assert.ok(entry);
  await press(entry, "Home");
  assert.equal(document.activeElement, bars[0]);
  await press(bars[0],"Enter");
  assert.deepEqual(selected,[0]);
});

test("chart geometry excludes invalid measurements and normalizes very large segments", () => {
  const segments = [{value:NaN},{value:-42},{value:Infinity},{value:Number.MAX_VALUE},{value:Number.MAX_VALUE}];
  const markup = renderToStaticMarkup(<>
    <BarHorizontalChart data={segments} />
    <BarUpsideDownChart showLabels data={[{upperValue:NaN, lowerValue:-20,label:"Jan"}]} />
    <BubbleChart bubbles={segments} />
    <HalfDonutChart segments={segments} centerValue="half" />
    <DashedHalfDonutChart segments={segments} centerValue="dashes" />
    <MeterChart segments={segments} subtitle="measured" />
    <PieChart segments={segments} />
    <MultilayerDonutChart layers={segments} />
  </>);
  assert.doesNotMatch(markup,/NaN|Infinity|(?:width|height):-/);
  assert.match(markup,/Jan.*half.*dashes/);
  assert.match(markup,/aria-valuenow="100"/);
  assert.equal(markup.split(">50%<").length-1,2);
  assert.match(markup,/0% 25%/);
});

test("progress labels and geometry agree on bounds", () => {
  for (const [value,expected] of [[120,100],[-50,0],[NaN,0],[Infinity,0]]) {
    const markup=renderToStaticMarkup(<>
      <ProjectCard title="test" progress={value}/>
      <WalletGoalCard title="goal" date="today" amount="42" progressColor="blue" progress={value}/>
      <ProgressCard title="goal" value="42" subtitle="units" progressColor="red" items={[]} progress={value}/>
      <ProgressStatCard title="goal" value="42" progressValue={value}/>
      <WheelChartStatCard title="goal" value="42" wheelPercent={value}/>
    </>);
    assert.doesNotMatch(markup,/NaN|Infinity|120%|-50%/);
    assert.ok(markup.split(">"+expected+"%<").length >= 3);
    assert.ok(markup.includes("width:"+expected+"%"));
    assert.ok(markup.includes("red "+expected*3.6+"deg"));
  }
});

test("display helpers retain slot ordering, typography, labels, group overflow and trends", () => {
  const theme=cardThemes.blue;
  const markup=renderToStaticMarkup(<SurfaceCard title="start" footer="end">
    <StatCardShell theme={theme} title="metric" value="112" chartSlot="chart" footerSlot="footer"/>
    <CardGlow theme={theme}/><CardIconChip theme={theme} icon="chip"/>
    <CardAvatarGroup avatars={["/1","/2","/3"]} max={1} theme={theme}/>
    <CardTrend trend="18" direction="down" subtitle="change" theme={theme}/>
    <FinancialOrbs theme={financialThemes.blue} variant="gradient"/><MastercardLogo/>
    <CircleIcon><PlusIcon size={13}/></CircleIcon><ArtisticIcon><CloseIcon size={14}/></ArtisticIcon>
    <CheckIcon size={15}/><Label>new</Label><NotificationBadge>23</NotificationBadge>
    <ContactItem name="Ada" message="Good" unreadCount={7}/>
    <EventCard title="demo" timeRange="14:00"/><EventTag label="call"/>
    <ProductRow title="product" imageSlot="preview" subtitle="item"/>
    <ColorSwatch label="sea" hex="#123456" tone="dark"/>
    <ColorSection title="palette" darkLabelUntil={200} scale={[{shade:"100",hex:"#aaaaaa"}]}/>
    <TypefaceBlock name="typeface" sample="Ab"/>
    <TypographyWeightSample weight={600} text="weight" sizeClass="text-sm"/>
    <TypographySizeRow label="heading" text="title" sizeClass="text-xl"/>
    <ChartLegendItem label="legend" value="one"/><ChartListItem title="list" value="two"/>
    <ChartMetricRowForTest />
  </SurfaceCard>);
  assert.match(markup,/start.*metric.*112.*chart.*footer.*chip.*\+2.*18.*change/);
  assert.match(markup,/width="13".*width="14".*width="15".*new.*23.*Ada.*Good.*7/);
  assert.match(markup,/demo.*14:00.*call.*preview.*product.*item/);
  assert.match(markup,/sea.*palette.*typeface.*font-semibold.*weight.*heading.*title/);
  assert.match(markup,/legend.*one.*list.*two.*three.*four.*five.*end/);
  assert.doesNotMatch(markup,/<button|tabindex/i);
});

function ChartMetricRowForTest() {
  return <><ChartStatFooter items={[{label:"base",value:"three"}]}/><ChartTooltip items={[{label:"tip",color:"bg-accent",value:"four"}]}/><ChartValueRow value="five" /></>;
}
