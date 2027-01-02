import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// These aspect names and terms have the same spelling in both languages.
	'patterns.pentagram',

	'bodies.juno',
	'bodies.pallas',
	'bodies.ceres',
	'form.autoOrb',
	'pair.numbered',
	'pair.orb',
	'reading.orb',
	'bodies.mars',
	'bodies.saturn',
	'bodies.lilith',
	'bodies.chiron',
	'bodies.vertex',
	'vedic.d9',
	'vedic.table.pada',
	'astro.line',
	'astro.places.km',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic',
	// Polish uses the international compass letters.
	'dayDashboard.observer.north',
	'dayDashboard.observer.south',
	'dayDashboard.observer.east',
	'dayDashboard.observer.west',
	'wheelLayers.gates'
];

const plural = new Intl.PluralRules('pl');
const POINTS: Record<string, string> = { one: 'punkt', few: 'punkty', many: 'punktów', other: 'punktu' };
const ASPECTS: Record<string, string> = { one: 'aspekt', few: 'aspekty', many: 'aspektów', other: 'aspektu' };
const HARMONIOUS: Record<string, string> = {
	one: 'harmonijny',
	few: 'harmonijne',
	many: 'harmonijnych',
	other: 'harmonijnych'
};
const TENSE: Record<string, string> = { one: 'napięty', few: 'napięte', many: 'napiętych', other: 'napiętych' };
const CONJUNCTIONS: Record<string, string> = {
	one: 'koniunkcja',
	few: 'koniunkcje',
	many: 'koniunkcji',
	other: 'koniunkcji'
};

/** "w Bliźniętach": a sign after the preposition w, in the locative case. */
const IN_SIGN: Record<string, string> = {
	Baran: 'w Baranie',
	Byk: 'w Byku',
	Bliźnięta: 'w Bliźniętach',
	Rak: 'w Raku',
	Lew: 'we Lwie',
	Panna: 'w Pannie',
	Waga: 'w Wadze',
	Skorpion: 'w Skorpionie',
	Strzelec: 'w Strzelcu',
	Koziorożec: 'w Koziorożcu',
	Wodnik: 'w Wodniku',
	Ryby: 'w Rybach'
};
const inSign = (sign: string) => IN_SIGN[sign] ?? `w znaku ${sign}`;

const chartPrivacy =
	'Korzystamy z Claude tam, gdzie jest dostępny, a w pozostałych regionach z DeepSeek. Horoskopy są obliczane w twojej przeglądarce. Aby przygotować odczyt AI, wysyłamy do dostawcy AI obliczone dane horoskopu bez imion i danych urodzenia. Treść pytania dostawca AI otrzymuje w całości i tylko wtedy, gdy je zadasz. Nie przechowujemy horoskopów ani odczytów na naszych serwerach. Każdy, kto ma link do horoskopu, zobaczy zawarte w nim dane urodzenia.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km na wschód od miasta` : `${km} km na zachód od miasta`;

