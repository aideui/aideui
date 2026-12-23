import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, CheckboxControl, IconButton, RadioButton, TabBar, Toggle } from "../src";
import { test } from "./helpers/test";

test("default actions and selections inherit the theme while explicit colors stay independent", () => {
  for (const element of [
    <Button key="Button">Save</Button>,
    <IconButton key="IconButton" aria-label="Save">+</IconButton>,
    <CheckboxControl key="CheckboxControl" checked aria-label="Select" />,
    <RadioButton key="RadioButton" checked ariaLabel="Pick" />,
    <Toggle key="Toggle" checked ariaLabel="Enable" />,
    <TabBar key="TabBar" tabs={[{ label: "Overview", active: true }]} />,
  ]) assert.match(renderToStaticMarkup(element), /\bbg-accent\b/);
  assert.match(renderToStaticMarkup(<Button color="red">Delete</Button>), /bg-fg-red/);
  assert.match(renderToStaticMarkup(<Button color="blue">Next</Button>), /bg-fg-blue/);
  assert.match(renderToStaticMarkup(<Button variant="secondary">Close</Button>), /text-accent-soft-foreground/);
});
