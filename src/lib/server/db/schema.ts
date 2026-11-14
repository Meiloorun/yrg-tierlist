import { sql } from 'drizzle-orm';
import { check, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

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
