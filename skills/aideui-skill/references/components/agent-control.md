# agent-control

自动生成；请勿编辑 API 部分。来源：`core/src/lib/agent-control.ts`；core **0.14.1**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentControl (type)

```ts
export type AgentControl = AgentFieldControl | AgentTableControl;
```

## AgentControlEntry (type)

```ts
export type AgentControlEntry = { element: HTMLElement; control: AgentControl };
```

## AgentControlOption (type)

```ts
export type AgentControlOption = { value: string; label: string; disabled?: boolean };
```

## agentControls (value)

```ts
() => AgentControlEntry[]
```

## AgentControlValue (type)

```ts
export type AgentControlValue = string | string[] | boolean | number | number[];
```

## AgentDateFormat (type)

```ts
export type AgentDateFormat = "YYYY-MM-DD" | "YYYY-MM-DD HH:mm" | "YYYY-MM-DD HH:mm:ss" | "HH:mm" | "HH:mm:ss" | "YYYY-MM" | "YYYY-Qn" | "YYYY";
```

## AgentFieldControl (type)

```ts
export type AgentFieldControl = {
  kind: AgentFieldKind;
  /** The field's name when the registered element has no accessible name of its own (aria-label, label). */
  label?: string;
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
  /** Bounds: numbers for number kinds, values in `format` for dates. */
  min?: number | string;
  max?: number | string;
  step?: number;
  /** Date kinds: the text format of `value` and of what `set` receives. */
  format?: AgentDateFormat;
  /** Tags: how many values it holds at most. */
  maxCount?: number;
  /** False when the field cannot be emptied; empty values are then refused. */
  clearable?: boolean;
  /**
   * What `set(value)` would end up storing, when the component rewrites it: a tree folding a full
   * branch into its parent, tags trimmed or deduplicated. The agent compares its readback against this.
   */
  normalize?: (value: AgentControlValue) => AgentControlValue | null;
  set: (value: AgentControlValue) => void;
};
```

## AgentFieldKind (type)

```ts
export type AgentFieldKind =
  | "select" | "radio" | "cascader"
  | "multiselect" | "checkboxes" | "transfer"
  | "switch" | "checkbox"
  | "number" | "slider" | "rating" | "range"
  | "date" | "daterange"
  | "tags";
```

## AgentTableColumn (type)

```ts
export type AgentTableColumn = { key: string; label: string; sortable?: boolean };
```

## AgentTableControl (type)

```ts
export type AgentTableControl = {
  kind: "table";
  columns: AgentTableColumn[];
  /** Rows the table holds right now (all of them, including ones a virtualized body has not rendered). */
  rowCount: number;
  /** Selected row keys; omitted when rows cannot be selected. */
  selected?: string[];
  sort?: { column: string; direction?: "asc" | "desc" };
  page?: { current: number; total: number };
  loading?: boolean;
  /** Replaces the selection with these row keys (rows on the current page). */
  select?: (keys: string[]) => void;
  /**
   * Keys of every row on the current page that can be selected, rendered or not (a virtualized body
   * mounts only some; index-based selection skips child rows). "Select all" means these.
   */
  selectable?: string[];
  /** Same as pressing the column's sort button once. */
  sortBy?: (column: string) => void;
  goToPage?: (page: number) => void;
};
```

## formatAgentDate (value)

```ts
(date: Date | null | undefined, format: AgentDateFormat) => string | null
```

## isAgentChange (value)

```ts
() => boolean
```

## parseAgentDate (value)

