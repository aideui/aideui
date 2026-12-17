// tsup strips the node: prefix from static imports, but Node requires it for node:test.
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const { test }: typeof import("node:test") = require(`${protocol}test`);
