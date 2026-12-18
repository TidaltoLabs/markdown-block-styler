import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";

import { markdownBlockStyler } from "../src/index.js";
import { BLOCK_STYLER_CSS } from "../src/generated/styles.js";

describe("blockquotes & callouts", () => {
  it("识别 5 类标准与自定义 Callout 并转义恶意标题，同时保留普通 blockquote 不变（TC-05）", () => {
    const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      blockquotes: {
        enableCallouts: true,
        defaultClassName: "plain-quote",
        variants: {
          tip: { type: "TIP", defaultTitle: "最佳实践", className: "extra-tip" },
          customkey: { type: "", defaultTitle: "兜底键名" },
        },
      },
    });

    const out = md.render([
      "> [!WARNING] \"><script>alert(1)</script>",
      "> 第二行正文",
      "",
      "> [!NOTE]",
      "> 默认标题",
      "",
      "> [!UNKNOWN_TYPE] 普通文本",
      "> 保持普通引用",
      "",
      "> - 列表首段普通引用",
      "",
      "> > 嵌套普通引用",
    ].join("\n"));

    expect(out).toContain('data-callout="warning"');
    expect(out).toContain('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(out).not.toContain("<script>");
    expect(out).toContain('<div class="md-bs-callout-title">提示</div>');
    expect(out).toContain('<blockquote class="plain-quote">');
  });

  it("支持保留原始标记标题（extractTitleElement: false）及关闭 callouts", () => {
    const mdNoExtract = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      blockquotes: { enableCallouts: true, extractTitleElement: false },
    });
    const out1 = mdNoExtract.render("> [!CAUTION] 小心");
    expect(out1).toContain('data-callout="caution"');
    expect(out1).not.toContain("md-bs-callout-title");

    const mdOff = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      blockquotes: { enableCallouts: false },
    });
    const out2 = mdOff.render("> [!NOTE] 单行提示");
    expect(out2).not.toContain("data-callout");
  });

  it("Callout 与变体规则具备 >= 0,2,0 选择器优先级（严格高于主题 blockquote 0,1,1 规则）", () => {
    const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const rawCss = readFileSync(path.join(repoRoot, "styles/block-styler.css"), "utf8");

    for (const cssText of [rawCss, BLOCK_STYLER_CSS]) {
      expect(cssText).toContain(".md-bs-callout.md-bs-callout {");
      for (const variant of ["tip", "important", "warning", "caution"]) {
        expect(cssText).toContain(`.md-bs-callout.md-bs-callout[data-callout="${variant}"] {`);
      }
      // 严禁残留裸单类规则，防止被主题 `[data-theme="..."] blockquote` (0,1,1) 覆盖
      expect(cssText).not.toMatch(/(^|\n)\.md-bs-callout(\[data-callout=[^\]]+\])?\s*\{/m);
    }
  });
});
