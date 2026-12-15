# markdown-block-styler 跨仓对接与集成指南

`@tidaltolabs/markdown-block-styler` 用于静态或流式 HTML 渲染管线中（既用于浏览器工作台，也用于 `markdown-document` 与 `paging-pdf` 服务端排版前段）。

---

## 1. 上下游协作关系

```mermaid
flowchart LR
    MS["@tidaltolabs/markdown-stream (Markdown 流式段)"] --> BS["markdown-it + @tidaltolabs/markdown-block-styler"]
    EC["@tidaltolabs/markdown-echarts (markdownItECharts)"] -- "passthrough 放行共存" --> BS
    BS -- "BLOCK_STYLER_SANITIZE_ALLOWLIST" --> Doc["@tidaltolabs/markdown-document (XSS 消毒 + 主题包装)"]
    BS -- "styles.css 样式变量" --> PDF["@tidaltolabs/paging-pdf / morphdoc-server"]
```

---

## 2. 重点接入约定

1. **与 `@tidaltolabs/markdown-echarts` 共存防覆盖**：
   - 在 `createBlockStylerRegistry({ fences: [...] })` 中务必为 `echarts` 围栏注册高于普通代码块包装规则的 `createPassthroughFenceRule(["echarts"], 100)`；无论 `.use(markdownItECharts)` 与 `.use(markdownBlockStyler)` 注册先后顺序如何，`echarts` 围栏都不会被代码盒包裹破坏 DOM 协议。
2. **与 `@tidaltolabs/markdown-document` XSS 白名单融合**：
   - `markdown-document` 内部使用 `sanitize-html` 时，可直接合并导入 `BLOCK_STYLER_SANITIZE_ALLOWLIST`，确保表格的 `.md-bs-table-wrap`、`data-rows`/`data-callout` 等自定义类名与安全属性不被剥除，同时保留零脚本防线。
3. **浏览器与打印分页样式一致性**：
   - 通过导入 `@tidaltolabs/markdown-block-styler/styles.css` 即可获齐全套 Callout 配色与响应式滚动表格容器样式；在主题包中可通过覆写 CSS 变量定制字体与边框色调。
