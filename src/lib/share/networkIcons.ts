import { siFacebook, siInstagram, siReddit, siTelegram, siThreads, siWhatsapp, siX } from 'simple-icons';
import type { ShareTarget } from './sharePlan';

/** Every network people look for, by its own logo: they recognise their network, not a generic button. */
export const NETS: Record<Exclude<ShareTarget, 'other'>, { name: string; icon: string }> = {
	instagram: { name: 'Instagram', icon: siInstagram.path },
	telegram: { name: 'Telegram', icon: siTelegram.path },
	whatsapp: { name: 'WhatsApp', icon: siWhatsapp.path },
	reddit: { name: 'Reddit', icon: siReddit.path },
	x: { name: 'X', icon: siX.path },
	facebook: { name: 'Facebook', icon: siFacebook.path },
	threads: { name: 'Threads', icon: siThreads.path }
};

// Share symbol after Feather Icons (MIT).
export const MORE_ICON = 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13';
