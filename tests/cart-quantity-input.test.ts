import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { MAX_CART_QUANTITY, parseCartQuantityInput } from "../lib/storefront/cart";

describe("cart quantity editing safety", () => {
  it("ignores empty, zero, negative, or non-integer input so clearing never deletes an item", () => {
    assert.equal(parseCartQuantityInput(""), null);
    assert.equal(parseCartQuantityInput("   "), null);
    assert.equal(parseCartQuantityInput("0"), null);
    assert.equal(parseCartQuantityInput("-2"), null);
    assert.equal(parseCartQuantityInput("1.5"), null);
    assert.equal(parseCartQuantityInput("abc"), null);
  });

  it("parses valid positive integer quantities and clamps to MAX_CART_QUANTITY", () => {
    assert.equal(parseCartQuantityInput("1"), 1);
    assert.equal(parseCartQuantityInput(" 3 "), 3);
    assert.equal(parseCartQuantityInput("999"), MAX_CART_QUANTITY);
  });

  it("wires cart page to parseCartQuantityInput and removes ANGELTEST placeholder from checkout UI", () => {
    const root = path.resolve(process.cwd());
    const cartPage = fs.readFileSync(path.join(root, "app/cart/page.tsx"), "utf8");
    assert.match(cartPage, /parseCartQuantityInput/);
    assert.match(cartPage, /onBlur/);

    const checkoutPage = fs.readFileSync(path.join(root, "app/checkout/page.tsx"), "utf8");
    assert.doesNotMatch(checkoutPage, /ANGELTEST/);
  });
});
