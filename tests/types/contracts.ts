import MarkdownIt from "markdown-it";
import type {
  BlockStylerExtension,
  BlockStylerRegistry,
  FenceRuleConfig,
  SanitizeAllowlist,
} from "../../src/index.js";
import {
  BLOCK_STYLER_CSS,
  createBlockStylerRegistry,
  createCodeBlockWrapRule,
  createPassthroughFenceRule,
  defineFenceExtension,
  defineFenceRule,
  markdownBlockStyler,
} from "../../src/index.js";
import { BLOCK_STYLER_CSS as subPathStylesCss } from "../../src/generated/styles.js";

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

const cssStringCheck: string = BLOCK_STYLER_CSS;
const subPathCssCheck: string = subPathStylesCss;
void cssStringCheck;
void subPathCssCheck;

const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, registry);
void md;
