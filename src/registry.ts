import { buildCalloutVariantMap } from "./callout-analyzer.js";
import type {
  BlockStylerExtension,
  BlockStylerPluginOptions,
  BlockStylerRegistry,
  CalloutVariant,
  FenceMatcher,
  FenceRuleConfig,
  PassthroughFenceRule,
  SanitizeAllowlist,
  WrapFenceRule,
} from "./types.js";

/** 供宿主 `sanitize-html` 消费的标准放行标签与语义属性清单 */
export const BLOCK_STYLER_SANITIZE_ALLOWLIST: SanitizeAllowlist = {
  allowedTags: ["div", "section", "figure", "figcaption", "article", "aside", "header", "span", "button"],
  allowedAttributes: {
    "*": [
      "class",
      "id",
      "data-lang",
      "data-rows",
      "data-cols",
      "data-align",
      "data-callout",
      "data-heading-level",
      "data-copy-code",
    ],
    a: ["href", "target", "rel", "aria-label"],
    button: ["type", "aria-label", "data-copy-code"],
  },
};

/** 声明强类型具名围栏规则的辅助函数 */
export function defineFenceRule<T extends FenceRuleConfig>(rule: T): T {
  return rule;
}

/** 声明模块化自定义围栏扩展的辅助函数（支持同时扩展 fences 与 Callout 变体） */
export function defineFenceExtension(extension: BlockStylerExtension): BlockStylerExtension {
  return extension;
}

/** 快速创建 `passthrough` 透传围栏规则（用于确保 `echarts`/`mermaid` 等专用插件不被代码块包装壳劫持） */
export function createPassthroughFenceRule(
  match: FenceMatcher,
  priority = 100,
  name = "passthrough-custom",
): PassthroughFenceRule {
  return {
    name,
    match,
    priority,
    mode: "passthrough",
  };
}

/** 快速创建统一代码块增强包装规则（自动带语言标头与事件委托用 `data-copy-code` 按钮） */
export function createCodeBlockWrapRule(options: {
  match?: FenceMatcher;
  priority?: number;
  name?: string;
  showCopyButton?: boolean;
  copyButtonText?: string;
  copyAriaLabel?: string;
  className?: string;
} = {}): WrapFenceRule {
  const showCopy = options.showCopyButton ?? true;
  return {
    name: options.name ?? "code-block-wrap",
    match: options.match ?? (() => true),
    priority: options.priority ?? -100,
    mode: "wrap",
    wrapper: (ctx, helpers) => {
      const langLabel = helpers.escapeHtml(ctx.lang || "text");
      const titleText =
        typeof ctx.meta.flags["title"] === "string"
          ? ` · ${helpers.escapeHtml(ctx.meta.flags["title"])}`
          : "";
      const copyLabel = helpers.escapeHtml(options.copyButtonText ?? "复制");
      const ariaAttr = options.copyAriaLabel
        ? ` aria-label="${helpers.escapeAttr(options.copyAriaLabel)}"`
        : "";
      const copyBtn = showCopy
        ? `<button type="button" class="md-bs-fence-copy" data-copy-code="true"${ariaAttr}>${copyLabel}</button>`
        : "";
      return {
        tag: "figure",
        className: options.className ?? "md-bs-fence-wrap",
        attrs: { "data-lang": ctx.lang || "text" },
        headerHtml: `<figcaption class="md-bs-fence-header"><span class="md-bs-fence-lang">${langLabel}${titleText}</span>${copyBtn}</figcaption>`,
      };
    },
  };
}

interface InternalFenceEntry {
  key: string;
  order: number;
  rule: FenceRuleConfig;
}

/** 按优先级降序 + 注册顺序排序具名围栏规则 */
export function sortFenceRules(entries: readonly FenceRuleConfig[]): FenceRuleConfig[] {
  return [...entries]
    .map((rule, idx) => ({ rule, idx }))
    .sort((a, b) => {
      const pa = a.rule.priority ?? 0;
      const pb = b.rule.priority ?? 0;
      if (pb !== pa) return pb - pa;
      return a.idx - b.idx;
    })
    .map((item) => item.rule);
}

/**
 * 构建可组合、可克隆、支持 `.use(extension)` 动态加载自定义围栏插件的 BlockStyler 注册表。
 */
export function createBlockStylerRegistry(
  initial: BlockStylerPluginOptions = {},
): BlockStylerRegistry {
  const fenceEntries = new Map<string, InternalFenceEntry>();
  let sequence = 0;

  const customVariants: Record<string, CalloutVariant> = initial.blockquotes?.variants
    ? { ...initial.blockquotes.variants }
    : {};

  const insertFence = (rule: FenceRuleConfig): void => {
    const seq = sequence++;
    const key = rule.name?.trim() || `__anon_${seq}`;
    const existing = fenceEntries.get(key);
    fenceEntries.set(key, {
      key,
      order: existing ? existing.order : seq,
      rule,
    });
  };

  if (initial.fences) {
    for (const rule of initial.fences) {
      insertFence(rule);
    }
  }

  const orderedFenceList = (): FenceRuleConfig[] =>
    [...fenceEntries.values()]
      .sort((a, b) => {
        const pa = a.rule.priority ?? 0;
        const pb = b.rule.priority ?? 0;
        if (pb !== pa) return pb - pa;
        return a.order - b.order;
      })
      .map((item) => item.rule);

  const registry: BlockStylerRegistry = {
    registerFence(rule: FenceRuleConfig): BlockStylerRegistry {
      insertFence(rule);
      return registry;
    },

    unregisterFence(name: string): boolean {
      return fenceEntries.delete(name.trim());
    },

    listFences(): readonly FenceRuleConfig[] {
      return orderedFenceList();
    },

    use(extension: BlockStylerExtension): BlockStylerRegistry {
      if (extension.fences) {
        for (const fence of extension.fences) {
          insertFence(fence);
        }
      }
      if (extension.calloutVariants) {
        Object.assign(customVariants, extension.calloutVariants);
      }
      return registry;
    },

    clone(): BlockStylerRegistry {
      return createBlockStylerRegistry(registry.toOptions());
    },

    toOptions(): BlockStylerPluginOptions {
      const next: BlockStylerPluginOptions = { ...initial };
      next.fences = orderedFenceList();
      if (Object.keys(customVariants).length > 0 || initial.blockquotes) {
        next.blockquotes = {
          ...initial.blockquotes,
          variants: buildCalloutVariantMap(customVariants),
        };
      }
      return next;
    },

    getSanitizeAllowlist(): SanitizeAllowlist {
      const extraTags = initial.allowedWrapperTags ?? [];
      return {
        allowedTags: Array.from(
          new Set([...BLOCK_STYLER_SANITIZE_ALLOWLIST.allowedTags, ...extraTags]),
        ),
        allowedAttributes: BLOCK_STYLER_SANITIZE_ALLOWLIST.allowedAttributes,
      };
    },
  };

  return registry;
}
