/** A Stripe "no such customer" answer: the customer was deleted there (a Link data-deletion request, say). */
export function customerMissing(e: unknown): boolean {
	const { code, param } = (e ?? {}) as { code?: unknown; param?: unknown };
	return code === 'resource_missing' && (param === undefined || param === 'customer');
}
