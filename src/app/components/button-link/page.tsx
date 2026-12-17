import { Button, IconButton, StyledLink, ButtonGroup, SplitButton } from "@aideui/core";
import {
  StarLinear,
  ArrowRightLinear,
  HeartLinear,
  TrashBinTrashLinear,
  AddCircleLinear,
  CopyLinear,
  PlainLinear,
} from "@aideui/core/icons";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";

const CODE_IMPORT = `import { Button, IconButton, StyledLink, ButtonGroup, SplitButton } from "@aideui/core";`;

const CODE_BUTTON_SIZES = `<Button size="sm">小</Button>
<Button size="md">中</Button>
<Button size="lg">大</Button>`;

const CODE_BUTTON_COLORS = `<Button color="purple">紫色</Button>
<Button color="dark">深色</Button>
<Button color="blue">蓝色</Button>
<Button color="blue-dark">深蓝</Button>
<Button color="red">红色</Button>
<Button color="green">绿色</Button>
<Button color="yellow">黄色</Button>
<Button color="grey">灰色</Button>
<Button color="black">黑色</Button>`;

const CODE_BUTTON_VARIANTS = `<Button variant="primary">主要按钮</Button>
<Button variant="secondary">次要按钮</Button>
<Button variant="tertiary">轻量按钮</Button>
<Button variant="hold" color="red">按住确认</Button>
<Button variant="unstyled" className="rounded-lg border border-fg-grey-200 px-3 py-2 text-sm font-semibold text-fg-blue hover:bg-fg-grey-50">自定义外观</Button>`;

const CODE_BUTTON_ICON = `<Button iconLeft={<StarLinear size={16} />}>收藏</Button>
<Button iconRight={<ArrowRightLinear size={16} />}>下一步</Button>`;

const CODE_BUTTON_DISABLED = `<Button disabled>禁用</Button>
<Button variant="secondary" disabled>禁用</Button>
<Button variant="tertiary" disabled>禁用</Button>`;

const CODE_BUTTON_ALL = `import { Button } from "@aideui/core";
import { StarLinear, ArrowRightLinear } from "@aideui/core/icons";

export default function ButtonExamples() {
  return (
    <>
${CODE_BUTTON_SIZES}
${CODE_BUTTON_COLORS}
${CODE_BUTTON_VARIANTS}
${CODE_BUTTON_ICON}
${CODE_BUTTON_DISABLED}
    </>
  );
}`;

const BUTTON_PROPS: ApiTableRow[] = [
  { attr: "effect", type: "'glass' | 'magnetic' | 'ripple' | 'roll'", defaultValue: "—", description: "玻璃、箭头跟随、涟漪或文字切换。不传则只有基础样式。" },
  { attr: "motion", type: "'auto' | 'none'", defaultValue: "'auto'", description: "跟随系统的减少动态效果设置，或关闭动效。" },
  { attr: "loading", type: "boolean", defaultValue: "false", description: "处理中。为 true 时按钮禁用，并显示 loadingLabel。" },
  { attr: "result", type: "'idle' | 'success' | 'error'", defaultValue: "'idle'", description: "操作结果。非 idle 时显示 resultLabel。" },
  { attr: "progress", type: "number", defaultValue: "—", description: "0 到 100 的进度。传了才显示进度条。" },
  { attr: "loadingLabel", type: "ReactNode", defaultValue: "处理中…", description: "loading 为 true 时替代按钮文字。locale 为 en 时默认是 Processing…。" },
  { attr: "resultLabel", type: "ReactNode", defaultValue: "已完成 / 请重试", description: "result 不是 idle 时替代按钮文字。" },
  { attr: "holdDuration", type: "number", defaultValue: "1200", description: "只在 variant 为 hold 时生效。长按确认所需的毫秒数。" },
  { attr: "confirmed", type: "boolean", defaultValue: "—", description: "只在 variant 为 hold 时生效。由外部标记已经确认。" },
  { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "长按按钮和加载、结果文案的语言。" },
  { attr: "holdLabels", type: "{ idle?: string; done?: string; undo?: string }", defaultValue: "—", description: "只在 variant 为 hold 时生效。覆盖长按前、完成后和撤销的文字。" },
  { attr: "onConfirm / onUndo", type: "() => void", defaultValue: "—", description: "只在 variant 为 hold 时生效。长按完成或点击撤销时调用。" },
  {
    attr: "children",
    type: "ReactNode",
    defaultValue: "—",
    description: "按钮文案或其他内联内容。",
  },
  {
    attr: "color",
    type: "'purple' | 'dark' | 'blue' | 'blue-dark' | 'red' | 'green' | 'yellow' | 'grey' | 'black'",
    defaultValue: "'blue'",
    description: "9 种主色。dark 是深紫色（violet-800），不是中性黑。灰色的取值名是 grey。黄色和灰色的实心按钮使用深色文字。",
  },
  {
    attr: "variant",
    type: "'primary' | 'secondary' | 'tertiary' | 'hold' | 'unstyled'",
    defaultValue: "'primary'",
    description: "实底、浅底、描边、长按确认或自定义外观。unstyled 仅渲染子内容，保留原生按钮行为和禁用状态，颜色、尺寸和图标槽不生效。",
  },
  {
    attr: "size",
    type: "'lg' | 'md' | 'sm'",
    defaultValue: "'lg'",
    description: "按钮尺寸，影响高度与字号。",
  },
  {
    attr: "iconLeft",
    type: "ReactNode",
    defaultValue: "—",
    description: "文本左侧的图标槽，建议传 @aideui/core/icons 16px 图标。",
  },
  {
    attr: "iconRight",
    type: "ReactNode",
    defaultValue: "—",
    description: "文本右侧的图标槽。",
  },
  {
    attr: "disabled",
    type: "boolean",
    defaultValue: "false",
    description: "禁用态，降低透明度并禁用点击。",
  },
  {
    attr: "className",
    type: "string",
    defaultValue: "''",
    description: "额外 className，透传到 <button> 根节点。",
  },
  {
    attr: "...props",
    type: "ButtonHTMLAttributes<HTMLButtonElement>",
    defaultValue: "—",
    description: "其余原生按钮属性（onClick、type、form 等）透传。",
  },
];

