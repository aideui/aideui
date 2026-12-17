# 导出可独立构建的模板项目

先用 `node skills/aideui-skill/scripts/get-template.mjs crm-template/customers` 查看单页源码及其引用。导出可运行的 CRM 项目时，保留父布局、数据提供器、共用表单、样式及跨目录 Block。例如客户页的 `CrmMetricCard` 来自 `blocks/crm-summary/crm-summary.tsx`。

## 选择项目

在已安装开发依赖的 AideUI 源码仓库根目录执行。若使用安装在其他位置的 Skill，请设置 `AIDEUI_REPO_DIR` 指向同一份源码仓库，并使用对应脚本的实际路径。项目模式依赖本地源码、TypeScript 和 tar。执行下列命令只打印依赖清单。

```sh
node skills/aideui-skill/scripts/get-template.mjs --project crm-template
```

| 项目参数 | 推荐入口 |
|---|---|
| crm-template | /templates/crm-template/customers |
| ecommerce | /templates/ecommerce/orders |
| finance-template | /templates/finance-template/invoices |
| project-template | /templates/project-template/overview |
| business | /templates/business/customers |
| micellaneous-template | /templates/micellaneous-template/files |
| task-board | /templates/task-board/projects |
| ai-chat | /templates/ai-chat/projects/website |

## 创建空白项目

示例适用于 macOS 或 Linux，使用 Node.js 22 和 pnpm。保留现有项目中的文件，另选空目录。先等 Core 构建完成，再打包同一工作区的本地版本。不要使用只有相同版本号但缺少新接口的旧包。

```sh
set -e
work=$(mktemp -d)
pnpm core:build
archive=$(cd core && npm pack --silent --ignore-scripts --pack-destination "$work")
node skills/aideui-skill/scripts/get-template.mjs --project crm-template \
  --out-dir "$work/customer-project" --core-tarball "$work/$archive"
(cd "$work/customer-project" && pnpm install && pnpm build)
node scripts/test-template-delivery.mjs "$work/customer-project"
(cd "$work/customer-project" && pnpm start)
```

打开终端提示的本地站点，并输入对应的推荐入口。项目保留原路由，根路径未配置首页。测试脚本在仓库运行，使用宿主安装的依赖、jsdom 和模拟的 Next 导航验证一条业务交互。

生成的 `template-manifest.json` 列出页面、源码文件、静态资源、源码中的外部地址来源、样式入口和直接依赖版本。公共组件和图标取自随项目复制的 `aideui-core.tgz`。运行安装命令后应保留生成的锁文件。动态图片路径按资源目录复制，外链头像等资源仍依赖网络。模板沿用示例数据及原本的本地保存规则，登录、上传和 AI 对话等功能需要另接真实服务。独立 Starter 的后端和部署不随模板导出。
