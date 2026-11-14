import { readIncognito, writeIncognito } from './incognito';

/** The browser's storage, or undefined where it is missing or blocked (with site data blocked, reading it throws). */
const store = () => {
	try {
		return typeof localStorage === 'undefined' ? undefined : localStorage;
	} catch {
		return undefined;
	}
};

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
