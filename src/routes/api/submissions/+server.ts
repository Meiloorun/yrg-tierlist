import { json } from '@sveltejs/kit';
import { getBrowserId } from '#lib/server/anonymous-browser.ts';
import { saveSubmission, SubmissionError } from '#lib/server/submissions.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const browserId = getBrowserId(cookies);
	if (!browserId) return json({ message: 'Reload the page and allow cookies before submitting.' }, { status: 400 });
	if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ message: 'Send the tierlist as JSON.' }, { status: 415 });
	const maxBytes = 128 * 1024;
	if (Number(request.headers.get('content-length') ?? 0) > maxBytes) return json({ message: 'The tierlist is too large.' }, { status: 413 });
	const raw = await request.text();
	if (Buffer.byteLength(raw, 'utf8') > maxBytes) return json({ message: 'The tierlist is too large.' }, { status: 413 });
	let body: unknown;
	try { body = JSON.parse(raw); } catch { return json({ message: 'Invalid tierlist JSON.' }, { status: 400 }); }
	if (!body || typeof body !== 'object' || Array.isArray(body) || !('placements' in body) || Object.keys(body).some((key) => key !== 'placements')) {
		return json({ message: 'Provide a placements object.' }, { status: 400 });
	}
	try {
		const submission = await saveSubmission(browserId, body.placements);
		return json({ submission }, { headers: { 'cache-control': 'private, no-store' } });
	} catch (caught) {
		if (caught instanceof SubmissionError) return json({ message: caught.message }, { status: caught.status });
		return json({ message: 'Unable to save your tierlist. Your draft has been kept. Please try again.' }, { status: 503 });
	}
};
