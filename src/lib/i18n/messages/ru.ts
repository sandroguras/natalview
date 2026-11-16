import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered',
	// The account texts are still in English here.
	'account.signIn', 'account.title', 'account.lede', 'account.email', 'account.sendCode', 'account.or', 'account.google', 'account.codeTitle', 'account.codeSent', 'account.code', 'account.verify', 'account.resend', 'account.resendIn', 'account.otherEmail', 'account.errors.email', 'account.errors.code', 'account.errors.expired', 'account.errors.unavailable', 'account.errors.network', 'account.errors.too-many', 'account.fine', 'account.privacy', 'account.signedInAs', 'account.signOut', 'account.keepBanner', 'account.deleteAccount', 'account.deleteAsk', 'account.deleteConfirm', 'account.deleteAgain', 'account.saveNeedsAccount', 'account.listFailed'
];

const plural = new Intl.PluralRules('ru');

/** Picks the word form for a number: 1 точка, 2 точки, 5 точек. */
const forms = (n: number, f: { one: string; few: string; many: string; other: string }) => {
	const k = plural.select(n);
	return k === 'one' || k === 'few' || k === 'many' ? f[k] : f.other;
};

/** "в" + sign in the prepositional case, from the nominative name in `signs`. */
const IN_SIGN: Record<string, string> = {
	Овен: 'в Овне', Телец: 'в Тельце', Близнецы: 'в Близнецах', Рак: 'в Раке', Лев: 'во Льве', Дева: 'в Деве',
	Весы: 'в Весах', Скорпион: 'в Скорпионе', Стрелец: 'в Стрельце', Козерог: 'в Козероге', Водолей: 'в Водолее', Рыбы: 'в Рыбах'
};

/** "Солнце в Близнецах"; a dash form when the sign is not one we know the case of. */
const inSign = (body: string, sign: string) => (IN_SIGN[sign] ? `${body} ${IN_SIGN[sign]}` : `${body}, ${sign}`);

