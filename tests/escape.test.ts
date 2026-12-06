import { describe, expect, it } from "vitest";

import { escapeAttr, escapeHtml, renderAttrs, resolveWrapperTag } from "../src/index.js";

describe("escape & sanitize helpers", () => {
  it("准确转义 HTML 特殊字符与属性值，屏蔽非法属性名与 on* 事件属性", () => {
    expect(escapeHtml(`<script>alert("1")</script> & 'x'`)).toBe(
      "&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt; &amp; &#39;x&#39;",
    );
    expect(escapeAttr(`" onclick="alert(1)`)).toBe("&quot; onclick=&quot;alert(1)");

    const attrStr = renderAttrs({
      class: "card",
      "data-rows": 5,
      hidden: false,
      empty: null,
      undef: undefined,
      disabled: true,
      onclick: "alert(1)",
      onMouseOver: "alert(2)",
      "bad attr": "x",
    });
    expect(attrStr).toBe(' class="card" data-rows="5" disabled');
    expect(renderAttrs({})).toBe("");
  });

  it("仅放行语义白名单标签与显式扩展标签，其余一律安全回退为 div", () => {
    expect(resolveWrapperTag(undefined)).toBe("div");
    expect(resolveWrapperTag("figure")).toBe("figure");
    expect(resolveWrapperTag("section", ["main"])).toBe("section");
    expect(resolveWrapperTag("script" as never)).toBe("div");
    expect(resolveWrapperTag("figure", [])).toBe("figure");
  });
});
