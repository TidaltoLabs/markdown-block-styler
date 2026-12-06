---
title: markdown-block-styler 演进路线图
type: roadmap
status: active
updated: 2026-12-06
related:
  - "[[AGENTS]]"
  - "[[CHANGELOG]]"
  - "[[M01-initial-release]]"
---

# ROADMAP · @tidaltolabs/markdown-block-styler

## 当前版本与里程碑状态

| 里程碑 | 目标版本 | 状态 | 核心交付 |
|---|---|---|---|
| [[M01-initial-release]] | `0.1.0` | `completed` | `FenceRuleConfig` 具名围栏三模路由（`passthrough`/`wrap`/`render`）、`BlockStylerExtension` 插件扩展体系、Heading/Table/Callout 增强、XSS 防线与 `styles.css` |
| M02 内置高阶块预设 | `0.2.0` | `planned` | 按需提供官方可选 Callout 图标预设与常见 DSL 围栏适配拓展包 |

## 决策索引

- [[D1-custom-fence-plugin-registry]]：链式保护与可扩展自定义围栏插件注册机制
