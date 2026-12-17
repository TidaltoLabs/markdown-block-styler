import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { markdownItECharts } from "@tidaltolabs/markdown-echarts";
import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";

import {
  BLOCK_STYLER_CSS,
  createBlockStylerRegistry,
  createCodeBlockWrapRule,
  createPassthroughFenceRule,
  markdownBlockStyler,
} from "../src/index.js";
import defaultCss, { BLOCK_STYLER_CSS as subPathCss } from "../src/generated/styles.js";

describe("co-existence & idempotency (@tidaltolabs/markdown-echarts 共存测试)", () => {
  const sampleDoc = [
    '# 业务运行月报 <img onerror="alert(1)">',
    "",
    "```echarts",
    "version: 1",
    "option:",
    "  series:",
    "    - type: bar",
    "      data: [10, 20]",
    "```",
    "",
    "```sql",
    "SELECT count(*) FROM metrics;",
    "```",
  ].join("\n");

  it("TC-01: 与 markdownItECharts 先后注册顺序完全无关，均保持 ECharts 透传且 SQL 包壳", () => {
    const makeRegistry = () =>
      createBlockStylerRegistry({
        headings: { slugify: true },
        fences: [
          createPassthroughFenceRule("echarts", 100),
          createCodeBlockWrapRule({ priority: -10 }),
        ],
      });

    const mdEchartsFirst = new MarkdownIt({ html: false })
      .use(markdownItECharts)
      .use(markdownBlockStyler, makeRegistry());

    const mdStylerFirst = new MarkdownIt({ html: false })
      .use(markdownBlockStyler, makeRegistry())
      .use(markdownItECharts);

    const html1 = mdEchartsFirst.render(sampleDoc);
    const html2 = mdStylerFirst.render(sampleDoc);

    expect(html1).toBe(html2);
    expect(html1).toContain("md-echarts");
    expect(html1).not.toContain('<figure data-lang="echarts" class="md-bs-fence-wrap"');
    expect(html1).toContain('<figure data-lang="sql" class="md-bs-fence-wrap"');
    expect(html1).toContain("&lt;img onerror=");
  });

  it("同一 markdown-it 实例重复挂载 markdownBlockStyler 幂等更新配置而不叠套", () => {
    const md = new MarkdownIt({ html: false })
      .use(markdownBlockStyler, { tables: { wrapContainer: true } })
      .use(markdownBlockStyler, {
        tables: { wrapContainer: { tag: "section", className: "updated-wrap" } },
      });

    const out = md.render("| Col |\n| --- |\n| 1 |");
    expect(out.match(/updated-wrap/gu)?.length).toBe(1);
    expect(out).not.toContain("md-bs-table-wrap");
  });

  it("纯 ESM BLOCK_STYLER_CSS 与 styles/block-styler.css 完全同源且包含 .md-bs-callout 与高优先级结构复位规则", () => {
    const rawCssPath = join(fileURLToPath(new URL("..", import.meta.url)), "styles", "block-styler.css");
    const rawCss = readFileSync(rawCssPath, "utf8");
    expect(BLOCK_STYLER_CSS.length).toBeGreaterThan(0);
    expect(BLOCK_STYLER_CSS).toContain(".md-bs-callout");
    expect(BLOCK_STYLER_CSS).toContain("a.md-bs-heading-anchor.md-bs-heading-anchor");
    expect(BLOCK_STYLER_CSS).toContain(".md-bs-table-wrap.md-bs-table-wrap table");
    expect(BLOCK_STYLER_CSS).toContain(".md-bs-fence-wrap.md-bs-fence-wrap pre");
    expect(BLOCK_STYLER_CSS).toContain("border: 0;");
    expect(BLOCK_STYLER_CSS).toBe(rawCss);
    expect(subPathCss).toBe(BLOCK_STYLER_CSS);
    expect(defaultCss).toBe(BLOCK_STYLER_CSS);
  });
});
