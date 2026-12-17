import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";

import { markdownBlockStyler } from "../src/index.js";

describe("tables", () => {
  it("注入滚动外框、行列数属性及排除 ID/年份后的数值右对齐（TC-04）", () => {
    const md = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      tables: {
        wrapContainer: true,
        injectTableMetaAttrs: true,
        autoAlignNumericColumns: true,
        headerHtml: (meta, h) => {
          void h.renderDefault();
          return `<div class="table-meta">${meta.rowCount}行×${meta.colCount}列</div>`;
        },
      },
    });

    const html = md.render([
      "| 年份 | 用户ID | **部门** | 人数 | 同比% | 备注 | 居中 | 显右 |",
      "| --- | --- | --- | --- | --- | :--- | :---: | ---: |",
      "| 2026 | 10001 | 研发中心 | 1,280 | 12.5% | - | A | ok |",
      "| 2025 | 10002 | 运维保障 | — | 8.2% | 正常 | B | ok |",
    ].join("\n"));

    expect(html).toContain('<div class="md-bs-table-wrap">');
    expect(html).toContain('<div class="table-meta">2行×8列</div>');
    expect(html).toContain('data-rows="2" data-cols="8"');
    // 年份与用户ID 保持 left；部门与备注含非数值保持 left；居中为 center；显右为 right；人数与同比% 自动 right
    expect(html).toContain('data-align="left">年份</th>');
    expect(html).toContain('data-align="left">用户ID</th>');
    expect(html).toContain('data-align="right">人数</th>');
    expect(html).toContain('data-align="right">同比%</th>');
    expect(html).toContain('data-align="center">居中</th>');
    expect(html).toContain('data-align="right">显右</th>');

    // 表头无数据行（rowCount=0）以及非对象 env 的渲染兜底分支
    const emptyBodyHtml = md.render("| 仅表头 | 列二 |\n| --- | --- |", "raw-env" as never);
    expect(emptyBodyHtml).toContain("0行×0列");
  });

  it("支持关闭外框、关闭 meta 属性、静态或函数自定义 wrapper 及关闭数值右对齐", () => {
    const mdNoWrap = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      tables: {
        wrapContainer: false,
        injectTableMetaAttrs: false,
        autoAlignNumericColumns: false,
      },
    });
    const noWrapHtml = mdNoWrap.render("| A |\n| --- |\n| 10 |");
    expect(noWrapHtml).not.toContain("md-bs-table-wrap");
    expect(noWrapHtml).not.toContain("data-rows");
    expect(noWrapHtml).toContain('data-align="left">10</td>');

    const mdCustom = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      tables: {
        wrapContainer: (meta) =>
          meta.rowCount > 0
            ? { tag: "section", className: `tbl-box-${meta.colCount}` }
            : { tag: "div", className: "tbl-empty" },
      },
    });
    const customHtml = mdCustom.render("| X | Y |\n| :--- | --- |\n| 1 | 2 |");
    expect(customHtml).toContain('<section class="tbl-box-2">');
    expect(customHtml).toContain("</table>\n</section>");
    expect(mdCustom.render("| X |\n| --- |\n| 1 |", "raw-env" as never)).toContain("</table>\n</div>");

    const mdStaticWrap = new MarkdownIt({ html: false }).use(markdownBlockStyler, {
      tables: {
        wrapContainer: { tag: "aside", className: "static-wrap" },
      },
    });
    expect(mdStaticWrap.render("| X |\n| --- |\n| 1 |")).toContain('<aside class="static-wrap">');

    const mdDefaultTable = new MarkdownIt({ html: false }).use(markdownBlockStyler, { tables: {} });
    expect(mdDefaultTable.render("| X |\n| --- |\n| 1 |")).toContain('<div class="md-bs-table-wrap">');
  });
});