const pl: Messages = {
	head: {
		social: 'W jakim znaku był Księżyc w chwili twoich narodzin? Oblicz kosmogram za darmo i poznaj też swój ascendent.',
		title: 'Kosmogram za darmo: horoskop urodzeniowy online | NatalView',
		description:
			'Oblicz swój kosmogram za darmo. Podaj datę, godzinę i miejsce urodzenia, aby poznać znaczenie Słońca, Księżyca i ascendentu w horoskopie urodzeniowym.'
	},
	notFound: {
		title: 'Nie znaleziono strony',
		heading: 'Tej strony nie ma na niebie',
		lede: 'Link może być nieaktualny albo zawierać literówkę. Zapisane horoskopy nadal są w tej przeglądarce.',
		home: 'Wróć do horoskopu',
		or: 'lub otwórz',
		error: 'Coś poszło nie tak',
		errorLede: 'Spróbuj ponownie za chwilę. Zapisane horoskopy nadal są w tej przeglądarce.'
	},
	hero: {
		titleBefore: 'Niebo',
		titleAccent: 'w chwili',
		titleAfter: 'twoich narodzin.',
		lede: 'Darmowy kalkulator horoskopu urodzeniowego z interpretacją w prostych słowach. Horoskop możesz też pobrać dla asystenta AI.',
		pairTitleBefore: 'Dwa nieba,',
		pairTitleAccent: 'jedno spotkanie.',
		pairLede: 'Darmowy kalkulator synastrii: porównaj swój horoskop urodzeniowy z horoskopem bliskiej ci osoby.'
	},
	home: {
		tabsLabel: 'Horoskop urodzeniowy, zgodność, horoskop wedyjski albo mapa astrokartograficzna',
		otherTools: 'Inne narzędzia',
		single: 'Horoskop',
		pair: 'Zgodność',
		vedic: 'Wedyjski',
		map: 'Mapa',
		singleFull: 'Horoskop urodzeniowy',
		pairFull: 'Zgodność',
		vedicFull: 'Horoskop wedyjski (Jyotish)',
		mapFull: 'Mapa astrokartograficzna'
	},
	header: {
		themeToggle: 'Przełącz tryb jasny lub ciemny',
		light: 'Jasny',
		dark: 'Ciemny',
		language: 'Język',
		blog: 'Blog'
	},
	form: {
		date: 'Data',
		dateFormatHint: 'DD.MM.RRRR',
		datePlaceholder: 'DD.MM.RRRR',
		noSuchDate: 'Nie ma takiej daty',
		badDay: 'Dzień: od 01 do 31',
		badMonth: 'Miesiąc: od 01 do 12',
		calendar: 'Wybierz datę z kalendarza',
		calendarTitle: 'Wybierz z kalendarza',
		time: 'Godzina',
		unknownTime: 'Nie znam godziny urodzenia',
		future: 'Ta data jest w przyszłości. Podaj datę urodzenia nie późniejszą niż dzisiaj.',
		tooEarly: 'Obliczamy horoskopy dla osób urodzonych od 1900 roku.',
		offsetLabel: 'Przesunięcie UTC',
		offsetSave: 'zapisz',
		offsetCancel: 'anuluj',
		offsetEdit: 'zmień',
		offsetReset: 'przywróć',
		offsetFormatError: 'Użyj formatu takiego jak +04:00 albo -05:30.',
		offsetSetByYou: 'ustawione przez ciebie',
		offsetLmt: 'średni czas miejscowy',
		offsetDst: 'czas letni',
		pre1970: 'Sprawdź przesunięcie UTC dla urodzeń sprzed 1970 roku',
		lmtNote:
			'Przed wprowadzeniem stref czasowych zegary ustawiano według słońca. Dla tego miejsca używamy średniego czasu miejscowego.',
		limitedTesting: 'Ten rok był testowany w ograniczonym zakresie. Pozycje mimo to powinny być dokładne.',
		overlap: (tz: string) => `Ta godzina wystąpiła w strefie ${tz} dwa razy, bo zegary cofnięto. Którą wybierasz?`,
		overlapFirst: (offset: string) => `Pierwsza (${offset})`,
		overlapSecond: (offset: string) => `Druga (${offset})`,
		gap: 'Zegary przestawiono tu do przodu, więc ta godzina nie istniała.',
		gapUse: (time: string) => `Wybierz ${time}`,
		outOfRange: 'Podaj datę urodzenia od 1 stycznia 1900 roku do dzisiaj.',
		settings: 'Ustawienia',
		advanced: 'Ustawienia zaawansowane',
		resetAdvanced: 'Resetuj',
		orbs: 'Aspekty i orby',
		orbHint:
			'Orba to dopuszczalne odchylenie od dokładnego kąta. Tryb automatyczny stosuje zwykłe limity dla każdej pary ciał.',
		autoOrb: 'Auto',
		asteroids: 'Planetoidy',
		customAdvanced: 'Własne',
		zodiac: 'Zodiak',
		tropical: 'Tropikalny',
		sidereal: 'Syderyczny (Lahiri)',
		houses: 'Domy',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Całe znaki',
			koch: 'Koch',
			equal: 'Równe',
			porphyry: 'Porphyry',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Węzeł księżycowy',
		meanNode: 'Węzeł średni',
		trueNode: 'Węzeł prawdziwy',
		cast: 'Oblicz mój horoskop'
	},
	place: {
		label: 'Miejsce urodzenia',
		placeholder: 'Kraków lub Gdańsk',
		formerly: (name: string) => `dawniej ${name}`,
		also: (name: string) => `inaczej ${name}`,
		noMatch: 'Brak wyników. Spróbuj innej pisowni albo podaj współrzędne.',
		useCoordinates: 'Podaj współrzędne',
		useCity: 'Szukaj po nazwie miasta',
		latitude: 'Szerokość geograficzna',
		latitudePlaceholder: 'Szerokość, np. 52.23',
		longitude: 'Długość geograficzna',
		longitudePlaceholder: 'Długość, np. 21.01',
		timeZone: 'Strefa czasowa',
		useThese: 'Zastosuj',
		loadError: 'Nie udało się wczytać miejsc. Sprawdź połączenie albo podaj współrzędne.',
		rangeError: 'Szerokość musi mieścić się między −90 a 90, długość między −180 a 180.'
	},
	blocker: {
		date: 'Podaj datę urodzenia.',
		time: 'Podaj godzinę urodzenia albo zaznacz „Nie znam godziny urodzenia”.',
		place: 'Wybierz miejsce urodzenia z podpowiedzi.'
	},
	errors: {
		engine: 'Silnik obliczeń się nie wczytał. Odśwież stronę.',
		linkPlace: 'Nie udało się odczytać miejsca z tego linku. Wpisz dane poniżej.',
		timeZone: 'Nie udało się ustalić strefy czasowej dla tego miejsca. Spróbuj wpisać przesunięcie UTC ręcznie.',
		calculation: 'Coś poszło nie tak podczas obliczania horoskopu. Spróbuj ponownie.'
	},
	result: {
		sun: 'Słońce',
		moon: 'Księżyc',
		rising: 'Ascendent',
		sharedChart: 'Udostępniony horoskop',
		mismatch: 'Coś w tym obliczeniu wygląda nie tak',
		polarHouses: 'System Placidus nie działa tak daleko od równika, więc pokazujemy domy w systemie Porphyry.',
		unknownTime:
			'Godzina urodzenia nieznana: Księżyc może być przesunięty nawet o 7°, a domy i ascendent są ukryte.',
		readingFocus: 'Temat odczytu',
		imageError: 'Nie udało się utworzyć obrazu. Pobierz zamiast tego plik tekstowy.'
	},
	buttons: {
		download: 'Pobierz',
		preparingImage: 'Przygotowuję obraz…',
		share: 'Udostępnij',
		copyLink: 'Kopiuj link',
		copied: 'Skopiowano',
		deep: 'Pełny odczyt, prognoza na rok',
		makeOwn: 'Zrób własny horoskop',
		editDetails: 'Edytuj dane',
		gotIt: 'Rozumiem'
	},
	download: {
		image: 'Obraz',
		imageSub: 'PNG · koło i tabela',
		text: 'Tekst dla AI',
		textSub: '.txt · horoskop i prompt'
	},
	share: {
		on: (network: string) => `Udostępnij przez ${network}`,
		moreApps: 'Inne aplikacje',
		privacy: 'Każdy, kto ma link, zobaczy te dane urodzenia.',
		saved: 'Obraz zapisany',
		savedDrop: 'Obraz zapisany. Przeciągnij go do posta',
		pasteNote: (keys: string) => `Obraz skopiowany. Naciśnij ${keys} w oknie posta`,
		sheetHint: 'Otworzy się menu telefonu: wybierz tam aplikację',
		desktopHint: (keys: string) => `Obraz zostanie skopiowany: w oknie posta naciśnij ${keys}`,
		formatLabel: 'Format obrazu',
		formatTall: 'Zwykły',
		formatInstagram: '4:5 na Instagram',
		downloadImage: 'Pobierz obraz',
		nativeTitle: 'Mój horoskop urodzeniowy',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Ukryj dane urodzenia',
		incognitoHint: 'Bez linku, daty, godziny i miejsca urodzenia',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Dane urodzenia ukryte'
	},
	deep: {
		title: 'Pełny odczyt',
		body: 'Już wkrótce. Sprawdzamy, czy ludzie tego chcą. Nie pobraliśmy żadnej opłaty.',
		hint: 'Tymczasem przycisk „Otrzymaj swój odczyt” przygotuje dla ciebie darmowy odczyt od razu tutaj.'
	},
	question: {
		button: 'Zadaj pytanie swojemu horoskopowi',
		buttonOf: (name: string) => `Zapytaj o horoskop: ${name}`,
		left: (n: number) => (n === 1 ? 'Zostało 1 darmowe pytanie' : `Zostały ${n} darmowe pytania`),
		noneLeft: 'Na razie nie ma darmowych pytań',
		title: 'Pytanie do horoskopu',
		titleOf: (name: string) => `Pytanie o horoskop: ${name}`,
		label: 'Twoje pytanie',
		placeholder: 'Na przykład: dlaczego trudno mi zwolnić?',
		placeholderOther: 'Na przykład: co pomaga tej osobie poczuć spokój?',
		examplesLabel: 'Albo wybierz:',
		examples: ['Jaka praca do mnie pasuje?', 'Czego potrzebuję w miłości?', 'Co pomaga mi odzyskać siły?'],
		examplesOther: [
			'Jaka praca pasuje do tej osoby?',
			'Czego ta osoba potrzebuje w miłości?',
			'Co pomaga tej osobie odzyskać siły?'
		],
		ask: 'Zapytaj',
		privacy: {
			claude: 'Twoje pytanie i horoskop (położenia planet, nigdy imię) trafiają do modelu Claude, który pisze odpowiedź. NatalView nie przechowuje tych danych. Nie wpisuj niczego, czego nie chcesz wysyłać.',
			deepseek:
				'Twoje pytanie i horoskop (położenia planet, nigdy imię) trafiają do modelu DeepSeek, który pisze odpowiedź. DeepSeek może przetwarzać te dane w Chinach. NatalView ich nie przechowuje. Nie wpisuj niczego, czego nie chcesz wysyłać.'
		},
		notice: 'Nie przechowujemy odpowiedzi. Skopiuj odpowiedź, jeśli chcesz ją zachować.',
		asked: 'Pytanie',
		short: 'W skrócie',
		writing: 'Piszemy odpowiedź…',
		limit: 'Wszystkie 3 darmowe pytania zostały wykorzystane. Po 24 godzinach od każdej odpowiedzi możesz bezpłatnie zadać kolejne pytanie. W międzyczasie możesz dalej pytać naszego bota na Telegramie.',
		limitBot: 'Zapytaj na Telegramie'
	},
	bot: {
		title: 'Twój horoskop na Telegramie',
		sub: 'Zapisz go w naszym bocie i zadawaj pytania',
		pairTitle: 'Zgodność na Telegramie',
		pairSub: 'Pełny odczyt zgodności w naszym bocie'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: 'Odczyt',
		year: 'Rok',
		free: 'Odbierz bezpłatny odczyt',
		privacy: {
			claude: 'Jak Claude korzysta z twojego horoskopu',
			deepseek: 'Jak DeepSeek korzysta z twojego horoskopu'
		},
		compatibility: 'Sprawdź zgodność',
		add: 'Dodaj drugą osobę',
		telegram: 'Otwórz w Telegramie',
		edit: 'Edytuj dane urodzenia'
	},
	reading: {
		get: 'Otrzymaj swój odczyt',
		open: 'Otwórz swój odczyt',
		getPair: 'Otrzymaj odczyt zgodności',
		openPair: 'Otwórz odczyt zgodności',
		sub: (topic: string) => `pisany tutaj, tylko dla ciebie: ${topic}`,
		privacy: {
			claude: 'Twój horoskop (położenia planet, nigdy twoje imię) trafia do modelu Claude, który pisze odczyt. NatalView nie przechowuje tych danych.',
			deepseek:
				'Twój horoskop (położenia planet, nigdy twoje imię) trafia do modelu DeepSeek, który pisze odczyt. DeepSeek może przetwarzać te dane w Chinach. NatalView ich nie przechowuje.'
		},
		title: (topic: string) => `Twój odczyt · ${topic}`,
		titlePair: (topic: string) => `Wasza zgodność · ${topic}`,
		close: 'Zamknij',
		notice: 'Nie przechowujemy twojego odczytu. Jeśli opuścisz lub odświeżysz tę stronę, odczyt zniknie, więc zapisz go przed wyjściem.',
		writing: 'Piszemy twój odczyt…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Patrzymy na Słońce, Księżyc i planety…',
			'Czytamy aspekty między planetami…',
			'Sprawdzamy, jak planety się wspierają…',
			'Zauważamy, gdzie się ze sobą ścierają…',
			'Szukamy najważniejszych tematów…'
		],
		strengths: 'Mocne strony',
		watchOut: 'Na co uważać',
		summary: 'W jednym akapicie',
		disclaimer: 'Horoskop to symboliczny język do refleksji, a nie wyrok losu.',
		keep: 'Zapisz kopię przed opuszczeniem strony.',
		copy: 'Kopiuj tekst',
		copied: 'Skopiowano',
		save: 'Zapisz jako .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Kopiuj',
		saveShort: 'Zapisz',
		more: 'Przeczytaj o innej stronie swojego horoskopu',
		morePair: 'Inna strona waszej relacji',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Odczyty są tu darmowe. Jeśli ten ci się przydał:',
		busy: 'Masz już za sobą sporo odczytów. Wróć trochę później.',
		unavailable: 'Odczyty mają teraz przerwę. Spróbuj ponownie później.',
		stopped: 'Odczyt urwał się za wcześnie.',
		retry: 'Spróbuj ponownie',
		orb: (orb: string) => `orb ${orb}`,
		house: (n: number) => `dom ${n}`
	},
	patterns: {
		title: 'Konfiguracje aspektów',
		empty: 'Nie znaleziono konfiguracji przy tych ustawieniach.',
		minor: 'Orb aspektów mniejszych',
		off: 'Wył.',
		method: 'Od Słońca do Plutona. Aspekty główne korzystają z ustawień horoskopu. Dodatkowe kąty to 72°, 135°, 144° i 150°.',
		orb: 'Orbis',
		aspect: 'Aspekt',
		grandTrine: 'Wielki trygon',
		tSquare: 'Półkrzyż',
		grandCross: 'Wielki krzyż',
		yod: 'Jod',
		kite: 'Latawiec',
		mysticRectangle: 'Mistyczny prostokąt',
		pentagram: 'Pentagram',
		hexagram: 'Heksagram',
		minorTrine: 'Mały trygon',
		cradle: 'Kołyska',
		hammer: 'Młot Thora',
		boomerang: 'Bumerang',
		wedge: 'Klin'
	},
	returns: {
		title: 'Powroty planet',
		planet: 'Planeta',
		anchor: 'Szukaj w pobliżu daty',
		earlier: 'Wcześniejsze powroty',
		later: 'Późniejsze powroty',
		searching: 'Wyszukiwanie powrotów…',
		empty: 'Nie znaleziono powrotów w tym zakresie.',
		failure: 'Nie udało się obliczyć powrotów. Spróbuj innej daty.',
		approximate: 'Godzina urodzenia nieznana. Czasy powrotów są przybliżone. Domy i osie są ukryte.',
		method: 'Każde przejście oznacza powrót do długości natalnej. Horoskopy są obliczane dla miejsca urodzenia. Czasy podano w UTC.',
		direct: 'Ruch prosty',
		retrograde: 'Ruch wsteczny',
		natal: 'Horoskop urodzeniowy',
		both: 'Oba',
		returned: 'Horoskop powrotu'
	},
	releasing: {
		earlier: 'Poprzedni okres',
		later: 'Następny okres',
		title: 'Uwalnianie zodiakalne',
		spirit: 'Los Ducha',
		fortune: 'Los Fortuny',
		level: 'Poziom',
		bond: 'Rozwiązanie więzi',
		year: 'Długość roku',
		days: 'dni',
		method: 'Każdy wiersz dzieli okres wybrany powyżej. Wybierz znak, aby przejść do jego pierwszej minuty.',
		chart: 'Niebo w wybranym czasie',
		outside: 'Wybrany czas wykracza poza zakres efemeryd.',
		unknown: 'Podaj godzinę urodzenia, aby zobaczyć okresy i niebo w wybranym czasie.'
	},
	firdaria: {
		title: 'Firdaria',
		day: 'Urodzenie dzienne',
		night: 'Urodzenie nocne',
		order: 'Kolejność nocna',
		early: 'Węzły po Marsie',
		late: 'Węzły po Merkurym',
		major: 'Okres główny',
		minor: 'Podokres',
		method: 'Cykl powtarza się co 75 lat. Każdy okres planetarny ma siedem równych części. Węzły księżycowe nie mają podokresów.',
		north: 'Węzeł Północny',
		south: 'Węzeł Południowy'
	},
	dayDashboard: {
		calendar: {
			title: 'Kalendarze',
			maya: 'Kalendarz Majów',
			more: 'Więcej kalendarzy',
			personal: 'Dzień osobisty',
			method: 'Sposób obliczania',
			explain:
				'Dodaj cyfry miesiąca i dnia swojego urodzenia do cyfr wybranej daty. Powtarzaj, aż zostanie jedna cyfra.',
			numerology: 'Numerologia',
			civil: 'Zmiana daty o północy · Cywilny kalendarz islamski'
		},
		patterns: {
			rose: 'Róża planet',
			threads: 'Nici czasu',
			earth: 'Ziemia',
			sun: 'Słońce',
			projection: 'Punkt obserwacji',
			rotation: 'Obrót',
			tilt: 'Nachylenie',
			approaches: 'Największe zbliżenia',
			reset: 'Zresetuj widok',
			roseHelp: 'Osiem lat ruchu. Wybierz zbliżenie, aby przestawić zegar na ten moment.',
			threadHelp: 'Przeciągnij w bok, aby obrócić, lub w pionie, aby przesuwać się w czasie.',
			threadsDate: 'Wybrana data',
			distance: 'Odległość od Ziemi w AU'
		},
		differentHouse: 'Planety w innym domu',
		birthDate: 'Data urodzenia',
		title: 'Panel dnia',
		active: 'Aktywne aspekty',
		upcoming: 'Dokładne tranzyty · od Jowisza do Plutona',
		empty: 'Brak dokładnych tranzytów w ciągu najbliższych 365 dni.',
		life: 'Dni od narodzin',
		illuminated: 'Oświetlenie',
		balance: 'Równowaga aspektów',
		none: 'Brak',
		nextYear: 'Najbliższe 365 dni',
		stations: 'Zmiany kierunku ruchu',
		houses: 'Wolne planety w domach natalnych',
		direct: 'Ruch prosty',
		retrograde: 'Ruch wsteczny',
		unknownHouses: 'Aby pokazać domy natalne, potrzebna jest godzina urodzenia.',
		noChanges: 'Brak zmian w tym okresie',
		eclipses: {
			title: 'Zaćmienia',
			note: 'Maksimum globalne · Widoczność zależy od miejsca',
			solar: 'Zaćmienie Słońca',
			lunar: 'Zaćmienie Księżyca',
			total: 'Całkowite',
			partial: 'Częściowe',
			annular: 'Obrączkowe',
			hybrid: 'Hybrydowe',
			penumbral: 'Półcieniowe',
			empty: 'Brak zaćmień w tym okresie'
		},
		observer: {
			sky: 'Lokalne niebo',
			place: 'Miejsce horoskopu',
			hour: 'Godzina planetarna',
			rise: 'Wschód słońca',
			set: 'Zachód słońca',
			day: 'Dzień',
			night: 'Noc',
			above: 'Nad horyzontem',
			below: 'Pod horyzontem',
			altitude: 'Wysokość',
			azimuth: 'Azymut',
			north: 'N',
			south: 'S',
			east: 'E',
			west: 'W',
			unavailable: 'Godziny planetarne wymagają wschodu i zachodu słońca w cyklu dobowym.',
			note: 'Horyzont geometryczny · Bez refrakcji i rzeźby terenu'
		}
	},
	wheelView: {
		zoomIn: 'Powiększ',
		zoomOut: 'Pomniejsz',
		fit: 'Resetuj widok',
		pan: 'Przeciągnij lub użyj klawiszy strzałek, aby przesunąć widok.',
		inward: 'Przesuń do środka',
		outward: 'Przesuń na zewnątrz',
		order: 'Kolejność warstw',
		appearance: 'Wygląd',
		classic: 'Klasyczny',
		luminous: 'Świetlisty',
		contrast: 'Kontrastowy'
	},
	wheelLayers: {
		title: 'Warstwy koła',
		gates: 'Human Design',
		numerology: 'Numerologia',
		chinese: 'Chiński zodiak',
		hebrew: 'Miesiące hebrajskie',
		vedic: 'Nakszatry',
		tarot: 'Dekany tarota',
		reset: 'Wyczyść warstwy',
		unavailable: 'Niedostępne',
		animals: [
			'Tygrys',
			'Królik',
			'Smok',
			'Wąż',
			'Koń',
			'Koza',
			'Małpa',
			'Kogut',
			'Pies',
			'Świnia',
			'Szczur',
			'Bawół'
		],
		suits: ['Buławy', 'Denary', 'Miecze', 'Kielichy']
	},
	timingTools: {
		pin: 'Przypnij',
		pinned: 'Przypięte',
		pinPanel: 'Przypnij panel',
		unpinPanel: 'Odepnij panel',
		iconsOnly: 'Tylko ikony',
		paneWidth: 'Szerokość głównego obszaru',
		paneHeight: 'Wysokość górnego podglądu',
		paneReset:
			'Przeciągnij lub użyj klawiszy strzałek, aby zmienić rozmiar. Kliknij dwukrotnie lub naciśnij Enter, aby go zresetować.',
		showLabels: 'Pokaż etykiety',
		tools: 'Narzędzia czasu',
		settings: 'Ustawienia horoskopu',
		periods: 'Okresy',
		explore: 'Odkrywaj',
		display: 'Wyświetlanie',
		planet: 'Wybrana planeta'
	},
	timingFocus: {
		title: 'Widok główny',
		all: 'Przegląd',
		bands: 'Osie czasu',
		tunnel: 'Tunel',
		wheel: 'Koło'
	},
	tunnel: {
		title: 'Tunel tranzytów',
		rotate: 'Obróć tunel',
		reset: 'Zresetuj obrót',
		span: 'Zakres czasu',
		help: 'Przeciągnij, aby obrócić. Wybierz pierścień, aby zmienić datę.',
		unavailable: 'Tunel jest niedostępny dla tej daty.'
	},
	angleTracks: {
		title: 'Osie w miejscu urodzenia',
		earlier: 'Poprzednia zmiana znaku',
		later: 'Następna zmiana znaku',
		back: 'Minuta wstecz',
		forward: 'Minuta do przodu',
		span: 'Zakres czasu',
		local: 'Czas lokalny',
		zoomIn: 'Powiększ',
		zoomOut: 'Pomniejsz',
		play: 'Odtwórz',
		pause: 'Wstrzymaj',
		hide: 'Ukryj osie czasu',
		show: 'Pokaż osie czasu',
		speed: 'Minuty na sekundę'
	},
	election: {
		title: 'Znajdź moment',
		help: 'Wszystkie warunki muszą być spełnione w miejscu urodzenia. Czas podano w UTC. Wyniki pokazują pierwszą i ostatnią pasującą pełną minutę.',
		sign: 'Znak zodiaku',
		aspect: 'Aspekt',
		motion: 'Ruch',
		phase: 'Faza Księżyca',
		horizon: 'Horyzont',
		house: 'Dom całoznakowy',
		above: 'Nad horyzontem',
		below: 'Pod horyzontem',
		retro: 'Retrogradacja',
		direct: 'Ruch prosty',
		waxing: 'Przybywający',
		waning: 'Ubywający',
		body: 'Planeta',
		other: 'Druga planeta',
		orb: 'Dopuszczalna orba',
		condition: 'Warunek',
		remove: 'Usuń',
		add: 'Dodaj warunek',
		search: 'Szukaj',
		cancel: 'Anuluj',
		empty: 'Brak pasujących minut.',
		failure: 'Sprawdź warunki i spróbuj ponownie.',
		more: 'Pokaż więcej',
		days: 'Dni',
		start: 'Początek',
		limit: 'Wyszukiwanie według domów całoznakowych jest dostępne do 60° szerokości geograficznej.',
		results: 'Pasujące terminy',
		open: 'Pokaż niebo'
	},
	directions: {
		sky: 'Niebo',
		progressed: 'Progresje wtórne',
		arc: 'Łuk słoneczny',
		method: 'Metoda horoskopu',
		progressedInfo:
			'Jeden dzień po urodzeniu odpowiada 365,2422 dnia życia. Osie są obliczane dla czasu progresywnego w miejscu urodzenia.',
		arcInfo: 'Każdy punkt natalny i wierzchołek domu przesuwa się o zmianę długości Słońca w okresie progresji.',
		epoch: 'Czas progresywny',
		amount: 'Łuk słoneczny',
		unknown:
			'Godzina urodzenia nieznana. Pozycje obliczono dla szacunkowej godziny. Księżyc może zmienić znak. Osie i domy pominięto.'
	},
	profections: {
		overview: 'Przegląd okresów',
		zoom: 'Skala czasu',
		title: 'Profekcje roczne',
		age: 'Wiek',
		ruler: 'Władca roku',
		months: 'Profekcje miesięczne',
		cycle: 'Cykl 12-letni',
		previous: 'Poprzedni rok',
		next: 'Następny rok',
		current: 'Bieżący rok',
		unknown: 'Podaj godzinę urodzenia, aby obliczyć profekcje roczne.',
		method: 'Każde urodziny przesuwają profekcję o jeden cały znak, licząc od Ascendentu. Rok zaczyna się o godzinie urodzenia w UTC. Okresy miesięczne dzielą go na dwanaście równych części.',
		leap: 'W latach bez 29 lutego okres zaczyna się 28 lutego.',
		monthRuler: 'Władca miesiąca',
		before: 'Profekcje zaczynają się w chwili urodzenia.'
	},
	workspace: {
		invalidLink: 'Nie udało się otworzyć linku do horoskopu. Wprowadź ponownie dane urodzenia.',
		title: 'Panel okresów',
		sample: 'Przykładowy horoskop',
		edit: 'Edytuj dane urodzenia',
		open: 'Otwórz panel okresów',
		explorer: 'Eksplorator czasu',
		openExplorer: 'Otwórz eksplorator czasu',
		frameError: 'Nie udało się wczytać eksploratora. Odśwież stronę lub otwórz panel okresów.'
	},
	headings: {
		chartData: 'Dane horoskopu',
		toTable: 'Przewiń do tabeli danych horoskopu'
	},
	table: {
		calculating: 'obliczanie…',
		retrograde: 'retrogradny',
		counts: (points: number, aspects: number) =>
			`${points} ${POINTS[plural.select(points)] ?? POINTS.other} · ${aspects} ${ASPECTS[plural.select(aspects)] ?? ASPECTS.other}`,
		hint: 'Dotknij nazwy planety lub aspektu, aby przeczytać krótkie objaśnienie.',
		inSign: (body: string, sign: string) => `${body} ${inSign(sign)}`,
		house: (n: number) => `${n}. dom`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orb ${orb}°, ${applying ? 'w fazie zbliżania' : 'w fazie oddalania'}`,
		applyingShort: 'z',
		separatingShort: 'o',
		elementsLabel: 'Żywioły i jakości',
		elements: { fire: 'OGŃ', air: 'POW', earth: 'ZIE', water: 'WOD' },
		modes: { cardinal: 'KARD', fixed: 'STAŁ', mutable: 'ZMN' }
	},
	wheel: {
		label: 'Koło horoskopu urodzeniowego',
		skipLabel: 'Koło horoskopu urodzeniowego. Naciśnij, by pominąć animację.'
	},
	image: {
		title: 'Horoskop urodzeniowy',
		chartData: 'Dane horoskopu',
		timeUnknown: 'godzina nieznana',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Wygenerowano na',
		footer: 'Obliczenia  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Otwarty kod (AGPL-3.0)',
		places: 'Miejsca: GeoNames (CC BY 4.0)',
		engine: 'Obliczenia z',
		siteBy: 'Autor strony:',
		bot: 'Bot w Telegramie'
	},
	ai: {
		intro: [
			'Jesteś uważnym, doświadczonym astrologiem. Przeczytaj poniższy horoskop urodzeniowy i',
			'wyjaśnij go prostym, ciepłym językiem komuś, kto nie zna się na astrologii.'
		],
		focus: (topic: string) => `Temat: ${topic}.`,
		guidelinesTitle: 'Wskazówki:',
		guidelines: [
			'- Traktuj astrologię jako narzędzie autorefleksji, a nie przepowiednię losu.',
			'- Bez porad medycznych, prawnych ani finansowych. Bez przepowiedni śmierci, choroby ani katastrof.',
			'- Zacznij od ogólnego obrazu (Słońce, Księżyc, ascendent), potem przejdź do najsilniejszych motywów.',
			'- Przy każdej myśli wskaż konkretne położenia, na których się opierasz.',
			'- Na koniec zaproś mnie do zadawania kolejnych pytań.'
		],
		unknownTime: 'Godzina urodzenia jest nieznana: pomiń domy, ascendent i MC, a Księżyc traktuj jako przybliżony.',
		answerIn: 'Odpowiadaj po polsku.'
	},
	topics: {
		personality: 'Osobowość',
		love: 'Miłość i związki',
		work: 'Praca i powołanie',
		year: 'Najbliższy rok'
	},
	signs: [
		'Baran',
		'Byk',
		'Bliźnięta',
		'Rak',
		'Lew',
		'Panna',
		'Waga',
		'Skorpion',
		'Strzelec',
		'Koziorożec',
		'Wodnik',
		'Ryby'
	],
	bodies: {
		sun: 'Słońce',
		moon: 'Księżyc',
		mercury: 'Merkury',
		venus: 'Wenus',
		mars: 'Mars',
		jupiter: 'Jowisz',
		saturn: 'Saturn',
		uranus: 'Uran',
		neptune: 'Neptun',
		pluto: 'Pluton',
		node: 'Węzeł',
		lilith: 'Lilith',
		chiron: 'Chiron',
		ceres: 'Ceres',
		pallas: 'Pallas',
		juno: 'Juno',
		vesta: 'Westa',
		fortune: 'Fortuna',
		vertex: 'Vertex',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'koniunkcja',
		sextile: 'sekstyl',
		square: 'kwadratura',
		trine: 'trygon',
		opposition: 'opozycja'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Porównaj za darmo dwa kosmogramy i sprawdź, co was łączy, a co bywa wyzwaniem w miłości, przyjaźni lub pracy.',
			title: 'Synastria online za darmo: horoskop partnerski | NatalView',
			description:
				'Darmowy kalkulator synastrii, bez rejestracji: dwa horoskopy urodzeniowe obok siebie, aspekty między wami i odczyt waszej zgodności od razu na stronie.'
		},
		add: 'Zgodność: dodaj drugą osobę',
		firstPerson: 'Pierwsza osoba',
		samePerson: 'Dane urodzenia są takie same jak u pierwszej osoby. Wybierz inną osobę.',
		secondTitle: 'Druga osoba',
		next: 'Dalej: druga osoba',
		edit: 'Edytuj',
		secondLocal:
			'Horoskop drugiej osoby jest obliczany w twojej przeglądarce. Nic nie jest zapisywane na serwerze.',
		sameSettings: (s: string) => `Te same ustawienia co w pierwszym horoskopie: ${s}`,
		show: 'Pokaż zgodność',
		cancel: 'Anuluj',
		blocker: {
			date: 'Podaj datę urodzenia drugiej osoby.',
			time: 'Podaj godzinę urodzenia drugiej osoby albo zaznacz „Nie znam godziny urodzenia”.',
			place: 'Wybierz miejsce urodzenia drugiej osoby z podpowiedzi.'
		},
		and: (a: string, b: string) => `${a} i ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Zgodność z linku',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${ASPECTS[plural.select(total)] ?? ASPECTS.other} między dwoma horoskopami: ${harmonious} ${HARMONIOUS[plural.select(harmonious)] ?? HARMONIOUS.other}, ${tense} ${TENSE[plural.select(tense)] ?? TENSE.other}, ${conjunctions} ${CONJUNCTIONS[plural.select(conjunctions)] ?? CONJUNCTIONS.other}.`,
		closestHead: 'Najdokładniejsze aspekty',
		angles: { asc: 'Ascendent', mc: 'MC' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aBody} (${aLabel ?? 'Ty'}) i ${bBody} (${bLabel ?? 'Ty'}): ${aspect}`,
		noContacts: 'Między tymi horoskopami nie ma aspektów w granicach orbów.',
		unknownTime: (label: string) =>
			`${label}: godzina urodzenia jest nieznana, więc Księżyc jest przybliżony, a ascendent i domy pominięto.`,
		timeUnknownCell: 'godzina nieznana',
		change: 'Zmień drugą osobę',
		back: 'Wróć do jednego horoskopu',
		privacy: 'Ten link zawiera dane urodzenia dwóch osób.',
		crossTitle: 'Aspekty między horoskopami',
		crossCount: (n: number) => `${n} ${ASPECTS[plural.select(n)] ?? ASPECTS.other}`,
		aspect: 'Aspekt',
		orb: 'Orb',
		chartDataOf: (label: string) => `Dane horoskopu · ${label}`,
		linkPartial: 'Nie udało się otworzyć drugiego horoskopu z tego linku.',
		imageTitle: 'Zgodność',
		nativeTitle: 'Nasza zgodność'
	},
	pairTopics: {
		love: 'Miłość i związek',
		friendship: 'Przyjaźń',
		work: 'Wspólna praca'
	},
	aiPair: {
		intro: [
			'Jesteś uważnym, doświadczonym astrologiem.',
			'Poniżej dwa horoskopy urodzeniowe, Person A i Person B, oraz aspekty między nimi. Wyjaśnij prostym, ciepłym językiem, jak te dwie osoby do siebie pasują.'
		],
		focus: (topic: string) => `Temat: ${topic}.`,
		guidelinesTitle: 'Wskazówki:',
		guidelines: [
			'- Traktuj astrologię jako narzędzie autorefleksji, a nie przeznaczenie. Nigdy nie mów, że związek jest skazany na porażkę ani zapisany w gwiazdach.',
			'- Bez porad medycznych, prawnych ani finansowych.',
			'- Zacznij od ogólnego obrazu obu osób (Słońce, Księżyc, ascendent), potem przejdź do najsilniejszych aspektów między horoskopami.',
			'- Przy każdej myśli wskaż konkretne kontakty, na których się opierasz.',
			'- Pokaż zarówno mocne strony, jak i punkty tarcia, a także to, jak sobie z nimi radzić.',
			'- Na koniec zaproś do zadawania kolejnych pytań.'
		],
		unknownTime: (who: string) =>
			`Godzina urodzenia ${who} jest nieznana: pomiń domy, ascendent i MC ${who}, a Księżyc ${who} traktuj jako przybliżony.`
	},
	people: {
		title: 'Moi ludzie',
		header: 'Ludzie',
		edit: 'Edytuj',
		done: 'Gotowe',
		close: 'Zamknij',
		save: 'Zapisz w „Moi ludzie”',
		saveAs: 'Zapisz jako',
		defaultMe: 'Ja',
		you: 'Ty',
		thisIsMe: 'To ja',
		notMe: 'To nie ja',
		meTag: 'ja',
		local: 'Ta lista jest zapisana tylko w tej przeglądarce.',
		cancel: 'Anuluj',
		saveButton: 'Zapisz',
		savedAs: (name: string) => `Zapisano jako ${name}`,
		getReading: (name: string) => `Otrzymaj odczyt: ${name}`,
		openReading: (name: string) => `Otwórz odczyt: ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Odczyt: ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Przeczytaj o innej stronie horoskopu: ${name}`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Inna strona relacji: ${pair}`,
		rename: 'Zmień nazwę',
		forget: 'Usuń',
		forgetAsk: (name: string) => `Usunąć z listy wpis „${name}”?`,
		forgetAll: 'Usuń wszystkie osoby',
		forgetAllAsk: 'Usunąć wszystkie osoby zapisane w tej przeglądarce?',
		storage:
			'Zapisane tylko w tej przeglądarce na tym urządzeniu. Wyczyszczenie danych witryny w przeglądarce też je usunie.',
		failed: 'Ta przeglądarka nie pozwoliła na zapis. Okna prywatne często to blokują.',
		orSomeoneNew: 'albo nowa osoba',
		newChart: 'Nowy horoskop',
		timeUnknown: 'godzina nieznana'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'Oblicz za darmo horoskop wedyjski. Sprawdź nakszatrę Księżyca, położenie planet i okres daszy, który teraz trwa.',
			title: 'Horoskop wedyjski (Jyotish) za darmo: kalkulator | NatalView',
			description:
				'Darmowy kalkulator horoskopu wedyjskiego (Jyotish), bez rejestracji: kwadratowy horoskop, nakszatry, obecny okres (dasza) i odczyt w prostych słowach.'
		},
		titleBefore: 'Twój horoskop,',
		titleAccent: 'po wedyjsku.',
		lede: 'Darmowy kalkulator wedyjskiego horoskopu urodzeniowego (Jyotish): zodiak syderyczny, kwadratowy horoskop, nakszatry i okresy twojego życia.',
		style: { label: 'Styl horoskopu', north: 'Północnoindyjski', south: 'Południowoindyjski' },
		d1: 'Horoskop urodzeniowy',
		d9: 'Navamsa (D9)',
		d9Note: 'Horoskop dziewiątych części, czytany obok horoskopu urodzeniowego, by zobaczyć wewnętrzną stronę każdej planety.',
		table: {
			graha: 'Planeta',
			sign: 'Znak',
			degree: 'Stopień',
			house: 'Dom',
			nakshatra: 'Nakszatra',
			approx: 'około',
			pada: (n: number) => `pada ${n}`,
			hint: 'Dotknij nazwy planety, aby przeczytać krótkie objaśnienie.',
			or: (a: string, b: string) => `${a} lub ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendent',
		sanskrit: {
			sun: 'Surya',
			moon: 'Chandra',
			mars: 'Mangala',
			mercury: 'Budha',
			jupiter: 'Guru',
			venus: 'Shukra',
			saturn: 'Shani',
			rahu: 'Rahu',
			ketu: 'Ketu'
		},
		abbr: {
			lagna: 'As',
			sun: 'Su',
			moon: 'Mo',
			mars: 'Ma',
			mercury: 'Me',
			jupiter: 'Ju',
			venus: 'Ve',
			saturn: 'Sa',
			rahu: 'Ra',
			ketu: 'Ke'
		},
		nakshatras: [
			'Ashwini',
			'Bharani',
			'Krittika',
			'Rohini',
			'Mrigashira',
			'Ardra',
			'Punarvasu',
			'Pushya',
			'Ashlesha',
			'Magha',
			'Purva Phalguni',
			'Uttara Phalguni',
			'Hasta',
			'Chitra',
			'Swati',
			'Vishakha',
			'Anuradha',
			'Jyeshtha',
			'Mula',
			'Purva Ashadha',
			'Uttara Ashadha',
			'Shravana',
			'Dhanishta',
			'Shatabhisha',
			'Purva Bhadrapada',
			'Uttara Bhadrapada',
			'Revati'
		],
		period: {
			now: 'Twój obecny okres',
			terms: 'okres = mahadasza, podokres = antardasza',
			timeline: 'Okresy twojego życia',
			current: 'teraz',
			subPeriods: 'Podokresy',
			none: 'Brak bieżącego okresu: 120-letni cykl liczony od tych narodzin już się skończył.',
			line: (maha: string, antar: string) => `Okres: ${maha}, podokres: ${antar}`,
			until: (name: string, date: string) => `${name} do ${date}`
		},
		unknown: {
			chandra: 'Domy liczone są od znaku Księżyca (Chandra lagna), bo godzina urodzenia jest nieznana.',
			noHouses: 'Tego dnia Księżyc zmienia znak, więc bez godziny urodzenia horoskop nie ma domów.',
			southOnly: 'Pokazano w stylu południowoindyjskim: północnoindyjski wymaga pierwszego domu.',
			noDasha:
				'Okresy i navamsa wymagają godziny urodzenia: jedna godzina przesuwa daty o miesiące. Dodaj godzinę urodzenia, aby je zobaczyć.'
		},
		skipLabel: 'Horoskop wedyjski. Naciśnij, by pominąć animację.',
		sharedChart: 'Horoskop wedyjski udostępniony przez kogoś',
		basis: {
			aspects: (a: string, b: string) => `Aspekt: ${a} → ${b}`,
			period: (maha: string, antar: string) => `Okres ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · kwadratowy horoskop i tabela', textSub: '.txt · horoskop, okresy i prompt' },
		share: { nativeTitle: 'Mój horoskop wedyjski' },
		image: { title: 'Horoskop wedyjski' },
		ai: {
			intro: [
				'Jesteś uważnym, doświadczonym astrologiem wedyjskim. Przeczytaj poniższy horoskop wedyjski (Jyotish) i',
				'wyjaśnij go prostym, ciepłym językiem komuś, kto nie zna się na astrologii.'
			],
			guidelines: [
				'- Traktuj astrologię jako narzędzie autorefleksji, a nie przepowiednię losu.',
				'- Bez porad medycznych, prawnych ani finansowych. Bez przepowiedni śmierci, choroby ani katastrof.',
				'- Zacznij od ogólnego obrazu (lagna, znak Księżyca, nakszatra Księżyca), potem przejdź do najsilniejszych motywów i obecnego okresu.',
				'- Przy każdej myśli wskaż konkretne położenia, na których się opierasz.',
				'- Na koniec zaproś mnie do zadawania kolejnych pytań.'
			],
			unknownTime:
				'Godzina urodzenia jest nieznana: nie ma lagny ani okresów. Domy, jeśli są podane, liczy się od Księżyca.'
		}
	},
	sky: {
		birthChart: 'Horoskop urodzeniowy',
		withSky: 'Z dzisiejszym niebem',
		date: 'Data',
		prevDay: 'Poprzedni dzień',
		nextDay: 'Następny dzień',
		play: 'Odtwórz',
		pause: 'Pauza',
		today: 'Dziś',
		yourSky: 'Twoje niebo',
		strongest: 'Najsilniejsze tego dnia',
		quiet: 'Tego dnia brak dużych tranzytów. Spokojny czas.',
		next12: 'Następne 12 miesięcy',
		moon: (sign: string) => `Księżyc ${inSign(sign)}`,
		moonHouse: (sign: string, house: number) => `Księżyc ${inSign(sign)}, w twoim ${house}. domu`,
		span: (start: string, end: string) => `${start} → ${end}`,
		exact: (day: string) => `dokładny ${day}`,
		wasExact: (day: string) => `był dokładny ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} w koniunkcji z ${n}`,
			sextile: (t: string, n: string) => `${t} w sekstylu z ${n}`,
			square: (t: string, n: string) => `${t} w kwadraturze z ${n}`,
			trine: (t: string, n: string) => `${t} w trygonie z ${n}`,
			opposition: (t: string, n: string) => `${t} w opozycji z ${n}`
		},
		natal: {
			sun: 'twoim Słońcem',
			moon: 'twoim Księżycem',
			mercury: 'twoim Merkurym',
			venus: 'twoją Wenus',
			mars: 'twoim Marsem',
			jupiter: 'twoim Jowiszem',
			saturn: 'twoim Saturnem',
			asc: 'twoim ascendentem',
			mc: 'twoim Medium Coeli'
		},
		theme: {
			jupiter: 'wzrost i szczęście',
			saturn: 'próby i porządek',
			uranus: 'nagła zmiana',
			neptune: 'marzenia i mgła',
			pluto: 'głęboka przemiana'
		},
		area: {
			sun: 'w tym, kim jesteś',
			moon: 'w uczuciach',
			mercury: 'w myśleniu i mówieniu',
			venus: 'w miłości i pieniądzach',
			mars: 'w energii i złości',
			jupiter: 'w nadziejach i przekonaniach',
			saturn: 'w obowiązkach',
			asc: 'w tym, jak cię widzą',
			mc: 'w karierze i reputacji'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Ogólnie',
		readingToday: 'dla twojego nieba dziś',
		readingOn: (date: string) => `dla twojego nieba ${date}`,
		viewTitle: (date: string) => `Twoje niebo · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: 'Zobacz na darmowej mapie, przez jakie miasta biegną linie twoich planet i co mówią o miłości, karierze i domu.',
			title: 'Astrokartografia online za darmo: mapa i linie | NatalView',
			description:
				'Darmowy kalkulator astrokartografii, bez rejestracji: linie twoich planet na mapie świata, najlepsze dla ciebie miasta i linie blisko każdego miasta.'
		},
		titleBefore: 'Twoje planety,',
		titleAccent: 'na mapie świata.',
		lede: 'Darmowy kalkulator astrokartografii: znajdź blisko linii twoich planet miasta, które najlepiej pasują do ciebie pod względem miłości, kariery, domu i nie tylko.',
		timeNote: 'Mapa wymaga godziny urodzenia: każde 4 minuty błędu przesuwają linie o około 100 km.',
		needTime:
			'Mapa wymaga godziny urodzenia. Ziemia obraca się o jeden stopień co cztery minuty, więc bez niej linie mogłyby przebiegać gdziekolwiek. Dodaj godzinę, nawet przybliżoną, albo zobacz swój horoskop bez niej.',
		seeChart: 'Zobacz mój horoskop bez godziny',
		showMap: 'Pokaż moje najlepsze miasta',
		kinds: { asc: 'wschodzi', dsc: 'zachodzi', mc: 'na MC', ic: 'na IC' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		/** „Wenus wschodzi”, „Saturn w nadirze”. */
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'Ogólnie',
			love: 'Miłość',
			career: 'Kariera',
			home: 'Dom i spokój',
			luck: 'Szczęście i rozwój',
			creative: 'Kreatywność'
		},
		themesLabel: 'Do czego pasują miejsca',
		map: {
			label: 'Mapa świata z liniami twoich planet i miejscami, które do ciebie pasują',
			zoomIn: 'Przybliż',
			zoomOut: 'Oddal',
			credit: 'Dane mapy',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globus',
			flat: 'Płaska mapa'
		},
		places: {
			title: 'Miejsca, które do ciebie pasują',
			sub: 'Kraje według ich najlepszego miasta: im bliżej przebiegają twoje linie dla tego tematu, tym wyżej.',
			onLine: 'na linii',
			km: (km: string) => `${km} km`,
			back: 'Wszystkie miejsca',
			why: (city: string) => `Dlaczego ${city}`,
			/** The city first, in the nominative: „Kraków: Wenus w zenicie, 60 km na wschód” (no case to decline it into). */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, ${cityDistance(km, side)}`,
			through: (line: string) => `${line}, prosto przez miasto`,
			also: (list: string) => `Także w pobliżu: ${list}.`
		},
		city: {
			label: 'Sprawdź miasto',
			placeholder: 'Miasto, np. Lizbona',
			near: 'Linie w pobliżu',
			none: 'Brak linii w promieniu 700 km stąd.',
			distance: cityDistance,
			strong: 'działa tu silnie',
			felt: 'wciąż tu działa',
			/** "X to Waga": the sign names stay in the nominative. */
			angles: (rising: string, mc: string) => `Tutaj twój ascendent to ${rising}, a Medium Coeli to ${mc}.`
		},
		download: {
			text: 'Miejsca jako tekst',
			imageSub: 'PNG · mapa i twoje miejsca',
			textSub: '.txt · twoje miejsca w każdym temacie'
		},
		share: { nativeTitle: 'Moja mapa astrokartograficzna' },
		image: { brand: 'Astrokartografia' },
		reading: {
			more: 'To miasto w innym temacie',
			get: 'Otrzymaj swój odczyt miasta',
			open: 'Otwórz swój odczyt miasta',
			privacy: {
				claude: 'Twój horoskop (położenia planet, nigdy twoje imię ani dane urodzenia), nazwa miasta, kraj (jeśli jest znany) i pobliskie linie trafiają do modelu Claude, który pisze odczyt. NatalView nie przechowuje tych danych.',
				deepseek:
					'Twój horoskop (położenia planet, nigdy twoje imię ani dane urodzenia), nazwa miasta, kraj (jeśli jest znany) i pobliskie linie trafiają do modelu DeepSeek, który pisze odczyt. DeepSeek może przetwarzać te dane w Chinach. NatalView ich nie przechowuje.'
			}
		},
		pair: {
			show: 'Pokaż miejsca dla was dwojga',
			title: 'Miejsca dla was dwojga',
			sub: 'Kraje według najlepszego miasta dla was obojga: blisko linii każdego z was.',
			back: 'Wróć do mojej mapy'
		},
		reflect:
			'Do autorefleksji: linie opisują tendencje, które astrologowie dostrzegają w różnych miejscach. To nie rada, by się przeprowadzać czy podróżować.'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Częste pytania',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Co *pokazuje* twój horoskop',
				body: [
					'Horoskop urodzeniowy to niebo w minucie i miejscu twoich narodzin: gdzie stały **Słońce, Księżyc i planety** wśród dwunastu znaków i w którym z **dwunastu domów**, czyli obszarów życia, leży każda z nich.',
					'**Ascendent** to znak, który wschodził na wschodnim horyzoncie w tej minucie. Zmienia się mniej więcej co dwie godziny, dlatego godzina urodzenia jest tak ważna. Linie wewnątrz koła to **aspekty**, czyli kąty między planetami, które pokazują, jak planety ze sobą współpracują.'
				],
				facts: [
					{ value: '12', label: 'znaków zodiaku' },
					{ value: '12', label: 'domów, po jednym na każdy obszar życia' },
					{ value: '~2', label: 'godziny trwa jeden ascendent' }
				]
			},
			pair: {
				title: 'Jak działa *synastria*',
				body: [
					'Synastria kładzie dwa horoskopy urodzeniowe obok siebie. Liczy się to, jak **planety jednej osoby** spotykają się z **planetami drugiej**: kąty między nimi, zwane aspektami.',
					'Trygony i sekstyle pokazują, gdzie wszystko **płynie łatwo**, kwadratury i opozycje, gdzie się **ścieracie i rośniecie**, a koniunkcje, gdzie się **łączycie**. Odczyt patrzy na nie pod kątem miłości, przyjaźni albo wspólnej pracy.'
				],
				facts: [
					{ value: '5', label: 'rodzajów aspektów między horoskopami' },
					{ value: '3', label: 'tematy odczytu: miłość, przyjaźń, praca' },
					{ value: '0', label: 'danych o was zapisanych na serwerze' }
				]
			},
			vedic: {
				title: 'Dlaczego znaki się *przesuwają*',
				body: [
					'Zodiak zachodni zaczyna się tam, gdzie Słońce stoi w równonoc wiosenną. Ten punkt powoli przesuwa się wstecz względem gwiazd, o mniej więcej **jeden stopień na 72 lata**. Zodiak wedyjski pozostaje związany z gwiazdami, więc po dwóch tysiącach lat oba dzieli około **24°**.',
					'Dlatego planeta w **pierwszych 24° znaku zachodniego** trafia w horoskopie wedyjskim do poprzedniego znaku. Planeta dalej w znaku zostaje na miejscu. Właśnie dlatego niektóre twoje znaki się przesuwają, a inne nie, i dlatego zawsze tylko o jeden znak wstecz.'
				],
				facts: [
					{ value: '24°', label: 'między zodiakami dziś' },
					{ value: '1°', label: 'więcej co 72 lata' },
					{ value: '~80%', label: 'znaków Słońca cofa się o jeden' }
				]
			},
			astro: {
				title: 'Jak powstają *linie*',
				body: [
					'W minucie twoich narodzin każda planeta gdzieś na Ziemi **wschodziła**, a gdzie indziej **zachodziła**. Wzdłuż jednego południka była **na Medium Coeli (MC)**, w najwyższym punkcie swojej dobowej drogi, a wzdłuż przeciwnego, po drugiej stronie Ziemi, **na Imum Coeli (IC)**, w najniższym. Po połączeniu tych miejsc powstają cztery linie dla każdej planety.',
					'Astrologowie uważają, że miejsce **blisko linii** wysuwa na pierwszy plan tematy tej planety. Ziemia obraca się o jeden stopień co cztery minuty, więc to **godzina urodzenia** decyduje, gdzie przebiegną linie.'
				],
				facts: [
					{ value: '40', label: 'linii: po cztery dla każdej z dziesięciu planet' },
					{ value: '~100 km', label: 'przesuwa się linia przy 4 minutach błędu' },
					{ value: '0', label: 'serwisów mapowych widzi, co oglądasz' }
				]
			}
		},
		natal: [
			{
				q: 'Czy NatalView jest darmowy?',
				a: 'Tak. Horoskop, pełna tabela położeń i odczyt na tej stronie są darmowe i nie trzeba się nigdzie rejestrować.'
			},
			{
				q: 'Czy potrzebuję dokładnej godziny urodzenia?',
				a: 'Do ascendentu i domów tak: ascendent zmienia się mniej więcej co dwie godziny. Bez godziny nadal zobaczysz każdą planetę w jej znaku; wystarczy zaznaczyć „Nie znam godziny urodzenia”.'
			},
			{
				q: 'Jaki zodiak i system domów są tu używane?',
				a: 'Zodiak tropikalny i domy Placidusa, jak u większości astrologów zachodnich. W „Ustawieniach” możesz przełączyć się na zodiak syderyczny albo inny system domów, np. całe znaki, Koch lub domy równe.'
			},
			{
				q: 'Jak dokładny jest horoskop?',
				a: 'Pozycje planet i domy obliczamy za pomocą Sizuste Ephemeris. Uwzględniamy czas i miejsce urodzenia oraz obowiązującą wtedy strefę czasową i czas letni.'
			},
			{
				q: 'Czy moje dane urodzenia są zapisywane?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'Jak działa tutaj zgodność?',
				a: 'Oba horoskopy urodzeniowe są obliczane i kładzione obok siebie. Aspekty między planetami jednej osoby a planetami drugiej pokazują, gdzie dogadujecie się bez trudu, a gdzie się ścieracie: tak astrologowie czytają synastrię.'
			},
			{
				q: 'Czy potrzebne są dokładne godziny urodzenia obu osób?',
				a: 'Przydają się, ale nie są konieczne. Jeśli godzina jest nieznana, ascendent i domy tej osoby są pomijane, a planety i tak są porównywane.'
			},
			{
				q: 'Czy to za darmo?',
				a: 'Tak. Oba horoskopy, tabela aspektów między nimi i odczyt na tej stronie są darmowe, bez rejestracji.'
			},
			{
				q: 'Czy coś jest zapisywane?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'Który zodiak jest właściwy, zachodni czy wedyjski?',
				a: 'Oba, każdy w tym, co mierzy. Zodiak zachodni podąża za porami roku, wedyjski za gwiazdami. Astrologia zachodnia czyta pierwszy, a Jyotish od zawsze czyta drugi.'
			},
			{
				q: 'Czy potrzebuję godziny urodzenia?',
				a: 'Tak, godzina jest potrzebna do ascendentu, nawamśy i okresów daśa. Bez niej pokazujemy możliwe znaki, jeśli planeta tego dnia przechodzi z jednego znaku do drugiego. Przy nieznanej godzinie urodzenia domy liczymy od Księżyca (Chandra lagna) tylko wtedy, gdy Księżyc przez cały dzień pozostaje w jednym znaku.'
			},
			{
				q: 'Dlaczego moje Słońce się przesuwa, a ascendent nie?',
				a: 'Każdy punkt przesuwa się tylko wtedy, gdy leży w pierwszych 24° swojego znaku zachodniego. Twoje punkty leżą na różnych stopniach, więc mogą trafić w różne miejsca.'
			},
			{
				q: 'Czy coś jest zapisywane?',
				a: chartPrivacy
			},
			{
				q: 'Jaka ajanamsa i jakie domy są tu używane?',
				a: 'Ajanamsa Lahiri, najczęściej używana w Indiach, i domy całych znaków, jak w klasycznym Jyotish.'
			},
			{
				q: 'Czym są okresy (dasze)?',
				a: 'System dasz Vimshottari dzieli życie na okresy, a każdym rządzi jedna planeta. Strona pokazuje twój obecny okres, jego podokres i to, kiedy ten podokres się kończy.'
			}
		],
		astro: [
			{
				q: 'Czym jest astrokartografia?',
				a: 'To twój horoskop urodzeniowy przeniesiony na mapę świata. Linie pokazują, gdzie w minucie twoich narodzin każda planeta wschodziła, zachodziła, była na Medium Coeli (MC) lub na Imum Coeli (IC). Linie MC i IC tej samej planety biegną po przeciwnych południkach. Astrologowie korzystają z takiej mapy, gdy zastanawiają się, gdzie mieszkać, pracować albo podróżować.'
			},
			{
				q: 'Czy potrzebuję dokładnej godziny urodzenia?',
				a: 'Tak. Ziemia obraca się o jeden stopień co cztery minuty, więc 4 minuty błędu przesuwają każdą linię o około 100 km na równiku. Bez godziny nie ma mapy.'
			},
			{
				q: 'Jak blisko linii trzeba być?',
				a: 'W promieniu około 300 km linię zwykle uznaje się za silną, a do około 700 km za wciąż odczuwalną. Dalej nie pojawia się już na liście dla miasta.'
			},
			{
				q: 'Czy warto się przeprowadzić z powodu linii?',
				a: 'Nie. Linie opisują tendencje, które astrologowie dostrzegają w różnych miejscach, i służą autorefleksji. O przeprowadzce decyduje dużo więcej niż mapa.'
			},
			{
				q: 'Czy coś jest gdzieś wysyłane?',
				a: 'Korzystamy z Claude tam, gdzie jest dostępny, a w pozostałych regionach z DeepSeek. Aby przygotować odczyt dla miasta, wysyłamy do dostawcy AI wybrane miasto, kraj (jeśli jest znany), pobliskie linie i obliczone pozycje z horoskopu, bez twojego imienia i danych urodzenia. Mapa jest rysowana w twojej przeglądarce. Każdy, kto ma link do udostępnionej mapy, zobaczy zawarte w nim dane urodzenia.'
			}
		]
	}
};

export default pl;
