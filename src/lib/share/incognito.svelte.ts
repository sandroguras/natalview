import { readIncognito, writeIncognito } from './incognito';

const store = () => (typeof localStorage === 'undefined' ? undefined : localStorage);

let on = $state(readIncognito(store()));

/** The incognito tick, one for the Share and the Download menus: setting it remembers it in this browser. */
export const incognito = {
	get on() {
		return on;
	},
	set on(value: boolean) {
		on = value;
		writeIncognito(store(), value);
	}
};
