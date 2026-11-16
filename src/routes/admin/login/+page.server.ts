import { fail, redirect } from '@sveltejs/kit';
import { ADMIN_COOKIE, consumeLoginAttempt, SESSION_SECONDS, signInAdmin } from '#lib/server/admin-auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.admin) redirect(303, '/members');
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const form = await request.formData();
		const rawUsername = form.get('username');
		const password = form.get('password');
		if (typeof rawUsername !== 'string' || typeof password !== 'string') return fail(400, { message: 'Enter your username and password.', username: '' });
		const username = rawUsername.trim().toLowerCase();
		if (!/^[a-z0-9_][a-z0-9_.-]{2,63}$/.test(username) || !password || password.length > 1024) {
			return fail(400, { message: 'Invalid username or password.', username });
		}
		let session;
		try {
			if (!await consumeLoginAttempt(username, getClientAddress())) {
				return fail(429, { message: 'Too many login attempts. Please try again in 15 minutes.', username });
			}
			session = await signInAdmin(username, password);
		} catch {
			return fail(503, { message: 'Admin login is temporarily unavailable. Please try again shortly.', username });
		}
		if (!session) return fail(400, { message: 'Invalid username or password.', username });
		cookies.set(ADMIN_COOKIE, session.token, {
			path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: SESSION_SECONDS, expires: session.expiresAt
		});
		redirect(303, '/members');
	}
};
