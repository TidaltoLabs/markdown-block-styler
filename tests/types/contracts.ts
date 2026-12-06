import MarkdownIt from "markdown-it";
import type {
  BlockStylerExtension,
  BlockStylerRegistry,
  FenceRuleConfig,
  SanitizeAllowlist,
} from "../../src/index.js";
import {
  createBlockStylerRegistry,
  createCodeBlockWrapRule,
  createPassthroughFenceRule,
  defineFenceExtension,
  defineFenceRule,
  markdownBlockStyler,
} from "../../src/index.js";

const mermaidRule: FenceRuleConfig = defineFenceRule({
  name: "mermaid",
  match: ["mermaid", "mmd"],
  priority: 50,
  mode: "render",
  render: (ctx, helpers) => `<pre class="mermaid">${helpers.escapeHtml(ctx.content)}</pre>`,
});

const extension: BlockStylerExtension = defineFenceExtension({
  name: "custom-blocks",
  fences: [mermaidRule],
});

const registry: BlockStylerRegistry = createBlockStylerRegistry({
  headings: { slugify: true },
  tables: { wrapContainer: true },
  fences: [createPassthroughFenceRule("echarts"), createCodeBlockWrapRule()],
}).use(extension);

const allowlist: SanitizeAllowlist = registry.getSanitizeAllowlist();
void allowlist;

const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, registry);
void md;
