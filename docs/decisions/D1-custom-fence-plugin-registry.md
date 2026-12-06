---
title: D1 · 链式规则保护与可扩展自定义围栏插件体系
type: decision
status: accepted
updated: 2026-12-06
related:
  - "[[AGENTS]]"
  - "[[ROADMAP]]"
---

# D1：链式规则保护与 `BlockStylerExtension` 自定义围栏注册体系

## 背景
业务项目中直接在 `md.renderer.rules.fence` 里覆写函数，极易与上游专用围栏插件（如 `@tidaltolabs/markdown-echarts`、未来 `mermaid` 插件）发生相互覆盖；同时业务团队需要用简单一致的方式不断引入自定义围栏（例如 `callout`、`kpi-grid`、`mermaid`、`sql` 增强壳）。

## 决定
1. 采用**Core Rule 只读预扫描 + Renderer 规则链式包装 + `BlockStylerRegistry` 注册表**三件套；
2. 对外提供 `BlockStylerExtension` 抽象与 `.use(extension)`、`.registerFence(rule)` API，使任何第三方形态的自定义围栏（包括 `echarts`、`mermaid` 透传或业务卡片渲染器）都可以模块化注册、优先级排序、克隆衍生并在出错时优雅降级回 `prevRule`。

## 理由
- 与其他 `markdown-it` 插件先后注册顺序无关，避免调用顺序陷阱；
- 所有包装属性/标签经容器白名单与 `escapeHtml` / `escapeAttr` 护航，在 `html: false` 下天然防御 XSS 与 DOM 注入。
