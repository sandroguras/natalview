import { combine } from './model.mjs';
import { explorer as previous } from '../phase9/explorer.mjs';
import { rise } from './observer.mjs';
export function explorer(core, extra, stars) {
	const bytes = combine(core, extra);
	return class Explorer extends previous(bytes, stars) {
		rise_trans_true_hor(...args) {
			return rise(this, ...args);
		}
	};
}
