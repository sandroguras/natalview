import { billingRoute } from '$lib/server/billing/route';
import type { RequestHandler } from './$types';

/** Not prerendered: it answers per signed-in user. hooks.server.ts sets locals.user for this route. */
export const prerender = false;

export const POST: RequestHandler = (event) => billingRoute('checkout', event);
