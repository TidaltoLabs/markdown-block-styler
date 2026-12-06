---
title: M01 · 初始工程化版本与多插件共存基准
type: milestone
status: completed
updated: 2026-12-06
related:
  - "[[ROADMAP]]"
  - "[[D1-custom-fence-plugin-registry]]"
---

# M01：@tidaltolabs/markdown-block-styler v0.1.0

## 核心交付与共存保证
- 完整覆盖 Heading / Table / Blockquote(Callout) / 具名 Fence 三模路由 / 基础 Token 钩子；
- 验证与 `@tidaltolabs/markdown-echarts@0.5.2` 正序、反序注册均不互相覆盖，重复 `.use()` 不叠套外壳。

## 验收门禁
- [x] 工程骨架、`styles/block-styler.css`、Apache-2.0 / NOTICE 齐备
- [x] `src/**/*.ts` 逐文件 100% 四项覆盖率全绿
- [x] 共存测试、XSS 注入测试与契约类型测试通过
- [x] `pnpm pack` 独立消费者冒烟通过
