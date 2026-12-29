# 安装与运行

KomaYomi 既可以作为**由本地 Node 服务器支撑的浏览器应用**运行，也可以作为 **Electron 桌面窗口**运行。两者使用同一套服务器代码和同一个数据目录。

## 它解决什么问题

你希望应用跑在自己的机器上，读取自己的目录，不需要账号，也不上传任何东西。这一页带你从全新克隆走到第一次打开页面，并说明桌面打包版与浏览器开发服务器的区别。

## 环境要求

- **Node.js 20 或更高版本**（服务器 bundle 按 Node 20 构建；仓库的开发环境用的是 Node 22+）。
- npm（随 Node 一起提供）。
- 可选：Electron 相关依赖会随 `npm install` 一起安装。

没有托管服务，也不需要账号。应用只监听 `127.0.0.1`。

## 安装

在仓库根目录执行：

```bash:no-line-numbers
npm install
```

## 以开发模式运行

```bash:no-line-numbers
npm run dev
```

这会在 `http://127.0.0.1:5173` 上启动 Vite（如果 5173 被占用，端口可能会变化）。API 由 Vite 中间件插件提供，因此不需要启动第二个进程。

## 以桌面应用运行

```bash:no-line-numbers
npm run desktop
```

该命令做三件事：

1. `npm run build` —— 类型检查并把前端构建到 `dist/`。
2. `npm run server:build` —— 用 esbuild 把服务器打包为 `dist-server/app.mjs`。
3. `electron .` —— 打开一个窗口，从本地 HTTP 服务器加载打包好的静态文件。

桌面版数据目录：

- 从源码运行（`npm run desktop`）时，使用仓库文件夹，`raw/`、`data/` 和 `exports/` 与代码放在一起。
- 打包版默认使用 Electron `userData` 目录内的 `library` 文件夹，并在首次启动时让你选择文件夹。
- `Ctrl+Shift+D` 可切换数据目录（需要重启）。
- 环境变量 `MANGA_DATA_DIR` 会覆盖数据目录。
- `MANGA_PORT` 固定内部端口；否则会选择一个空闲端。

## 打包桌面应用

仓库包含 `electron-builder.yml` 和两个打包脚本：

```bash:no-line-numbers
npm run dist:win   # Windows x64：在 release/ 下生成 NSIS 安装程序和便携版 .exe
npm run dist:dir   # 在 release/ 下生成未打包的应用，适合快速冒烟测试
```

`dist:win` 会先构建前端和打包后的服务器，然后用 electron-builder 同时生成 `nsis` 和 `portable` 两种目标。产物命名为 `KomaYomi-<version>-<arch>.exe` 和 `KomaYomi-<version>-portable.exe`。

包内包含的内容：

- 只有 `dist/`、`dist-server/`、`electron/` 和 `package.json` —— 不会附带 `node_modules`。
- `raw/`、`data/` 和 `exports/` **不会**被打包。打包版会在首次启动时要求选择图库文件夹，并记住该选择。

当前限制：

- 唯一配置的目标是 Windows x64；没有 macOS 或 Linux 打包。
- 安装程序未签名，因此 Windows SmartScreen 可能在首次启动时给出警告。
- 本仓库还没有完整走过一次打包流程；第一次运行 `npm run dist:win` 的产物，请当作**未经验证**，测过再信。
- 没有自动更新通道。

## 浏览器加载与离线使用

阅读视图和工具弹窗会在打开时加载。加载失败时，检查与 KomaYomi 的连接，再点击 **重试**。

生产版的 PWA 服务工作线程（Service Worker）成功安装后，浏览器会缓存全部阅读和工具脚本，包括从未打开过的视图。调用 API、读取原图和缩略图仍需连接本地 KomaYomi 服务。`npm run dev` 不启用这项缓存。

## 构建产物

| 命令 | 产物 | 用途 |
| --- | --- | --- |
| `npm run build` | `dist/` | 静态前端。 |
| `npm run server:build` | `dist-server/app.mjs` | Electron 使用的打包 Node 服务器。 |
| `npm run dist:dir` | `release/` | 用于冒烟测试的未打包 Electron 应用。 |
| `npm run dist:win` | `release/` | Windows x64 NSIS 安装程序与便携版 `.exe`（尚未验证）。 |
| `npm run preview` | — | 用 Vite preview 提供构建后的前端。API 中间件只有开发服务器才有；要用 API，请启动桌面应用或 `npm run dev`。 |
| `npm run typecheck` | — | TypeScript 项目检查。 |

