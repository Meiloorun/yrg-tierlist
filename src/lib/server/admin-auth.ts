import { createHash, randomBytes } from 'node:crypto';
import { eq, lte, sql } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { getDb } from './db/index.ts';
import { adminLoginLimits, adminSessions, adminUsers } from './db/schema.ts';
import { DUMMY_PASSWORD_HASH, verifyPassword } from './password.ts';

export const ADMIN_COOKIE = 'yrg_admin_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 7;
export type AdminIdentity = { id: string; username: string };
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

export function requireAdmin(locals: App.Locals): AdminIdentity {
	if (!locals.admin) error(403, 'Administrator access is required.');
	return locals.admin;
}

export async function consumeLoginAttempt(username: string, address: string): Promise<boolean> {
	const db = getDb();
	const now = new Date();
	const resetAt = new Date(now.getTime() + 15 * 60 * 1000);
	await db.delete(adminLoginLimits).where(lte(adminLoginLimits.resetAt, now));
	for (const [key, limit] of [[`ip:${digest(address)}`, 20], [`user:${digest(username)}`, 10]] as const) {
		const [counter] = await db.insert(adminLoginLimits).values({ key, attempts: 1, resetAt })
			.onConflictDoUpdate({ target: adminLoginLimits.key, set: {
				attempts: sql`case when ${adminLoginLimits.resetAt} <= now() then 1 else ${adminLoginLimits.attempts} + 1 end`,
				resetAt: sql`case when ${adminLoginLimits.resetAt} <= now() then now() + interval '15 minutes' else ${adminLoginLimits.resetAt} end`
			} }).returning({ attempts: adminLoginLimits.attempts });
		if (counter.attempts > limit) return false;
	}
	return true;
}

export async function signInAdmin(username: string, password: string) {
	const db = getDb();
	const [admin] = await db.select().from(adminUsers).where(eq(sql`lower(${adminUsers.username})`, username.toLowerCase())).limit(1);
	const valid = await verifyPassword(password, admin?.passwordHash ?? DUMMY_PASSWORD_HASH);
	if (!admin || !admin.active || !valid) return null;
	const token = randomBytes(32).toString('hex');
	const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
	await db.delete(adminSessions).where(lte(adminSessions.expiresAt, new Date()));
	await db.insert(adminSessions).values({ id: digest(token), adminUserId: admin.id, passwordFingerprint: digest(admin.passwordHash), expiresAt });
	return { token, expiresAt };
}

export async function getAdminSession(token: string) {
	if (!/^[a-f0-9]{64}$/.test(token)) return null;
	const id = digest(token);
	const db = getDb();
	const [row] = await db.select({
		adminId: adminUsers.id, username: adminUsers.username, active: adminUsers.active,
		passwordHash: adminUsers.passwordHash, fingerprint: adminSessions.passwordFingerprint, expiresAt: adminSessions.expiresAt
	}).from(adminSessions).innerJoin(adminUsers, eq(adminUsers.id, adminSessions.adminUserId)).where(eq(adminSessions.id, id)).limit(1);
	if (!row) return null;
	if (!row.active || row.expiresAt <= new Date() || row.fingerprint !== digest(row.passwordHash)) {
		await db.delete(adminSessions).where(eq(adminSessions.id, id));
		return null;
	}
	return { sessionId: id, admin: { id: row.adminId, username: row.username } satisfies AdminIdentity };
}

export async function deleteAdminSession(id: string): Promise<void> {
	await getDb().delete(adminSessions).where(eq(adminSessions.id, id));
}
