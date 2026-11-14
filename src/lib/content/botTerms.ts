/**
 * The terms of the Telegram bot's paid readings (linked from the bot's invoices and /terms). Only English, Russian
 * and Ukrainian: the languages the bot speaks. Section for section and paragraph for paragraph the same in every
 * language (a test checks), so no translation drops a statement.
 */

export const BOT_TERMS_LOCALES = ['en', 'ru', 'uk'] as const;
export type BotTermsLocale = (typeof BOT_TERMS_LOCALES)[number];

export const BOT_TERMS_CONTACT = 'privacy@natalview.com';

export interface BotTerms {
	title: string;
	/** The terms' date, shown under the title. */
	updated: string;
	sections: { heading: string; body: string[] }[];
}

export const BOT_TERMS: Record<BotTermsLocale, BotTerms> = {
	en: {
		title: 'Terms of the paid readings in the NatalView bot',
		updated: 'Last updated 13 November 2026',
		sections: [
			{
				heading: 'What you buy',
				body: [
					'The bot sells two texts about your birth chart, paid in Telegram Stars: an in-depth reading of your chart and a compatibility reading for you and someone whose details you enter. It also answers questions about your chart for free, up to 3 in 24 hours.',
					'The texts are made by Claude, an AI model from Anthropic. They are for self-reflection.',
					'They are not predictions, and not medical, legal or financial advice.'
				]
			},
			{
				heading: 'Prices',
				body: [
					'An in-depth reading of your chart costs 25 Stars. A compatibility reading costs 35 Stars. Answers to questions are free, up to 3 in 24 hours.',
					'The invoice shows the price before you pay. If you don’t pay, nothing is charged.'
				]
			},
			{
				heading: 'Delivery',
				body: ['The text arrives in the chat right after you pay. It usually takes less than a minute.']
			},
			{
				heading: 'Refunds',
				body: [
					'If the bot can’t make the text, it returns your Stars automatically and tells you so.',
					'For any other refund request, send /paysupport to the bot within 14 days of the payment.'
				]
			},
			{
				heading: 'Personal use',
				body: ['The texts are for your own personal use. Please don’t resell them.']
			},
			{
				heading: 'Your data',
				body: ['What the bot does with your data is described in its privacy policy.']
			},
			{
				heading: 'Contact',
				body: [`Questions about a payment: ${BOT_TERMS_CONTACT}`]
			}
		]
	},
	ru: {
		title: 'Условия платных разборов в боте NatalView',
		updated: 'Обновлено 13 ноября 2026 года',
		sections: [
			{
				heading: 'Что ты покупаешь',
				body: [
					'Бот продаёт два текста о твоей натальной карте за звёзды Telegram: подробный разбор твоей карты и разбор совместимости с человеком, которого ты укажешь. А ещё он бесплатно отвечает на вопросы о твоей карте, до 3 за 24 часа.',
					'Тексты пишет Claude, модель ИИ от Anthropic. Они нужны для самопознания.',
					'Это не предсказания и не медицинский, юридический или финансовый совет.'
				]
			},
			{
				heading: 'Цены',
				body: [
					'Подробный разбор твоей карты стоит 25 звёзд. Разбор совместимости стоит 35 звёзд. Ответы на вопросы бесплатны, до 3 за 24 часа.',
					'Цена видна в счёте до оплаты. Если ты не оплатишь, ничего не спишется.'
				]
			},
			{
				heading: 'Доставка',
				body: ['Текст приходит в чат сразу после оплаты. Обычно это занимает меньше минуты.']
			},
			{
				heading: 'Возврат',
				body: [
					'Если бот не сможет подготовить текст, он сам вернёт звёзды и сообщит об этом.',
					'По любым другим вопросам о возврате отправь боту /paysupport в течение 14 дней после оплаты.'
				]
			},
			{
				heading: 'Личное использование',
				body: ['Тексты только для твоего личного использования. Пожалуйста, не перепродавай их.']
			},
			{
				heading: 'Твои данные',
				body: ['Что бот делает с твоими данными, написано в его политике конфиденциальности.']
			},
			{
				heading: 'Связаться',
				body: [`Вопросы об оплате: ${BOT_TERMS_CONTACT}`]
			}
		]
	},
	uk: {
		title: 'Умови платних розборів у боті NatalView',
		updated: 'Оновлено 13 листопада 2026 року',
		sections: [
			{
				heading: 'Що ти купуєш',
				body: [
					'Бот продає два тексти про твою натальну карту за зірки Telegram: детальний розбір твоєї карти і розбір сумісності з людиною, яку ти вкажеш. А ще він безкоштовно відповідає на запитання про твою карту, до 3 за 24 години.',
					'Тексти пише Claude, модель ШІ від Anthropic. Вони призначені для самопізнання.',
					'Це не передбачення і не медична, юридична чи фінансова порада.'
				]
			},
			{
				heading: 'Ціни',
				body: [
					'Детальний розбір твоєї карти коштує 25 зірок. Розбір сумісності коштує 35 зірок. Відповіді на запитання безкоштовні, до 3 за 24 години.',
					'Ціну видно в рахунку до оплати. Якщо ти не оплатиш рахунок, нічого не буде списано.'
				]
			},
			{
				heading: 'Доставка',
				body: ['Текст приходить у чат одразу після оплати. Зазвичай на це йде менше хвилини.']
			},
			{
				heading: 'Повернення',
				body: [
					'Якщо бот не зможе створити текст, він сам поверне зірки й повідомить про це.',
					'З будь-яких інших питань про повернення надішли боту /paysupport протягом 14 днів після оплати.'
				]
			},
			{
				heading: 'Особисте використання',
				body: ['Тексти лише для твого особистого використання. Будь ласка, не перепродуй їх.']
			},
			{
				heading: 'Твої дані',
				body: ['Що бот робить із твоїми даними, написано в його політиці конфіденційності.']
			},
			{
				heading: 'Зв’язатися',
				body: [`Питання щодо оплати: ${BOT_TERMS_CONTACT}`]
			}
		]
	}
};
