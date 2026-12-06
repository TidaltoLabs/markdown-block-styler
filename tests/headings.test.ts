import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";

import { markdownBlockStyler } from "../src/index.js";

describe("headings & base tokens", () => {
  it("支持多规则过滤级别、动态类名与属性、去重 slug 及前后装饰插槽", () => {
    const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      headings: [
        {
          levels: [1, 2],
          className: (ctx) => `heading-lvl-${ctx.level}`,
          attrs: (ctx) => ({ "data-title-len": ctx.text.length }),
          slugify: true,
          prependHtml: (ctx, h) => {
            void h.renderDefault();
            return `<span class="dot">${h.escapeHtml(String(ctx.level))}</span>`;
          },
          appendHtml: (ctx, h) => {
            void h.renderDefault();
            return `<a class="md-bs-heading-anchor" href="#${h.escapeAttr(ctx.token.tag)}">#</a>`;
          },
        },
        {
          levels: [3],
          className: "sub-heading",
          attrs: { "data-sub": true, onclick: "evil()", hidden: false },
          slugify: (text, index) => `sec-${index}-${text.slice(0, 4)}`,
        },
      ],
      tokens: {
        hr: { className: "md-bs-divider", attrs: { "data-role": "sep" } },
        bullet_list_open: { className: "   " },
      },
    });

    const html = md.render(
      [
        "# 概览",
        "## 概览",
        "### `代码` *强调*",
        "#### 未命中级别",
        "---",
        "- 列表项",
      ].join("\n\n"),
    );

    expect(html).toContain('id="概览"');
    expect(html).toContain('id="概览-1"');
    expect(html).toContain('class="heading-lvl-1"');
    expect(html).toContain('class="dot">1</span>');
    expect(html).toContain('class="sub-heading"');
    expect(html).toContain('data-sub=""');
    expect(html).toContain("<h4>未命中级别</h4>");
    expect(html).toContain('<hr class="md-bs-divider" data-role="sep"');
  });

  it("兼容单条对象配置、未启用表格/引用与 tokens.hr 透传、空白标题 fallback slug 与非对象 env", () => {
    const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      headings: { slugify: true },
      tokens: {},
    });
    const html = md.render("# !!!\n\n---\n\n> 普通引用\n\n| A |\n| --- |\n| 1 |", "not-an-object" as never);
    expect(html).toContain('id="section"');
    expect(html).toContain("<hr>");
    expect(html).toContain("<blockquote>");
    expect(html).toContain("<table>");
  });
});