const CODE_ICONBUTTON_USAGE = `<IconButton aria-label="收藏"><StarLinear size={20} /></IconButton>
<IconButton aria-label="喜欢" variant="secondary"><HeartLinear size={20} /></IconButton>
<IconButton aria-label="删除" variant="tertiary"><TrashBinTrashLinear size={20} /></IconButton>`;

const CODE_ICONBUTTON_SHAPE = `<IconButton aria-label="收藏" shape="circle"><StarLinear size={20} /></IconButton>
<IconButton aria-label="收藏" shape="square"><StarLinear size={20} /></IconButton>`;

const CODE_ICONBUTTON_GHOST = `<IconButton aria-label="收藏" variant="ghost"><StarLinear size={20} /></IconButton>
<IconButton aria-label="喜欢" variant="ghost" shape="square"><HeartLinear size={20} /></IconButton>`;

const CODE_ICONBUTTON_ALL = `${CODE_ICONBUTTON_USAGE}
${CODE_ICONBUTTON_SHAPE}
${CODE_ICONBUTTON_GHOST}`;

const ICONBUTTON_PROPS: ApiTableRow[] = [
  { attr: "effect", type: "'morph' | 'send' | 'bookmark' | 'burst'", defaultValue: "—", description: "变形、发送、收藏或粒子反馈效果。" },
  { attr: "active", type: "boolean", defaultValue: "—", description: "由应用管理收藏、点赞等切换状态。" },
  {
    attr: "children",
    type: "ReactNode",
    defaultValue: "—",
    description: "图标节点，建议 @aideui/core/icons 20px 以匹配 md 尺寸。",
  },
  {
    attr: "color",
    type: "'purple' | 'dark' | 'blue' | 'blue-dark' | 'red' | 'green' | 'yellow' | 'grey' | 'black'",
    defaultValue: "'blue'",
    description: "与 Button 相同的 9 种主色。dark 是深紫色。灰色的取值名是 grey。",
  },
  {
    attr: "variant",
    type: "'primary' | 'secondary' | 'tertiary' | 'ghost'",
    defaultValue: "'primary'",
    description: "实底 / 浅底 / 描边 / 透明四种观感，ghost 常用于表格 actions。",
  },
  {
    attr: "size",
    type: "'lg' | 'md' | 'sm'",
    defaultValue: "'md'",
    description: "按钮尺寸。",
  },
  {
    attr: "shape",
    type: "'circle' | 'square'",
    defaultValue: "'circle'",
    description: "圆形或圆角方形，square 常用于表格 actions 列。",
  },
  {
    attr: "disabled",
    type: "boolean",
    defaultValue: "false",
    description: "禁用态。",
  },
  {
    attr: "...props",
    type: "ButtonHTMLAttributes<HTMLButtonElement>",
    defaultValue: "—",
    description: "其余原生按钮属性透传。",
  },
];

