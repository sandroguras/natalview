import type { Locale } from '$lib/i18n/locales';
/** The AI guide remains English only. Each localized link makes that clear. */
export const indexCopy: Record<Exclude<Locale, 'en'>, { intro: string; ai: string }> = {
	ru: {
		intro: 'Узнайте, как читать натальную карту, настраивать аспекты и орбисы и проверять разбор, сделанный ИИ.',
		ai: 'Как передать натальную карту в ChatGPT или Claude (на английском)'
	},
	uk: {
		intro: 'Дізнайтеся, як читати натальну карту, налаштовувати аспекти й орбіси та перевіряти тлумачення, зроблене ШІ.',
		ai: 'Як передати натальну карту в ChatGPT або Claude (англійською)'
	},
	pl: {
		intro: 'Dowiedz się, jak czytać horoskop urodzeniowy, dostosowywać aspekty i orby oraz sprawdzać interpretację przygotowaną przez AI.',
		ai: 'Jak przekazać swój horoskop urodzeniowy ChatGPT lub Claude (po angielsku)'
	},
	ro: {
		intro: 'Află cum să îți citești harta natală, să personalizezi aspectele și orburile și să verifici o interpretare făcută de AI.',
		ai: 'Cum să îi dai harta ta natală lui ChatGPT sau Claude (în engleză)'
	},
	it: {
		intro: 'Scopri come leggere il tuo tema natale, personalizzare aspetti e orbi e verificare un’interpretazione fatta dall’IA.',
		ai: 'Come fornire il tuo tema natale a ChatGPT o Claude (in inglese)'
	},
	es: {
		intro: 'Aprende a leer tu carta natal, personalizar los aspectos y orbes y comprobar una interpretación hecha por IA.',
		ai: 'Cómo pasarle tu carta natal a ChatGPT o Claude (en inglés)'
	},
	pt: {
		intro: 'Aprenda a ler seu mapa astral, personalizar aspectos e orbes e conferir uma interpretação feita por IA.',
		ai: 'Como passar seu mapa astral para o ChatGPT ou o Claude (em inglês)'
	},
	fr: {
		intro: 'Apprenez à lire votre thème natal, à personnaliser les aspects et les orbes et à vérifier une interprétation faite par l’IA.',
		ai: 'Comment transmettre votre thème natal à ChatGPT ou Claude (en anglais)'
	},
	de: {
		intro: 'Lerne, dein Geburtshoroskop zu lesen, Aspekte und Orben anzupassen und eine KI-Deutung zu überprüfen.',
		ai: 'So gibst du dein Geburtshoroskop an ChatGPT oder Claude weiter (auf Englisch)'
	},
	tr: {
		intro: 'Doğum haritanızı okumayı, açıları ve orbları özelleştirmeyi ve yapay zekâ yorumunu kontrol etmeyi öğrenin.',
		ai: 'Doğum haritanızı ChatGPT veya Claude ile nasıl paylaşabilirsiniz? (İngilizce)'
	},
	zh: {
		intro: '学习如何解读本命盘、自定义相位和容许度，并核对 AI 解读。',
		ai: '如何将本命盘提供给 ChatGPT 或 Claude（英文）'
	},
	ja: {
		intro: '出生図の読み方、アスペクトとオーブのカスタマイズ方法、AIによる鑑定結果の確かめ方を学べます。',
		ai: '出生図をChatGPTやClaudeに読み込ませる方法（英語）'
	}
};
