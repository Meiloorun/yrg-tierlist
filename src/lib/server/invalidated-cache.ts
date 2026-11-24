/** One in-memory result per process, shared until explicitly invalidated. */
export function createInvalidatedCache<T>(load: () => Promise<T>) {
	let generation = 0;
	let pending: Promise<T> | undefined;

	return {
		invalidate() {
			generation++;
			pending = undefined;
		},
		async get(): Promise<T> {
			for (;;) {
				const startedAt = generation;
				// Cache the promise too, so concurrent visitors share one calculation.
				const request = pending ??= Promise.resolve().then(load);
				try {
					const value = await request;
					// A write during loading makes this snapshot obsolete. Join the new load.
					if (generation !== startedAt) continue;
					return value;
				} catch (error) {
					if (generation !== startedAt) continue;
					if (pending === request) pending = undefined;
					throw error;
				}
			}
		}
	};
}
