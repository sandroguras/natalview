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
		updated: 'Last updated 12 November 2026',
		sections: [
			{
				heading: 'What you buy',
				body: [
					'The bot sells three texts about your birth chart, paid in Telegram Stars: an AI reading of your chart, a compatibility reading with someone you enter, and an answer to one question about your chart.',
					'The texts are made by Claude, an AI model from Anthropic. They are for self-reflection.',
					'They are not predictions, and not medical, legal or financial advice.'
				]
			},
			{
				heading: 'Prices',
				body: [
					'An AI reading of your chart costs 25 Stars. A compatibility reading costs 35 Stars. An answer to one question costs 10 Stars.',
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
		updated: 'Обновлено 12 ноября 2026 года',
		sections: [
			{
				heading: 'Что ты покупаешь',
				body: [
					'Бот продаёт три текста о твоей натальной карте за звёзды Telegram: разбор твоей карты от ИИ, разбор совместимости с человеком, которого ты укажешь, и ответ на один вопрос о твоей карте.',
					'Тексты пишет Claude, модель ИИ от Anthropic. Они нужны для самопознания.',
					'Это не предсказания и не медицинский, юридический или финансовый совет.'
				]
			},
			{
				heading: 'Цены',
				body: [
					'Разбор твоей карты от ИИ стоит 25 звёзд. Разбор совместимости стоит 35 звёзд. Ответ на один вопрос стоит 10 звёзд.',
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
					'Если бот не смог сделать текст, он сам вернёт звёзды и скажет об этом.',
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
		updated: 'Оновлено 12 листопада 2026 року',
		sections: [
			{
				heading: 'Що ти купуєш',
				body: [
					'Бот продає три тексти про твою натальну карту за зірки Telegram: розбір твоєї карти від ШІ, розбір сумісності з людиною, яку ти вкажеш, і відповідь на одне запитання про твою карту.',
					'Тексти пише Claude, модель ШІ від Anthropic. Вони потрібні для самопізнання.',
					'Це не передбачення і не медична, юридична чи фінансова порада.'
				]
			},
			{
				heading: 'Ціни',
				body: [
					'Розбір твоєї карти від ШІ коштує 25 зірок. Розбір сумісності коштує 35 зірок. Відповідь на одне запитання коштує 10 зірок.',
					'Ціна видна в рахунку до оплати. Якщо ти не сплатиш, нічого не спишеться.'
				]
			},
			{
				heading: 'Доставка',
				body: ['Текст приходить у чат одразу після оплати. Зазвичай це займає менше хвилини.']
			},
			{
				heading: 'Повернення',
				body: [
					'Якщо бот не зміг зробити текст, він сам поверне зірки й скаже про це.',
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
