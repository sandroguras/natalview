import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = ['pair.numbered'];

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
		pairLede: 'Ты и тот, кто тебе дорог: посмотри, где сходятся ваши карты.'
	},
	home: {
		tabsLabel: 'Натальная карта или совместимость',
		single: 'Натальная карта',
		pair: 'Совместимость'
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
		tooEarly: 'Мы строим карты для тех, кто родился в 1900 году или позже.',
		offsetLabel: 'Смещение от UTC',
		offsetSave: 'сохранить',
		offsetCancel: 'отмена',
		offsetEdit: 'изменить',
		offsetReset: 'сбросить',
		offsetFormatError: 'Используй формат вроде +04:00 или -05:30.',
		offsetSetByYou: 'задано тобой',
		offsetLmt: 'местное среднее время',
		offsetDst: 'летнее время',
		pre1970: 'Для рождений до 1970 года проверь смещение от UTC',
		lmtNote: 'До появления часовых поясов часы шли по солнцу. Для этого места мы используем местное среднее время.',
		limitedTesting: 'Этот год проверен не так подробно. Но положения должны быть точными.',
		overlap: (tz: string) => `В часовом поясе ${tz} это время наступало дважды, потому что часы переводили назад. Какое из двух?`,
		overlapFirst: (offset: string) => `Первое (${offset})`,
		overlapSecond: (offset: string) => `Второе (${offset})`,
		gap: 'Здесь часы перевели вперёд, поэтому такого времени не было.',
		gapUse: (time: string) => `Указать ${time}`,
		outOfRange: 'Мы можем рассчитать карты для рождений с 1800 по 2399 год.',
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
		body: 'Скоро. Мы проверяем, нужно ли это людям. Деньги не списаны.',
		hint: 'А пока кнопка «Получить мой разбор» бесплатно напишет разбор прямо здесь.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Получить мой разбор',
		open: 'Открыть мой разбор',
		getPair: 'Получить разбор совместимости',
		openPair: 'Открыть наш разбор',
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
		keep: 'Этот разбор нигде не сохраняется. Сохрани его:',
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
		busy: 'На сейчас разборов уже достаточно. Загляни чуть позже.',
		unavailable: 'Разборы сейчас отдыхают. Попробуй позже.',
		stopped: 'Разбор оборвался раньше времени.',
		retry: 'Попробовать снова',
		orb: (orb: string) => `орб ${orb}`,
		house: (n: number) => `${n} дом`
	},
	headings: {
		chartData: 'Данные карты',
		toTable: 'Перейти к таблице данных карты'
	},
	table: {
		calculating: 'считаем…',
		counts: (points: number, aspects: number) =>
			`${points} ${forms(points, { one: 'точка', few: 'точки', many: 'точек', other: 'точки' })} · ${aspects} ${forms(aspects, { one: 'аспект', few: 'аспекта', many: 'аспектов', other: 'аспекта' })}`,
		hint: 'Нажми на название планеты, чтобы прочитать короткое пояснение.',
		inSign,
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
		add: 'Совместимость: добавить второго человека',
		firstPerson: 'Первый человек',
		secondTitle: 'Второй человек',
		next: 'Далее: второй человек',
		edit: 'Изменить',
		secondLocal: 'Карта второго человека рассчитывается в твоём браузере. Ничего не сохраняется и не отправляется.',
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
	}
};

export default ru;
