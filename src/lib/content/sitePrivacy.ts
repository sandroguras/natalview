import type { Locale } from '$lib/i18n/locales';

/**
 * The site's privacy policy, at /privacy/ (and /ru/privacy/, /uk/privacy/). Only English, Russian and Ukrainian; every
 * other language links the English page. States only what the site really does, so a change in what it keeps or who
 * handles it means a change here. Section for section and paragraph for paragraph the same in every language (a test
 * checks), so no translation drops a statement.
 */

export const SITE_PRIVACY_LOCALES = ['en', 'ru', 'uk'] as const;
export type SitePrivacyLocale = (typeof SITE_PRIVACY_LOCALES)[number];

export const SITE_PRIVACY_CONTACT = 'privacy@natalview.com';

/** The privacy page for a language: its own for Russian and Ukrainian, the English one for every other language. */
export function privacyPath(locale: Locale): string {
	return (SITE_PRIVACY_LOCALES as readonly string[]).includes(locale) && locale !== 'en' ? `/${locale}/privacy/` : '/privacy/';
}

export interface SitePrivacy {
	title: string;
	/** For search results and link previews. */
	description: string;
	/** The policy's date, shown under the title. */
	updated: string;
	sections: { heading: string; body: string[] }[];
}

export const SITE_PRIVACY: Record<SitePrivacyLocale, SitePrivacy> = {
	en: {
		title: 'NatalView privacy policy',
		description: 'What NatalView keeps if you sign in or buy the plan, what it never keeps, who helps run the site and how to delete everything.',
		updated: 'Last updated 17 November 2026',
		sections: [
			{
				heading: 'Without an account',
				body: [
					'You can make a chart and compare two charts without an account. Your chart is calculated in your browser from the birth date, time and place you enter. They aren’t sent to a server, and nothing is kept.',
					'A share link carries the birth data after the “#” in the address, the part a browser never sends to a server.'
				]
			},
			{
				heading: 'What an account keeps',
				body: [
					'An account is free and optional. It keeps your email address, to send you sign-in codes.',
					'Your sign-in sessions: a cookie keeps you signed in on this device, and each session notes the IP address and browser it started from.',
					'The charts you save to My people: names, birth dates, times, places and settings. They’re encrypted with AES-256-GCM before they’re stored, and the key is kept apart from the database.',
					'If you sign in with Google, also the name and profile picture Google shares, and the sign-in tokens Google sends.',
					'Sign-in codes are stored only as a hash and stop working after 10 minutes. Once expired, an unused code and the address it was sent to are deleted the next time anyone asks for a code.',
					'To stop abuse, sign-in requests, such as sending a code, are counted per IP address for about a minute. Counts older than 10 minutes are deleted the next time anyone asks for a code. Just looking around the site counts nothing.'
				]
			},
			{
				heading: 'Payments',
				body: [
					'The monthly plan is paid through Link, Stripe’s service. Your card and payment details go to Stripe and Link, never to NatalView. Link sends your receipts.',
					'When you tap “Get the plan”, your account’s email address and its account number go to Stripe to set up the payment.',
					'NatalView keeps your Stripe customer id, the plan’s status and its end date.',
					'It also keeps the day’s reading count, for two days: that day and the one before.',
					'Deleting your account cancels the plan at once and asks Stripe to delete your customer record. Stripe and Link keep the payment records the law requires.'
				]
			},
			{
				heading: 'What isn’t kept',
				body: [
					'Charts you only look at. Signed in or not, they’re calculated in your browser and aren’t kept.',
					'Readings. For a reading, only the computed chart (planet positions, houses and aspects) is sent to Anthropic’s Claude, never a name, birth date, time or place. It isn’t used for training, and neither the chart nor the reading is kept.'
				]
			},
			{
				heading: 'Who helps run the site',
				body: [
					'Vercel hosts the site and runs its server functions.',
					'The database (Postgres) is hosted by Neon, through Vercel.',
					'Resend sends the emails with sign-in codes.',
					'Google, only if you choose “Continue with Google”. Google then knows you signed in to NatalView.',
					'Anthropic’s Claude writes the readings, from the computed chart only.',
					'Vercel Web Analytics counts visits and actions, such as a chart being made. It gets event names, settings and the page’s language, never personal data, and it uses no cookies.',
					'Stripe and Link take the payments for the monthly plan.',
					'Nobody else gets your data, and it’s never sold.'
				]
			},
			{
				heading: 'Deleting everything',
				body: [
					'In My people, “Delete account” removes your account and every saved chart at once, and cancels the plan. This can’t be undone.',
					'“Forget” in My people removes one person, and “Sign out” ends the session on this device.'
				]
			},
			{
				heading: 'Contact',
				body: [`Questions about your data: ${SITE_PRIVACY_CONTACT}`]
			}
		]
	},
	ru: {
		title: 'Политика конфиденциальности NatalView',
		description: 'Что NatalView хранит, если ты входишь в аккаунт или покупаешь план, чего не хранит никогда, кто помогает сайту работать и как всё удалить.',
		updated: 'Обновлено 17 ноября 2026 года',
		sections: [
			{
				heading: 'Без аккаунта',
				body: [
					'Построить карту и сравнить две карты можно без аккаунта. Карта рассчитывается в твоём браузере по дате, времени и месту рождения, которые ты вводишь. Они не отправляются на сервер, и ничего не хранится.',
					'Ссылка, которой ты делишься, содержит данные рождения после знака «#» в адресе. Эту часть адреса браузер никогда не отправляет на сервер.'
				]
			},
			{
				heading: 'Что хранит аккаунт',
				body: [
					'Аккаунт бесплатный, и заводить его не обязательно. Он хранит адрес твоей почты, чтобы присылать коды для входа.',
					'Сеансы входа: cookie на этом устройстве, чтобы не входить каждый раз заново. Каждый сеанс запоминает IP-адрес и браузер, с которых он начат.',
					'Карты, которые ты сохраняешь в «Мои люди»: имена, даты, время и места рождения, настройки. Перед сохранением они шифруются (AES-256-GCM), а ключ хранится отдельно от базы данных.',
					'Если ты входишь через Google, ещё имя и фото профиля, которые передаёт Google, и токены входа от Google.',
					'Коды для входа хранятся только в виде хеша и перестают действовать через 10 минут. Просроченный неиспользованный код и адрес, на который он отправлен, удаляются, когда кто-нибудь в следующий раз запрашивает код.',
					'Чтобы защититься от злоупотреблений, запросы на вход (например, отправка кода) считаются по IP-адресу примерно минуту. Счётчики старше 10 минут удаляются, когда кто-нибудь в следующий раз запрашивает код. Когда ты просто смотришь сайт, ничего не считается.'
				]
			},
			{
				heading: 'Оплата',
				body: [
					'Месячный план оплачивается через Link, сервис Stripe. Данные карты и платежа попадают к Stripe и Link и никогда не попадают в NatalView. Link присылает тебе чеки.',
					'Когда ты нажимаешь «Оформить план», адрес почты твоего аккаунта и его номер передаются Stripe, чтобы подготовить оплату.',
					'NatalView хранит идентификатор твоего клиента в Stripe, статус плана и дату его окончания.',
					'Ещё хранится счётчик разборов за день, два дня: этот день и предыдущий.',
					'При удалении аккаунта план сразу отменяется, а NatalView просит Stripe удалить твою запись клиента. Платёжные записи, которые требует закон, хранят Stripe и Link.'
				]
			},
			{
				heading: 'Что не хранится',
				body: [
					'Карты, которые ты просто смотришь. С аккаунтом или без, они рассчитываются в твоём браузере и не сохраняются.',
					'Разборы. Для разбора в Claude от Anthropic отправляется только рассчитанная карта (положения планет, дома и аспекты), без имени, даты, времени и места рождения. Она не используется для обучения, и ни карта, ни разбор не хранятся.'
				]
			},
			{
				heading: 'Кто помогает сайту работать',
				body: [
					'Vercel размещает сайт и выполняет его серверные функции.',
					'Базу данных (Postgres) размещает Neon, через Vercel.',
					'Resend отправляет письма с кодами для входа.',
					'Google, только если ты выберешь «Продолжить с Google». Тогда Google знает, что ты входишь в NatalView.',
					'Claude от Anthropic пишет разборы, только по рассчитанной карте.',
					'Vercel Web Analytics считает посещения и действия, например построение карты. Она получает названия событий, настройки и язык страницы, но никаких личных данных, и не использует cookie.',
					'Stripe и Link принимают платежи за месячный план.',
					'Больше никто твои данные не получает, и они никогда не продаются.'
				]
			},
			{
				heading: 'Как всё удалить',
				body: [
					'В «Моих людях» кнопка «Удалить аккаунт» сразу удаляет аккаунт и все сохранённые карты и отменяет план. Отменить это нельзя.',
					'«Забыть» в «Моих людях» удаляет одного человека, а «Выйти» завершает сеанс на этом устройстве.'
				]
			},
			{
				heading: 'Связаться',
				body: [`Вопросы о твоих данных: ${SITE_PRIVACY_CONTACT}`]
			}
		]
	},
	uk: {
		title: 'Політика конфіденційності NatalView',
		description: 'Що NatalView зберігає, якщо ти входиш в акаунт або купуєш план, чого не зберігає ніколи, хто допомагає сайту працювати і як усе видалити.',
		updated: 'Оновлено 17 листопада 2026 року',
		sections: [
			{
				heading: 'Без акаунта',
				body: [
					'Побудувати карту й порівняти дві карти можна без акаунта. Карта розраховується у твоєму браузері за датою, часом і місцем народження, які ти вводиш. Вони не надсилаються на сервер, і нічого не зберігається.',
					'Посилання, яким ти ділишся, містить дані народження після знака «#» в адресі. Цю частину адреси браузер ніколи не надсилає на сервер.'
				]
			},
			{
				heading: 'Що зберігає акаунт',
				body: [
					'Акаунт безкоштовний, і заводити його не обов’язково. Він зберігає адресу твоєї пошти, щоб надсилати коди для входу.',
					'Сеанси входу: cookie на цьому пристрої, щоб не входити щоразу заново. Кожен сеанс запам’ятовує IP-адресу й браузер, з яких його розпочато.',
					'Карти, які ти зберігаєш у «Мої люди»: імена, дати, час і місця народження, налаштування. Перед збереженням їх шифрують (AES-256-GCM), а ключ зберігається окремо від бази даних.',
					'Якщо ти входиш через Google, ще ім’я та фото профілю, які передає Google, і токени входу від Google.',
					'Коди для входу зберігаються лише у вигляді хешу й перестають діяти через 10 хвилин. Прострочений невикористаний код і адресу, на яку його надіслано, видаляють, коли хтось наступного разу запитує код.',
					'Щоб захиститися від зловживань, запити на вхід (наприклад, надсилання коду) рахуються за IP-адресою приблизно хвилину. Лічильники, старші за 10 хвилин, видаляють, коли хтось наступного разу запитує код. Коли ти просто переглядаєш сайт, нічого не рахується.'
				]
			},
			{
				heading: 'Оплата',
				body: [
					'Місячний план оплачується через Link, сервіс Stripe. Дані картки й платежу потрапляють до Stripe і Link і ніколи не потрапляють у NatalView. Link надсилає тобі чеки.',
					'Коли ти натискаєш «Оформити план», адреса пошти твого акаунта та його номер передаються Stripe, щоб підготувати оплату.',
					'NatalView зберігає ідентифікатор твого клієнта в Stripe, статус плану й дату його завершення.',
					'Ще зберігається лічильник розборів за день, два дні: цей день і попередній.',
					'Під час видалення акаунта план одразу скасовується, а NatalView просить Stripe видалити твій запис клієнта. Платіжні записи, яких вимагає закон, зберігають Stripe і Link.'
				]
			},
			{
				heading: 'Що не зберігається',
				body: [
					'Карти, які ти просто переглядаєш. З акаунтом чи без, вони розраховуються у твоєму браузері й не зберігаються.',
					'Розбори. Для розбору до Claude від Anthropic надсилається лише розрахована карта (положення планет, доми й аспекти), без імені, дати, часу й місця народження. Вона не використовується для навчання, і ні карта, ні розбір не зберігаються.'
				]
			},
			{
				heading: 'Хто допомагає сайту працювати',
				body: [
					'Vercel розміщує сайт і виконує його серверні функції.',
					'Базу даних (Postgres) розміщує Neon, через Vercel.',
					'Resend надсилає листи з кодами для входу.',
					'Google, лише якщо ти обереш «Продовжити з Google». Тоді Google знає, що ти входиш у NatalView.',
					'Claude від Anthropic пише розбори, лише за розрахованою картою.',
					'Vercel Web Analytics рахує відвідування й дії, наприклад побудову карти. Вона отримує назви подій, налаштування й мову сторінки, але жодних особистих даних, і не використовує cookie.',
					'Stripe і Link приймають платежі за місячний план.',
					'Більше ніхто твоїх даних не отримує, і їх ніколи не продають.'
				]
			},
			{
				heading: 'Як усе видалити',
				body: [
					'У «Моїх людях» кнопка «Видалити акаунт» одразу видаляє акаунт і всі збережені карти та скасовує план. Скасувати це не можна.',
					'«Забути» в «Моїх людях» видаляє одну людину, а «Вийти» завершує сеанс на цьому пристрої.'
				]
			},
			{
				heading: 'Зв’язатися',
				body: [`Питання щодо твоїх даних: ${SITE_PRIVACY_CONTACT}`]
			}
		]
	}
};
