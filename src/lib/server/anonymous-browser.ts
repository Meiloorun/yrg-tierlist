import { createHash, randomBytes } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';

export const BROWSER_COOKIE = 'yrg_browser';
export function getBrowserId(cookies: Cookies): string | null {
	const token = cookies.get(BROWSER_COOKIE);
	return token && /^[a-f0-9]{64}$/.test(token) ? createHash('sha256').update(token).digest('hex') : null;
}

export function ensureBrowserId(cookies: Cookies, url: URL): { browserId: string; isNew: boolean } {
	const existing = getBrowserId(cookies);
	if (existing) return { browserId: existing, isNew: false };
	const token = randomBytes(32).toString('hex');
	cookies.set(BROWSER_COOKIE, token, { path: '/', httpOnly: true, secure: url.protocol === 'https:', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
	return { browserId: createHash('sha256').update(token).digest('hex'), isNew: true };
}
