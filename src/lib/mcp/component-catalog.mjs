// Lossless, stable sharing of large component payloads (sourceCode / documentation / examples) in MCP data.
// Packed item: each shared field keeps its key position but its value becomes { $payload: <index> },
// where <index> points into data.componentPayloads. Sharing is decided by exact JSON value, never by `source`.
// Unpacked (legacy) items pass through expandComponent unchanged (as a copy).

const FIELDS = ["sourceCode", "documentation", "examples"];
const REF = "$payload";

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const hasRefKey = value => isObject(value) && Object.hasOwn(value, REF);

// References point at serialized JSON values. Sharing across files is safe only for equal content.
export function packComponents(components) {
  const componentPayloads = [];
  const indexByKey = new Map();
  const packed = components.map(item => {
    const out = { ...item };
    for (const field of FIELDS) {
      const value = item[field];
      if (value === undefined) continue;
      if (hasRefKey(value)) throw new Error("Component already packed: " + item.name);
      const key = JSON.stringify(value);
      if (!indexByKey.has(key)) indexByKey.set(key, componentPayloads.push(value) - 1);
      out[field] = { [REF]: indexByKey.get(key) };
    }
    return out;
  });
  return { components: packed, componentPayloads };
}

const resolve = (payloads, ref, key, item) => {
  const keys = Object.keys(ref);
  const index = ref[REF];
  const label = key + " of component " + JSON.stringify(item?.slug ?? item?.name ?? "?");
  if (keys.length !== 1 || !Number.isInteger(index)) throw new Error("expandComponent: malformed payload reference in " + label);
  if (!Array.isArray(payloads)) throw new Error("expandComponent: data.componentPayloads missing for " + label);
  if (index < 0 || index >= payloads.length) throw new Error("expandComponent: payload index " + index + " out of range in " + label);
  const value = payloads[index];
  // Shared arrays/objects are cloned so callers cannot corrupt other components through mutation.
  return value !== null && typeof value === "object" ? structuredClone(value) : value;
};

/**
 * @param {{ componentPayloads?: unknown[] }} data packed MCP data (only componentPayloads is read)
 * @param {object} item packed or legacy component item (not mutated)
 * @returns {object} original component item, key order preserved, no internal keys
 */
export function expandComponent(data, item) {
  if (!isObject(item)) throw new TypeError("expandComponent: item must be an object");
  const out = { ...item };
  for (const field of FIELDS) {
    if (hasRefKey(item[field])) out[field] = resolve(data.componentPayloads, item[field], field, item);
  }
  return out;
}
