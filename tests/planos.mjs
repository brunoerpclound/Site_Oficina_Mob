import { test } from "node:test";
import assert from "node:assert/strict";
import { empty, quote } from "../app/pricing.ts";
test("preços de referência e independência dos extras", () => {
  const q = empty.with(0, 2);
  for (const yearly of [false, true]) {
    assert.deepEqual(
      [0, 1, 2].map((i) => quote(i, yearly, q).total),
      yearly ? [37400, 123800, 374400] : [3900, 12900, 39000],
    );
  }
});
test("mudanças de período e remoção sem acumular descontos", () => {
  const q = empty.with(4, 1);
  for (const annual of [true, false, true])
    assert.equal(quote(3, annual, q).total, annual ? 56600 : 5900);
  assert.equal(quote(3, true, empty).total, 37400);
});
test("limites, dependências e módulos", () => {
  const q = empty.with(0, 2).with(7, 1);
  assert.equal(quote(3, true, q).limits[0], "4");
  assert.equal(quote(3, true, q).included[12], true);
  assert.equal(quote(3, true, q.with(7, 0)).included[12], false);
  for (const n of [-1, 11, 1.5])
    assert.throws(() => quote(3, true, q.with(0, n)));
  assert.throws(() => quote(3, true, empty.with(8, 1)));
});
