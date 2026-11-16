import type { Locale } from '$lib/i18n/locales';

interface Words {
	/** The code comes first, so it shows in the inbox list without opening the mail. */
	subject: (code: string) => string;
	intro: string;
	valid: string;
	ignore: string;
}

// Same voice as the site in each language (du, tu, ty, sen; vous in French and polite Japanese, as on the site).
// No long dashes anywhere. French puts a no-break space before the colon, as the site does.
const WORDS: Record<Locale, Words> = {
	en: {
		subject: (code) => `${code} is your NatalView code`,
		intro: 'Here’s your code to sign in to NatalView:',
		valid: 'It works for 10 minutes.',
		ignore: 'If you didn’t ask for it, just ignore this email.'
	},
	ru: {
		subject: (code) => `${code}: твой код для NatalView`,
		intro: 'Вот твой код для входа в NatalView:',
		valid: 'Он действует 10 минут.',
		ignore: 'Если это не твой запрос, просто не обращай внимания на это письмо.'
	},
	uk: {
		subject: (code) => `${code}: твій код для NatalView`,
		intro: 'Ось твій код для входу в NatalView:',
		valid: 'Він діє 10 хвилин.',
		ignore: 'Якщо це не твій запит, просто не зважай на цей лист.'
	},
	pl: {
		subject: (code) => `${code} to twój kod do NatalView`,
		intro: 'Oto twój kod do logowania w NatalView:',
		valid: 'Działa przez 10 minut.',
		ignore: 'Jeśli to nie twoja prośba, po prostu zignoruj tę wiadomość.'
	},
	ro: {
		subject: (code) => `${code} este codul tău NatalView`,
		intro: 'Iată codul tău pentru conectarea la NatalView:',
		valid: 'Este valabil 10 minute.',
		ignore: 'Dacă nu l-ai cerut tu, ignoră pur și simplu acest e-mail.'
	},
	de: {
		subject: (code) => `${code} ist dein NatalView-Code`,
		intro: 'Hier ist dein Code für die Anmeldung bei NatalView:',
		valid: 'Er gilt 10 Minuten.',
		ignore: 'Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail einfach.'
	},
	fr: {
		subject: (code) => `${code} est votre code NatalView`,
		intro: 'Voici votre code pour vous connecter à NatalView :',
		valid: 'Il est valable 10 minutes.',
		ignore: 'Si vous ne l’avez pas demandé, ignorez simplement cet e-mail.'
	},
	it: {
		subject: (code) => `${code} è il tuo codice NatalView`,
		intro: 'Ecco il tuo codice per accedere a NatalView:',
		valid: 'Vale per 10 minuti.',
		ignore: 'Se non l’hai chiesto tu, ignora pure questa email.'
	},
	es: {
		subject: (code) => `${code} es tu código de NatalView`,
		intro: 'Aquí tienes tu código para entrar en NatalView:',
		valid: 'Vale durante 10 minutos.',
		ignore: 'Si no lo has pedido tú, simplemente ignora este correo.'
	},
	pt: {
		subject: (code) => `${code} é o seu código do NatalView`,
		intro: 'Aqui está o seu código para entrar no NatalView:',
		valid: 'Ele vale por 10 minutos.',
		ignore: 'Se você não pediu, é só ignorar este e-mail.'
	},
	tr: {
		subject: (code) => `${code}: NatalView giriş kodun`,
		intro: 'NatalView’e giriş için kodun:',
		valid: '10 dakika geçerli.',
		ignore: 'Bunu sen istemediysen bu e-postayı görmezden gelebilirsin.'
	},
	zh: {
		subject: (code) => `${code} 是你的 NatalView 登录验证码`,
		intro: '这是你登录 NatalView 的验证码：',
		valid: '10 分钟内有效。',
		ignore: '如果不是你本人请求的，忽略这封邮件即可。'
	},
	ja: {
		subject: (code) => `${code} はNatalViewのログインコードです`,
		intro: 'NatalViewにログインするためのコードです：',
		valid: '10分間有効です。',
		ignore: 'お心当たりがない場合は、このメールを無視してください。'
	}
};

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

/** The sign-in code mail in a language: subject, plain text and a minimal HTML version of the same words. */
export function mailText(locale: Locale, code: string): { subject: string; text: string; html: string } {
	const w = WORDS[locale];
	const text = `${w.intro}\n\n${code}\n\n${w.valid} ${w.ignore}\n`;
	const html =
		`<p>${escapeHtml(w.intro)}</p>` +
		`<p style="font-size:28px;font-weight:bold;letter-spacing:4px">${escapeHtml(code)}</p>` +
		`<p>${escapeHtml(w.valid)} ${escapeHtml(w.ignore)}</p>`;
	return { subject: w.subject(code), text, html };
}
