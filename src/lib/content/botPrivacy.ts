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
		updated: 'Last updated 11 November 2026',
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
				heading: 'What is saved, and only if you agree',
				body: [
					'The bot saves your chart only after you tap “Yes, save”.',
					'Then it keeps your birth date, time and place, your Telegram user id, the language you chose, and when you agreed.',
					'It does not keep your name, username, photo or messages.',
					'Saved data is encrypted, and the key is kept apart from the data.',
					'The /chart command shows your saved chart.'
				]
			},
			{
				heading: 'Limiting misuse',
				body: [
					'To limit misuse, the bot counts how many charts each person made in the last hour. This count holds no birth data.'
				]
			},
			{
				heading: 'Deleting your data',
				body: [
					'Send /delete to the bot, and everything it keeps about you is erased at once.',
					'If the bot shuts down, all saved data is deleted.'
				]
			},
			{
				heading: 'The site',
				body: [
					'To make a chart, the bot sends the details to the servers of natalview.com. They compute the chart and keep nothing.',
					'The “Full chart” button opens natalview.com, which works as the site itself describes.',
					'If you ask for the AI reading there, your chart is sent to Anthropic’s API to write it. It is not stored.'
				]
			},
			{
				heading: 'Who else gets your data',
				body: [
					'Nothing is sold or shared with anyone else.',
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
		updated: 'Обновлено 11 ноября 2026 года',
		sections: [
			{
				heading: 'Кто ведёт бота',
				body: [
					'Бота NatalView в Telegram ведёт NatalView (natalview.com). Он рисует твою натальную карту по дате, времени и месту рождения.',
					'Здесь написано, что бот хранит, зачем и как это удалить.'
				]
			},
			{
				heading: 'Пока ты вводишь данные',
				body: [
					'Пока ты вводишь дату, время и место рождения и пока не ответишь на вопрос о сохранении, бот держит эти данные в зашифрованном виде.',
					'Они удаляются не позже чем через сутки, обычно в течение часа. Если ты не сохраняешь карту, после этого бот не хранит никаких данных рождения.'
				]
			},
			{
				heading: 'Что сохраняется, и только с твоего согласия',
				body: [
					'Бот сохраняет карту, только если ты нажмёшь «Да, сохранить».',
					'Тогда он хранит дату, время и место рождения, твой id пользователя Telegram, выбранный язык и момент согласия.',
					'Бот не хранит ни твоё имя, ни @username, ни фото, ни сообщения.',
					'Сохранённые данные зашифрованы, а ключ хранится отдельно от них.',
					'Команда /chart показывает сохранённую карту.'
				]
			},
			{
				heading: 'Защита от злоупотреблений',
				body: [
					'Чтобы ограничить злоупотребления, бот считает, сколько карт каждый человек сделал за последний час. В этом счётчике нет данных рождения.'
				]
			},
			{
				heading: 'Как всё удалить',
				body: [
					'Отправь боту /delete, и всё, что он хранит о тебе, сразу удалится.',
					'Если бот перестанет работать, все сохранённые данные будут удалены.'
				]
			},
			{
				heading: 'Сайт',
				body: [
					'Чтобы построить карту, бот отправляет данные на серверы natalview.com. Они рассчитывают карту и ничего не хранят.',
					'Кнопка «Полная карта» открывает natalview.com, а там всё работает так, как описано на самом сайте.',
					'Если ты попросишь там разбор от ИИ, карта отправляется в API Anthropic, чтобы его написать. Она не хранится.'
				]
			},
			{
				heading: 'Кому ещё попадают данные',
				body: [
					'Мы ничего не продаём и никому больше не передаём.',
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
		updated: 'Оновлено 11 листопада 2026 року',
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
					'Їх видаляють не пізніше ніж за добу, зазвичай протягом години. Якщо ти не зберігаєш карту, після цього бот не тримає жодних даних народження.'
				]
			},
			{
				heading: 'Що зберігається, і лише з твоєї згоди',
				body: [
					'Бот зберігає карту, лише якщо ти натиснеш «Так, зберегти».',
					'Тоді він зберігає дату, час і місце народження, твій id користувача Telegram, обрану мову та момент згоди.',
					'Бот не зберігає ні твого імені, ні @username, ні фото, ні повідомлень.',
					'Збережені дані зашифровані, а ключ зберігається окремо від них.',
					'Команда /chart показує збережену карту.'
				]
			},
			{
				heading: 'Захист від зловживань',
				body: [
					'Щоб обмежити зловживання, бот рахує, скільки карт кожна людина зробила за останню годину. У цьому лічильнику немає даних народження.'
				]
			},
			{
				heading: 'Як усе видалити',
				body: [
					'Надішли ботові /delete, і все, що він зберігає про тебе, одразу зникне.',
					'Якщо бот припинить роботу, усі збережені дані буде видалено.'
				]
			},
			{
				heading: 'Сайт',
				body: [
					'Щоб побудувати карту, бот надсилає дані на сервери natalview.com. Вони розраховують карту й нічого не зберігають.',
					'Кнопка «Повна карта» відкриває natalview.com, а там усе працює так, як описано на самому сайті.',
					'Якщо ти попросиш там розбір від ШІ, карту надсилають до API Anthropic, щоб його написати. Вона не зберігається.'
				]
			},
			{
				heading: 'Кому ще потрапляють дані',
				body: [
					'Ми нічого не продаємо й нікому більше не передаємо.',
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
