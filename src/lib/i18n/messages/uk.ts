import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
/** Long texts checked on a 375 px phone screen (fit on one line). */
export const checkedOnPhone: string[] = ['buttons.copyLink'];

export const sameAsEnglish: string[] = ['pair.numbered'];

const plural = new Intl.PluralRules('uk');

/** Picks the word form for a number: 1 точка, 2 точки, 5 точок. */
const forms = (n: number, f: { one: string; few: string; many: string; other: string }) => {
	const k = plural.select(n);
	return k === 'one' || k === 'few' || k === 'many' ? f[k] : f.other;
};

/** Sign in the locative case, from the nominative name in `signs`. */
const LOCATIVE: Record<string, string> = {
	Овен: 'Овні', Телець: 'Тельці', Близнюки: 'Близнюках', Рак: 'Раку', Лев: 'Леві', Діва: 'Діві',
	Терези: 'Терезах', Скорпіон: 'Скорпіоні', Стрілець: 'Стрільці', Козеріг: 'Козерозі', Водолій: 'Водолії', Риби: 'Рибах'
};

/** «в» or «у» by the sounds around it (Сонце в Близнюках, Місяць у Тельці, у Водолії). */
const prep = (before: string, word: string) => {
	if (/^[аеєиіїоуюяaeiou]/i.test(word)) return 'в';
	if (/^[вфу]/i.test(word)) return 'у';
	return /[аеєиіїоуюяaeiou]$/i.test(before) ? 'в' : 'у';
};

/** "Сонце в Близнюках"; a dash form when the sign is not one we know the case of. */
const inSign = (body: string, sign: string) =>
	LOCATIVE[sign] ? `${body} ${prep(body, LOCATIVE[sign])} ${LOCATIVE[sign]}` : `${body}, ${sign}`;

