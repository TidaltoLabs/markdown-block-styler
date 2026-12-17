import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = fileURLToPath(new URL("..", import.meta.url));
const cssPath = join(pkgRoot, "styles", "block-styler.css");
const outPath = join(pkgRoot, "src", "generated", "styles.ts");

const css = readFileSync(cssPath, "utf8");
mkdirSync(dirname(outPath), { recursive: true });

const content = `/* 由 scripts/generate-styles-module.mjs 自动生成，请勿手工修改 */

/** \`@tidaltolabs/markdown-block-styler\` 纯 ESM 样式字符串（与 \`./styles.css\` 100% 同源） */
export const BLOCK_STYLER_CSS: string = ${JSON.stringify(css)};

export default BLOCK_STYLER_CSS;
`;

writeFileSync(outPath, content, "utf8");
console.log(`Generated ESM styles module at ${outPath}`);
