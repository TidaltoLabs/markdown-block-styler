---
title: markdown-block-styler 项目开发规约
type: agents-guide
status: active
updated: 2026-12-06
applies_to: 全仓库
---

# AGENTS.md · markdown-block-styler 开发规约

> 本文件对仓库内所有 Agent 会话具有强制约束力。与用户全局规约叠加生效；冲突时以本文件为准。

---

## 一、项目定位（不可漂移）

为 `markdown-it` 提供**声明式、规则链安全、双端同构、强类型、可扩展自定义围栏**的块级 HTML 结构与样式增强注册表，在严格守住 `html: false` XSS 防线的前提下，同时服务 MorphDoc（预览 / 分页 PDF）与 AI 工作台（Vue / React）。

### 设计公理

1. **绝不踩踏前序或后序规则链** —— 每个 `md.renderer.rules[key]` 都必须先捕获 `prevRule`，未命中或配置 `mode: "passthrough"` 或 `render` 返回 `null`/`undefined` 时必须原样回退 `prevRule`，确保与 `@tidaltolabs/markdown-echarts` 等插件先后注册顺序完全无关。
2. **自定义围栏是一等公民** —— `echarts`、`mermaid`、`callout`、`kpi-grid` 或任意用户自定义块都通过统一的 `FenceRuleConfig` / `BlockStylerExtension` / `createBlockStylerRegistry()` 接入与热组合，绝不写死业务逻辑。
3. **不依赖 `html: true` 生效** —— 所有包装容器、属性、Callout 标题栏、代码块头部栏全部通过内置 `escapeHtml` / `escapeAttr` 与容器标签白名单生成；绝不输出内联 `on*` 事件属性。
4. **重复挂载幂等** —— 多次调用 `md.use(markdownBlockStyler, ...)` 对同一实例不应产生无限套壳，通过实例 Symbol/命名空间防重保护。

---

## 二、技术栈约束（硬性）

| 项 | 规定 | 理由 |
|---|---|---|
| 语言 | TypeScript `^5.9.3`，Node.js ≥ 22，ESM（`"type": "module"`） | 与 MorphDoc / TidaltoLabs 兄弟仓保持一致 |
| 运行时依赖 | **零依赖**（`dependencies` 为空） | 轻量可嵌入任意端，核心只以 `markdown-it` 作 `peerDependencies` |
| 包管理 | `pnpm@11.5.0`（`packageManager` 锁定） | 与主仓及兄弟包统一工具链 |
| 禁止引入 | DOM / 网络 / 文件系统依赖、大型 HTML parser | 保持纯 `markdown-it` Token/Renderer 同构边界 |

---

## 三、测试与覆盖率门禁

| 层级 | 目标 |
|---|---|
| `src/**/*.ts` 全部可执行源码 | **逐文件 100%** 语句、分支、函数及行（`vitest.config.ts` 强制） |
| 共存集成测试 | 与真实 `@tidaltolabs/markdown-echarts` 正/反注册顺序完整跑通 |
| 类型契约 | `tests/types/contracts.ts` 通过 `tsc --noEmit` 严格检查 |
