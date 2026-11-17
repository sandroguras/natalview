import type { Locale } from '$lib/i18n/locales';

/**
 * The site's terms of sale, at /terms/ (and /ru/terms/, /uk/terms/). Only English, Russian and Ukrainian; every other
 * language links the English page. Laid out as the privacy page (sitePrivacy.ts): section for section and paragraph
 * for paragraph the same in every language (a test checks). States only what the site really does, so a change in
 * the plan, its limits or how it is sold means a change here.
 */

export const SITE_TERMS_LOCALES = ['en', 'ru', 'uk'] as const;
export type SiteTermsLocale = (typeof SITE_TERMS_LOCALES)[number];

export const SITE_TERMS_CONTACT = 'hello@natalview.com';

/** The words in each language's terms that the page turns into a link to the privacy page (each appears once). */
export const SITE_TERMS_PRIVACY_LINK: Record<SiteTermsLocale, string> = {
	en: 'privacy policy',
	ru: 'политике конфиденциальности',
	uk: 'політиці конфіденційності'
};

/** The terms page for a language: its own for Russian and Ukrainian, the English one for every other language. */
export function termsPath(locale: Locale): string {
	return (SITE_TERMS_LOCALES as readonly string[]).includes(locale) && locale !== 'en' ? `/${locale}/terms/` : '/terms/';
}

export interface SiteTerms {
	title: string;
	/** For search results and link previews. */
	description: string;
	/** The terms' date, shown under the title. */
	updated: string;
	sections: { heading: string; body: string[] }[];
}

