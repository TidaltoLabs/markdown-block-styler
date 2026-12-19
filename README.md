# @tidaltolabs/markdown-block-styler

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

`markdown-it` 声明式块级渲染注册表与**可扩展自定义围栏**插件（当前锁步版本 `0.8.1`）：统一增强 **标题（Heading）**、**表格（Table）**、**提示块（Callout `[!NOTE]` 等）** 与 **自定义围栏（Fence：`passthrough` / `wrap` / `render`）**，同时零侵入保留既有 `markdown-it` 插件链与 `html: false` XSS 防线。

## 核心特性

- **三种模式无缝处理自定义围栏（`createBlockStylerRegistry` / `defineFenceRule` / `defineFenceExtension`）**：
  - `mode: "passthrough"`：无损放行给已注册的前序/专用插件（例如 `@tidaltolabs/markdown-echarts`）；
  - `mode: "wrap"`：保留原有高亮输出结果（`prevRule`），外层包裹带语言标签、标题头部和复制触发按钮的安全容器；
  - `mode: "render"`：完全接管非标围栏 HTML（例如 `mermaid` 容器、`kpi-card`、`sql-preview`），按 `priority` 优先级调度且当返回 `null` 或抛异常时自动安全回退原规则。
- **插件注册顺序无关 & 幂等安全**：严格接力保存 `prevRule`，`.use(markdownItECharts).use(markdownBlockStyler)` 与反序注册等价。
- **结构化表格、标题锚点与 Callout**：支持表头排序/数字右对齐（自动剔除 ID/编号/年份列）、标题唯一 `slug` 去重、`[!NOTE]` / `[!TIP]` / `[!WARNING]` 等提示块。
- **零 `html: true` 与配套白名单**：导出 `BLOCK_STYLER_SANITIZE_ALLOWLIST` 供下游 `sanitize-html` 使用。

## 安装

```bash
pnpm add @tidaltolabs/markdown-block-styler markdown-it
```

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

## 文档导航

- [完整 API、样式变量与扩展参考](docs/api-reference.md)
- [跨仓对接与集成指南](docs/integration.md)
- [围栏注册表架构决策](docs/decisions/D1-custom-fence-plugin-registry.md)

## 本地验证

```bash
pnpm run verify   # typecheck + test:coverage (100% gate) + build
```

## 开源协议

[Apache-2.0](LICENSE)