const CODE_LINK_USAGE = `<StyledLink href="#">链接</StyledLink>
<StyledLink href="#" color="blue">蓝色链接</StyledLink>
<StyledLink href="#" color="green">绿色链接</StyledLink>`;

const CODE_LINK_ICON = `<StyledLink href="#" iconRight={<ArrowRightLinear size={16} />}>查看详情</StyledLink>
<StyledLink href="#" color="blue" iconLeft={<AddCircleLinear size={16} />}>添加项目</StyledLink>`;

const CODE_LINK_DISABLED = `<StyledLink href="#" disabled>禁用</StyledLink>`;

const CODE_LINK_ALL = `${CODE_LINK_USAGE}
${CODE_LINK_ICON}
${CODE_LINK_DISABLED}`;

const LINK_PROPS: ApiTableRow[] = [
  {
    attr: "href",
    type: "string",
    defaultValue: "—",
    description: "链接地址，内部走 next/link。",
  },
  {
    attr: "children",
    type: "ReactNode",
    defaultValue: "—",
    description: "链接文案。",
  },
  {
    attr: "color",
    type: "'purple' | 'dark' | 'blue' | 'green' | 'red' | 'orange' | 'yellow' | 'cyan' | 'gray'",
    defaultValue: "'blue'",
    description: "9 种文字色。灰色的取值名是 gray，和 Button 的 grey 不同。orange 使用深黄，避免和 red 相同。yellow 也使用深黄，保证浅底上的对比度。",
  },
  {
    attr: "iconLeft",
    type: "ReactNode",
    defaultValue: "—",
    description: "文字左侧图标槽。",
  },
  {
    attr: "iconRight",
    type: "ReactNode",
    defaultValue: "—",
    description: "文字右侧图标槽。",
  },
  {
    attr: "disabled",
    type: "boolean",
    defaultValue: "false",
    description: "禁用时不渲染 <a>，降低透明度且无 hover。",
  },
  {
    attr: "className",
    type: "string",
    defaultValue: "''",
    description: "额外 className。",
  },
];

const CODE_BUTTONGROUP_USAGE = `<ButtonGroup
  activeIndex={1}
  items={[
    { label: "日" },
    { label: "周" },
    { label: "月" },
  ]}
/>`;

const CODE_BUTTONGROUP_SHAPE = `<ButtonGroup shape="rounded" activeIndex={1} items={items} />
<ButtonGroup shape="pill" activeIndex={1} items={items} />`;

const CODE_BUTTONGROUP_ALL = `${CODE_BUTTONGROUP_USAGE}
${CODE_BUTTONGROUP_SHAPE}`;

const BUTTONGROUP_ITEMS = [
  { label: "日" },
  { label: "周" },
  { label: "月" },
];

const BUTTONGROUP_PROPS: ApiTableRow[] = [
  {
    attr: "items",
    type: "{ label: string }[]",
    defaultValue: "—",
    description: "分段按钮列表。",
  },
  {
    attr: "activeIndex",
    type: "number",
    defaultValue: "0",
    description: "当前选中分段的下标。",
  },
  {
    attr: "color",
    type: "'purple' | 'blue' | 'black'",
    defaultValue: "'blue'",
    description: "选中态的主色。",
  },
  {
    attr: "shape",
    type: "'rounded' | 'pill'",
    defaultValue: "'rounded'",
    description: "圆角矩形或胶囊。",
  },
  {
    attr: "onChange",
    type: "(index: number) => void",
    defaultValue: "—",
    description: "切换分段回调。",
  },
  {
    attr: "className",
    type: "string",
    defaultValue: "—",
    description: "额外 className。",
  },
];

const CODE_SPLITBUTTON_USAGE = `<SplitButton
  onClick={save}
  items={[
    { label: "另存为", icon: <CopyLinear size={18} />, description: "保存为新的草稿", onSelect: saveAs },
    { label: "保存并发布", icon: <PlainLinear size={18} />, onSelect: publish },
    { label: "定时发布", disabled: true },
    { type: "divider" },
    { label: "丢弃更改", danger: true, onSelect: discard },
  ]}
>
  保存
</SplitButton>`;

const CODE_SPLITBUTTON_VARIANTS = `<SplitButton variant="primary" items={items}>保存</SplitButton>
<SplitButton variant="secondary" items={items}>保存</SplitButton>
<SplitButton variant="tertiary" items={items}>保存</SplitButton>
<SplitButton size="sm" color="black" items={items}>导出</SplitButton>
<SplitButton loading items={items}>保存</SplitButton>
<SplitButton menuDisabled items={items}>提交</SplitButton>`;

