/**
 * The Telegram bot's privacy policy (set in BotFather, which Telegram requires once a bot can save personal data).
 * Only English, Russian and Ukrainian: the languages the bot speaks. States only what the bot really does, so a
 * change in what it keeps means a change here. Section for section and paragraph for paragraph the same in every
 * language (a test checks), so no translation drops a statement.
 */

export const BOT_PRIVACY_LOCALES = ['en', 'ru', 'uk'] as const;
export type BotPrivacyLocale = (typeof BOT_PRIVACY_LOCALES)[number];

export const BOT_PRIVACY_CONTACT = 'privacy@natalview.com';

export interface BotPrivacy {
	title: string;
	/** The policy's date, shown under the title. */
	updated: string;
	sections: { heading: string; body: string[] }[];
}

export const BOT_PRIVACY: Record<BotPrivacyLocale, BotPrivacy> = {
	en: {
		title: 'Privacy policy of the NatalView bot',
		updated: 'Last updated 13 November 2026',
		sections: [
			{
				heading: 'Who runs the bot',
				body: [
					'The NatalView bot on Telegram is run by NatalView (natalview.com). It makes a picture of your natal chart from your birth date, time and place.',
					'This page says what the bot keeps, why, and how to remove it.'
				]
			},
			{
				heading: 'While you enter a chart',
				body: [
					'While you enter a birth date, time and place, and until you answer the question about saving, the bot keeps these details, encrypted.',
					'They are removed within a day at most, usually within the hour. If you don’t save the chart, the bot keeps no birth data after that.'
				]
			},
			{
				heading: 'What is saved (only if you agree)',
				body: [
					'The bot saves your chart only after you tap “Yes, it’s mine” under the question “Is this your chart?”, which says that tapping it saves the chart.',
					'Then it keeps your birth date, time and place, your Telegram user id, the language you chose, and when you agreed.',
					'It does not keep your name, username, photo or messages.',
					'Saved data is encrypted, and the key is kept apart from the data.',
					'The /chart command shows your saved chart.'
				]
			},
			{
				heading: 'Limiting misuse',
				body: [
					'To limit misuse, the bot counts how many charts each person made in the last hour and how many questions it answered for them in the last 24 hours. These counts hold no birth data.'
				]
			},
			{
				heading: 'Daily totals',
				body: [
					'The bot also keeps totals for each day, such as how many charts were made, saved and deleted, by language, and which link people opened the bot from (for example a link in a channel post). They hold no user id and no birth data, so they can’t be linked to you.'
				]
			},
			{
				heading: 'Deleting your data',
				body: [
					'Send /delete to the bot, and everything it keeps about you is erased at once. Only the count of answered questions stays until its 24 hours are up, so that deleting doesn’t reset the daily limit. It holds no birth data.',
					'If the bot shuts down, all saved data is deleted.'
				]
			},
			{
				heading: 'The site',
				body: [
					'To make a chart, the bot sends the details to the servers of natalview.com. They compute the chart and keep nothing.',
					'The “Full chart” button opens natalview.com, which works as the site itself describes.',
					'If you ask for the AI reading there, your chart is sent to DeepSeek to write it. DeepSeek may process this data in China. NatalView does not store it.'
				]
			},
			{
				heading: 'Readings and questions',
				body: [
					'For a paid text or an answer to a question, the bot sends your saved birth details to natalview.com, which computes your chart from them. For a compatibility reading it also sends the other person’s details there, and natalview.com computes both charts. Anthropic’s API, which writes the text, gets only the computed chart or charts and, if you ask a question, the text of that question. It does not get a birth date, time or place.',
					'The other person’s details are kept, encrypted, only until the text is sent, an hour at most. Your question is not kept.',
					'The bot keeps no payment records. Telegram keeps the transaction. The daily totals also count invoices, payments, refunds and answered questions.'
				]
			},
			{
				heading: 'Who else gets your data',
				body: [
					'Apart from that, nothing is sold or shared with anyone.',
					'Telegram itself keeps your chat history under Telegram’s own privacy policy.'
				]
			},
			{
				heading: 'Contact',
				body: [`Questions about your data: ${BOT_PRIVACY_CONTACT}`]
			}
		]
	},
	ru: {
		title: 'Политика конфиденциальности бота NatalView',
		updated: 'Обновлено 13 ноября 2026 года',
		sections: [
			{
				heading: 'Кто управляет ботом',
				body: [
					'Ботом NatalView в Telegram управляет NatalView (natalview.com). Бот рисует картинку твоей натальной карты по дате, времени и месту рождения.',
					'Здесь написано, что бот хранит, зачем и как это удалить.'
				]
			},
			{
				heading: 'Пока ты вводишь данные',
				body: [
					'Пока ты вводишь дату, время и место рождения и пока не ответишь на вопрос о сохранении, бот хранит эти данные в зашифрованном виде.',
					'Они удаляются не позже чем через сутки, обычно в течение часа. Если ты не сохранишь карту, после этого у бота не остаётся никаких данных рождения.'
				]
			},
			{
				heading: 'Что сохраняется (только с твоего согласия)',
				body: [
					'Бот сохраняет карту, только если ты нажмёшь «Да, моя» под вопросом «Это твоя карта?», где сказано, что это сохранит карту.',
					'Тогда он хранит дату, время и место рождения, твой id пользователя Telegram, выбранный язык и момент согласия.',
					'Бот не хранит ни твоё имя, ни @username, ни фото, ни сообщения.',
					'Сохранённые данные зашифрованы, а ключ хранится отдельно от них.',
					'Команда /chart показывает сохранённую карту.'
				]
			},
			{
				heading: 'Защита от злоупотреблений',
				body: [
					'Чтобы ограничить злоупотребления, бот считает, сколько карт каждый человек сделал за последний час и на сколько его вопросов ответил за последние 24 часа. В этих счётчиках нет данных рождения.'
				]
			},
			{
				heading: 'Общая статистика по дням',
				body: [
					'Ещё бот ведёт общие итоги за каждый день: например, сколько карт сделано, сохранено и удалено, по языкам, а также по какой ссылке открывали бота (например, из поста в канале). В них нет ни id пользователя, ни данных рождения, поэтому связать их с тобой нельзя.'
				]
			},
			{
				heading: 'Как всё удалить',
				body: [
					'Отправь боту /delete, и всё, что он хранит о тебе, сразу удалится. Остаётся только счётчик ответов на вопросы, пока не пройдут его 24 часа, чтобы удаление не сбрасывало дневной лимит. Данных рождения в нём нет.',
					'Если бот перестанет работать, все сохранённые данные будут удалены.'
				]
			},
			{
				heading: 'Сайт',
				body: [
					'Чтобы построить карту, бот отправляет данные на серверы natalview.com. Они рассчитывают карту и ничего не хранят.',
					'Кнопка «Полная карта» открывает natalview.com, а там всё работает так, как описано на самом сайте.',
					'Если ты попросишь там разбор от ИИ, для него карта отправится в DeepSeek. DeepSeek может обрабатывать эти данные в Китае. NatalView их не хранит.'
				]
			},
			{
				heading: 'Разборы и вопросы',
				body: [
					'Для платного текста или ответа на вопрос бот отправляет сохранённые данные рождения на natalview.com, где по ним рассчитывается твоя карта. Для разбора совместимости он отправляет туда и данные другого человека, и natalview.com рассчитывает обе карты. API Anthropic, который пишет текст, получает только рассчитанную карту или обе карты, а если ты задаёшь вопрос, то и текст этого вопроса. Даты, времени и места рождения он не получает.',
					'Данные другого человека хранятся в зашифрованном виде только до отправки текста, не дольше часа. Твой вопрос не хранится.',
					'Бот не хранит записей об оплате. Транзакцию хранит Telegram. В общие итоги по дням входят и счета, и оплаты, и возвраты, и ответы на вопросы.'
				]
			},
			{
				heading: 'Кто ещё получает данные',
				body: [
					'Кроме этого, данные никому не продаются и не передаются.',
					'Сам Telegram хранит историю чата по своей политике конфиденциальности.'
				]
			},
			{
				heading: 'Связаться',
				body: [`Вопросы о твоих данных: ${BOT_PRIVACY_CONTACT}`]
			}
		]
	},
	uk: {
		title: 'Політика конфіденційності бота NatalView',
		updated: 'Оновлено 13 листопада 2026 року',
		sections: [
			{
				heading: 'Хто керує ботом',
				body: [
					'Ботом NatalView у Telegram керує NatalView (natalview.com). Він малює твою натальну карту за датою, часом і місцем народження.',
					'Тут написано, що бот зберігає, навіщо і як це видалити.'
				]
			},
			{
				heading: 'Поки ти вводиш дані',
				body: [
					'Поки ти вводиш дату, час і місце народження і поки не відповіси на запитання про збереження, бот тримає ці дані в зашифрованому вигляді.',
					'Їх видаляють щонайпізніше через добу, зазвичай протягом години. Якщо ти не збережеш карту, після цього бот не тримає жодних даних народження.'
				]
			},
			{
				heading: 'Що зберігається (лише з твоєї згоди)',
				body: [
					'Бот зберігає карту, лише якщо ти натиснеш «Так, моя» під запитанням «Це твоя карта?», де сказано, що це збереже карту.',
					'Тоді він зберігає дату, час і місце народження, твій id користувача Telegram, обрану мову та момент згоди.',
					'Бот не зберігає ні твого імені, ні @username, ні фото, ні повідомлень.',
					'Збережені дані зашифровані, а ключ зберігається окремо від них.',
					'Команда /chart показує збережену карту.'
				]
			},
			{
				heading: 'Захист від зловживань',
				body: [
					'Щоб обмежити зловживання, бот рахує, скільки карт кожна людина зробила за останню годину і на скільки її запитань відповів за останні 24 години. У цих лічильниках немає даних народження.'
				]
			},
			{
				heading: 'Загальна статистика за днями',
				body: [
					'Ще бот веде загальні підсумки за кожен день: наприклад, скільки карт створено, збережено й видалено, за мовами, а також за яким посиланням відкривали бота (наприклад, із допису в каналі). У них немає ні id користувача, ні даних народження, тож пов’язати їх із тобою неможливо.'
				]
			},
			{
				heading: 'Як усе видалити',
				body: [
					'Надішли ботові /delete, і все, що він зберігає про тебе, одразу зникне. Залишається лише лічильник відповідей на запитання, до кінця його 24 годин, щоб видалення не скидало денний ліміт. Даних народження в ньому немає.',
					'Якщо бот припинить роботу, усі збережені дані буде видалено.'
				]
			},
			{
				heading: 'Сайт',
				body: [
					'Щоб побудувати карту, бот надсилає дані на сервери natalview.com. Вони розраховують карту й нічого не зберігають.',
					'Кнопка «Повна карта» відкриває natalview.com, а там усе працює так, як описано на самому сайті.',
					'Якщо ти попросиш там розбір від ШІ, для нього карту надішлють до DeepSeek. DeepSeek може обробляти ці дані в Китаї. NatalView їх не зберігає.'
				]
			},
			{
				heading: 'Розбори й запитання',
				body: [
					'Для платного тексту або відповіді на запитання бот надсилає збережені дані народження на natalview.com, де за ними розраховується твоя карта. Для розбору сумісності він надсилає туди й дані іншої людини, і natalview.com розраховує обидві карти. API Anthropic, який пише текст, отримує лише розраховану карту або обидві карти, а якщо ти ставиш запитання, то й текст цього запитання. Дати, часу й місця народження він не отримує.',
					'Дані іншої людини зберігаються в зашифрованому вигляді лише до надсилання тексту, не довше години. Твоє запитання не зберігається.',
					'Бот не зберігає записів про оплату. Транзакцію зберігає Telegram. До загальних підсумків за днями входять і рахунки, і оплати, і повернення, і відповіді на запитання.'
				]
			},
			{
				heading: 'Хто ще отримує дані',
				body: [
					'Крім цього, дані нікому не продаються і не передаються.',
					'Сам Telegram зберігає історію чату за власною політикою конфіденційності.'
				]
			},
			{
				heading: 'Зв’язатися',
				body: [`Питання щодо твоїх даних: ${BOT_PRIVACY_CONTACT}`]
			}
		]
	}
};
