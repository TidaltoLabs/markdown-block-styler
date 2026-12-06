import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const [archive] = process.argv.slice(2);
if (!archive) {
  throw new Error("请指定待验证的 npm 压缩包路径");
}

const consumer = mkdtempSync(join(tmpdir(), "markdown-block-styler-consumer-"));
try {
  writeFileSync(join(consumer, "package.json"), '{"private":true,"type":"module"}\n');
  execFileSync("pnpm", ["add", "--ignore-scripts", "markdown-it@^14.3.0", resolve(archive)], {
    cwd: consumer,
    stdio: "inherit"
  });
  execFileSync(process.execPath, ["--input-type=module", "-"], {
    cwd: consumer,
    stdio: ["pipe", "inherit", "inherit"],
    input: `
      import assert from "node:assert/strict";
      import { readFileSync } from "node:fs";
      import MarkdownIt from "markdown-it";
      import {
        BLOCK_STYLER_SANITIZE_ALLOWLIST,
        createBlockStylerRegistry,
        createCodeBlockWrapRule,
        defineFenceExtension,
        markdownBlockStyler,
      } from "@tidaltolabs/markdown-block-styler";

      const registry = createBlockStylerRegistry({
        headings: { slugify: true },
        tables: { autoAlignNumericColumns: true },
        blockquotes: { enableCallouts: true },
        fences: [createCodeBlockWrapRule({ priority: -10 })],
      }).use(
        defineFenceExtension({
          name: "mermaid-host",
          fences: [
            {
              name: "mermaid",
              match: "mermaid",
              priority: 20,
              mode: "render",
              render: (ctx, helpers) =>
                "<div class=\\"mmd\\">" + helpers.escapeHtml(ctx.content) + "</div>",
            },
          ],
        }),
      );

      const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, registry);
      const html = md.render("# 概览\\n\\n> [!NOTE] 提示\\n> 正文\\n\\n\`\`\`mermaid\\nflowchart LR\\n\`\`\`");
      assert.match(html, /class="mmd"/u);
      assert.match(html, /data-callout="note"/u);
      assert.ok(BLOCK_STYLER_SANITIZE_ALLOWLIST.allowedTags.includes("figure"));

      const styles = new URL(import.meta.resolve("@tidaltolabs/markdown-block-styler/styles.css"));
      assert.match(readFileSync(styles, "utf8"), /\\.md-bs-table-wrap/u);
    `
  });
  console.log("已从 npm 压缩包验证 @tidaltolabs/markdown-block-styler 导出、样式、插件挂载与自定义围栏能力");
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