const CODE_SPLITBUTTON_ALL = `${CODE_SPLITBUTTON_USAGE}
${CODE_SPLITBUTTON_VARIANTS}`;

const SPLITBUTTON_ITEMS = [
  { label: "另存为", icon: <CopyLinear size={18} />, description: "保存为新的草稿" },
  { label: "保存并发布", icon: <PlainLinear size={18} /> },
  { label: "定时发布", disabled: true },
  { type: "divider" as const },
  { label: "丢弃更改", danger: true },
];

const SPLITBUTTON_PROPS: ApiTableRow[] = [
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "主按钮文案。" },
  { attr: "onClick", type: "MouseEventHandler<HTMLButtonElement>", defaultValue: "—", description: "点主按钮时调用。菜单触发器不会触发它。" },
  { attr: "items", type: "DropdownMenuEntry[]", defaultValue: "—", description: "下拉菜单项，和 DropdownMenu 相同：支持 icon、description、disabled、danger、href、分隔线和分组。" },
  { attr: "variant", type: "'primary' | 'secondary' | 'tertiary'", defaultValue: "'primary'", description: "实底、浅底或描边，两段一起变。" },
  { attr: "color", type: "ButtonColor", defaultValue: "'blue'", description: "与 Button 相同的 9 种主色。" },
  { attr: "size", type: "'lg' | 'md' | 'sm'", defaultValue: "'lg'", description: "与 Button 相同的尺寸。" },
  { attr: "iconLeft", type: "ReactNode", defaultValue: "—", description: "主按钮左侧图标。" },
  { attr: "loading", type: "boolean", defaultValue: "false", description: "只作用于主按钮：显示处理中并阻止再次点击，菜单仍可打开。" },
  { attr: "loadingLabel", type: "ReactNode", defaultValue: "处理中…", description: "loading 时主按钮的文字。" },
  { attr: "disabled", type: "boolean", defaultValue: "false", description: "只禁用主按钮。" },
  { attr: "menuDisabled", type: "boolean", defaultValue: "false", description: "只禁用菜单触发器。" },
  { attr: "menuLabel", type: "string", defaultValue: "'更多操作'", description: "菜单触发器的无障碍名称。locale 为 en 时默认 More actions。" },
  { attr: "menuSide / menuAlign", type: "'top' | 'bottom' | 'left' | 'right' / 'start' | 'center' | 'end'", defaultValue: "'bottom' / 'end'", description: "菜单相对整组按钮右段的位置，默认在下方右对齐。" },
  { attr: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open: boolean) => void", defaultValue: "—", description: "受控或非受控的菜单开关。" },
  { attr: "accent", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "菜单中勾选项的强调色。" },
  { attr: "type", type: "'button' | 'submit' | 'reset'", defaultValue: "'button'", description: "主按钮的原生 type，放在表单里提交时用 submit。" },
  { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "默认文案语言。" },
  { attr: "motion", type: "'auto' | 'none'", defaultValue: "'auto'", description: "跟随系统减少动态效果设置，或关闭动效。" },
  { attr: "className / menuClassName", type: "string", defaultValue: "—", description: "整组按钮外层 / 菜单浮层的额外 className。" },
  { attr: "...props", type: "ButtonHTMLAttributes<HTMLButtonElement>", defaultValue: "—", description: "其余原生属性（aria-label、name、value、form、id、title 等）透传到主按钮。主按钮只放图标时用 aria-label 给它起名字。" },
];

