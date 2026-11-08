import type { Format as Picture } from './sharePlan';

/**
 * The share pictures by format. A pair also brings `pages`: its tall picture cut into 4:5 pages, for the
 * messengers that shrink a shared photo (see pagesFor).
 */
export type Pictures = Record<Picture, File> & { pages?: File[] };
type Build = () => Promise<Pictures>;

/**
 * The share pictures, built ahead of the tap: browsers allow sharing a file, opening a tab or copying only for a moment
 * after it, and building a picture takes longer than that on phones. Only the newest build counts.
 */
export class PreparedPictures {
	#ready: Pictures | null = null;
	#failed = false;
	/** The newest request; a build that settles for an older one is dropped. */
	#latest = 0;
	#onchange: () => void;

	/** `onchange` runs whenever a current build settles (ready or failed), so a view can redraw. */
	constructor(onchange: () => void = () => {}) {
		this.#onchange = onchange;
	}

	/** Starts building the pictures; anything built or building before is forgotten. */
	request(build: Build): void {
		const id = ++this.#latest;
		this.#ready = null;
		this.#failed = false;
		const current = () => this.#latest === id;
		let job: Promise<Pictures>;
		try {
			job = build();
		} catch (e) {
			job = Promise.reject(e);
		}
		job.then(
			(pictures) => {
				if (!current()) return;
				this.#ready = pictures;
				this.#onchange();
			},
			() => {
				if (!current()) return;
				this.#failed = true;
				this.#onchange();
			}
		);
	}

	/** The pictures of the newest build, or null while it runs (or failed). */
	get(): Pictures | null {
		return this.#ready;
	}

	/** A build is running or done; false before the first request and after a failure. */
	has(): boolean {
		return this.#latest > 0 && !this.#failed;
	}

	/** The newest build failed. */
	failed(): boolean {
		return this.#failed;
	}
}
