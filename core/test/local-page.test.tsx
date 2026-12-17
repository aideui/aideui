import assert from "node:assert/strict";
import { test } from "./helpers/test";
import { act } from "react";
import { useLocalPage } from "../src/lib/use-local-page";
import { setup } from "./helpers/dom";

test("local pages keep the visible range valid across shrink, regrowth, size changes and empty data", async () => {
  const { root, cleanup } = setup();
  const data = Object.freeze(["a", "b", "c", "d", "e"]);
  let page!: ReturnType<typeof useLocalPage<string>>;
  function Consumer({ count, size }: { count: number; size: number }) {
    page = useLocalPage(data.slice(0, count), size);
    return null;
  }
  const render = (count: number, size = 2) => act(async () => root.render(<Consumer count={count} size={size} />));
  const go = (next: number) => act(async () => page.onPageChange(next));
  const state = () => [page.currentPage, page.totalPages, page.firstRow, page.lastRow, page.rows.join("")];
  try {
    await render(5);
    await go(99);
    assert.deepEqual(state(), [3, 3, 5, 5, "e"]);
    await render(3);
    assert.deepEqual(state(), [2, 2, 3, 3, "c"]);
    await render(5);
    assert.deepEqual(state(), [2, 3, 3, 4, "cd"]);
    for (const invalid of [NaN, Infinity, 1.5]) {
      await go(invalid);
      assert.equal(page.currentPage, 2);
    }
    await render(5, 3);
    assert.deepEqual(state(), [1, 2, 1, 3, "abc"]);
    await go(2);
    await go(-1);
    assert.equal(page.currentPage, 1);
    await render(0);
    assert.deepEqual(state(), [1, 1, 0, 0, ""]);
    for (const invalid of [0, -1, NaN, Infinity, 1.5]) {
      await render(5, invalid);
      assert.deepEqual(state(), [1, 1, 1, 5, "abcde"]);
    }
  } finally {
    await cleanup();
  }
});