const uk: Messages = {
	head: {
		title: 'NatalView: точна натальна карта онлайн, безкоштовна й готова для ШІ',
		description: 'Твоя точна натальна карта безкоштовно й без реєстрації. Отримай безкоштовний розбір просто тут або завантаж карту для свого ШІ.'
	},
	hero: {
		titleBefore: 'Небо',
		titleAccent: 'в мить',
		titleAfter: 'твого народження.',
		lede: 'Твоя точна карта і безкоштовний розбір просто тут. Або завантаж її для свого ШІ.',
		pairTitleBefore: 'Небо',
		pairTitleAccent: 'на двох.',
		pairLede: 'Ти й близька тобі людина: подивись, де сходяться ваші карти.'
	},
	home: {
		tabsLabel: 'Натальна карта, сумісність або ведична карта',
		single: 'Натальна',
		pair: 'Пара',
		vedic: 'Джйотиш',
		singleFull: 'Натальна карта',
		pairFull: 'Сумісність',
		vedicFull: 'Ведична карта (Джйотиш)'
	},
	header: {
		tagline: 'Безкоштовно. Без реєстрації. Відкритий код.',
		themeToggle: 'Перемкнути світлу або темну тему',
		light: 'Світла',
		dark: 'Темна',
		language: 'Мова'
	},
	form: {
		date: 'Дата',
		dateFormatHint: 'ДД.ММ.РРРР',
		datePlaceholder: 'ДД.ММ.РРРР',
		noSuchDate: 'Такої дати немає',
		badDay: 'День: від 01 до 31',
		badMonth: 'Місяць: від 01 до 12',
		calendar: 'Вибрати дату в календарі',
		calendarTitle: 'Вибір у календарі',
		time: 'Час',
		unknownTime: 'Я не знаю часу народження',
		future: 'Ця дата ще не настала. Введи дату народження, не пізнішу за сьогоднішню.',
		tooEarly: 'Ми будуємо карти для тих, хто народився в 1900 році або пізніше.',
		offsetLabel: 'Зсув від UTC',
		offsetSave: 'зберегти',
		offsetCancel: 'скасувати',
		offsetEdit: 'змінити',
		offsetReset: 'скинути',
		offsetFormatError: 'Використовуй формат на кшталт +04:00 або -05:30.',
		offsetSetByYou: 'задано тобою',
		offsetLmt: 'місцевий середній час',
		offsetDst: 'літній час',
		pre1970: 'Для народжень до 1970 року перевір зсув від UTC',
		lmtNote: 'До появи часових поясів годинники йшли за сонцем. Для цього місця ми використовуємо місцевий середній час.',
		limitedTesting: 'Цей рік перевірено не так ретельно. Проте положення мають бути точними.',
		overlap: (tz: string) => `У часовому поясі ${tz} цей час наставав двічі, бо годинники переводили назад. Який із двох?`,
		overlapFirst: (offset: string) => `Перший (${offset})`,
		overlapSecond: (offset: string) => `Другий (${offset})`,
		gap: 'Тут годинники перевели вперед, тож такого часу не було.',
		gapUse: (time: string) => `Вказати ${time}`,
		outOfRange: 'Ми можемо розрахувати карти для народжень з 1800 до 2399 року.',
		settings: 'Налаштування',
		zodiac: 'Зодіак',
		tropical: 'Тропічний',
		sidereal: 'Сидеричний (Лахірі)',
		houses: 'Доми',
		houseSystems: {
			placidus: 'Плацидус', 'whole-sign': 'Цілі знаки', koch: 'Кох', equal: 'Рівні',
			porphyry: 'Порфирій', regiomontanus: 'Регіомонтан', campanus: 'Кампанус'
		},
		node: 'Місячний вузол',
		meanNode: 'Середній вузол',
		trueNode: 'Істинний вузол',
		cast: 'Побудувати карту',
		privacy: 'Розрахунок відбувається у твоєму браузері. На сервері нічого не зберігається.'
	},
	place: {
		label: 'Місце народження',
		placeholder: 'Місто, наприклад Київ або Львів',
		formerly: (name: string) => `раніше ${name}`,
		also: (name: string) => `також ${name}`,
		noMatch: 'Нічого не знайдено. Спробуй інше написання або введи координати.',
		useCoordinates: 'Ввести координати',
		useCity: 'Шукати за містом',
		latitude: 'Широта',
		latitudePlaceholder: 'Широта, наприклад 38.72',
		longitude: 'Довгота',
		longitudePlaceholder: 'Довгота, наприклад -9.14',
		timeZone: 'Часовий пояс',
		useThese: 'Застосувати',
		loadError: 'Не вдалося завантажити список місць. Перевір з’єднання або введи координати.',
		rangeError: 'Широта має бути від −90 до 90, а довгота від −180 до 180.'
	},
	blocker: {
		date: 'Введи дату народження.',
		time: 'Введи час народження або познач «Я не знаю часу народження».',
		place: 'Вибери місце народження з підказок.'
	},
	errors: {
		engine: 'Модуль розрахунку не завантажився. Перезавантаж сторінку.',
		linkPlace: 'Не вдалося знайти місце з цього посилання. Введи дані нижче.',
		timeZone: 'Не вдалося визначити часовий пояс для цього місця. Спробуй ввести зсув від UTC вручну.',
		calculation: 'Під час розрахунку карти щось пішло не так. Спробуй ще раз.'
	},
	result: {
		sun: 'Сонце',
		moon: 'Місяць',
		rising: 'Асцендент',
		sharedChart: 'Карта за посиланням',
		mismatch: 'Схоже, з цим розрахунком щось не так',
		polarHouses: 'Так далеко від екватора система Плацидуса не працює, тому показано доми за Порфирієм.',
		unknownTime: 'Час народження невідомий: Місяць може бути зміщений до 7°, а доми й Асцендент приховано.',
		readingFocus: 'Тема розбору',
		imageError: 'Не вдалося створити зображення. Спробуй текстовий файл.'
	},
	buttons: {
		download: 'Завантажити',
		preparingImage: 'Готуємо зображення…',
		share: 'Поділитися',
		copyLink: 'Копіювати посилання',
		copied: 'Скопійовано',
		deep: 'Глибокий розбір, прогноз на рік',
		makeOwn: 'Побудувати свою карту',
		editDetails: 'Змінити дані',
		gotIt: 'Зрозуміло'
	},
	download: {
		image: 'Зображення',
		imageSub: 'PNG · коло й таблиця',
		text: 'Текст для ШІ',
		textSub: '.txt · карта й запит'
	},
	share: {
		on: (network: string) => `Поділитися в ${network}`,
		moreApps: 'Інші застосунки',
		privacy: 'Будь-хто з посиланням побачить ці дані народження.',
		saved: 'Зображення збережено',
		savedDrop: 'Зображення збережено. Перетягни його в допис',
		pasteNote: (keys: string) => `Зображення скопійовано. Натисни ${keys} у вікні допису`,
		sheetHint: 'Відкриється меню «Поділитися» на телефоні: вибери там потрібний застосунок',
		desktopHint: (keys: string) => `Зображення скопіюється: у вікні допису натисни ${keys}`,
		formatLabel: 'Формат зображення',
		formatTall: 'Звичайне',
		formatInstagram: '4:5 для Instagram',
		downloadImage: 'Завантажити зображення',
		nativeTitle: 'Моя натальна карта',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Інкогніто',
		incognitoHint: 'Без посилання, дати, часу й місця народження',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Увімкнено режим інкогніто'
	},
	deep: {
		title: 'Глибокий розбір',
		body: 'Незабаром. Ми перевіряємо, чи це потрібно людям. Гроші не списано.',
		hint: 'А поки що кнопка «Отримати мій розбір» безкоштовно напише розбір для тебе просто тут.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Отримати мій розбір',
		open: 'Відкрити мій розбір',
		getPair: 'Отримати розбір сумісності',
		openPair: 'Відкрити розбір сумісності',
		sub: (topic: string) => `пишеться тут, лише для тебе: ${topic}`,
		privacy: 'Твоя карта (положення планет, але не твоє ім’я) надсилається до Claude від Anthropic, щоб написати розбір. Вона не використовується для навчання, і ми не зберігаємо ні карту, ні розбір.',
		title: (topic: string) => `Твій розбір · ${topic}`,
		titlePair: (topic: string) => `Ваша сумісність · ${topic}`,
		close: 'Закрити',
		notice: 'Ми не зберігаємо твій розбір. Якщо піти зі сторінки або оновити її, він зникне, тож збережи його, перш ніж піти.',
		writing: 'Пишемо твій розбір…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Дивимося на Сонце, Місяць і планети…', 'Читаємо аспекти між планетами…', 'Стежимо, як планети підтримують одна одну…', 'Помічаємо, де вони тягнуть у різні боки…', 'Шукаємо головні теми…'],
		strengths: 'Сильні сторони',
		watchOut: 'На що звернути увагу',
		summary: 'Якщо коротко',
		disclaimer: 'Натальна карта говорить мовою символів. Це привід замислитися, а не вирок долі.',
		keep: 'Цей розбір ніде не зберігається. Збережи його:',
		copy: 'Копіювати текст',
		copied: 'Скопійовано',
		save: 'Зберегти у .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Копіювати',
		saveShort: 'Зберегти',
		more: 'Прочитати про іншу сторону своєї карти',
		morePair: 'Інша сторона вашої пари',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Розбори тут безкоштовні. Якщо цей виявився корисним:',
		busy: 'Поки що в тебе вже чимало розборів. Зазирни трохи пізніше.',
		unavailable: 'Розбори зараз відпочивають. Спробуй пізніше.',
		stopped: 'Розбір обірвався раніше часу.',
		retry: 'Спробувати знову',
		orb: (orb: string) => `орбіс ${orb}`,
		house: (n: number) => `${n}-й дім`
	},
	headings: {
		chartData: 'Дані карти',
		toTable: 'Перейти до таблиці даних карти'
	},
	table: {
		calculating: 'рахуємо…',
		retrograde: 'ретроградний',
		counts: (points: number, aspects: number) =>
			`${points} ${forms(points, { one: 'точка', few: 'точки', many: 'точок', other: 'точки' })} · ${aspects} ${forms(aspects, { one: 'аспект', few: 'аспекти', many: 'аспектів', other: 'аспекту' })}`,
		hint: 'Натисни на назву планети або на аспект, щоб прочитати коротке пояснення.',
		inSign,
		house: (n: number) => `${n}-й дім`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, орбіс ${orb}°, ${applying ? 'сходиться' : 'розходиться'}`,
		applyingShort: 'с',
		separatingShort: 'р',
		elementsLabel: 'Стихії та хрести',
		elements: { fire: 'ВОГ', air: 'ПОВ', earth: 'ЗЕМ', water: 'ВОД' },
		modes: { cardinal: 'КАРД', fixed: 'ФІКС', mutable: 'МУТ' }
	},
	wheel: {
		label: 'Коло натальної карти',
		skipLabel: 'Коло натальної карти. Натисни, щоб пропустити анімацію.'
	},
	image: {
		title: 'Натальна карта',
		chartData: 'Дані карти',
		timeUnknown: 'час невідомий',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Створено на',
		footer: 'Розраховано за допомогою Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Відкритий код (AGPL-3.0)',
		engine: 'Розраховано за допомогою Swiss Ephemeris',
		places: 'Місця: GeoNames (CC BY 4.0)',
		purpose: 'Для розваги та самопізнання'
	},
	ai: {
		intro: [
			'Ти уважний і досвідчений астролог. Прочитай натальну карту нижче й',
			'поясни її простою, теплою мовою для людини, яка не знається на астрології.'
		],
		focus: (topic: string) => `Тема розбору: ${topic}.`,
		guidelinesTitle: 'Правила:',
		guidelines: [
			'- Сприймай астрологію як інструмент самопізнання, а не як передбачення долі.',
			'- Жодних медичних, юридичних чи фінансових порад. Жодних передбачень смерті, хвороб чи катастроф.',
			'- Почни із загальної картини (Сонце, Місяць, Асцендент), потім перейди до найсильніших тем.',
			'- Вказуй конкретні положення, на яких ґрунтується кожен висновок.',
			'- Наприкінці запропонуй мені поставити уточнювальні запитання.'
		],
		unknownTime: 'Час народження невідомий: не враховуй доми, Асцендент і MC.',
		answerIn: 'Відповідай українською мовою.'
	},
	topics: {
		personality: 'Особистість',
		love: 'Кохання та стосунки',
		work: 'Робота та покликання',
		year: 'Найближчий рік'
	},
	signs: ['Овен', 'Телець', 'Близнюки', 'Рак', 'Лев', 'Діва', 'Терези', 'Скорпіон', 'Стрілець', 'Козеріг', 'Водолій', 'Риби'],
	bodies: {
		sun: 'Сонце', moon: 'Місяць', mercury: 'Меркурій', venus: 'Венера', mars: 'Марс', jupiter: 'Юпітер', saturn: 'Сатурн',
		uranus: 'Уран', neptune: 'Нептун', pluto: 'Плутон', node: 'Вузол', lilith: 'Ліліт', chiron: 'Хірон',
		fortune: 'Фортуна', vertex: 'Вертекс', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'з’єднання', sextile: 'секстиль', square: 'квадрат', trine: 'тригон', opposition: 'опозиція' },
	pair: {
		add: 'Сумісність: додати другу людину',
		firstPerson: 'Перша людина',
		secondTitle: 'Друга людина',
		next: 'Далі: друга людина',
		edit: 'Змінити',
		secondLocal: 'Карта другої людини розраховується у твоєму браузері. На сервері нічого не зберігається.',
		sameSettings: (s: string) => `Ті самі налаштування, що й у першої карти: ${s}`,
		show: 'Показати сумісність',
		cancel: 'Скасувати',
		blocker: {
			date: 'Введи дату народження другої людини.',
			time: 'Введи час народження другої людини або познач «Я не знаю часу народження».',
			place: 'Вибери місце народження другої людини з підказок.'
		},
		and: (a: string, b: string) => `${a} і ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Сумісність за посиланням',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${forms(total, { one: 'аспект', few: 'аспекти', many: 'аспектів', other: 'аспекту' })} між вашими картами: ${harmonious} ${forms(harmonious, { one: 'гармонійний', few: 'гармонійних', many: 'гармонійних', other: 'гармонійних' })}, ${tense} ${forms(tense, { one: 'напружений', few: 'напружених', many: 'напружених', other: 'напружених' })}, ${conjunctions} ${forms(conjunctions, { one: 'з’єднання', few: 'з’єднання', many: 'з’єднань', other: 'з’єднання' })}.`,
		closest: (list: string) => `Найточніші: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) і ${bBody} (${bLabel}): ${aspect}`,
		noContacts: 'Між цими картами немає аспектів у межах орбісів.',
		unknownTime: (label: string) =>
			`${label}: час народження невідомий, тому Місяць приблизний, а Асцендент і доми не показано.`,
		timeUnknownCell: 'час невідомий',
		change: 'Змінити другу людину',
		back: 'Повернутися до однієї карти',
		privacy: 'Це посилання містить дані народження двох людей.',
		crossTitle: 'Аспекти між картами',
		crossCount: (n: number) => `${n} ${forms(n, { one: 'аспект', few: 'аспекти', many: 'аспектів', other: 'аспекту' })}`,
		aspect: 'Аспект',
		orb: 'Орбіс',
		chartDataOf: (label: string) => `Дані карти · ${label}`,
		linkPartial: 'Не вдалося відкрити другу карту за цим посиланням.',
		imageTitle: 'Сумісність',
		nativeTitle: 'Наша сумісність'
	},
	pairTopics: {
		love: 'Кохання і романтика',
		friendship: 'Дружба',
		work: 'Спільна робота'
	},
	aiPair: {
		intro: [
			'Ти уважний і досвідчений астролог.',
			'Нижче дві натальні карти, Person A і Person B, та аспекти між ними. Поясни простою, теплою мовою, як ці двоє підходять одне одному.'
		],
		focus: (topic: string) => `Тема розбору: ${topic}.`,
		guidelinesTitle: 'Правила:',
		guidelines: [
			'- Сприймай астрологію як інструмент самопізнання, а не як долю. Ніколи не кажи, що стосунки приречені чи наперед визначені.',
			'- Жодних медичних, юридичних чи фінансових порад.',
			'- Почни із загальної картини обох (Сонце, Місяць, Асцендент), потім перейди до найсильніших аспектів між картами.',
			'- Вказуй конкретні контакти, на яких ґрунтується кожен висновок.',
			'- Покажи і сильні сторони, і тертя, і як працювати з тертям.',
			'- Наприкінці запропонуй поставити уточнювальні запитання.'
		],
		unknownTime: (who: string) =>
			`У ${who} час народження невідомий: не враховуй доми, Асцендент і MC у ${who}, а Місяць ${who} вважай приблизним.`
	},
	people: {
		title: 'Мої люди',
		header: 'Люди',
		edit: 'Змінити',
		done: 'Готово',
		close: 'Закрити',
		save: 'Зберегти в «Мої люди»',
		saveAs: 'Зберегти як',
		defaultMe: 'Я',
		you: 'Ти',
		thisIsMe: 'Це я',
		notMe: 'Не я',
		meTag: 'я',
		local: 'Зберігається лише в цьому браузері. На сервер нічого не надходить.',
		cancel: 'Скасувати',
		saveButton: 'Зберегти',
		savedAs: (name: string) => `Збережено як ${name}`,
		getReading: (name: string) => `Отримати розбір: ${name}`,
		openReading: (name: string) => `Відкрити розбір: ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Розбір: ${name} · ${topic}`,
		rename: 'Перейменувати',
		forget: 'Забути',
		forgetAsk: (name: string) => `Забути ${name}?`,
		forgetAll: 'Забути всіх',
		forgetAllAsk: 'Забути всіх, збережених у цьому браузері?',
		storage: 'Зберігається лише в цьому браузері на цьому пристрої. Якщо очистити дані сайту в браузері, вони теж зникнуть.',
		failed: 'Цей браузер не дозволив зберегти. Приватні вікна часто це блокують.',
		orSomeoneNew: 'або хтось новий',
		newChart: 'Нова карта',
		timeUnknown: 'час невідомий'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Джйотиш: ведична карта народження онлайн безкоштовно, з накшатрами й дашами | NatalView',
			description: 'Твоя ведична карта народження безкоштовно й без реєстрації: квадратна карта, накшатри, твій поточний період і розбір просто на сторінці.'
		},
		titleBefore: 'Твоя карта',
		titleAccent: 'за ведичною традицією.',
		lede: 'Джйотиш, або ведична астрологія: сидеричний зодіак, квадратна карта, накшатри й періоди твого життя.',
		style: { label: 'Стиль карти', north: 'Північноіндійський', south: 'Південноіндійський' },
		d1: 'Карта народження',
		d9: 'Навамша (D9)',
		d9Note: 'Карта дев’ятих часток. Її читають поруч із картою народження, щоб побачити внутрішній бік кожної планети.',
		table: {
			graha: 'Планета',
			sign: 'Знак',
			degree: 'Градус',
			house: 'Дім',
			nakshatra: 'Накшатра',
			approx: 'близько',
			pada: (n: number) => `пада ${n}`,
			or: (a: string, b: string) => `${a} або ${b}`
		},
		lagna: 'Лагна',
		lagnaPlain: 'Асцендент',
		sanskrit: { sun: 'Сур’я', moon: 'Чандра', mars: 'Мангала', mercury: 'Будха', jupiter: 'Гуру', venus: 'Шукра', saturn: 'Шані', rahu: 'Раху', ketu: 'Кету' },
		abbr: { lagna: 'Ас', sun: 'Со', moon: 'Мі', mars: 'Ма', mercury: 'Ме', jupiter: 'Юп', venus: 'Ве', saturn: 'Са', rahu: 'Ра', ketu: 'Ке' },
		nakshatras: [
			'Ашвіні', 'Бхарані', 'Криттіка', 'Рохіні', 'Мрігашира', 'Ардра', 'Пунарвасу', 'Пуш’я', 'Ашлеша',
			'Магха', 'Пурва Пхалгуні', 'Уттара Пхалгуні', 'Хаста', 'Чітра', 'Сваті', 'Вішакха', 'Анурадха', 'Джйєштха',
			'Мула', 'Пурва Ашадха', 'Уттара Ашадха', 'Шравана', 'Дханіштха', 'Шатабхіша', 'Пурва Бхадрапада', 'Уттара Бхадрапада', 'Реваті'
		],
		period: {
			now: 'Твій період зараз',
			terms: 'період = махадаша, підперіод = антардаша',
			timeline: 'Періоди твого життя',
			current: 'зараз',
			subPeriods: 'Підперіоди',
			none: 'Поточного періоду немає: 120-річний цикл, відлічений від цього народження, уже завершився.',
			line: (maha: string, antar: string) => `Період: ${maha}, підперіод: ${antar}`,
			until: (name: string, date: string) => `${name} до ${date}`
		},
		unknown: {
			chandra: 'Час народження невідомий, тому доми відлічуються від знака Місяця (Чандра-лагна).',
			noHouses: 'Цього дня Місяць змінює знак, тому без часу народження в карті немає домів.',
			southOnly: 'Показано в південноіндійському стилі: для північноіндійського потрібен перший дім.',
			noDasha: 'Для періодів і навамші потрібен час народження: одна година зсуває дати на місяці. Додай час народження, щоб їх побачити.'
		},
		skipLabel: 'Ведична карта. Натисни, щоб пропустити анімацію.',
		sharedChart: 'Ведична карта за посиланням',
		basis: {
			aspects: (a: string, b: string) => `Аспект: ${a} → ${b}`,
			period: (maha: string, antar: string) => `Період ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · квадратна карта й таблиця', textSub: '.txt · карта, періоди й запит' },
		share: { nativeTitle: 'Моя ведична карта' },
		image: { title: 'Ведична карта' },
		ai: {
			intro: [
				'Ти уважний і досвідчений ведичний астролог. Прочитай ведичну карту (джйотиш) нижче й',
				'поясни її простою, теплою мовою для людини, яка не знається на астрології.'
			],
			guidelines: [
				'- Сприймай астрологію як інструмент самопізнання, а не як передбачення долі.',
				'- Жодних медичних, юридичних чи фінансових порад. Жодних передбачень смерті, хвороб чи катастроф.',
				'- Почни із загальної картини (лагна, знак Місяця, накшатра Місяця), потім перейди до найсильніших тем і поточного періоду.',
				'- Вказуй конкретні положення, на яких ґрунтується кожен висновок.',
				'- Наприкінці запропонуй мені поставити уточнювальні запитання.'
			],
			unknownTime: 'Час народження невідомий: лагни й періодів немає. Доми, якщо вони є, рахуються від Місяця.'
		}
	},
	sky: {
		birthChart: 'Натальна карта',
		withSky: 'З сьогоднішнім небом',
		date: 'Дата',
		prevDay: 'Попередній день',
		nextDay: 'Наступний день',
		play: 'Запустити',
		pause: 'Пауза',
		today: 'Сьогодні',
		yourSky: 'Твоє небо',
		strongest: 'Найсильніше цього дня',
		quiet: 'Цього дня великих транзитів немає. Спокійний період.',
		next12: 'Наступні 12 місяців',
		moon: (sign: string) => inSign('Місяць', sign),
		moonHouse: (sign: string, house: number) => `${inSign('Місяць', sign)}, у твоєму ${house}-му домі`,
		span: (start: string, end: string) => `${start} → ${end}`,
		exact: (day: string) => `точно ${day}`,
		wasExact: (day: string) => `був точним ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} у з’єднанні з ${n}`,
			sextile: (t: string, n: string) => `${t} у секстилі з ${n}`,
			square: (t: string, n: string) => `${t} у квадраті з ${n}`,
			trine: (t: string, n: string) => `${t} у тригоні з ${n}`,
			opposition: (t: string, n: string) => `${t} в опозиції з ${n}`
		},
		natal: {
			sun: 'твоїм Сонцем', moon: 'твоїм Місяцем', mercury: 'твоїм Меркурієм', venus: 'твоєю Венерою', mars: 'твоїм Марсом',
			jupiter: 'твоїм Юпітером', saturn: 'твоїм Сатурном', asc: 'твоїм Асцендентом', mc: 'твоєю Серединою неба'
		},
		theme: { jupiter: 'ріст і удача', saturn: 'випробування й порядок', uranus: 'раптові зміни', neptune: 'мрії й туман', pluto: 'глибокі зміни' },
		area: {
			sun: 'у тому, хто ти є', moon: 'у почуттях', mercury: 'у думках і спілкуванні', venus: 'у коханні й грошах', mars: 'в енергії та гніві',
			jupiter: 'у планах і переконаннях', saturn: 'в обов’язках', asc: 'у тому, як тебе бачать', mc: 'у кар’єрі та репутації'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Загалом',
		readingToday: 'для твого неба на сьогодні',
		readingOn: (date: string) => `для твого неба на ${date}`,
		viewTitle: (date: string) => `Твоє небо · ${date}`
	}
};

export default uk;
