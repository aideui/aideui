import assert from "node:assert/strict";
import { act, createRef } from "react";
import { NativeInput, NativeSelect, NativeTextArea, NativeTable } from "../src/components/ui/native-controls";
import { DisabledScope } from "../src/internal/disabled-scope";
import { setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("native controls preserve refs, scope, form values and an accessible table caption", async () => {
  const env = setup();
  const ref = createRef<HTMLInputElement>();
  try {
    await act(async () => env.root.render(<form>
      <NativeInput ref={ref} name="query" defaultValue="test" />
      <DisabledScope disabled>
        <NativeInput disabled={false} name="hidden" />
        <NativeTextArea name="note" />
        <NativeSelect name="option"><option>One</option></NativeSelect>
      </DisabledScope>
      <NativeTable caption="Usage"><tbody><tr><td>12</td></tr></tbody></NativeTable>
    </form>));
    assert.equal(ref.current?.value, "test");
    assert.equal(document.querySelectorAll(":disabled").length, 3);
    assert.deepEqual([...new window.FormData(ref.current!.form!).entries()], [["query", "test"]]);
    assert.equal(document.querySelector("table")?.caption?.textContent, "Usage");
  } finally {
    await env.cleanup();
  }
});
