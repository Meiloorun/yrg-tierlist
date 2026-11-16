import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

function derive(password: string, salt: string): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }, (error, key) => {
			if (error) reject(error);
			else resolve(key);
		});
	});
}

export async function hashPassword(password: string): Promise<string> {
	if (password.length < 12 || password.length > 1024) throw new Error('Use a password between 12 and 1024 characters.');
	const salt = randomBytes(32).toString('hex');
	return `scrypt$${salt}$${(await derive(password, salt)).toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
	if (!password || password.length > 1024) return false;
	const parts = storedHash.split('$');
	if (parts.length !== 3 || parts[0] !== 'scrypt' || !/^[a-f0-9]{64}$/.test(parts[1]) || !/^[a-f0-9]{128}$/.test(parts[2])) return false;
	return timingSafeEqual(await derive(password, parts[1]), Buffer.from(parts[2], 'hex'));
}

// Unknown usernames still perform the same expensive password derivation.
export const DUMMY_PASSWORD_HASH = `scrypt$${'0'.repeat(64)}$${'0'.repeat(128)}`;
