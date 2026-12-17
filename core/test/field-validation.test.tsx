import assert from "node:assert/strict";
import { test } from "./helpers/test";
import { isEmailAddress } from "../src/lib/field-validation";

test("email fields accept aliases and subdomains but require a complete address", () => {
  for (const email of ["alex+shop@example.org", "a.b@team.example.co.uk", "用户@示例.中国"]) {
    assert.equal(isEmailAddress(email), true, email);
  }
  for (const email of ["", "a", "@example.org", "a@@example.org", "a@example", "a@.org", "a@example.", "a b@example.org"]) {
    assert.equal(isEmailAddress(email), false, email);
  }
});

test("email fields leave whitespace normalization to the form", () => {
  const padded = " user@example.org ";
  assert.equal(isEmailAddress(padded), false);
  assert.equal(isEmailAddress(padded.trim()), true);
});
