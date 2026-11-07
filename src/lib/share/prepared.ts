import type { Format as Picture } from './sharePlan';

export type Pictures = Record<Picture, File>;
type Build = (hidden: boolean) => Promise<Pictures>;

/**
 * The share pictures, built ahead of the tap: browsers allow sharing a file, opening a tab or copying only for a moment
 * after it, and building a picture takes longer than that on phones. Kept apart by the "hide birth data" flag, so a
 * picture with the date and place is never handed out once "Hide" is ticked; only the newest build for a flag counts.
 */
export class PreparedPictures {
	#ready = new Map<boolean, Pictures>();
	#failed = new Set<boolean>();
	/** The newest request for each flag; a build that settles for an older one is dropped. */
	#latest = new Map<boolean, number>();
	#seq = 0;
	#onchange: () => void;

	/** `onchange` runs whenever a current build settles (ready or failed), so a view can redraw. */
	constructor(onchange: () => void = () => {}) {
		this.#onchange = onchange;
	}

	/** Starts building the pictures for this flag; anything built or building for it before is forgotten. */
	request(hidden: boolean, build: Build): void {
		const id = ++this.#seq;
		this.#latest.set(hidden, id);
		this.#ready.delete(hidden);
		this.#failed.delete(hidden);
		const current = () => this.#latest.get(hidden) === id;
		let job: Promise<Pictures>;
		try {
			job = build(hidden);
		} catch (e) {
			job = Promise.reject(e);
		}
		job.then(
			(pictures) => {
				if (!current()) return;
				this.#ready.set(hidden, pictures);
				this.#onchange();
			},
			() => {
				if (!current()) return;
				this.#failed.add(hidden);
				this.#onchange();
			}
		);
	}

	/** The pictures built for exactly this flag, or null while they are being built (or failed). */
	get(hidden: boolean): Pictures | null {
		return this.#ready.get(hidden) ?? null;
	}

	/** A build for this flag is running or done; false before the first request and after a failure. */
	has(hidden: boolean): boolean {
		return this.#latest.has(hidden) && !this.#failed.has(hidden);
	}

	/** The newest build for this flag failed. */
	failed(hidden: boolean): boolean {
		return this.#failed.has(hidden);
	}
}
