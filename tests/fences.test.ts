import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";

import {
  BLOCK_STYLER_SANITIZE_ALLOWLIST,
  createBlockStylerRegistry,
  createCodeBlockWrapRule,
  createPassthroughFenceRule,
  defineFenceExtension,
  defineFenceRule,
  markdownBlockStyler,
} from "../src/index.js";

describe("fences & custom fence extensions", () => {
  it("支持自定义围栏注册表增删改克隆、优先级调度与 passthrough/wrap/render 三模式", () => {
    const mermaidExtension = defineFenceExtension({
      name: "mermaid-host",
      calloutVariants: {
        summary: { type: "SUMMARY", defaultTitle: "核心摘要" },
      },
      fences: [
        defineFenceRule({
          name: "mermaid-render",
          match: ["mermaid", "mmd"],
          priority: 20,
          mode: "render",
          render: (ctx, helpers) =>
            `<figure${helpers.renderAttrs({
              class: "mermaid-host",
              "data-lang": ctx.lang,
              "data-layout": typeof ctx.meta.flags["layout"] === "string" ? ctx.meta.flags["layout"] : "elk",
            })}><pre>${helpers.escapeHtml(ctx.content)}</pre></figure>`,
        }),
        defineFenceRule({
          name: "diagram-alias",
          match: "diagram",
          priority: 20,
          mode: "passthrough",
        }),
      ],
    });

    const registry = createBlockStylerRegistry({
      allowedWrapperTags: ["figure"],
      fences: [
        createPassthroughFenceRule("echarts", 100, "pass-echarts"),
        {
          name: "static-wrap",
          match: /^json$/u,
          priority: 10,
          mode: "wrap",
          wrapper: { tag: "section", className: "json-box", attrs: { "data-kind": "json" } },
        },
        createCodeBlockWrapRule({ priority: -10, showCopyButton: true }),
      ],
    }).use(mermaidExtension);

    const cloned = registry.clone();
    // 验证：无 calloutVariants 扩展、仅 calloutVariants 扩展、无名围栏、同名覆盖与默认 allowlist
    cloned.use(
      defineFenceExtension({
        name: "variant-only",
        calloutVariants: { audit: { type: "audit", defaultTitle: "审计" } },
      }),
    );
    cloned.use(
      defineFenceExtension({
        name: "fence-only",
        fences: [{ match: "anon-fence", mode: "passthrough" }],
      }),
    );
    cloned.registerFence({ name: "anon-a", match: "anon-a", mode: "passthrough" });
    cloned.registerFence({ name: "anon-a", match: "anon-a", mode: "passthrough" });
    cloned.registerFence({ name: "anon-b", match: "anon-b", mode: "passthrough" });
    expect(createBlockStylerRegistry().getSanitizeAllowlist().allowedTags).toEqual(
      BLOCK_STYLER_SANITIZE_ALLOWLIST.allowedTags,
    );

    cloned.registerFence({
      name: "footer-wrap",
      match: (ctx) => ctx.lang === "yaml",
      priority: 5,
      mode: "wrap",
      wrapper: (_ctx, helpers) => ({
        headerHtml: "<div>HEADER</div>",
        footerHtml: `<div>${helpers.escapeAttr("FOOTER")}</div>`,
      }),
    });

    expect(registry.unregisterFence("pass-echarts")).toBe(true);
    expect(registry.unregisterFence("nonexistent")).toBe(false);
    expect(registry.listFences().map((r) => r.name)).toEqual([
      "mermaid-render",
      "diagram-alias",
      "static-wrap",
      "code-block-wrap",
    ]);
    expect(registry.getSanitizeAllowlist().allowedTags).toEqual(
      BLOCK_STYLER_SANITIZE_ALLOWLIST.allowedTags,
    );

    const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, cloned);
    const out = md.render([
      '```mermaid layout=elk\nflowchart LR\n  A-->B\n```',
      '```sql title="慢查询"\nSELECT 1;\n```',
      "```json\n{}\n```",
      "```yaml\na: 1\n```",
      "```\n无语言代码块\n```",
    ].join("\n\n"));

    expect(out).toContain('class="mermaid-host" data-lang="mermaid" data-layout="elk"');
    expect(out).toContain('<figure data-lang="sql" class="md-bs-fence-wrap">');
    expect(out).toContain('<figure data-lang="text" class="md-bs-fence-wrap">');
    expect(out).toContain("sql · 慢查询");
    expect(out).toContain('class="json-box"');
    expect(out).toContain("<div>HEADER</div>");
    expect(out).toContain("<div>FOOTER</div>");
  });

  it("在无 fence 规则、未命中规则、自定义 renderer 未设 fence、passthrough、render 返回 null 及抛错时安全回退或透传", () => {
    const emptyMd = new MarkdownIt({ html: false }).use(markdownBlockStyler, {});
    expect(emptyMd.render("# 未配置标题规则\n\n```ts\nconst x = 1;\n```")).toContain("<h1>未配置标题规则</h1>");

    const customRenderMd = new MarkdownIt({ html: false });
    customRenderMd.renderer.rules.fence = undefined;
    customRenderMd.use(markdownBlockStyler, {
      fences: [{ match: "pass", mode: "passthrough" }],
    });
    expect(customRenderMd.render("```pass\nplain\n```")).toContain("<code");

    const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      fences: [
        { match: "pass", mode: "passthrough" },
        {
          match: "nullable",
          mode: "render",
          render: () => null,
        },
        {
          match: "safe-err",
          mode: "render",
          onError: "fallback",
          render: () => {
            throw new Error("boom");
          },
        },
        {
          match: "strict-err",
          mode: "render",
          onError: "throw",
          render: () => {
            throw new Error("fatal");
          },
        },
        createCodeBlockWrapRule({
          match: "i18n",
          copyButtonText: "Copy",
          copyAriaLabel: "Copy code",
        }),
        createCodeBlockWrapRule({ match: "plain", showCopyButton: false }),
      ],
    });

    expect(md.render("```pass\nok\n```")).toContain("<pre><code");
    expect(md.render("```nullable\nok\n```")).toContain("<pre><code");
    expect(md.render("```safe-err\nok\n```")).toContain("<pre><code");
    expect(md.render("```unmatched\nok\n```")).toContain("<pre><code");
    expect(md.render("```\nempty\n```")).toContain("<pre><code");
    const i18nHtml = md.render("```i18n\nconsole.log(1)\n```");
    expect(i18nHtml).toContain('aria-label="Copy code">Copy</button>');
    const plain = md.render("```plain\ncode\n```");
    expect(plain).toContain("md-bs-fence-wrap");
    expect(plain).not.toContain("data-copy-code");
    expect(() => md.render("```strict-err\nbad\n```")).toThrow("fatal");
  });
});
