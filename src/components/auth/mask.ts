/** Privacy helpers: reveal only half of a value, starring the rest. */

/** `Alex Morgan` -> `Alex M*****` (first half kept, rest starred). */
export const maskHalf = (value: string): string => {
  const text = value.trim();
  if (!text) return '';
  const keep = Math.ceil(text.length / 2);
  return text.slice(0, keep) + '*'.repeat(text.length - keep);
};

/** Keeps the domain readable and stars half of the local part. */
export const maskEmail = (email: string): string => {
  const text = email.trim();
  const at = text.indexOf('@');
  if (at < 1) return maskHalf(text);
  const local = text.slice(0, at);
  const keep = Math.ceil(local.length / 2);
  return local.slice(0, keep) + '*'.repeat(local.length - keep) + text.slice(at);
};
