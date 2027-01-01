import { explorer as previous } from '../phase8/explorer.mjs';
import { heliacal } from './visibility.mjs';
export function explorer(bytes, stars) {
	return class Explorer extends previous(bytes, stars) {
		heliacal_ut(...args) {
			return heliacal(this, ...args);
		}
	};
}
