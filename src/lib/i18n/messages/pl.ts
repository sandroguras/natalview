import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = ['year.price', 'pair.numbered', 'pair.orb', 'reading.orb', 'bodies.mars', 'bodies.saturn', 'bodies.lilith', 'bodies.chiron', 'bodies.vertex', 'share.incognito', 'vedic.d9', 'vedic.table.pada', 'astro.line', 'astro.places.km', 'astro.kindShort.asc', 'astro.kindShort.dsc', 'astro.kindShort.mc', 'astro.kindShort.ic'];

const plural = new Intl.PluralRules('pl');
const POINTS: Record<string, string> = { one: 'punkt', few: 'punkty', many: 'punktów', other: 'punktu' };
const ASPECTS: Record<string, string> = { one: 'aspekt', few: 'aspekty', many: 'aspektów', other: 'aspektu' };
const HARMONIOUS: Record<string, string> = { one: 'harmonijny', few: 'harmonijne', many: 'harmonijnych', other: 'harmonijnych' };
const TENSE: Record<string, string> = { one: 'napięty', few: 'napięte', many: 'napiętych', other: 'napiętych' };
const CONJUNCTIONS: Record<string, string> = { one: 'koniunkcja', few: 'koniunkcje', many: 'koniunkcji', other: 'koniunkcji' };

/** "w Bliźniętach": a sign after the preposition w, in the locative case. */
const IN_SIGN: Record<string, string> = {
	Baran: 'w Baranie', Byk: 'w Byku', Bliźnięta: 'w Bliźniętach', Rak: 'w Raku', Lew: 'we Lwie', Panna: 'w Pannie',
	Waga: 'w Wadze', Skorpion: 'w Skorpionie', Strzelec: 'w Strzelcu', Koziorożec: 'w Koziorożcu', Wodnik: 'w Wodniku', Ryby: 'w Rybach'
};
const inSign = (sign: string) => IN_SIGN[sign] ?? `w znaku ${sign}`;

