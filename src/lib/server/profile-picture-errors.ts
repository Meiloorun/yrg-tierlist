/** A safe provider error that can be shown directly in the member editor. */
export class ProfilePictureRateLimitError extends Error {
	readonly retryAfterSeconds: number | null;

	constructor(provider: string, headers: Headers) {
		const retry = headers.get('retry-after');
		const reset = headers.get('x-rate-limit-reset');
		let seconds: number | null = null;
		if (retry?.trim()) {
			seconds = /^\d+(?:\.\d+)?$/.test(retry.trim()) ? Number(retry)
				: (Date.parse(retry) - Date.now()) / 1000;
		}
		if ((!Number.isFinite(seconds) || seconds === null || seconds < 0) && reset?.trim()) {
			const timestamp = Number(reset);
			// Providers use both Unix seconds and Unix milliseconds for this header.
			seconds = ((timestamp < 1e12 ? timestamp * 1000 : timestamp) - Date.now()) / 1000;
		}
		seconds = seconds !== null && Number.isFinite(seconds) && seconds >= 0 ? Math.max(1, Math.ceil(seconds)) : null;
		const amount = seconds === null ? null : seconds < 60 ? seconds : Math.ceil(seconds / (seconds < 3600 ? 60 : 3600));
		const unit = seconds !== null && seconds < 60 ? 'second' : seconds !== null && seconds < 3600 ? 'minute' : 'hour';
		const wait = seconds === null ? 'Please try again later.'
			: `Try again in ${seconds >= 60 ? 'about ' : ''}${amount} ${unit}${amount === 1 ? '' : 's'}.`;
		super(`${provider} rate limit reached. ${wait}`);
		this.name = 'ProfilePictureRateLimitError';
		this.retryAfterSeconds = seconds;
	}
}
