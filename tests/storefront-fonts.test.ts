import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

test("the storefront serves its licensed typefaces from the installed font packages", () => {
  const layout = readFileSync("app/layout.tsx", "utf8");
  const theme = readFileSync("app/globals.css", "utf8");
  assert.doesNotMatch(layout, /next\/font\/google/);

  const fonts = [
    ["@fontsource/allura", "400.css", "Allura", "allura"],
    ["@fontsource-variable/cormorant-garamond", "index.css", "Cormorant Garamond Variable", "cormorant-garamond"],
    ["@fontsource-variable/plus-jakarta-sans", "index.css", "Plus Jakarta Sans Variable", "plus-jakarta-sans"]
  ];
  for (const [pkg, stylesheet, family, slug] of fonts) {
    const directory = path.resolve("node_modules", pkg);
    const css = readFileSync(path.join(directory, stylesheet), "utf8");
    const importedStylesheet = stylesheet === "index.css" ? pkg : `${pkg}/${stylesheet}`;
    assert.ok(layout.includes(`"${importedStylesheet}"`));
    assert.ok(theme.includes(`"${family}"`));
    assert.ok(css.includes(`font-family: '${family}'`));
    assert.ok(css.includes("font-display: swap"));
    const sources = [...css.matchAll(/url\(([^)]+)\)/g)].map(match => match[1].replace(/['"]/g, ""));
    assert.ok(sources.length > 0);
    for (const source of sources) {
      assert.ok(source.startsWith("./files/"), source);
      const bytes = readFileSync(path.resolve(directory, source));
      assert.ok(["wOFF", "wOF2"].includes(bytes.toString("ascii", 0, 4)), source);
    }
    const packageLicense = readFileSync(path.join(directory, "LICENSE"), "utf8");
    const publicLicense = readFileSync(path.join("public/fonts/licenses", slug + ".txt"), "utf8");
    assert.equal(publicLicense.replace(/\r\n/g, "\n"), packageLicense.replace(/\r\n/g, "\n"));
  }
});