export const SITE_TERMS: Record<SiteTermsLocale, SiteTerms> = {
	en: {
		title: 'NatalView terms of sale',
		description: 'What the free account and the monthly plan give you, what the plan costs, how to cancel and how refunds work.',
		updated: 'Last updated 17 November 2026',
		sections: [
			{
				heading: 'Who runs the site',
				body: [
					'NatalView runs this site. These terms cover the free account and the monthly plan. By signing in or buying the plan, you agree to them.',
					'How your data is handled is in the privacy policy.'
				]
			},
			{
				heading: 'What you get',
				body: [
					'Without an account: make charts, compare charts, see today’s sky, make pictures and share links. No readings and no saved charts.',
					'With a free account (you sign in with a code sent by email): your charts saved in My people on every device, a short reading of a single chart (about one screen), up to 3 short readings a day, and the “Text for AI” download.',
					'With the monthly plan: every full reading (your chart by topic, a saved person’s chart, a pair, the sky on any day, the Vedic chart), up to 30 readings a day.',
					'A day for these limits is a UTC day.'
				]
			},
			{
				heading: 'Price and payment',
				body: [
					'The monthly plan costs $4.99 a month. Tax may be added at checkout, and checkout shows the price in your local currency.',
					'The plan is sold through Link, Stripe’s service. Link is the reseller, and it sends your receipts. Your card and payment details go to Stripe and Link, never to NatalView.'
				]
			},
			{
				heading: 'Renewal and cancelling',
				body: [
					'The plan renews every month until you cancel it.',
					'To cancel, open My people and tap “Manage”, which opens Stripe’s customer portal, or cancel on link.com. The plan stays until the end of the month you paid for.'
				]
			},
			{
				heading: 'Refunds',
				body: [
					`To ask for a refund, contact Link support or write to ${SITE_TERMS_CONTACT}. Stripe can refund a payment within 60 days.`
				]
			},
			{
				heading: 'Deleting your account',
				body: [
					'Deleting your account cancels the plan at once and asks Stripe to delete your customer record. There is no refund for the rest of the month.'
				]
			},
			{
				heading: 'About the readings',
				body: [
					'Readings are written by AI (Anthropic’s Claude) from your chart. They are for reflection and entertainment. They are not advice about health, money or law.'
				]
			},
			{
				heading: 'Changes',
				body: ['We announce a change in the price at least 30 days ahead.']
			},
			{
				heading: 'Contact',
				body: [`Questions about these terms or a payment: ${SITE_TERMS_CONTACT}`]
			}
		]
	},
	ru: {
		title: 'Условия продажи NatalView',
		description: 'Что дают бесплатный аккаунт и месячный план, сколько стоит план, как его отменить и как работают возвраты.',
		updated: 'Обновлено 17 ноября 2026 года',
		sections: [
			{
				heading: 'Кто ведёт сайт',
				body: [
					'Сайт ведёт NatalView. Эти условия относятся к бесплатному аккаунту и месячному плану. Входя в аккаунт или покупая план, ты с ними соглашаешься.',
					'Как обрабатываются твои данные, написано в политике конфиденциальности.'
				]
			},
			{
				heading: 'Что ты получаешь',
				body: [
					'Без аккаунта: строить карты, сравнивать карты, смотреть небо сегодня, делать картинки и делиться ссылками. Разборов и сохранённых карт нет.',
					'С бесплатным аккаунтом (ты входишь по коду из письма): карты, сохранённые в «Моих людях» на всех устройствах, короткий разбор одной карты (примерно на один экран), до 3 коротких разборов в день и кнопка «Текст для ИИ» для скачивания.',
					'С месячным планом: все полные разборы (твоя карта по темам, карта сохранённого человека, пара, небо в любой день, ведическая карта), до 30 разборов в день.',
					'День для этих ограничений считается по UTC.'
				]
			},
			{
				heading: 'Цена и оплата',
				body: [
					'Месячный план стоит $4.99 в месяц. При оплате к цене может добавиться налог, а цену в твоей местной валюте покажет страница оплаты.',
					'План продаётся через Link, сервис Stripe. Link выступает продавцом и присылает тебе чеки. Данные карты и платежа попадают к Stripe и Link и никогда не попадают в NatalView.'
				]
			},
			{
				heading: 'Продление и отмена',
				body: [
					'План продлевается каждый месяц, пока ты его не отменишь.',
					'Чтобы отменить, открой «Мои люди» и нажми «Управлять»: откроется портал клиента Stripe. Можно отменить и на link.com. План действует до конца оплаченного месяца.'
				]
			},
			{
				heading: 'Возвраты',
				body: [
					`Чтобы попросить возврат, обратись в поддержку Link или напиши на ${SITE_TERMS_CONTACT}. Stripe может вернуть платёж в течение 60 дней.`
				]
			},
			{
				heading: 'Удаление аккаунта',
				body: [
					'Удаление аккаунта сразу отменяет план, а NatalView просит Stripe удалить твою запись клиента. За остаток месяца деньги не возвращаются.'
				]
			},
			{
				heading: 'О разборах',
				body: [
					'Разборы пишет ИИ (Claude от Anthropic) по твоей карте. Они нужны для размышлений и развлечения. Это не совет по здоровью, деньгам или праву.'
				]
			},
			{
				heading: 'Изменения',
				body: ['Об изменении цены мы сообщаем не позже чем за 30 дней.']
			},
			{
				heading: 'Связаться',
				body: [`Вопросы об этих условиях или об оплате: ${SITE_TERMS_CONTACT}`]
			}
		]
	},
	uk: {
		title: 'Умови продажу NatalView',
		description: 'Що дають безкоштовний акаунт і місячний план, скільки коштує план, як його скасувати і як працюють повернення.',
		updated: 'Оновлено 17 листопада 2026 року',
		sections: [
			{
				heading: 'Хто веде сайт',
				body: [
					'Сайт веде NatalView. Ці умови стосуються безкоштовного акаунта і місячного плану. Входячи в акаунт або купуючи план, ти з ними погоджуєшся.',
					'Як обробляються твої дані, написано в політиці конфіденційності.'
				]
			},
			{
				heading: 'Що ти отримуєш',
				body: [
					'Без акаунта: будувати карти, порівнювати карти, дивитися небо сьогодні, робити картинки і ділитися посиланнями. Розборів і збережених карт немає.',
					'З безкоштовним акаунтом (ти входиш за кодом із листа): карти, збережені в «Моїх людях» на всіх пристроях, короткий розбір однієї карти (приблизно на один екран), до 3 коротких розборів на день і кнопка «Текст для ШІ» для завантаження.',
					'З місячним планом: усі повні розбори (твоя карта за темами, карта збереженої людини, пара, небо в будь-який день, ведична карта), до 30 розборів на день.',
					'День для цих обмежень рахується за UTC.'
				]
			},
			{
				heading: 'Ціна й оплата',
				body: [
					'Місячний план коштує $4.99 на місяць. Під час оплати до ціни може додатися податок, а ціну у твоїй місцевій валюті покаже сторінка оплати.',
					'План продається через Link, сервіс Stripe. Link виступає продавцем і надсилає тобі чеки. Дані картки й платежу потрапляють до Stripe і Link і ніколи не потрапляють у NatalView.'
				]
			},
			{
				heading: 'Продовження і скасування',
				body: [
					'План продовжується щомісяця, доки ти його не скасуєш.',
					'Щоб скасувати, відкрий «Мої люди» й натисни «Керувати»: відкриється портал клієнта Stripe. Можна скасувати й на link.com. План діє до кінця оплаченого місяця.'
				]
			},
			{
				heading: 'Повернення коштів',
				body: [
					`Щоб попросити повернення, звернися до підтримки Link або напиши на ${SITE_TERMS_CONTACT}. Stripe може повернути платіж протягом 60 днів.`
				]
			},
			{
				heading: 'Видалення акаунта',
				body: [
					'Видалення акаунта одразу скасовує план, а NatalView просить Stripe видалити твій запис клієнта. За решту місяця гроші не повертаються.'
				]
			},
			{
				heading: 'Про розбори',
				body: [
					'Розбори пише ШІ (Claude від Anthropic) за твоєю картою. Вони потрібні для роздумів і розваги. Це не порада щодо здоров’я, грошей чи права.'
				]
			},
			{
				heading: 'Зміни',
				body: ['Про зміну ціни ми повідомляємо не пізніше ніж за 30 днів.']
			},
			{
				heading: 'Зв’язатися',
				body: [`Питання щодо цих умов або оплати: ${SITE_TERMS_CONTACT}`]
			}
		]
	}
};
