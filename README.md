# @tidaltolabs/markdown-block-styler

`markdown-it` 声明式块级渲染注册表与**可扩展自定义围栏**插件：统一增强 **标题（Heading）**、**表格（Table）**、**提示块（Callout）** 与 **自定义围栏（Fence：`passthrough` / `wrap` / `render`）**，同时零侵入保留既有 `markdown-it` 插件链（如 `@tidaltolabs/markdown-echarts`）及 `html: false` XSS 防线。

## 核心特性

- **一等公民自定义围栏扩展（`createBlockStylerRegistry` / `defineFenceRule` / `defineFenceExtension`）**：
  - `mode: "passthrough"`：无损放行给已注册的前序/专用插件（例如 `echarts`、`mermaid` 专有渲染插件）；
  - `mode: "wrap"`：先调用原 `prevRule`（如代码高亮），再安全包裹外层语义容器与顶部语言/文件名/复制按钮头部栏；
  - `mode: "render"`：完全自定义非标围栏 HTML（例如 `kpi-card`、`sql-preview`、`mermaid` 服务端静态宿主容器），支持优先级排序与返回 `null` / 异常自动安全降级回 `prevRule`。
- **插件注册顺序无关 & 幂等防重**：严格保留每个规则的 `prevRule`，先 `.use(markdownItECharts)` 再 `.use(markdownBlockStyler)` 或反序注册效果完全一致。
- **标题 / 表格 / Callout 一站式结构化**：支持标题自动去重 `slug` 与装饰锚点、表格滚动容器与 ID/编号/年份列排除的纯数值右对齐、GitHub/Obsidian 风格 `[!NOTE]` / `[!WARNING]` 等 Callout 解析。
- **严格安全沙箱**：全程无需开启 `html: true`，内置 `escapeHtml` / `escapeAttr` 与容器标签白名单，禁用内联 `on*` 事件属性，并导出 `BLOCK_STYLER_SANITIZE_ALLOWLIST` 供 `sanitize-html` 使用。

## 快速上手

```ts
import MarkdownIt from "markdown-it";
import { markdownItECharts } from "@tidaltolabs/markdown-echarts";
import {
  createBlockStylerRegistry,
  createCodeBlockWrapRule,
  createPassthroughFenceRule,
  defineFenceExtension,
  markdownBlockStyler,
} from "@tidaltolabs/markdown-block-styler";
import "@tidaltolabs/markdown-block-styler/styles.css";

// 可封装复用的自定义围栏扩展（如 Mermaid 容器或自定义 KPI 卡片）
const mermaidHostExtension = defineFenceExtension({
  name: "mermaid-host",
  fences: [
    {
      name: "mermaid-card",
      match: ["mermaid", "mmd"],
      priority: 50,
      mode: "render",
      render: (ctx, helpers) =>
        `<figure${helpers.renderAttrs({
          class: "mermaid-host",
          "data-layout": String(ctx.meta.flags["layout"] ?? "elk"),
        })}><pre class="mermaid">${helpers.escapeHtml(ctx.content)}</pre></figure>`,
    },
  ],
});

const registry = createBlockStylerRegistry({
  headings: { levels: [1, 2, 3], slugify: true },
  tables: { wrapContainer: true, autoAlignNumericColumns: true },
  blockquotes: { enableCallouts: true, extractTitleElement: true },
  fences: [
    createPassthroughFenceRule(["echarts"], 100),
    createCodeBlockWrapRule({ showCopyButton: true, priority: -10 }),
  ],
}).use(mermaidHostExtension);

const md = new MarkdownIt({ html: false, breaks: true })
  .use(markdownItECharts)
  .use(markdownBlockStyler, registry);
```

## 工程门禁命令

```bash
pnpm run typecheck      # 严格 TS 编译检查与契约类型测试
pnpm run test:coverage  # vitest 逐文件 100% 覆盖率门禁
pnpm run build          # 产出 ESM JS 与 .d.ts 声明
pnpm run verify         # 依次执行以上三项全量门禁
```
