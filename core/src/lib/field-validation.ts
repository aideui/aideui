/** Basic form check for an email with a dotted domain. Callers decide whether to trim input. */
export function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