const pl: Messages = {
	/** „Twój rok 2027, miesiąc po miesiącu”: rok z tranzytów do horoskopu, styczeń za darmo, reszta płatna. */
	year: {
		button: 'Twój rok 2027, miesiąc po miesiącu',
		price: '$9',
		title: 'Twój rok 2027, miesiąc po miesiącu',
		lead: 'Dwanaście rozdziałów z dokładnych tranzytów do twojego horoskopu, z datami, kiedy każdy z nich się zaczyna, osiąga szczyt i kończy.',
		free: 'Za darmo',
		writing: 'Piszemy ten miesiąc…',
		quiet: 'W tym miesiącu żadna wolna planeta nie dotyka twojego horoskopu: spokojniejszy czas dla długich tematów.',
		begins: (date: string) => `zaczyna się ${date}`,
		exact: (date: string) => `dokładny ${date}`,
		since: (date: string) => `od ${date}`,
		until: (date: string) => `do ${date}`,
		newMoon: (date: string, sign: string, house: number | null) => `Nów ${date} ${inSign(sign)}${house ? `, w twoim ${house}. domu` : ''}`,
		fullMoon: (date: string, sign: string, house: number | null) => `Pełnia ${date} ${inSign(sign)}${house ? `, w twoim ${house}. domu` : ''}`,
		inShort: 'W skrócie',
		offerTitle: 'Cały rok',
		points: [
			'Dwanaście rozdziałów, po jednym na każdy miesiąc, napisanych dla twojego horoskopu',
			'Każdy tranzyt z dokładnymi datami, które sprawdzisz na dowolnej stronie z horoskopami',
			'Plik kalendarza z twoimi ważnymi datami, na telefon',
			'Rok 2027 jeszcze jednej osoby w cenie, dla partnera lub przyjaciela',
			'Zwrot pieniędzy w ciągu 7 dni, bez pytań'
		],
		buy: 'Otrzymaj cały rok',
		buyNote: 'Jedna płatność przez Stripe: kartą, Apple Pay lub Google Pay. Bez konta i bez subskrypcji. Po płatności wrócisz tutaj, żeby go przeczytać.',
		opening: 'Otwieramy stronę płatności…',
		closed: 'Płatności nie są jeszcze otwarte. Spróbuj ponownie później.',
		paidTitle: 'Cały rok jest twój',
		paidLead: 'Dziękujemy. Miesiące są pisane jeden po drugim i możesz je czytać, gdy tylko się pojawią. Zostają w tej przeglądarce.',
		onePlus: 'W cenie jest jeszcze jedna osoba: otwórz jej horoskop („Moi ludzie” albo nowy horoskop) i naciśnij tam „Twój rok 2027”.',
		full: 'Ten zakup obejmuje już dwie osoby. Rok kolejnej osoby to nowy zakup.',
		unpaid: 'Nie udało się potwierdzić płatności. Jeśli pobrano opłatę, napisz na privacy@natalview.com, a wszystko wyjaśnimy.',
		failed: 'Nie udało się teraz napisać tego miesiąca.',
		retry: 'Spróbuj ponownie',
		saveCalendar: 'Plik kalendarza',
		savePdf: 'Zapisz jako PDF',
		saveText: 'Zapisz jako tekst',
		calExact: (name: string) => `${name}: dokładny`,
		calBegins: (name: string) => `${name}: początek`,
		product: 'Twój rok 2027, miesiąc po miesiącu',
		productLine: 'Dwanaście rozdziałów z dokładnych tranzytów do twojego horoskopu urodzeniowego, z datami, plikiem kalendarza i jeszcze jedną osobą w cenie.',
		privacy: 'Twój horoskop (położenia planet, nigdy data urodzenia ani imię) i planety każdego miesiąca trafiają do modelu Claude firmy Anthropic, który pisze rozdziały. Nie przechowujemy ani jednego, ani drugiego.'
	},
	about: {
		head: {
			title: 'O NatalView: jak powstaje twój horoskop i odczyt',
			description: 'Kto tworzy NatalView, jak horoskop jest obliczany za pomocą Swiss Ephemeris, jak odczyt AI powstaje z dokładnych położeń i co nigdy nie opuszcza twojej przeglądarki.'
		}
	},
	head: {
		title: 'NatalView: dokładny horoskop urodzeniowy, darmowy i gotowy dla AI',
		description: 'Twój dokładny horoskop urodzeniowy, za darmo i bez rejestracji. Otrzymaj darmowy odczyt tutaj albo pobierz horoskop dla własnej AI.'
	},
	hero: {
		titleBefore: 'Niebo',
		titleAccent: 'w chwili',
		titleAfter: 'twoich narodzin.',
		lede: 'Twój dokładny horoskop z darmowym odczytem tutaj. Albo pobierz go dla własnej AI.',
		pairTitleBefore: 'Dwa nieba,',
		pairTitleAccent: 'jedno spotkanie.',
		pairLede: 'Ty i ktoś, na kim ci zależy: zobacz, gdzie spotykają się wasze horoskopy.'
	},
	home: {
		tabsLabel: 'Horoskop urodzeniowy, zgodność, horoskop wedyjski albo mapa astrokartograficzna',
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
		language: 'Język'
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
		lmtNote: 'Przed wprowadzeniem stref czasowych zegary ustawiano według słońca. Dla tego miejsca używamy średniego czasu miejscowego.',
		limitedTesting: 'Ten rok był testowany w ograniczonym zakresie. Pozycje mimo to powinny być dokładne.',
		overlap: (tz: string) => `Ta godzina wystąpiła w strefie ${tz} dwa razy, bo zegary cofnięto. Którą wybierasz?`,
		overlapFirst: (offset: string) => `Pierwsza (${offset})`,
		overlapSecond: (offset: string) => `Druga (${offset})`,
		gap: 'Zegary przestawiono tu do przodu, więc ta godzina nie istniała.',
		gapUse: (time: string) => `Wybierz ${time}`,
		outOfRange: 'Możemy obliczyć horoskopy dla urodzeń od 1800 do 2399 roku.',
		settings: 'Ustawienia',
		zodiac: 'Zodiak',
		tropical: 'Tropikalny',
		sidereal: 'Syderyczny (Lahiri)',
		houses: 'Domy',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Całe znaki', koch: 'Koch', equal: 'Równe',
			porphyry: 'Porphyry', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Węzeł księżycowy',
		meanNode: 'Węzeł średni',
		trueNode: 'Węzeł prawdziwy',
		cast: 'Oblicz mój horoskop',
		privacy: 'Obliczane w twojej przeglądarce. Nic nie jest zapisywane na serwerze.'
	},
	place: {
		label: 'Miejsce urodzenia',
		placeholder: 'Miasto, np. Kraków lub Gdańsk',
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
		unknownTime: 'Godzina urodzenia nieznana: Księżyc może być przesunięty nawet o 7°, a domy i ascendent są ukryte.',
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
		incognito: 'Incognito',
		incognitoHint: 'Bez linku, daty, godziny i miejsca urodzenia',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Tryb incognito jest włączony'
	},
	deep: {
		title: 'Pełny odczyt',
		body: 'Już wkrótce. Sprawdzamy, czy ludzie tego chcą. Nie pobraliśmy żadnej opłaty.',
		hint: 'Tymczasem przycisk „Otrzymaj swój odczyt” przygotuje dla ciebie darmowy odczyt od razu tutaj.'
	},
	question: {
		button: 'Zadaj pytanie swojemu horoskopowi',
		buttonOf: (name: string) => `Zapytaj o horoskop: ${name}`,
		left: (n: number) => (n === 1 ? 'Dziś zostało 1 darmowe pytanie' : `Dziś zostały ${n} darmowe pytania`),
		noneLeft: 'Na dziś nie ma już darmowych pytań',
		title: 'Pytanie do horoskopu',
		titleOf: (name: string) => `Pytanie o horoskop: ${name}`,
		label: 'Twoje pytanie',
		placeholder: 'Na przykład: dlaczego trudno mi zwolnić?',
		placeholderOther: 'Na przykład: co pomaga tej osobie poczuć spokój?',
		examplesLabel: 'Albo wybierz:',
		examples: ['Jaka praca do mnie pasuje?', 'Czego potrzebuję w miłości?', 'Co pomaga mi odzyskać siły?'],
		examplesOther: ['Jaka praca pasuje do tej osoby?', 'Czego ta osoba potrzebuje w miłości?', 'Co pomaga tej osobie odzyskać siły?'],
		ask: 'Zapytaj',
		privacy: 'Twoje pytanie i horoskop (położenia planet, nigdy imię) trafiają do modelu Claude firmy Anthropic, który pisze odpowiedź. Nie są używane do trenowania, a my ich nie przechowujemy. Nie wpisuj niczego, czego nie chcesz wysyłać.',
		notice: 'Nie przechowujemy odpowiedzi. Skopiuj odpowiedź, jeśli chcesz ją zachować.',
		asked: 'Pytanie',
		short: 'W skrócie',
		writing: 'Piszemy odpowiedź…',
		limit: 'Dzisiejsze 3 darmowe pytania są już wykorzystane. Każde wraca 24 godziny po odpowiedzi. Tymczasem możesz pytać dalej w naszym bocie na Telegramie.',
		limitBot: 'Zapytaj na Telegramie'
	},
	bot: {
		title: 'Twój horoskop na Telegramie',
		sub: 'Zapisz go w naszym bocie i zadawaj pytania',
		pairTitle: 'Zgodność na Telegramie',
		pairSub: 'Pełny odczyt zgodności w naszym bocie'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Otrzymaj swój odczyt',
		open: 'Otwórz swój odczyt',
		getPair: 'Otrzymaj odczyt zgodności',
		openPair: 'Otwórz odczyt zgodności',
		sub: (topic: string) => `pisany tutaj, tylko dla ciebie: ${topic}`,
		privacy: 'Twój horoskop (położenia planet, nigdy twoje imię) trafia do modelu Claude firmy Anthropic, który pisze odczyt. Nie jest używany do trenowania, a my nie przechowujemy ani horoskopu, ani odczytu.',
		title: (topic: string) => `Twój odczyt · ${topic}`,
		titlePair: (topic: string) => `Wasza zgodność · ${topic}`,
		close: 'Zamknij',
		notice: 'Nie przechowujemy twojego odczytu. Jeśli opuścisz lub odświeżysz tę stronę, odczyt zniknie, więc zapisz go przed wyjściem.',
		writing: 'Piszemy twój odczyt…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Patrzymy na Słońce, Księżyc i planety…', 'Czytamy aspekty między planetami…', 'Sprawdzamy, jak planety się wspierają…', 'Zauważamy, gdzie się ze sobą ścierają…', 'Szukamy najważniejszych tematów…'],
		strengths: 'Mocne strony',
		watchOut: 'Na co uważać',
		summary: 'W jednym akapicie',
		disclaimer: 'Horoskop to symboliczny język do refleksji, a nie wyrok losu.',
		keep: 'Ten odczyt nie jest nigdzie zapisywany. Zachowaj go:',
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
		footer: 'Obliczono za pomocą Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Otwarty kod (AGPL-3.0)',
		engine: 'Obliczono za pomocą Swiss Ephemeris',
		places: 'Miejsca: GeoNames (CC BY 4.0)',
		purpose: 'Dla rozrywki i autorefleksji',
		bot: 'Bot w Telegramie',
		about: 'O stronie'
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
		unknownTime: 'Godzina urodzenia jest nieznana: pomiń domy, ascendent i MC.',
		answerIn: 'Odpowiadaj po polsku.'
	},
	topics: {
		personality: 'Osobowość',
		love: 'Miłość i związki',
		work: 'Praca i powołanie',
		year: 'Najbliższy rok'
	},
	signs: ['Baran', 'Byk', 'Bliźnięta', 'Rak', 'Lew', 'Panna', 'Waga', 'Skorpion', 'Strzelec', 'Koziorożec', 'Wodnik', 'Ryby'],
	bodies: {
		sun: 'Słońce', moon: 'Księżyc', mercury: 'Merkury', venus: 'Wenus', mars: 'Mars', jupiter: 'Jowisz', saturn: 'Saturn',
		uranus: 'Uran', neptune: 'Neptun', pluto: 'Pluton', node: 'Węzeł', lilith: 'Lilith', chiron: 'Chiron',
		fortune: 'Fortuna', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'koniunkcja', sextile: 'sekstyl', square: 'kwadratura', trine: 'trygon', opposition: 'opozycja' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Zgodność według daty urodzenia: darmowa synastria dla dwojga | NatalView',
			description: 'Porównaj dwa horoskopy urodzeniowe za darmo i bez rejestracji: oba koła obok siebie, aspekty między wami i odczyt napisany od razu na stronie.'
		},
		add: 'Zgodność: dodaj drugą osobę',
		firstPerson: 'Pierwsza osoba',
		secondTitle: 'Druga osoba',
		next: 'Dalej: druga osoba',
		edit: 'Edytuj',
		secondLocal: 'Horoskop drugiej osoby jest obliczany w twojej przeglądarce. Nic nie jest zapisywane na serwerze.',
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
		local: 'Zapisane tylko w tej przeglądarce. Nic nie trafia na serwer.',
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
		forgetAsk: (name: string) => `Usunąć ${name}?`,
		forgetAll: 'Usuń wszystko',
		forgetAllAsk: 'Usunąć wszystkie osoby zapisane w tej przeglądarce?',
		storage: 'Zapisane tylko w tej przeglądarce na tym urządzeniu. Wyczyszczenie danych witryny w przeglądarce też je usunie.',
		failed: 'Ta przeglądarka nie pozwoliła na zapis. Okna prywatne często to blokują.',
		orSomeoneNew: 'albo nowa osoba',
		newChart: 'Nowy horoskop',
		timeUnknown: 'godzina nieznana'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Astrologia wedyjska (Jyotish): darmowy horoskop urodzeniowy z nakszatrami i daszami | NatalView',
			description: 'Twój wedyjski horoskop urodzeniowy za darmo i bez rejestracji: kwadratowy horoskop, nakszatry, twój obecny okres i odczyt napisany od razu na stronie.'
		},
		titleBefore: 'Twój horoskop,',
		titleAccent: 'po wedyjsku.',
		lede: 'Jyotish, czyli astrologia wedyjska: zodiak syderyczny, kwadratowy horoskop, nakszatry i okresy twojego życia.',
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
		sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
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
			noDasha: 'Okresy i navamsa wymagają godziny urodzenia: jedna godzina przesuwa daty o miesiące. Dodaj godzinę urodzenia, aby je zobaczyć.'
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
			unknownTime: 'Godzina urodzenia jest nieznana: nie ma lagny ani okresów. Domy, jeśli są podane, liczy się od Księżyca.'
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
			sun: 'twoim Słońcem', moon: 'twoim Księżycem', mercury: 'twoim Merkurym', venus: 'twoją Wenus', mars: 'twoim Marsem',
			jupiter: 'twoim Jowiszem', saturn: 'twoim Saturnem', asc: 'twoim ascendentem', mc: 'twoim Medium Coeli'
		},
		theme: { jupiter: 'wzrost i szczęście', saturn: 'próby i porządek', uranus: 'nagła zmiana', neptune: 'marzenia i mgła', pluto: 'głęboka przemiana' },
		area: {
			sun: 'w tym, kim jesteś', moon: 'w uczuciach', mercury: 'w myśleniu i mówieniu', venus: 'w miłości i pieniądzach', mars: 'w energii i złości',
			jupiter: 'w nadziejach i przekonaniach', saturn: 'w obowiązkach', asc: 'w tym, jak cię widzą', mc: 'w karierze i reputacji'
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
			title: 'Astrokartografia za darmo: gdzie twoje planety są najsilniejsze | NatalView',
			description: 'Twoja mapa astrokartograficzna za darmo i bez rejestracji: gdzie każda planeta twojego horoskopu urodzeniowego wschodziła, zachodziła lub stała w zenicie i które linie przebiegają blisko dowolnego miasta.'
		},
		titleBefore: 'Twoje planety,',
		titleAccent: 'na mapie świata.',
		lede: 'Znajdź miasta, które astrologicznie pasują do ciebie najlepiej: dla miłości, kariery, domu i nie tylko. To miejsca blisko linii twoich planet z minuty twoich narodzin.',
		timeNote: 'Mapa wymaga godziny urodzenia: każde 4 minuty błędu przesuwają linie o około 100 km.',
		needTime: 'Mapa wymaga godziny urodzenia. Ziemia obraca się o jeden stopień co cztery minuty, więc bez niej linie mogłyby przebiegać gdziekolwiek. Dodaj godzinę, nawet przybliżoną, albo zobacz swój horoskop bez niej.',
		seeChart: 'Zobacz mój horoskop bez godziny',
		showMap: 'Pokaż moje najlepsze miasta',
		kinds: { asc: 'wschodzi', dsc: 'zachodzi', mc: 'w zenicie', ic: 'w nadirze' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		/** „Wenus wschodzi”, „Saturn w nadirze”. */
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: { overall: 'Ogólnie', love: 'Miłość', career: 'Kariera', home: 'Dom i spokój', luck: 'Szczęście i rozwój', creative: 'Kreatywność' },
		themesLabel: 'Do czego pasują miejsca',
		map: {
			label: 'Mapa świata z liniami twoich planet i miejscami, które do ciebie pasują',
			zoomIn: 'Przybliż',
			zoomOut: 'Oddal',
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
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, ${km} km na ${side === 'east' ? 'wschód' : 'zachód'}`,
			through: (line: string) => `${line}, prosto przez miasto`,
			also: (list: string) => `Także w pobliżu: ${list}.`
		},
		city: {
			label: 'Sprawdź miasto',
			placeholder: 'Miasto, np. Lizbona lub Tokio',
			near: 'Linie w pobliżu',
			none: 'Brak linii w promieniu 700 km stąd.',
			distance: (km: string, side: 'east' | 'west') => `${km} km na ${side === 'east' ? 'wschód' : 'zachód'}`,
			strong: 'działa tu silnie',
			felt: 'wciąż tu działa',
			/** "X to Waga": the sign names stay in the nominative. */
			angles: (rising: string, mc: string) => `Tutaj twój ascendent to ${rising}, a Medium Coeli to ${mc}.`
		},
		download: { text: 'Miejsca jako tekst', imageSub: 'PNG · mapa i twoje miejsca', textSub: '.txt · twoje miejsca w każdym temacie' },
		share: { nativeTitle: 'Moja mapa astrokartograficzna' },
		image: { brand: 'Astrokartografia' },
		reading: {
			more: 'To miasto w innym temacie',
			get: 'Otrzymaj swój odczyt miasta',
			open: 'Otwórz swój odczyt miasta',
			privacy: 'Twój horoskop (położenia planet, nigdy twoje imię ani dane urodzenia) i nazwa tego miasta trafiają do modelu Claude firmy Anthropic, który pisze odczyt. Nie są używane do trenowania, a my ich nie przechowujemy.'
		},
		pair: { show: 'Pokaż miejsca dla was dwojga', title: 'Miejsca dla was dwojga', sub: 'Kraje według najlepszego miasta dla was obojga: blisko linii każdego z was.', back: 'Wróć do mojej mapy' },
		reflect: 'Do autorefleksji: linie opisują tendencje, które astrologowie dostrzegają w różnych miejscach. To nie rada, by się przeprowadzać czy podróżować.'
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
					'W minucie twoich narodzin każda planeta gdzieś na Ziemi **wschodziła**, gdzie indziej **zachodziła**, wzdłuż jednego południka stała **w zenicie**, a wzdłuż przeciwnego **w nadirze**, dokładnie pod stopami. Po połączeniu tych miejsc powstają cztery linie dla każdej planety.',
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
			{ q: 'Czy NatalView jest darmowy?', a: 'Tak. Horoskop, pełna tabela położeń i odczyt na tej stronie są darmowe i nie trzeba się nigdzie rejestrować.' },
			{ q: 'Czy potrzebuję dokładnej godziny urodzenia?', a: 'Do ascendentu i domów tak: ascendent zmienia się mniej więcej co dwie godziny. Bez godziny nadal zobaczysz każdą planetę w jej znaku; wystarczy zaznaczyć „Nie znam godziny urodzenia”.' },
			{ q: 'Jaki zodiak i system domów są tu używane?', a: 'Zodiak tropikalny i domy Placidusa, jak u większości astrologów zachodnich. W „Ustawieniach” możesz przełączyć się na zodiak syderyczny albo inny system domów, np. całe znaki, Koch lub domy równe.' },
			{ q: 'Jak dokładny jest horoskop?', a: 'Położenia pochodzą ze Swiss Ephemeris, tych samych danych, z których korzysta profesjonalne oprogramowanie astrologiczne, dla twojej dokładnej minuty i miejsca, ze strefą czasową i czasem letnim obowiązującymi tego dnia.' },
			{ q: 'Czy moje dane urodzenia są zapisywane?', a: 'Nie. Horoskop jest obliczany w twojej przeglądarce, a data, godzina, miejsce urodzenia i imię nigdy jej nie opuszczają. Do odczytu wysyłany jest tylko obliczony horoskop i nic nie zostaje zapisane.' }
		],
		pair: [
			{ q: 'Jak działa tutaj zgodność?', a: 'Oba horoskopy urodzeniowe są obliczane i kładzione obok siebie. Aspekty między planetami jednej osoby a planetami drugiej pokazują, gdzie dogadujecie się bez trudu, a gdzie się ścieracie: tak astrologowie czytają synastrię.' },
			{ q: 'Czy potrzebne są dokładne godziny urodzenia obu osób?', a: 'Przydają się, ale nie są konieczne. Jeśli godzina jest nieznana, ascendent i domy tej osoby są pomijane, a planety i tak są porównywane.' },
			{ q: 'Czy to za darmo?', a: 'Tak. Oba horoskopy, tabela aspektów między nimi i odczyt na tej stronie są darmowe, bez rejestracji.' },
			{ q: 'Czy coś jest zapisywane?', a: 'Nie. Oba horoskopy są obliczane w twojej przeglądarce i nic o żadnej z tych osób nie jest zapisywane na serwerze. Do odczytu wysyłane są tylko obliczone horoskopy i nic nie zostaje zapisane.' }
		],
		vedic: [
			{ q: 'Który jest właściwy?', a: 'Oba, każdy w tym, co mierzy. Zodiak zachodni podąża za porami roku, wedyjski za gwiazdami. Astrologia zachodnia czyta pierwszy, a Jyotish od zawsze czyta drugi.' },
			{ q: 'Czy potrzebuję godziny urodzenia?', a: 'Do ascendentu tak: zmienia się mniej więcej co dwie godziny. Słońce jej nie potrzebuje, a Księżyc tylko rzadko, w dniu, w którym zmienia znak. Bez godziny domy liczy się od znaku Księżyca (Chandra lagna).' },
			{ q: 'Dlaczego moje Słońce się przesuwa, a ascendent nie?', a: 'Każdy punkt przesuwa się tylko wtedy, gdy leży w pierwszych 24° swojego znaku zachodniego. Twoje punkty leżą na różnych stopniach, więc mogą trafić w różne miejsca.' },
			{ q: 'Czy coś jest zapisywane?', a: 'Nie. Horoskop jest obliczany w twojej przeglądarce, a dane urodzenia nigdy jej nie opuszczają. Do odczytu wysyłany jest tylko obliczony horoskop i nic nie zostaje zapisane.' },
			{ q: 'Jaka ajanamsa i jakie domy są tu używane?', a: 'Ajanamsa Lahiri, najczęściej używana w Indiach, i domy całych znaków, jak w klasycznym Jyotish.' },
			{ q: 'Czym są okresy (dasze)?', a: 'System dasz Vimshottari dzieli życie na okresy, a każdym rządzi jedna planeta. Strona pokazuje twój obecny okres, jego podokres i to, kiedy ten podokres się kończy.' }
		],
		astro: [
			{ q: 'Czym jest astrokartografia?', a: 'To twój horoskop urodzeniowy przeniesiony na mapę świata: linie, wzdłuż których każda planeta wschodziła, zachodziła, stała w zenicie lub w nadirze w minucie twoich narodzin. Astrologowie korzystają z niej, gdy zastanawiają się, gdzie mieszkać, pracować albo podróżować.' },
			{ q: 'Czy potrzebuję dokładnej godziny urodzenia?', a: 'Tak. Ziemia obraca się o jeden stopień co cztery minuty, więc 4 minuty błędu przesuwają każdą linię o około 100 km na równiku. Bez godziny nie ma mapy.' },
			{ q: 'Jak blisko linii trzeba być?', a: 'W promieniu około 300 km linię zwykle uznaje się za silną, a do około 700 km za wciąż odczuwalną. Dalej nie pojawia się już na liście dla miasta.' },
			{ q: 'Czy warto się przeprowadzić z powodu linii?', a: 'Nie. Linie opisują tendencje, które astrologowie dostrzegają w różnych miejscach, i służą autorefleksji. O przeprowadzce decyduje dużo więcej niż mapa.' },
			{ q: 'Czy coś jest gdzieś wysyłane?', a: 'Nie, jeśli chodzi o mapę: jest rysowana w twojej przeglądarce na podstawie danych mapy, które przychodzą razem ze stroną, a dane urodzenia i sprawdzane miasta nigdy nie opuszczają przeglądarki. Tylko gdy poprosisz o odczyt miasta, położenia planet z twojego horoskopu i nazwa tego miasta trafiają do modelu Claude firmy Anthropic, który go pisze. Twoje imię i dane urodzenia nie są wysyłane nigdy.' }
		]
	}
};

export default pl;
