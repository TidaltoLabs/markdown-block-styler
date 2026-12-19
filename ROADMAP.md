---
title: markdown-block-styler 演进路线图
type: roadmap
status: active
updated: 2026-12-19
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
| 锁步演进与样式优先级收口 | `0.6.0`–`0.8.1` | `completed` | 纳入 `markdown-kit` 全 14 仓锁步发版（当前基线 **`0.8.1`**），补齐 `.md-bs-callout` 选择器优先级至 `(0,2,1)` 并声明 `"sideEffects"` |

## 决策索引

- [[D1-custom-fence-plugin-registry]]：链式保护与可扩展自定义围栏插件注册机制