export default function ButtonLinkCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="按钮与链接"
        hint="同一个组件的尺寸、颜色和样式放在一起，代码按行跟在这组下面。"
      />

      <Section title="用法" description="从按钮开始。尺寸、颜色、样式、图标和禁用都是 Button，放在一组里。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <DocExample id="button" title="Button" summary="比较尺寸、颜色和五种样式。按住红色按钮确认，再点击可撤销；自定义外观由 className 控制。" code={CODE_BUTTON_ALL}>
          <div className="flex w-full flex-col items-center gap-4">
            <div className="flex flex-wrap justify-center gap-3">
              <Button size="sm">小</Button>
              <Button size="md">中</Button>
              <Button size="lg">大</Button>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button color="purple">紫色</Button>
              <Button color="dark">深色</Button>
              <Button color="blue">蓝色</Button>
              <Button color="blue-dark">深蓝</Button>
              <Button color="red">红色</Button>
              <Button color="green">绿色</Button>
              <Button color="yellow">黄色</Button>
              <Button color="grey">灰色</Button>
              <Button color="black">黑色</Button>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary">主要按钮</Button>
              <Button variant="secondary">次要按钮</Button>
              <Button variant="tertiary">轻量按钮</Button>
              <Button variant="hold" color="red">按住确认</Button>
              <Button variant="unstyled" className="rounded-lg border border-fg-grey-200 px-3 py-2 text-sm font-semibold text-fg-blue hover:bg-fg-grey-50">自定义外观</Button>
              <Button iconLeft={<StarLinear size={16} />}>收藏</Button>
              <Button iconRight={<ArrowRightLinear size={16} />}>下一步</Button>
              <Button disabled>禁用</Button>
              <Button variant="secondary" disabled>禁用</Button>
              <Button variant="tertiary" disabled>禁用</Button>
            </div>
          </div>
        </DocExample>
      </Section>

      <Section title="例子" description="图标按钮、链接、分段组和拆分按钮各自成一组。样子不同的都留在这一组里。">
        <DocExample id="iconbutton" title="IconButton" summary="实底、浅底、描边、圆形、方形和透明底。" code={CODE_ICONBUTTON_ALL} minHeight={140}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <IconButton aria-label="收藏"><StarLinear size={20} /></IconButton>
            <IconButton aria-label="喜欢" variant="secondary"><HeartLinear size={20} /></IconButton>
            <IconButton aria-label="删除" variant="tertiary"><TrashBinTrashLinear size={20} /></IconButton>
            <IconButton aria-label="收藏" shape="circle"><StarLinear size={20} /></IconButton>
            <IconButton aria-label="收藏" shape="square"><StarLinear size={20} /></IconButton>
            <IconButton aria-label="收藏" variant="ghost"><StarLinear size={20} /></IconButton>
            <IconButton aria-label="喜欢" variant="ghost" shape="square"><HeartLinear size={20} /></IconButton>
          </div>
        </DocExample>
        <DocExample id="styledlink" title="StyledLink" summary="默认、蓝色、绿色、左右图标和禁用。" code={CODE_LINK_ALL} minHeight={140}>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <StyledLink href="#">链接</StyledLink>
            <StyledLink href="#" color="blue">蓝色链接</StyledLink>
            <StyledLink href="#" color="green">绿色链接</StyledLink>
            <StyledLink href="#" iconRight={<ArrowRightLinear size={16} />}>查看详情</StyledLink>
            <StyledLink href="#" color="blue" iconLeft={<AddCircleLinear size={16} />}>添加项目</StyledLink>
            <StyledLink href="#" disabled>禁用</StyledLink>
          </div>
        </DocExample>
        <DocExample id="buttongroup" title="ButtonGroup" summary="默认外形，再加上圆角和胶囊。" code={CODE_BUTTONGROUP_ALL} minHeight={140}>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <ButtonGroup activeIndex={1} items={BUTTONGROUP_ITEMS} />
            <ButtonGroup shape="rounded" activeIndex={1} items={BUTTONGROUP_ITEMS} />
            <ButtonGroup shape="pill" activeIndex={1} items={BUTTONGROUP_ITEMS} />
          </div>
        </DocExample>
        <DocExample id="splitbutton" title="SplitButton" summary="主按钮执行默认操作，右侧箭头打开更多同类操作。两段分别可聚焦，加载和禁用分开控制。" code={CODE_SPLITBUTTON_ALL} minHeight={180}>
          <div className="flex w-full flex-col items-center gap-4">
            <SplitButton items={SPLITBUTTON_ITEMS}>保存</SplitButton>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <SplitButton variant="primary" items={SPLITBUTTON_ITEMS}>保存</SplitButton>
              <SplitButton variant="secondary" items={SPLITBUTTON_ITEMS}>保存</SplitButton>
              <SplitButton variant="tertiary" items={SPLITBUTTON_ITEMS}>保存</SplitButton>
              <SplitButton size="sm" color="black" items={SPLITBUTTON_ITEMS}>导出</SplitButton>
              <SplitButton loading items={SPLITBUTTON_ITEMS}>保存</SplitButton>
              <SplitButton menuDisabled items={SPLITBUTTON_ITEMS}>提交</SplitButton>
            </div>
          </div>
        </DocExample>
      </Section>

      <Section title="API">
        <ApiBlock id="button" title="Button" rows={BUTTON_PROPS} />
        <ApiBlock id="iconbutton" title="IconButton" rows={ICONBUTTON_PROPS} />
        <ApiBlock id="styledlink" title="StyledLink" rows={LINK_PROPS} />
        <ApiBlock id="buttongroup" title="ButtonGroup" rows={BUTTONGROUP_PROPS} />
        <ApiBlock id="splitbutton" title="SplitButton" rows={SPLITBUTTON_PROPS} />
      </Section>
    </div>
  );
}
