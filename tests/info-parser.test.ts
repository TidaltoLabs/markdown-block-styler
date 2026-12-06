import { describe, expect, it } from "vitest";

import { parseFenceInfo } from "../src/index.js";

describe("parseFenceInfo", () => {
  it("解析带引号转义、单引号与布尔旗标的围栏 info 行", () => {
    expect(parseFenceInfo("")).toEqual({
      lang: "",
      info: "",
      meta: { raw: "", flags: {} },
    });
    expect(parseFenceInfo("mermaid")).toEqual({
      lang: "mermaid",
      info: "mermaid",
      meta: { raw: "", flags: {} },
    });
    const parsed = parseFenceInfo(
      'sql title="查询 \\"耗时\\"" tag=\'v1\' collapsible empty=   =skip bad="open',
    );
    expect(parsed.lang).toBe("sql");
    expect(parsed.meta.flags).toEqual({
      title: '查询 "耗时"',
      tag: "v1",
      collapsible: true,
      empty: "",
      skip: true,
      bad: "open",
    });
  });

  it("覆盖 trailing= 末尾等号截断", () => {
    expect(parseFenceInfo("json flag=").meta.flags).toEqual({ flag: "" });
  });
});