```ts
(text: string, format: AgentDateFormat) => Date | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `toString` | 是 | `() => string` | Returns a string representation of a string. |
| `charAt` | 是 | `(pos: number) => string` | Returns the character at the specified index. |
| `charCodeAt` | 是 | `(index: number) => number` | Returns the Unicode value of the character at the specified location. |
| `concat` | 是 | `(...strings: string[]) => string` | Returns a string that contains the concatenation of two or more strings. |
| `indexOf` | 是 | `(searchString: string, position?: number) => number` | Returns the position of the first occurrence of a substring. |
| `lastIndexOf` | 是 | `(searchString: string, position?: number) => number` | Returns the last occurrence of a substring in the string. |
| `localeCompare` | 是 | `{ (that: string): number; (that: string, locales?: string \| string[], options?: Intl.CollatorOptions): number; (that: string, locales?: Intl.LocalesArgument, options?: Intl.CollatorOptions): number; }` | Determines whether two strings are equivalent in the current locale. Determines whether two strings are equivalent in the current or specified locale. |
| `match` | 是 | `{ (regexp: string \| RegExp): RegExpMatchArray \| null; (matcher: { [Symbol.match](string: string): RegExpMatchArray \| null; }): RegExpMatchArray \| null; }` | Matches a string with a regular expression, and returns an array containing the results of that search. Matches a string or an object that supports being matched against, and returns an array containing the results of that search, or null if no matches are found. |
| `replace` | 是 | `{ (searchValue: string \| RegExp, replaceValue: string): string; (searchValue: string \| RegExp, replacer: (substring: string, ...args: any[]) => string): string; (searchValue: { [Symbol.replace](string: string, replaceValue: string): string; }, replaceValue: string): string; (searchValue: { [Symbol.replace](string: string, replacer: (substring: string, ...args: any[]) => string): string; }, replacer: (substring: string, ...args: any[]) => string): string; }` | Replaces text in a string, using a regular expression or search string. Passes a string and {@linkcode replaceValue} to the `[Symbol.replace]` method on {@linkcode searchValue}. This method is expected to implement its own replacement algorithm. Replaces text in a string, using an object that supports replacement within a string. |
| `search` | 是 | `{ (regexp: string \| RegExp): number; (searcher: { [Symbol.search](string: string): number; }): number; }` | Finds the first substring match in a regular expression search. |
| `slice` | 是 | `(start?: number, end?: number) => string` | Returns a section of a string. |
| `split` | 是 | `{ (separator: string \| RegExp, limit?: number): string[]; (splitter: { [Symbol.split](string: string, limit?: number): string[]; }, limit?: number): string[]; }` | Split a string into substrings using the specified separator and return them as an array. |
| `substring` | 是 | `(start: number, end?: number) => string` | Returns the substring at the specified location within a String object. |
| `toLowerCase` | 是 | `() => string` | Converts all the alphabetic characters in a string to lowercase. |
| `toLocaleLowerCase` | 是 | `{ (locales?: string \| string[]): string; (locales?: Intl.LocalesArgument): string; }` | Converts all alphabetic characters to lowercase, taking into account the host environment's current locale. |
| `toUpperCase` | 是 | `() => string` | Converts all the alphabetic characters in a string to uppercase. |
| `toLocaleUpperCase` | 是 | `{ (locales?: string \| string[]): string; (locales?: Intl.LocalesArgument): string; }` | Returns a string where all alphabetic characters have been converted to uppercase, taking into account the host environment's current locale. |
| `trim` | 是 | `() => string` | Removes the leading and trailing white space and line terminator characters from a string. |
| `length` | 是 | `number` | Returns the length of a String object. |
| `substr` | 是 | `(from: number, length?: number) => string` | Gets a substring beginning at the specified location and having the specified length. |
| `valueOf` | 是 | `() => string` | Returns the primitive value of the specified object. |
| `codePointAt` | 是 | `(pos: number) => number \| undefined` | Returns a nonnegative integer Number less than 1114112 (0x110000) that is the code point value of the UTF-16 encoded code point starting at the string element at position pos in the String resulting from converting this object to a String. If there is no element at that position, the result is undefined. If a valid UTF-16 surrogate pair does not begin at pos, the result is the code unit at pos. |
| `includes` | 是 | `(searchString: string, position?: number) => boolean` | Returns true if searchString appears as a substring of the result of converting this object to a String, at one or more positions that are greater than or equal to position; otherwise, returns false. |
| `endsWith` | 是 | `(searchString: string, endPosition?: number) => boolean` | Returns true if the sequence of elements of searchString converted to a String is the same as the corresponding elements of this object (converted to a String) starting at endPosition – length(this). Otherwise returns false. |
| `normalize` | 是 | `{ (form: "NFC" \| "NFD" \| "NFKC" \| "NFKD"): string; (form?: string): string; }` | Returns the String value result of normalizing the string into the normalization form named by form as specified in Unicode Standard Annex #15, Unicode Normalization Forms. |
| `repeat` | 是 | `(count: number) => string` | Returns a String value that is made from count copies appended together. If count is 0, the empty string is returned. |
| `startsWith` | 是 | `(searchString: string, position?: number) => boolean` | Returns true if the sequence of elements of searchString converted to a String is the same as the corresponding elements of this object (converted to a String) starting at position. Otherwise returns false. |
| `anchor` | 是 | `(name: string) => string` | Returns an `<a>` HTML anchor element and sets the name attribute to the text value |
| `big` | 是 | `() => string` | Returns a `<big>` HTML element |
| `blink` | 是 | `() => string` | Returns a `<blink>` HTML element |
| `bold` | 是 | `() => string` | Returns a `<b>` HTML element |
| `fixed` | 是 | `() => string` | Returns a `<tt>` HTML element |
| `fontcolor` | 是 | `(color: string) => string` | Returns a `<font>` HTML element and sets the color attribute value |
| `fontsize` | 是 | `{ (size: number): string; (size: string): string; }` | Returns a `<font>` HTML element and sets the size attribute value |
| `italics` | 是 | `() => string` | Returns an `<i>` HTML element |
| `link` | 是 | `(url: string) => string` | Returns an `<a>` HTML element and sets the href attribute value |
| `small` | 是 | `() => string` | Returns a `<small>` HTML element |
| `strike` | 是 | `() => string` | Returns a `<strike>` HTML element |
| `sub` | 是 | `() => string` | Returns a `<sub>` HTML element |
| `sup` | 是 | `() => string` | Returns a `<sup>` HTML element |
| `padStart` | 是 | `(maxLength: number, fillString?: string) => string` | Pads the current string with a given string (possibly repeated) so that the resulting string reaches a given length. The padding is applied from the start (left) of the current string. |
| `padEnd` | 是 | `(maxLength: number, fillString?: string) => string` | Pads the current string with a given string (possibly repeated) so that the resulting string reaches a given length. The padding is applied from the end (right) of the current string. |
| `trimEnd` | 是 | `() => string` | Removes the trailing white space and line terminator characters from a string. |
| `trimStart` | 是 | `() => string` | Removes the leading white space and line terminator characters from a string. |
| `trimLeft` | 是 | `() => string` | Removes the leading white space and line terminator characters from a string. |
| `trimRight` | 是 | `() => string` | Removes the trailing white space and line terminator characters from a string. |
| `matchAll` | 是 | `(regexp: RegExp) => RegExpStringIterator<RegExpExecArray>` | Matches a string with a regular expression, and returns an iterable of matches containing the results of that search. |
| `replaceAll` | 是 | `{ (searchValue: string \| RegExp, replaceValue: string): string; (searchValue: string \| RegExp, replacer: (substring: string, ...args: any[]) => string): string; }` | Replace all instances of a substring in a string, using a regular expression or search string. |
| `at` | 是 | `(index: number) => string \| undefined` | Returns a new String consisting of the single UTF-16 code unit located at the specified index. |
| `isWellFormed` | 是 | `() => boolean` | Returns true if all leading surrogates and trailing surrogates appear paired and in order. |
| `toWellFormed` | 是 | `() => string` | Returns a string where all lone or out-of-order surrogates have been replaced by the Unicode replacement character (U+FFFD). |
| `__@iterator@34` | 是 | `() => StringIterator<string>` | Iterator |

## useAgentControl (value)

```ts
(ref: RefObject<HTMLElement | null>, control: AgentControl, enabled?: boolean) => void
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `current` | 是 | `HTMLElement \| null` | The current value of the ref. |
