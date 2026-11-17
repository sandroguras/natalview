/** An email as the server keeps it: trimmed, lower case. */
export const normalizeEmail = (s: string) => s.trim().toLowerCase();

/** One `@`, something before it, a dot inside the part after it, no spaces. */
export const isEmail = (s: string) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(s);

/** The digits of a typed or pasted sign-in code, at most 6. Full-width digits (a Japanese or Chinese keyboard) count. */
export const normalizeCode = (s: string) =>
	s
		.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
		.replace(/\D/g, '')
		.slice(0, 6);
