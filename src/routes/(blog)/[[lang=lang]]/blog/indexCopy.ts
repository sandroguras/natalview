import type { Locale } from '$lib/i18n/locales';
export const indexCopy: Record<Exclude<Locale, 'en'>, { intro: string }> = {
	ru: {
		intro: 'Узнайте, как читать натальную карту, настраивать аспекты и орбисы и проверять разбор, сделанный ИИ.'
	},
	uk: {
		intro: 'Дізнайтеся, як читати натальну карту, налаштовувати аспекти й орбіси та перевіряти тлумачення, зроблене ШІ.'
	},
	pl: {
		intro: 'Dowiedz się, jak czytać horoskop urodzeniowy, dostosowywać aspekty i orby oraz sprawdzać interpretację przygotowaną przez AI.'
	},
	ro: {
		intro: 'Află cum să îți citești harta natală, să personalizezi aspectele și orburile și să verifici o interpretare făcută de AI.'
	},
	it: {
		intro: 'Scopri come leggere il tuo tema natale, personalizzare aspetti e orbi e verificare un’interpretazione fatta dall’IA.'
	},
	es: {
		intro: 'Aprende a leer tu carta natal, personalizar los aspectos y orbes y comprobar una interpretación hecha por IA.'
	},
	pt: {
		intro: 'Aprenda a ler seu mapa astral, personalizar aspectos e orbes e conferir uma interpretação feita por IA.'
	},
	fr: {
		intro: 'Apprenez à lire votre thème natal, à personnaliser les aspects et les orbes et à vérifier une interprétation faite par l’IA.'
	},
	de: {
		intro: 'Lerne, dein Geburtshoroskop zu lesen, Aspekte und Orben anzupassen und eine KI-Deutung zu überprüfen.'
	},
	tr: {
		intro: 'Doğum haritanızı okumayı, açıları ve orbları özelleştirmeyi ve yapay zekâ yorumunu kontrol etmeyi öğrenin.'
	},
	zh: {
		intro: '学习如何解读本命盘、自定义相位和容许度，并核对 AI 解读。'
	},
	ja: {
		intro: '出生図の読み方、アスペクトとオーブのカスタマイズ方法、AIによる鑑定結果の確かめ方を学べます。'
	}
};
