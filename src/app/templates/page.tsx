import { ScreenDirectory } from "./_screen-directory";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import Image from "next/image";
import { SiteHeader } from "@/app/_components/site-header";
import { asset } from "@/lib/asset";
import items from "./_catalog.json";

export const metadata = pageMetadata("/templates");

export default function ExamplesIndex() {
  return (
    <div className="flex min-h-screen flex-col bg-fg-grey-50">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12 lg:px-8">
        <div className="flex flex-col gap-10">
          <header className="flex flex-col gap-3">
            <h1 className="wrap-anywhere text-4xl font-bold tracking-fg text-fg-black">React 后台管理系统模板</h1>
            <p className="max-w-3xl text-base leading-7 text-fg-grey-900">
              <Link href="#screens" className="font-medium text-foreground underline underline-offset-4">浏览应用屏幕</Link>，或打开完整模板体验示例流程。需要复用其中的功能时，可从页面组件库安装对应区块，或用 Starter 创建完整项目。
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                className="flex flex-col gap-0 overflow-hidden rounded-3xl bg-background border border-fg-grey-200 hover:border-fg-grey-400 transition-colors"
              >
                <div className="relative aspect-video w-full overflow-hidden border-b border-fg-grey-200 bg-fg-grey-100">
                  <Image
                    src={asset(item.thumbnail)}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover object-top"
                    unoptimized
                  />
                </div>
                <div className="flex flex-col gap-3 p-6">
                  <h2 className="wrap-anywhere text-xl font-bold tracking-fg text-fg-black">{item.title}</h2>
                  <p className="text-sm leading-6 text-fg-grey-700 line-clamp-2">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>

          <ScreenDirectory />

          <section className="grid gap-8 border-t border-fg-grey-200 pt-10 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h2 className="wrap-anywhere text-xl font-bold tracking-fg text-fg-black">两种用法</h2>
              <ul className="ml-5 list-disc space-y-2 text-sm leading-6 text-fg-grey-900">
                <li>
                  复用单个区块时，在<Link href="/blocks" className="text-fg-blue hover:underline">页面组件</Link>里选择可安装的区块，用 <code className="rounded bg-fg-grey-100 px-1.5 py-0.5 font-mono text-xs">npx shadcn add</code> 装进现有的 Next.js 项目，源码归你改。
                </li>
                <li>
                  从零搭建后台可用 <a href="https://github.com/aideui/starter" target="_blank" rel="noreferrer" className="text-fg-blue hover:underline">AideUI Starter</a>，自带登录、角色与菜单权限、PostgreSQL、从 OpenAPI 生成模块和 AideUI Agent。
                </li>
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <h2 className="wrap-anywhere text-xl font-bold tracking-fg text-fg-black">技术栈</h2>
              <ul className="ml-5 list-disc space-y-2 text-sm leading-6 text-fg-grey-900">
                <li>Next.js 16、React 19、Tailwind CSS v4、TypeScript</li>
                <li>组件来自 <Link href="/components/button-link" className="text-fg-blue hover:underline">@aideui/core</Link>，支持浅色和深色模式，主色、圆角、字体可以在<Link href="/docs/theme" className="text-fg-blue hover:underline">主题定制</Link>里换</li>
                <li>配套给 Claude Code、Codex、Cursor 用的<Link href="/docs/ui-for-agents" className="text-fg-blue hover:underline">前端设计 Skill</Link>，让编码助手照着模板的写法加新页面</li>
              </ul>
            </div>
            <div className="flex flex-col gap-3 md:col-span-2">
              <h2 className="wrap-anywhere text-xl font-bold tracking-fg text-fg-black">常见问题</h2>
              <dl className="grid gap-4 text-sm leading-6 md:grid-cols-2">
                <div><dt className="font-semibold text-fg-black">免费吗？能用在商业项目里吗？</dt><dd className="text-fg-grey-900">组件库、页面组件和 AideUI Starter 都是 MIT 协议，可以免费用于商业项目。</dd></div>
                <div><dt className="font-semibold text-fg-black">模板里的数据是真的吗？</dt><dd className="text-fg-grey-900">是演示数据，用来展示页面效果和交互。接自己的接口时，可以参考 AideUI Starter 的模块写法。</dd></div>
                <div><dt className="font-semibold text-fg-black">支持 Vue 吗？</dt><dd className="text-fg-grey-900">不支持，AideUI 只提供 React 版本。</dd></div>
                <div><dt className="font-semibold text-fg-black">和 GitHub 上的开源 admin 模板有什么区别？</dt><dd className="text-fg-grey-900">AideUI 的模板、页面组件和组件是同一套规范，并配有给编码助手的 Skill 和页面检查，新加的页面也能和已有页面保持一致。</dd></div>
              </dl>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