## 数据目录结构

```text
raw/                       # your images (gitignored)
  <volume>/<language>/<chapter>/01.jpg
data/
  pages/<volume>/<chapter>/0.json     # one page JSON, 0-based index
  templates/                          # panel templates and export templates
  presets/                            # alignment presets
  layouts/*.json                      # declarative layout templates
  library.json                        # manual language-directory mapping
  cache/thumbs/                       # thumbnail cache (safe to delete)
  backups/                            # project import backups (gitignored)
exports/                   # generated HTML, PNG, backups, .mnproj (gitignored)
```

`npm run dev` 通过 `/raw/...` 提供图片，通过 `/exports/...` 提供生成的文件；这两个文件夹都不会被暴露为静态目录列表。

<figure class="shot">
  <img src="/assets/screenshots/settings.webp" alt="设置对话框：标注工具显示范围，以及缩略图、导出临时文件、远端图片缓存与自动分格结果的清理按钮">
  <figcaption>设置：清理缩略图、导出临时文件、远端图片缓存和自动分格结果。清除缓存不影响笔记、标注和对齐；清除分格会按提示保留笔记与批注。</figcaption>
</figure>

## 端口与主机

- 开发界面：`127.0.0.1:5173`。
- 文档站点（本站）：从 `docs/` 启动时为 `127.0.0.1:5174`。
- Electron 窗口连接一个临时的 localhost 端口。

<figure class="shot">
  <img src="/assets/screenshots/first-launch-empty.webp" alt="首次启动的空图库：侧栏提示添加漫画，主区域是六步导览与“打开内置演示”入口">
  <figcaption>首次启动时图库为空：除了导入、新建和打开工程，还可以直接“打开内置演示”——它解包随应用附带的示例工程的副本，原文件不会被改动。</figcaption>
</figure>

## 首次运行

1. 按 `raw/<volume>/<ja|zh|en>/<chapter>/<pages>` 的结构，至少把一个卷放到 `raw/` 下。
2. 打开应用。侧边栏会列出卷和话。
3. 选择一页。首次打开时该页会被自动检测并保存。
4. 如果某个语言文件夹未被识别，打开卷设置手动映射目录。
5. 点击顶栏的**关于**按钮，确认版本和当前数据目录，然后再去反馈问题。

<figure class="shot">
  <img src="/assets/screenshots/about-dialog.webp" alt="关于对话框：KomaYomi 版本、构建信息与数据目录路径">
  <figcaption>关于对话框。反馈问题时，版本号和数据目录是首先需要说明的两项信息。</figcaption>
</figure>

命名规则以及扫描器接受的语言别名，请参见[图库与导入](/zh/guide/gallery)。

## 常见坑

- **5173 端口被占用。** Vite 会顺延到下一个空闲端口，请以终端打印的地址为准，不要默认还是 5173。
- **侧边栏是空的。** `raw/` 下没有卷，或者文件夹名没被识别。参见[图库与导入](/zh/guide/gallery)。
- **打包版启动后要求选择文件夹。** 这是正常的：安装包不附带 `raw/`、`data/` 和 `exports/`。
- **桌面窗口里改了目录却没生效。** 用 `Ctrl+Shift+D` 切换数据目录后必须重启，切换不是实时的。
- **`npm run preview` 里没有 API。** 该中间件只存在于开发服务器和桌面版，预览模式下页面加载不了图片。
- **`dist:win` 尚未验证。** 第一次打包请当作冒烟测试，并在干净机器上记录安装器的实际行为。

## 文档站点

文档位于 `docs/`，有自己独立的依赖：

```bash
cd docs
npm install
npm run docs:dev     # http://127.0.0.1:5174
npm run docs:build   # static output in docs/.vitepress/dist
npm run docs:preview # preview the production build
```

在仓库根目录也可以使用 `npm --prefix docs run docs:dev`。
