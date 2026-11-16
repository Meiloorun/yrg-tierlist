import type { Handle } from '@sveltejs/kit/hooks';
import { error } from '@sveltejs/kit';
import { ADMIN_COOKIE, getAdminSession } from '#lib/server/admin-auth.ts';

export const handle: Handle = async ({ event, resolve }) => {
	if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(event.request.method) &&
		event.request.headers.get('origin') !== event.url.origin) {
		error(403, 'Requests must originate from this site.');
	}
	event.locals.admin = null;
	event.locals.adminSessionId = null;
	const token = event.cookies.get(ADMIN_COOKIE);
	if (token) {
		try {
			const session = await getAdminSession(token);
			if (session) {
				event.locals.admin = session.admin;
				event.locals.adminSessionId = session.sessionId;
			} else {
				event.cookies.delete(ADMIN_COOKIE, { path: '/' });
			}
		} catch {
			// Database failures must not grant permissions or destroy a potentially valid cookie.
			console.error('Unable to validate the admin session.');
		}
	}
	const response = await resolve(event);
	if (token || event.url.pathname.startsWith('/admin')) response.headers.set('cache-control', 'private, no-store');
	return response;
};
