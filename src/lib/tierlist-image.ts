import { TIERS, type Placements } from './tierlist.ts';
import twitchIcon from './assets/twitch.svg?raw';
import twitterIcon from './assets/twitter.svg?raw';
import type { CardMember } from './components/MemberCard.svelte';

type ExportImage = HTMLImageElement | ImageBitmap;

async function loadAvatar(url: string, signal: AbortSignal): Promise<ExportImage | null> {
	const image = await loadImage(url, signal);
	if (!image || typeof createImageBitmap !== 'function') return image;
	try {
		// Only a 120px avatar is needed at 3x. Avoid retaining hundreds of full-size images.
		const size = Math.min(image.naturalWidth, image.naturalHeight);
		const bitmap = await createImageBitmap(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2, size, size,
			{ resizeWidth: 120, resizeHeight: 120, resizeQuality: 'high' });
		image.src = '';
		return bitmap;
	} catch { return image; }
}

/** Load with CORS enabled before drawing, so denied images cannot taint the canvas. */
function loadImage(url: string, signal: AbortSignal): Promise<HTMLImageElement | null> {
	return new Promise((resolve) => {
		if (signal.aborted) { resolve(null); return; }
		const image = new Image();
		const abort = () => finish(null);
		const finish = (value: HTMLImageElement | null) => {
			clearTimeout(timeout);
			signal.removeEventListener('abort', abort);
			image.onload = null;
			image.onerror = null;
			if (!value) image.src = '';
			resolve(value);
		};
		const timeout = setTimeout(() => finish(null), 8_000);
		signal.addEventListener('abort', abort, { once: true });
		image.crossOrigin = 'anonymous';
		image.onload = () => finish(image.naturalWidth && image.naturalHeight ? image : null);
		image.onerror = () => finish(null);
		image.src = url;
	});
}