const ru: Messages = {
	head: {
		title: 'NatalView: точная натальная карта онлайн, бесплатно и для ИИ',
		description: 'Твоя точная натальная карта бесплатно и без регистрации. Получи бесплатный разбор прямо здесь или скачай карту для своего ИИ.'
	},
	hero: {
		titleBefore: 'Небо',
		titleAccent: 'в миг',
		titleAfter: 'твоего рождения.',
		lede: 'Твоя точная карта и бесплатный разбор прямо здесь. Или скачай её для своего ИИ.',
		pairTitleBefore: 'Небо',
		pairTitleAccent: 'на двоих.',
		pairLede: 'Ты и близкий тебе человек: посмотри, где сходятся ваши карты.'
	},
	home: {
		tabsLabel: 'Натальная карта, совместимость или ведическая карта',
		single: 'Натальная',
		pair: 'Пара',
		vedic: 'Джйотиш',
		singleFull: 'Натальная карта',
		pairFull: 'Совместимость',
		vedicFull: 'Ведическая карта (Джйотиш)'
	},
	header: {
		tagline: 'Бесплатно. Без регистрации. Открытый код.',
		themeToggle: 'Переключить светлую или тёмную тему',
		light: 'Светлая',
		dark: 'Тёмная',
		language: 'Язык'
	},
	form: {
		date: 'Дата',
		dateFormatHint: 'ДД.ММ.ГГГГ',
		datePlaceholder: 'ДД.ММ.ГГГГ',
		noSuchDate: 'Такой даты нет',
		badDay: 'День: от 01 до 31',
		badMonth: 'Месяц: от 01 до 12',
		calendar: 'Выбрать дату в календаре',
		calendarTitle: 'Выбор в календаре',
		time: 'Время',
		unknownTime: 'Я не знаю время рождения',
		future: 'Эта дата ещё не наступила. Введи дату рождения не позже сегодняшней.',
		tooEarly: 'Мы строим карты для дат рождения начиная с 1900 года.',
		offsetLabel: 'Смещение от UTC',
		offsetSave: 'сохранить',
		offsetCancel: 'отмена',
		offsetEdit: 'изменить',
		offsetReset: 'сбросить',
		offsetFormatError: 'Используй формат вроде +04:00 или -05:30.',
		offsetSetByYou: 'задано тобой',
		offsetLmt: 'местное среднее время',
		offsetDst: 'летнее время',
		pre1970: 'Для дат рождения до 1970 года проверь смещение от UTC',
		lmtNote: 'До появления часовых поясов часы шли по солнцу. Для этого места мы используем местное среднее время.',
		limitedTesting: 'Этот год проверен не так подробно. Но положения должны быть точными.',
		overlap: (tz: string) => `В часовом поясе ${tz} это время наступало дважды, потому что часы переводили назад. Какое из двух?`,
		overlapFirst: (offset: string) => `Первое (${offset})`,
		overlapSecond: (offset: string) => `Второе (${offset})`,
		gap: 'Здесь часы перевели вперёд, поэтому такого времени не было.',
		gapUse: (time: string) => `Указать ${time}`,
		outOfRange: 'Мы рассчитываем карты для дат рождения с 1800 по 2399 год.',
		settings: 'Настройки',
		zodiac: 'Зодиак',
		tropical: 'Тропический',
		sidereal: 'Сидерический (Лахири)',
		houses: 'Дома',
		houseSystems: {
			placidus: 'Плацидус', 'whole-sign': 'Целые знаки', koch: 'Кох', equal: 'Равные',
			porphyry: 'Порфирий', regiomontanus: 'Региомонтан', campanus: 'Кампанус'
		},
		node: 'Лунный узел',
		meanNode: 'Средний узел',
		trueNode: 'Истинный узел',
		cast: 'Построить карту',
		privacy: 'Расчёт идёт в твоём браузере. На сервере ничего не хранится.'
	},
	place: {
		label: 'Место рождения',
		placeholder: 'Город, например Москва или Казань',
		formerly: (name: string) => `ранее ${name}`,
		also: (name: string) => `также ${name}`,
		noMatch: 'Ничего не найдено. Попробуй другое написание или введи координаты.',
		useCoordinates: 'Ввести координаты',
		useCity: 'Искать по городу',
		latitude: 'Широта',
		latitudePlaceholder: 'Широта, например 38.72',
		longitude: 'Долгота',
		longitudePlaceholder: 'Долгота, например -9.14',
		timeZone: 'Часовой пояс',
		useThese: 'Применить',
		loadError: 'Не удалось загрузить список мест. Проверь подключение или введи координаты.',
		rangeError: 'Широта должна быть от −90 до 90, а долгота от −180 до 180.'
	},
	blocker: {
		date: 'Введи дату рождения.',
		time: 'Введи время рождения или отметь «Я не знаю время рождения».',
		place: 'Выбери место рождения из подсказок.'
	},
	errors: {
		engine: 'Модуль расчёта не загрузился. Перезагрузи страницу.',
		linkPlace: 'Не удалось найти место из этой ссылки. Введи данные ниже.',
		timeZone: 'Не удалось определить часовой пояс для этого места. Попробуй ввести смещение от UTC вручную.',
		calculation: 'При расчёте карты что-то пошло не так. Попробуй ещё раз.'
	},
	result: {
		sun: 'Солнце',
		moon: 'Луна',
		rising: 'Асцендент',
		sharedChart: 'Карта по ссылке',
		mismatch: 'Похоже, с этим расчётом что-то не так',
		polarHouses: 'Так далеко от экватора система Плацидуса не работает, поэтому показаны дома по Порфирию.',
		unknownTime: 'Время рождения неизвестно: Луна может быть смещена до 7°, а дома и Асцендент скрыты.',
		readingFocus: 'Тема разбора',
		imageError: 'Не удалось создать картинку. Попробуй текстовый файл.'
	},
	buttons: {
		download: 'Скачать',
		preparingImage: 'Готовим картинку…',
		share: 'Поделиться',
		copyLink: 'Копировать ссылку',
		copied: 'Скопировано',
		deep: 'Глубокий разбор, прогноз на год',
		makeOwn: 'Построить свою карту',
		editDetails: 'Изменить данные',
		gotIt: 'Понятно'
	},
	download: {
		image: 'Картинка',
		imageSub: 'PNG · круг и таблица',
		text: 'Текст для ИИ',
		textSub: '.txt · карта и запрос'
	},
	share: {
		on: (network: string) => `Поделиться в ${network}`,
		moreApps: 'Другие приложения',
		privacy: 'Любой, у кого есть ссылка, увидит эти данные рождения.',
		saved: 'Картинка сохранена',
		savedDrop: 'Картинка сохранена. Перетащи её в пост',
		pasteNote: (keys: string) => `Картинка скопирована. Нажми ${keys} в окне поста`,
		sheetHint: 'Откроется меню телефона: выбери там нужное приложение',
		desktopHint: (keys: string) => `Картинка скопируется: в окне поста нажми ${keys}`,
		formatLabel: 'Формат картинки',
		formatTall: 'Обычная',
		formatInstagram: '4:5 для Instagram',
		downloadImage: 'Скачать картинку',
		nativeTitle: 'Моя натальная карта',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Инкогнито',
		incognitoHint: 'Без ссылки, даты, времени и места рождения',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Включён режим инкогнито'
	},
	deep: {
		title: 'Глубокий разбор',
		body: 'Скоро появится. Мы проверяем, нужно ли это людям. Деньги не списаны.',
		hint: 'А пока кнопка «Получить мой разбор» бесплатно напишет разбор прямо здесь.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Получить мой разбор',
		open: 'Открыть мой разбор',
		getPair: 'Получить разбор совместимости',
		openPair: 'Открыть разбор совместимости',
		sub: (topic: string) => `пишется здесь, только для тебя: ${topic}`,
		privacy: 'Твоя карта (положения планет, но не твоё имя) отправляется в Claude от Anthropic, чтобы написать разбор. Она не используется для обучения, и мы не храним ни карту, ни разбор.',
		title: (topic: string) => `Твой разбор · ${topic}`,
		titlePair: (topic: string) => `Ваша совместимость · ${topic}`,
		close: 'Закрыть',
		notice: 'Мы не храним твой разбор. Если уйти со страницы или обновить её, он пропадёт, поэтому сохрани его, прежде чем уходить.',
		writing: 'Пишем твой разбор…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Смотрим на Солнце, Луну и планеты…', 'Читаем аспекты между планетами…', 'Следим, как планеты поддерживают друг друга…', 'Замечаем, где они тянут в разные стороны…', 'Ищем главные темы…'],
		strengths: 'Сильные стороны',
		watchOut: 'На что обратить внимание',
		summary: 'Если коротко',
		disclaimer: 'Натальная карта говорит языком символов. Это повод задуматься, а не приговор судьбы.',
		keep: 'Этот разбор нигде не хранится. Сохрани его:',
		copy: 'Копировать текст',
		copied: 'Скопировано',
		save: 'Сохранить в .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Копировать',
		saveShort: 'Сохранить',
		more: 'Прочитать о другой стороне своей карты',
		morePair: 'Другая сторона вашей пары',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Разборы здесь бесплатные. Если этот оказался полезным:',
		busy: 'Слишком много разборов подряд. Загляни чуть позже.',
		unavailable: 'Разборы сейчас отдыхают. Попробуй позже.',
		stopped: 'Разбор оборвался раньше времени.',
		retry: 'Попробовать снова',
		orb: (orb: string) => `орбис ${orb}`,
		house: (n: number) => `${n}-й дом`
	},
	headings: {
		chartData: 'Данные карты',
		toTable: 'Перейти к таблице данных карты'
	},
	table: {
		calculating: 'считаем…',
		retrograde: 'ретроградный',
		counts: (points: number, aspects: number) =>
			`${points} ${forms(points, { one: 'точка', few: 'точки', many: 'точек', other: 'точки' })} · ${aspects} ${forms(aspects, { one: 'аспект', few: 'аспекта', many: 'аспектов', other: 'аспекта' })}`,
		hint: 'Нажми на название планеты или на аспект, чтобы прочитать короткое пояснение.',
		inSign,
		house: (n: number) => `${n}-й дом`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, орбис ${orb}°, ${applying ? 'сходится' : 'расходится'}`,
		applyingShort: 'с',
		separatingShort: 'р',
		elementsLabel: 'Стихии и кресты',
		elements: { fire: 'ОГН', air: 'ВОЗ', earth: 'ЗЕМ', water: 'ВОД' },
		modes: { cardinal: 'КАРД', fixed: 'ФИКС', mutable: 'МУТ' }
	},
	wheel: {
		label: 'Круг натальной карты',
		skipLabel: 'Круг натальной карты. Нажми, чтобы пропустить анимацию.'
	},
	image: {
		title: 'Натальная карта',
		chartData: 'Данные карты',
		timeUnknown: 'время неизвестно',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Создано на',
		footer: 'Рассчитано с помощью Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Открытый код (AGPL-3.0)',
		engine: 'Рассчитано с помощью Swiss Ephemeris',
		places: 'Места: GeoNames (CC BY 4.0)',
		purpose: 'Для развлечения и самопознания'
	},
	ai: {
		intro: [
			'Ты вдумчивый и опытный астролог. Прочитай натальную карту ниже и',
			'объясни её простым, тёплым языком для человека, который не знаком с астрологией.'
		],
		focus: (topic: string) => `Тема разбора: ${topic}.`,
		guidelinesTitle: 'Правила:',
		guidelines: [
			'- Относись к астрологии как к инструменту самопознания, а не как к предсказанию судьбы.',
			'- Никаких медицинских, юридических или финансовых советов. Никаких предсказаний смерти, болезней или катастроф.',
			'- Начни с общей картины (Солнце, Луна, Асцендент), затем перейди к самым сильным темам.',
			'- Указывай конкретные положения, на которых основан каждый вывод.',
			'- В конце предложи мне задать уточняющие вопросы.'
		],
		unknownTime: 'Время рождения неизвестно: не учитывай дома, Асцендент и MC.',
		answerIn: 'Отвечай на русском языке.'
	},
	topics: {
		personality: 'Личность',
		love: 'Любовь и отношения',
		work: 'Работа и призвание',
		year: 'Ближайший год'
	},
	signs: ['Овен', 'Телец', 'Близнецы', 'Рак', 'Лев', 'Дева', 'Весы', 'Скорпион', 'Стрелец', 'Козерог', 'Водолей', 'Рыбы'],
	bodies: {
		sun: 'Солнце', moon: 'Луна', mercury: 'Меркурий', venus: 'Венера', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн',
		uranus: 'Уран', neptune: 'Нептун', pluto: 'Плутон', node: 'Узел', lilith: 'Лилит', chiron: 'Хирон',
		fortune: 'Фортуна', vertex: 'Вертекс', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'соединение', sextile: 'секстиль', square: 'квадрат', trine: 'трин', opposition: 'оппозиция' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Совместимость по дате рождения: бесплатная синастрия для двоих | NatalView',
			description: 'Сравни две натальные карты бесплатно и без регистрации: оба круга рядом, аспекты между вами и разбор прямо на странице.'
		},
		add: 'Совместимость: добавить второго человека',
		firstPerson: 'Первый человек',
		secondTitle: 'Второй человек',
		next: 'Далее: второй человек',
		edit: 'Изменить',
		secondLocal: 'Карта второго человека рассчитывается в твоём браузере. На сервере ничего не хранится.',
		sameSettings: (s: string) => `Те же настройки, что и у первой карты: ${s}`,
		show: 'Показать совместимость',
		cancel: 'Отмена',
		blocker: {
			date: 'Введи дату рождения второго человека.',
			time: 'Введи время рождения второго человека или отметь «Я не знаю время рождения».',
			place: 'Выбери место рождения второго человека из подсказок.'
		},
		and: (a: string, b: string) => `${a} и ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Совместимость по ссылке',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${forms(total, { one: 'аспект', few: 'аспекта', many: 'аспектов', other: 'аспекта' })} между вашими картами: ${harmonious} ${forms(harmonious, { one: 'гармоничный', few: 'гармоничных', many: 'гармоничных', other: 'гармоничных' })}, ${tense} ${forms(tense, { one: 'напряжённый', few: 'напряжённых', many: 'напряжённых', other: 'напряжённых' })}, ${conjunctions} ${forms(conjunctions, { one: 'соединение', few: 'соединения', many: 'соединений', other: 'соединения' })}.`,
		closest: (list: string) => `Самые точные: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) и ${bBody} (${bLabel}): ${aspect}`,
		noContacts: 'Между этими картами нет аспектов в пределах орбисов.',
		unknownTime: (label: string) =>
			`${label}: время рождения неизвестно, поэтому положение Луны приблизительное, а Асцендент и дома не показаны.`,
		timeUnknownCell: 'время неизвестно',
		change: 'Сменить второго человека',
		back: 'Вернуться к одной карте',
		privacy: 'Эта ссылка содержит данные рождения двух людей.',
		crossTitle: 'Аспекты между картами',
		crossCount: (n: number) => `${n} ${forms(n, { one: 'аспект', few: 'аспекта', many: 'аспектов', other: 'аспекта' })}`,
		aspect: 'Аспект',
		orb: 'Орбис',
		chartDataOf: (label: string) => `Данные карты · ${label}`,
		linkPartial: 'Не удалось открыть вторую карту по этой ссылке.',
		imageTitle: 'Совместимость',
		nativeTitle: 'Наша совместимость'
	},
	pairTopics: {
		love: 'Любовь и романтика',
		friendship: 'Дружба',
		work: 'Совместная работа'
	},
	aiPair: {
		intro: [
			'Ты внимательный и опытный астролог.',
			'Ниже две натальные карты, Person A и Person B, и аспекты между ними. Объясни простым, тёплым языком, как эти двое подходят друг другу.'
		],
		focus: (topic: string) => `Тема разбора: ${topic}.`,
		guidelinesTitle: 'Правила:',
		guidelines: [
			'- Относись к астрологии как к инструменту самопознания, а не как к судьбе. Никогда не говори, что отношения обречены или предначертаны.',
			'- Никаких медицинских, юридических или финансовых советов.',
			'- Начни с общей картины обоих (Солнце, Луна, Асцендент), затем перейди к самым сильным аспектам между картами.',
			'- Указывай конкретные контакты, на которых основан каждый вывод.',
			'- Покажи и сильные стороны, и трения, и как работать с трениями.',
			'- В конце предложи задать уточняющие вопросы.'
		],
		unknownTime: (who: string) =>
			`У ${who} время рождения неизвестно: не учитывай дома, Асцендент и MC у ${who}, а Луну ${who} считай приблизительной.`
	},
	people: {
		title: 'Мои люди',
		header: 'Люди',
		edit: 'Изменить',
		done: 'Готово',
		close: 'Закрыть',
		save: 'Сохранить в «Мои люди»',
		saveAs: 'Сохранить как',
		defaultMe: 'Я',
		you: 'Ты',
		thisIsMe: 'Это я',
		notMe: 'Не я',
		meTag: 'я',
		local: 'Сохраняется только в этом браузере. На сервер ничего не уходит.',
		cancel: 'Отмена',
		saveButton: 'Сохранить',
		savedAs: (name: string) => `Сохранено как ${name}`,
		getReading: (name: string) => `Получить разбор: ${name}`,
		openReading: (name: string) => `Открыть разбор: ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Разбор: ${name} · ${topic}`,
		rename: 'Переименовать',
		forget: 'Забыть',
		forgetAsk: (name: string) => `Забыть ${name}?`,
		forgetAll: 'Забыть всех',
		forgetAllAsk: 'Забыть всех, кто сохранён в этом браузере?',
		storage: 'Карты хранятся только в этом браузере на этом устройстве. Если очистить данные сайта в браузере, они тоже удалятся.',
		failed: 'Этот браузер не разрешил сохранение. Приватные окна часто его блокируют.',
		orSomeoneNew: 'или кто-то новый',
		newChart: 'Новая карта',
		timeUnknown: 'время неизвестно'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Sign in',
		title: 'Sign in to NatalView',
		lede: 'Keep your charts on every device. Free, no password.',
		email: 'Email',
		sendCode: 'Email me a code',
		/** Between the email button and Google. */
		or: 'or',
		google: 'Continue with Google',
		codeTitle: 'Check your email',
		codeSent: (email: string) => `We sent a 6-digit code to ${email}.`,
		code: 'Code',
		/** The button under the code field. */
		verify: 'Sign in',
		resend: 'Send a new code',
		resendIn: (s: number) => `New code in ${s} s`,
		otherEmail: 'Use another email',
		errors: {
			email: 'That doesn’t look like an email address.',
			code: 'That code didn’t match. Try again.',
			expired: 'That code has expired. Send a new one.',
			unavailable: 'Email sign-in isn’t available right now.',
			network: 'No connection. Try again.',
			'too-many': 'Too many tries. Wait a minute and send a new code.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'New here? The same steps create your free account. Your charts are stored encrypted.',
		privacy: 'Privacy',
		signedInAs: (email: string) => `Signed in as ${email}`,
		signOut: 'Sign out',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Sign in to keep these charts on every device.',
		deleteAccount: 'Delete account',
		deleteAsk: 'Delete your account and every saved chart? This can’t be undone.',
		deleteConfirm: 'Delete',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'For safety, sign in again, then delete.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Sign in to save charts to My people.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Couldn’t load your charts. Check the connection and reload.'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Джйотиш: ведическая карта рождения онлайн бесплатно, с накшатрами и дашами | NatalView',
			description: 'Твоя ведическая карта рождения бесплатно и без регистрации: квадратная карта, накшатры, твой текущий период и разбор прямо на странице.'
		},
		titleBefore: 'Твоя карта',
		titleAccent: 'в ведической традиции.',
		lede: 'Джйотиш, или ведическая астрология: сидерический зодиак, квадратная карта, накшатры и периоды твоей жизни.',
		style: { label: 'Стиль карты', north: 'Североиндийский', south: 'Южноиндийский' },
		d1: 'Карта рождения',
		d9: 'Навамша (D9)',
		d9Note: 'Карта девятых долей. Её читают рядом с картой рождения, чтобы увидеть внутреннюю сторону каждой планеты.',
		table: {
			graha: 'Планета',
			sign: 'Знак',
			degree: 'Градус',
			house: 'Дом',
			nakshatra: 'Накшатра',
			approx: 'около',
			pada: (n: number) => `пада ${n}`,
			or: (a: string, b: string) => `${a} или ${b}`
		},
		lagna: 'Лагна',
		lagnaPlain: 'Асцендент',
		sanskrit: { sun: 'Сурья', moon: 'Чандра', mars: 'Мангала', mercury: 'Будха', jupiter: 'Гуру', venus: 'Шукра', saturn: 'Шани', rahu: 'Раху', ketu: 'Кету' },
		abbr: { lagna: 'Ас', sun: 'Со', moon: 'Лу', mars: 'Ма', mercury: 'Ме', jupiter: 'Юп', venus: 'Ве', saturn: 'Са', rahu: 'Ра', ketu: 'Ке' },
		nakshatras: [
			'Ашвини', 'Бхарани', 'Криттика', 'Рохини', 'Мригашира', 'Ардра', 'Пунарвасу', 'Пушья', 'Ашлеша',
			'Магха', 'Пурва Пхалгуни', 'Уттара Пхалгуни', 'Хаста', 'Читра', 'Свати', 'Вишакха', 'Анурадха', 'Джьештха',
			'Мула', 'Пурва Ашадха', 'Уттара Ашадха', 'Шравана', 'Дхаништха', 'Шатабхиша', 'Пурва Бхадрапада', 'Уттара Бхадрапада', 'Ревати'
		],
		period: {
			now: 'Текущий период',
			terms: 'период = махадаша, подпериод = антардаша',
			timeline: 'Периоды твоей жизни',
			current: 'сейчас',
			subPeriods: 'Подпериоды',
			none: 'Текущего периода нет: 120-летний цикл, отсчитанный от этого рождения, уже закончился.',
			line: (maha: string, antar: string) => `Период: ${maha}, подпериод: ${antar}`,
			until: (name: string, date: string) => `${name} до ${date}`
		},
		unknown: {
			chandra: 'Время рождения неизвестно, поэтому дома отсчитываются от знака Луны (Чандра-лагна).',
			noHouses: 'В этот день Луна меняет знак, поэтому без времени рождения в карте нет домов.',
			southOnly: 'Показано в южноиндийском стиле: для североиндийского нужен первый дом.',
			noDasha: 'Для периодов и навамши нужно время рождения: один час сдвигает даты на месяцы. Добавь время рождения, чтобы их увидеть.'
		},
		skipLabel: 'Ведическая карта. Нажми, чтобы пропустить анимацию.',
		sharedChart: 'Ведическая карта по ссылке',
		basis: {
			aspects: (a: string, b: string) => `Аспект: ${a} → ${b}`,
			period: (maha: string, antar: string) => `Период ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · квадратная карта и таблица', textSub: '.txt · карта, периоды и запрос' },
		share: { nativeTitle: 'Моя ведическая карта' },
		image: { title: 'Ведическая карта' },
		ai: {
			intro: [
				'Ты вдумчивый и опытный ведический астролог. Прочитай ведическую карту (джйотиш) ниже и',
				'объясни её простым, тёплым языком для человека, который не знаком с астрологией.'
			],
			guidelines: [
				'- Относись к астрологии как к инструменту самопознания, а не как к предсказанию судьбы.',
				'- Никаких медицинских, юридических или финансовых советов. Никаких предсказаний смерти, болезней или катастроф.',
				'- Начни с общей картины (лагна, знак Луны, накшатра Луны), затем перейди к самым сильным темам и текущему периоду.',
				'- Указывай конкретные положения, на которых основан каждый вывод.',
				'- В конце предложи мне задать уточняющие вопросы.'
			],
			unknownTime: 'Время рождения неизвестно: лагны и периодов нет. Дома, если они есть, считаются от Луны.'
		}
	},
	sky: {
		birthChart: 'Натальная карта',
		withSky: 'Небо сегодня',
		date: 'Дата',
		prevDay: 'Предыдущий день',
		nextDay: 'Следующий день',
		play: 'Пуск',
		pause: 'Пауза',
		today: 'Сегодня',
		yourSky: 'Твоё небо',
		strongest: 'Главное в этот день',
		quiet: 'В этот день больших транзитов нет. Спокойный период.',
		next12: 'Ближайшие 12 месяцев',
		moon: (sign: string) => inSign('Луна', sign),
		moonHouse: (sign: string, house: number) => `${inSign('Луна', sign)}, в твоём ${house}-м доме`,
		span: (start: string, end: string) => `${start} → ${end}`,
		exact: (day: string) => `точный аспект ${day}`,
		wasExact: (day: string) => `точный аспект был ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} в соединении с ${n}`,
			sextile: (t: string, n: string) => `${t} в секстиле с ${n}`,
			square: (t: string, n: string) => `${t} в квадрате с ${n}`,
			trine: (t: string, n: string) => `${t} в трине с ${n}`,
			opposition: (t: string, n: string) => `${t} в оппозиции с ${n}`
		},
		natal: {
			sun: 'твоим Солнцем', moon: 'твоей Луной', mercury: 'твоим Меркурием', venus: 'твоей Венерой', mars: 'твоим Марсом',
			jupiter: 'твоим Юпитером', saturn: 'твоим Сатурном', asc: 'твоим Асцендентом', mc: 'твоей Серединой неба'
		},
		theme: { jupiter: 'рост и удача', saturn: 'испытания и порядок', uranus: 'внезапные перемены', neptune: 'мечты и туман', pluto: 'глубокие перемены' },
		area: {
			sun: 'в самоощущении', moon: 'в чувствах', mercury: 'в мыслях и общении', venus: 'в любви и деньгах', mars: 'в энергии и гневе',
			jupiter: 'в планах и убеждениях', saturn: 'в обязанностях', asc: 'в том, как тебя видят', mc: 'в карьере и репутации'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'В целом',
		readingToday: 'о твоём небе на сегодня',
		readingOn: (date: string) => `о твоём небе на ${date}`,
		viewTitle: (date: string) => `Твоё небо · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Частые вопросы',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Что *показывает* твоя карта',
				body: [
					'Натальная карта показывает небо в минуту и в месте твоего рождения: где стояли **Солнце, Луна и планеты** среди двенадцати знаков и в какой из **двенадцати домов**, сфер жизни, попадает каждая из них.',
					'**Асцендентом** называют знак, который поднимался над восточным горизонтом в эту минуту. Он меняется примерно каждые два часа, поэтому так важно время рождения. Линии внутри круга называются **аспектами**: это углы между планетами, которые показывают, как планеты работают вместе.'
				],
				facts: [
					{ value: '12', label: 'знаков зодиака' },
					{ value: '12', label: 'домов, по одному на каждую сферу жизни' },
					{ value: '~2', label: 'часа длится один Асцендент' }
				]
			},
			pair: {
				title: 'Как работает *синастрия*',
				body: [
					'Синастрия кладёт две натальные карты рядом. Главное в том, как **планеты одного человека** встречаются с **планетами другого**: это углы между ними, которые называют аспектами.',
					'Трины и секстили показывают, где всё **идёт легко**. Квадраты и оппозиции говорят о том, где вы **притираетесь и растёте**, а соединения о том, где вы **сливаетесь**. Разбор смотрит на них с точки зрения любви, дружбы или совместной работы.'
				],
				facts: [
					{ value: '5', label: 'видов аспектов между картами' },
					{ value: '3', label: 'темы разбора: любовь, дружба, работа' },
					{ value: '0', label: 'сведений о вас двоих хранится на сервере' }
				]
			},
			vedic: {
				title: 'Почему знаки *сдвигаются*',
				body: [
					'Западный зодиак начинается там, где Солнце стоит в день весеннего равноденствия. Эта точка медленно смещается назад относительно звёзд, примерно на **один градус за 72 года**. Ведический зодиак остаётся привязан к звёздам, поэтому за две тысячи лет они разошлись примерно **на 24°**.',
					'Поэтому планета в **первых 24° западного знака** в ведической карте попадает в предыдущий знак. Планета дальше в знаке остаётся на месте. Вот почему одни твои знаки сдвигаются, а другие нет, и почему сдвиг всегда только на один знак назад.'
				],
				facts: [
					{ value: '24°', label: 'между зодиаками сегодня' },
					{ value: '1°', label: 'добавляется каждые 72 года' },
					{ value: '~80%', label: 'знаков Солнца сдвигаются на один назад' }
				]
			}
		},
		natal: [
			{ q: 'NatalView бесплатный?', a: 'Да. Карта, полная таблица положений и разбор на этой странице бесплатны, и регистрироваться не нужно.' },
			{ q: 'Нужно ли точное время рождения?', a: 'Для Асцендента и домов да: Асцендент меняется примерно каждые два часа. Без времени ты всё равно увидишь все планеты в их знаках, просто отметь «Я не знаю время рождения».' },
			{ q: 'Какой зодиак и какая система домов здесь используются?', a: 'Тропический зодиак и дома по Плацидусу, как у большинства западных астрологов. В «Настройках» можно переключиться на сидерический зодиак или другую систему домов, например целые знаки, Кох или равные дома.' },
			{ q: 'Насколько точна карта?', a: 'Положения берутся из Swiss Ephemeris, тех же данных, что используют профессиональные астрологические программы, для твоей точной минуты и места, с часовым поясом и летним временем на эту дату.' },
			{ q: 'Хранятся ли мои данные рождения?', a: 'Нет. Карта рассчитывается в твоём браузере, и дата, время, место рождения и имя никуда из него не уходят. Для разбора отправляется только рассчитанная карта, и ничего не сохраняется.' }
		],
		pair: [
			{ q: 'Как здесь работает совместимость?', a: 'Обе натальные карты рассчитываются и кладутся рядом. Аспекты между планетами одного человека и другого показывают, где вам легко вместе, а где возникают трения: так астрологи читают синастрию.' },
			{ q: 'Нужно ли точное время рождения обоим?', a: 'Желательно, но не обязательно. Без времени у этого человека не будет Асцендента и домов, но планеты всё равно сравниваются.' },
			{ q: 'Это бесплатно?', a: 'Да. Обе карты, таблица аспектов между ними и разбор на этой странице бесплатны, без регистрации.' },
			{ q: 'Что-нибудь сохраняется?', a: 'Нет. Обе карты рассчитываются в твоём браузере, и на сервере не сохраняется ничего ни об одном из двух людей. Для разбора отправляются только рассчитанные карты, и ничего не сохраняется.' }
		],
		vedic: [
			{ q: 'Какой из них правильный?', a: 'Оба, каждый для своего. Западный зодиак следует за временами года, ведический за звёздами. Западная астрология читает первый, а джйотиш всегда читал второй.' },
			{ q: 'Нужно ли время рождения?', a: 'Для Асцендента да: он меняется примерно каждые два часа. Солнцу время не нужно, а Луне нужно лишь изредка, в день, когда она меняет знак. Без времени дома отсчитываются от знака Луны (Чандра-лагна).' },
			{ q: 'Почему моё Солнце сдвинулось, а Асцендент нет?', a: 'Точка сдвигается, только если стоит в первых 24° своего западного знака. Твои точки стоят на разных градусах, поэтому и ведут себя по-разному.' },
			{ q: 'Что-нибудь сохраняется?', a: 'Нет. Карта рассчитывается в твоём браузере, и данные рождения никуда из него не уходят. Для разбора отправляется только рассчитанная карта, и ничего не сохраняется.' },
			{ q: 'Какая аянамша и какие дома здесь используются?', a: 'Аянамша Лахири, самая распространённая в Индии, и дома по целым знакам, как в классическом джйотише.' },
			{ q: 'Что такое периоды (даши)?', a: 'Система Вимшоттари-даша делит жизнь на периоды, и у каждого есть планета-управитель. На странице видно твой текущий период, его подпериод и когда этот подпериод закончится.' }
		]
	}
};

export default ru;
