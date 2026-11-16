import { redirect } from '@sveltejs/kit';
import { ADMIN_COOKIE, deleteAdminSession } from '#lib/server/admin-auth.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, cookies }) => {
	if (locals.adminSessionId) await deleteAdminSession(locals.adminSessionId);
	cookies.delete(ADMIN_COOKIE, { path: '/' });
	redirect(303, '/');
};
