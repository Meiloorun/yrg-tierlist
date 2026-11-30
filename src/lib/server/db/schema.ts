import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { TIER_LABELS } from '../../tierlist.ts';

export const members = pgTable(
	'members',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		twitchUsername: text('twitch_username'),
		twitterUsername: text('twitter_username'),
		twitchProfileImageUrl: text('twitch_profile_image_url'),
		twitterProfileImageUrl: text('twitter_profile_image_url')
	},
	(table) => [
		check(
			'members_requires_username',
			sql`nullif(trim(${table.twitchUsername}), '') is not null or nullif(trim(${table.twitterUsername}), '') is not null`
		),
		uniqueIndex('members_twitch_username_unique').on(sql`lower(${table.twitchUsername})`),
		uniqueIndex('members_twitter_username_unique').on(sql`lower(${table.twitterUsername})`)
	]
);

export const adminUsers = pgTable('admin_users', {
	id: uuid('id').defaultRandom().primaryKey(),
	username: text('username').notNull(),
	passwordHash: text('password_hash').notNull(),
	active: boolean('active').default(true).notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (table) => [
	uniqueIndex('admin_users_username_unique').on(sql`lower(${table.username})`),
	check('admin_users_username_format', sql`${table.username} ~ '^[a-zA-Z0-9_][a-zA-Z0-9_.-]{2,63}$'`)
]);

export const adminSessions = pgTable('admin_sessions', {
	id: text('id').primaryKey(),
	adminUserId: uuid('admin_user_id').notNull().references(() => adminUsers.id, { onDelete: 'cascade' }),
	passwordFingerprint: text('password_fingerprint').notNull(),
	expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
}, (table) => [index('admin_sessions_user_idx').on(table.adminUserId)]);

export const adminLoginLimits = pgTable('admin_login_limits', {
	key: text('key').primaryKey(),
	attempts: integer('attempts').notNull(),
	resetAt: timestamp('reset_at', { withTimezone: true }).notNull()
});

export const tierRank = pgEnum('tier_rank', TIER_LABELS);

export const submissions = pgTable('submissions', {
	id: uuid('id').defaultRandom().primaryKey(),
	browserId: text('browser_id').notNull().unique(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const submissionPlacements = pgTable('submission_placements', {
	submissionId: uuid('submission_id').notNull().references(() => submissions.id, { onDelete: 'cascade' }),
	memberId: uuid('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
	tier: tierRank('tier').notNull(),
	position: integer('position').default(0).notNull()
}, (table) => [
	primaryKey({ columns: [table.submissionId, table.memberId] }),
	index('submission_placements_member_tier_idx').on(table.memberId, table.tier)
]);
