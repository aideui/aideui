# 页面组件的独立消费测试

从仓库根运行。使用空的临时项目和本地发布包，避免工作区路径映射掩盖缺失的依赖。需要先在仓库安装开发依赖。以下命令适用于 macOS 和 Linux。

```sh
pnpm --filter @aideui/core build
pnpm blocks:check
host=$(mktemp -d)
(cd core && npm pack --ignore-scripts --pack-destination "$host")
node - "$host" <<'JS'
const fs = require("node:fs");
const host = process.argv[2];
const pkg = require("./core/fixtures/next-consumer/package.json");
const tarball = fs.readdirSync(host).find(name => name.endsWith(".tgz"));
pkg.dependencies["@aideui/core"] = "file:./" + tarball;
fs.writeFileSync(host + "/package.json", JSON.stringify(pkg));
JS
(cd "$host" && pnpm install --ignore-scripts)
node scripts/test-block-host.mjs "$host" '^login-form$'
```

最后一个参数是匹配页面组件名称的正则表达式。省略时在同一套消费依赖下运行全部用例。严格隔离时为每个名称分别创建空目录，复制 package.json、锁文件和 tarball，运行 pnpm install --offline --frozen-lockfile --ignore-scripts，再将该目录与单个名称传给测试脚本。只在专用临时目录运行，脚本会写入 cases 下的文件。检查完毕后清理临时项目。

脚本读取 public/r 中的单文件注册表，将 @components/blocks 目标映射到宿主的 components/blocks。在宿主目录分别执行浏览器打包和模拟 DOM 交互。jsdom 和 esbuild 由测试工具提供。带必填参数的组件用注册表示例启动，其他组件另做无参挂载。新增页面组件时，在对应分组添加与 registry 名称一致的测试，覆盖真实操作和结果。静态展示组件可传两组数据断言渲染更新。