export async function createTierlistImage(members: CardMember[], placements: Placements) {
	const canvas = document.createElement('canvas');
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Image export is not available in this browser.');
	const styles = getComputedStyle(document.documentElement);
	const color = (name: string) => styles.getPropertyValue(`--color-${name}`).trim();
	const font = styles.getPropertyValue('--font-sans').trim() || 'Arial, sans-serif';
	const width = 1560;
	const cardWidth = 340;
	const gap = 12;
	const labelWidth = 92;
	const padding = 20;
	const columns = Math.floor((width - padding * 2 - labelWidth - gap) / (cardWidth + gap));
	ctx.font = `bold 18px ${font}`;

	// Wrap long handles instead of shortening them or shrinking the text.
	function lines(text: string, maxWidth: number) {
		const result: string[] = [];
		let line = '';
		for (const char of text) {
			if (line && ctx!.measureText(line + char).width > maxWidth) { result.push(line); line = ''; }
			line += char;
		}
		if (line) result.push(line);
		return result;
	}
	const seen = new Set<string>();
	const roster = members.filter(member => !seen.has(member.id) && seen.add(member.id));
	const positions = new Map(Object.keys(placements).map((id, position) => [id, position]));
	roster.sort((a, b) => (positions.get(a.id) ?? Infinity) - (positions.get(b.id) ?? Infinity));
	const tiers = TIERS.map(tier => {
		const cards = roster.filter(member => placements[member.id] === tier.label).map(member => {
			const both = Boolean(member.twitchUsername && member.twitterUsername);
			const textWidth = cardWidth - (both ? 120 : 76);
			const twitch = member.twitchUsername ? lines(`@${member.twitchUsername}`, textWidth) : [];
			const twitter = member.twitterUsername ? lines(`@${member.twitterUsername}`, textWidth) : [];
			return { member, twitch, twitter, height: Math.max(84, (twitch.length + twitter.length) * 22 + 32) };
		});
		const rows = [];
		for (let i = 0; i < cards.length; i += columns) {
			const items = cards.slice(i, i + columns);
			rows.push({ items, height: Math.max(...items.map(card => card.height)) });
		}
		return { ...tier, rows, height: Math.max(100, rows.reduce((height, row) => height + row.height + gap, gap)) };
	});
	const height = tiers.reduce((total, tier) => total + tier.height, 0) + 136;
	// Use high-density output on every device, independent of the phone's viewport.
	// 32 megapixels caps raw canvas memory at about 128 MB before PNG encoding.
	let scale = 0;
	for (const maxPixels of [32_000_000, 16_000_000]) {
		const candidate = Math.min(3, Math.sqrt(maxPixels / (width * height)), 16_384 / height);
		if (candidate < 1) continue;
		try {
			canvas.width = Math.floor(width * candidate);
			canvas.height = Math.floor(height * candidate);
			// Some mobile browsers accept dimensions but reject the backing allocation.
			ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1, 1);
			if (ctx.getImageData(0, 0, 1, 1).data[3] !== 255) throw new Error('Canvas allocation failed.');
			scale = candidate;
			break;
		} catch { canvas.width = 0; canvas.height = 0; }
	}
	if (!scale) throw new Error('This tierlist is too large to export as one image in this browser.');
	ctx.scale(scale, scale);
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';

	// Fetch only ranked members' pictures, deduplicate URLs and limit concurrent loads.
	const urls = [...new Set(roster.filter(member => placements[member.id]).flatMap(member => [
		member.twitchUsername ? member.twitchProfileImageUrl : null,
		member.twitterUsername ? member.twitterProfileImageUrl : null
	]).filter((url): url is string => Boolean(url)))];
	const images = new Map<string, ExportImage | null>();
	function releaseImages() {
		for (const image of images.values()) {
			if (image && 'close' in image) image.close();
			else if (image) image.src = '';
		}
		images.clear();
	}
	let next = 0;
	const controller = new AbortController();
	const deadline = setTimeout(() => controller.abort(), 15_000);
	const icons = new Map<string, HTMLImageElement>();
	try {
		const iconLoads = Object.entries({ twitch: twitchIcon, twitter: twitterIcon }).map(async ([platform, svg]) => {
			const url = URL.createObjectURL(new Blob([svg.replaceAll('currentColor', color(platform))], { type: 'image/svg+xml' }));
			try {
				const image = await loadImage(url, controller.signal);
				if (!image) throw new Error('Unable to load the platform logos. Please try again.');
				icons.set(platform, image);
			} finally { URL.revokeObjectURL(url); }
		});
		await Promise.all([...iconLoads, ...Array.from({ length: Math.min(4, urls.length) }, async () => {
			while (next < urls.length) {
				const url = urls[next++];
				const image = await loadAvatar(url, controller.signal);
				if (controller.signal.aborted) {
					if (image && 'close' in image) image.close();
					else if (image) image.src = '';
				} else images.set(url, image);
			}
		})]);
	} catch (error) {
		controller.abort();
		releaseImages();
		canvas.width = 0; canvas.height = 0;
		throw error;
	} finally { clearTimeout(deadline); }
	let fallbackCount = 0;
	function avatar(platform: 'twitch' | 'twitter', username: string, url: string | null | undefined, x: number, y: number) {
		const size = 40;
		ctx!.save();
		ctx!.beginPath(); ctx!.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); ctx!.clip();
		ctx!.fillStyle = color('raised'); ctx!.fillRect(x, y, size, size);
		const image = url ? images.get(url) : null;
		if (image) {
			const imageWidth = 'naturalWidth' in image ? image.naturalWidth : image.width;
			const imageHeight = 'naturalHeight' in image ? image.naturalHeight : image.height;
			const crop = Math.min(imageWidth, imageHeight);
			ctx!.drawImage(image, (imageWidth - crop) / 2, (imageHeight - crop) / 2, crop, crop, x, y, size, size);
		} else {
			if (url) fallbackCount++;
			ctx!.fillStyle = color('secondary'); ctx!.font = `bold 13px ${font}`; ctx!.textAlign = 'center';
			ctx!.fillText(username.slice(0, 2).toUpperCase(), x + 20, y + 25);
		}
		ctx!.restore();
		ctx!.fillStyle = color('surface'); ctx!.fillRect(x + 26, y + 26, 18, 18);
		ctx!.drawImage(icons.get(platform)!, x + 28, y + 28, 14, 14);
	}
	ctx.fillStyle = color('canvas'); ctx.fillRect(0, 0, width, height);
	ctx.fillStyle = color('foreground'); ctx.font = `bold 30px ${font}`; ctx.fillText('YRG Community Tierlist', padding, 46);
	ctx.fillStyle = color('muted'); ctx.font = `16px ${font}`;
	const rankedCount = roster.filter(member => placements[member.id]).length;
	ctx.fillText(`${rankedCount} ${rankedCount === 1 ? 'member' : 'members'} ranked`, padding, 74);
	let y = 96;
	for (const tier of tiers) {
		ctx.fillStyle = color('surface'); ctx.fillRect(padding, y, width - padding * 2, tier.height);
		ctx.fillStyle = color(`tier-${tier.label === 'WHO?' ? 'unknown' : tier.label.toLowerCase()}`);
		ctx.fillRect(padding, y, labelWidth, tier.height);
		ctx.fillStyle = color('on-tier'); ctx.font = `bold ${tier.label === 'WHO?' ? 22 : 32}px ${font}`; ctx.textAlign = 'center';
		ctx.fillText(tier.label, padding + labelWidth / 2, y + tier.height / 2 + 10);
		ctx.textAlign = 'left';
		let rowY = y + gap;
		for (const row of tier.rows) {
			row.items.forEach((card, index) => {
				const x = padding + labelWidth + gap + index * (cardWidth + gap);
				ctx.fillStyle = color('canvas'); ctx.beginPath(); ctx.roundRect(x, rowY, cardWidth, row.height, 10); ctx.fill();
				ctx.strokeStyle = color('border'); ctx.stroke();
				const both = Boolean(card.member.twitchUsername && card.member.twitterUsername);
				if (card.member.twitchUsername) avatar('twitch', card.member.twitchUsername, card.member.twitchProfileImageUrl, x + 10, rowY + (row.height - 40) / 2);
				if (card.member.twitterUsername) avatar('twitter', card.member.twitterUsername, card.member.twitterProfileImageUrl, both ? x + cardWidth - 50 : x + 10, rowY + (row.height - 40) / 2);
				ctx.fillStyle = color('content'); ctx.font = `bold 18px ${font}`;
				ctx.textAlign = 'left';
				card.twitch.forEach((line, i) => ctx.fillText(line, x + 60, rowY + 27 + i * 22));
				ctx.textAlign = both ? 'right' : 'left';
				card.twitter.forEach((line, i) => ctx.fillText(line, both ? x + cardWidth - 60 : x + 60, rowY + row.height - 20 - (card.twitter.length - 1 - i) * 22));
				ctx.textAlign = 'left';
			});
			rowY += row.height + gap;
		}
		ctx.strokeStyle = color('border'); ctx.strokeRect(padding, y, width - padding * 2, tier.height);
		y += tier.height;
	}
	try {
		const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Unable to create the PNG image.')), 'image/png'));
		return { blob, fallbackCount };
	} finally {
		releaseImages();
		canvas.width = 0; canvas.height = 0;
	}
}

export async function downloadTierlistImage(members: CardMember[], placements: Placements) {
	const { blob, fallbackCount } = await createTierlistImage(members, placements);
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'yrg-tierlist.png';
	document.body.append(link);
	try { link.click(); }
	finally {
		link.remove();
		// Give mobile browsers time to begin saving before releasing the object URL.
		setTimeout(() => URL.revokeObjectURL(url), 30_000);
	}
	return { fallbackCount };
}
