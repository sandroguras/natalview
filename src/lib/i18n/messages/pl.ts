import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered', 'pair.orb', 'reading.orb', 'bodies.mars', 'bodies.saturn', 'bodies.lilith', 'bodies.chiron', 'bodies.vertex', 'share.incognito', 'vedic.d9', 'vedic.table.pada',
];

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
	head: {
		title: 'NatalView: dokładny horoskop urodzeniowy, darmowy i gotowy dla AI',
		description: 'Twój dokładny horoskop urodzeniowy, za darmo i bez rejestracji. Zaloguj się po odczyt albo po pobranie horoskopu dla własnej AI.'
	},
	hero: {
		titleBefore: 'Niebo',
		titleAccent: 'w chwili',
		titleAfter: 'twoich narodzin.',
		lede: 'Twój dokładny horoskop za darmo. Zaloguj się po odczyt tutaj albo po tekst dla własnej AI.',
		pairTitleBefore: 'Dwa nieba,',
		pairTitleAccent: 'jedno spotkanie.',
		pairLede: 'Ty i ktoś, na kim ci zależy: zobacz, gdzie spotykają się wasze horoskopy.'
	},
	home: {
		tabsLabel: 'Horoskop urodzeniowy, zgodność albo horoskop wedyjski',
		single: 'Horoskop',
		pair: 'Zgodność',
		vedic: 'Wedyjski',
		singleFull: 'Horoskop urodzeniowy',
		pairFull: 'Zgodność',
		vedicFull: 'Horoskop wedyjski (Jyotish)'
	},
	header: {
		tagline: 'Darmowy horoskop. Otwarty kod.',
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
		privacy: 'Obliczane w twojej przeglądarce. Zapisywane tylko, jeśli się zalogujesz i zapiszesz.'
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
		hint: 'Tymczasem przycisk „Otrzymaj swój odczyt” przygotuje dla ciebie odczyt od razu tutaj.'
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
		tipLead: 'Jeśli ten odczyt ci się przydał:',
		busy: 'Masz już za sobą sporo odczytów. Wróć trochę później.',
		unavailable: 'Odczyty mają teraz przerwę. Spróbuj ponownie później.',
		stopped: 'Odczyt urwał się za wcześnie.',
		retry: 'Spróbuj ponownie',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'To był krótki odczyt. Pełny ma plan.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: '3 krótkie odczyty dziennie. Jutro będą kolejne, a z planem wszystkie.',
		limitPlan: '30 odczytów dziennie. Jutro będą kolejne.',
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
		privacy: 'Prywatność',
		/** The link to the terms page. */
		terms: 'Warunki'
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
			description: 'Porównaj dwa horoskopy urodzeniowe za darmo i bez rejestracji: oba koła obok siebie i aspekty między wami.'
		},
		add: 'Zgodność: dodaj drugą osobę',
		firstPerson: 'Pierwsza osoba',
		secondTitle: 'Druga osoba',
		next: 'Dalej: druga osoba',
		edit: 'Edytuj',
		secondLocal: 'Horoskop drugiej osoby jest obliczany w twojej przeglądarce. Zapisywany tylko, jeśli się zalogujesz i go zapiszesz.',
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
			`${total} ${ASPECTS[plural.select(total)] ?? ASPECTS.other} między waszymi horoskopami: ${harmonious} ${HARMONIOUS[plural.select(harmonious)] ?? HARMONIOUS.other}, ${tense} ${TENSE[plural.select(tense)] ?? TENSE.other}, ${conjunctions} ${CONJUNCTIONS[plural.select(conjunctions)] ?? CONJUNCTIONS.other}.`,
		closest: (list: string) => `Najdokładniejsze: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) i ${bBody} (${bLabel}): ${aspect}`,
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
		local: 'Zapisane na twoim koncie, zaszyfrowane.',
		cancel: 'Anuluj',
		saveButton: 'Zapisz',
		savedAs: (name: string) => `Zapisano jako ${name}`,
		getReading: (name: string) => `Otrzymaj odczyt: ${name}`,
		openReading: (name: string) => `Otwórz odczyt: ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Odczyt: ${name} · ${topic}`,
		rename: 'Zmień nazwę',
		forget: 'Usuń',
		forgetAsk: (name: string) => `Usunąć ${name}?`,
		forgetAll: 'Usuń wszystko',
		forgetAllAsk: 'Usunąć wszystkie osoby z „Moi ludzie”?',
		storage: 'Zapisane na twoim koncie, zaszyfrowane, na każdym urządzeniu, na którym się zalogujesz.',
		failed: 'Nie udało się zapisać. Sprawdź połączenie i spróbuj jeszcze raz.',
		orSomeoneNew: 'albo nowa osoba',
		newChart: 'Nowy horoskop',
		timeUnknown: 'godzina nieznana'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Zaloguj się',
		title: 'Zaloguj się do NatalView',
		lede: 'Twoje horoskopy na każdym urządzeniu. Za darmo, bez hasła.',
		email: 'E-mail',
		sendCode: 'Wyślij mi kod',
		/** Between the email button and Google. */
		or: 'lub',
		google: 'Kontynuuj z Google',
		codeTitle: 'Sprawdź pocztę',
		codeSent: (email: string) => `Wysłaliśmy 6-cyfrowy kod na adres ${email}.`,
		code: 'Kod',
		/** The button under the code field. */
		verify: 'Zaloguj się',
		resend: 'Wyślij nowy kod',
		resendIn: (s: number) => `Nowy kod za ${s} s`,
		otherEmail: 'Użyj innego adresu',
		errors: {
			email: 'To nie wygląda na adres e-mail.',
			code: 'Ten kod nie pasuje. Spróbuj jeszcze raz.',
			expired: 'Ten kod wygasł. Wyślij nowy.',
			unavailable: 'Logowanie przez e-mail jest teraz niedostępne.',
			network: 'Brak połączenia. Spróbuj jeszcze raz.',
			'too-many': 'Za dużo prób. Odczekaj minutę i wyślij nowy kod.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'Pierwszy raz tutaj? Te same kroki założą ci darmowe konto. Twoje horoskopy są przechowywane w formie zaszyfrowanej.',
		privacy: 'Prywatność',
		signedInAs: (email: string) => `Zalogowano jako ${email}`,
		signOut: 'Wyloguj się',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Zaloguj się, aby mieć te horoskopy na każdym urządzeniu.',
		deleteAccount: 'Usuń konto',
		deleteAsk: 'Usunąć konto i wszystkie zapisane horoskopy? Tego nie da się cofnąć.',
		deleteConfirm: 'Usuń',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Dla bezpieczeństwa zaloguj się ponownie, a potem usuń konto.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Zaloguj się, aby zapisywać horoskopy w „Moi ludzie”.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Zaloguj się, aby przeczytać swój horoskop. To bezpłatne.',
		readPlanNeedsAccount: 'Najpierw się zaloguj. Interpretacje pary, nieba i wedyjskiego horoskopu są w planie miesięcznym.',
		textNeedsAccount: 'Zaloguj się, aby pobrać tekst dla AI. To bezpłatne.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Nie udało się wczytać twoich horoskopów. Sprawdź połączenie i odśwież stronę.',
		signOutFailed: 'Nie udało się wylogować. Sprawdź połączenie i spróbuj jeszcze raz.',
		empty: 'Nikogo tu jeszcze nie ma. Zrób horoskop i zapisz go tutaj.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Każda interpretacja w całości',
			/** The price keeps its figure; the words around it are the language's. */
			price: '$4.99 miesięcznie',
			line1: 'Każda pełna interpretacja: twój horoskop według tematów, para, niebo na dowolny dzień, wedyjski horoskop',
			line2: 'Do 30 interpretacji dziennie',
			line3: 'Rezygnacja w każdej chwili',
			reasonPlan: 'Pełna interpretacja jest częścią planu miesięcznego.',
			reasonLimit: 'Dzisiejsze interpretacje się skończyły. Plan daje do 30 dziennie.',
			get: 'Wybierz plan',
			fine: 'Płatność przez Stripe i Link. Przy płatności może zostać doliczony podatek.',
			terms: 'Warunki',
			unavailable: 'Płatności są teraz niedostępne. Spróbuj później.',
			failed: 'Nie udało się rozpocząć płatności. Sprawdź połączenie i spróbuj ponownie.',
			free: 'Darmowe konto',
			getMonthly: 'Wybierz plan miesięczny',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Plan miesięczny · odnowi się ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Plan miesięczny · do ${date}`,
			manage: 'Zarządzaj',
			on: 'Twój plan miesięczny jest aktywny.',
			dismiss: 'Zamknij'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Astrologia wedyjska (Jyotish): darmowy horoskop urodzeniowy z nakszatrami i daszami | NatalView',
			description: 'Twój wedyjski horoskop urodzeniowy za darmo i bez rejestracji: kwadratowy horoskop, nakszatry i twój obecny okres.'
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
					{ value: '0', label: 'danych urodzenia wysłanych do AI' }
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
			}
		},
		natal: [
			{ q: 'Czy NatalView jest darmowy?', a: 'Horoskop i pełna tabela położeń są darmowe, bez konta. Darmowe konto zapisuje twoje horoskopy, pisze krótkie odczyty (3 dziennie) i daje tekst dla AI. Plan miesięczny, $4.99 miesięcznie, ma każdy pełny odczyt.' },
			{ q: 'Czy potrzebuję dokładnej godziny urodzenia?', a: 'Do ascendentu i domów tak: ascendent zmienia się mniej więcej co dwie godziny. Bez godziny nadal zobaczysz każdą planetę w jej znaku; wystarczy zaznaczyć „Nie znam godziny urodzenia”.' },
			{ q: 'Jaki zodiak i system domów są tu używane?', a: 'Zodiak tropikalny i domy Placidusa, jak u większości astrologów zachodnich. W „Ustawieniach” możesz przełączyć się na zodiak syderyczny albo inny system domów, np. całe znaki, Koch lub domy równe.' },
			{ q: 'Jak dokładny jest horoskop?', a: 'Położenia pochodzą ze Swiss Ephemeris, tych samych danych, z których korzysta profesjonalne oprogramowanie astrologiczne, dla twojej dokładnej minuty i miejsca, ze strefą czasową i czasem letnim obowiązującymi tego dnia.' },
			{ q: 'Czy moje dane urodzenia są zapisywane?', a: 'Tylko jeśli zapiszesz je w „Moi ludzie”: wtedy są przechowywane na twoim koncie, zaszyfrowane. W przeciwnym razie horoskop jest obliczany w twojej przeglądarce, a data, godzina, miejsce urodzenia i imię nigdy jej nie opuszczają. Do odczytu wysyłany jest tylko obliczony horoskop i nic nie zostaje zapisane.' }
		],
		pair: [
			{ q: 'Jak działa tutaj zgodność?', a: 'Oba horoskopy urodzeniowe są obliczane i kładzione obok siebie. Aspekty między planetami jednej osoby a planetami drugiej pokazują, gdzie dogadujecie się bez trudu, a gdzie się ścieracie: tak astrologowie czytają synastrię.' },
			{ q: 'Czy potrzebne są dokładne godziny urodzenia obu osób?', a: 'Przydają się, ale nie są konieczne. Jeśli godzina jest nieznana, ascendent i domy tej osoby są pomijane, a planety i tak są porównywane.' },
			{ q: 'Czy to za darmo?', a: 'Oba horoskopy i tabela aspektów między nimi są darmowe, bez rejestracji. Pełny odczyt zgodności należy do planu miesięcznego, $4.99 miesięcznie.' },
			{ q: 'Czy coś jest zapisywane?', a: 'Tylko to, co zapiszesz w „Moi ludzie”, zaszyfrowane na twoim koncie. W przeciwnym razie oba horoskopy są obliczane w twojej przeglądarce i nic o żadnej z tych osób nie jest zapisywane na serwerze. Do odczytu wysyłane są tylko obliczone horoskopy i nic nie zostaje zapisane.' }
		],
		vedic: [
			{ q: 'Który jest właściwy?', a: 'Oba, każdy w tym, co mierzy. Zodiak zachodni podąża za porami roku, wedyjski za gwiazdami. Astrologia zachodnia czyta pierwszy, a Jyotish od zawsze czyta drugi.' },
			{ q: 'Czy potrzebuję godziny urodzenia?', a: 'Do ascendentu tak: zmienia się mniej więcej co dwie godziny. Słońce jej nie potrzebuje, a Księżyc tylko rzadko, w dniu, w którym zmienia znak. Bez godziny domy liczy się od znaku Księżyca (Chandra lagna).' },
			{ q: 'Dlaczego moje Słońce się przesuwa, a ascendent nie?', a: 'Każdy punkt przesuwa się tylko wtedy, gdy leży w pierwszych 24° swojego znaku zachodniego. Twoje punkty leżą na różnych stopniach, więc mogą trafić w różne miejsca.' },
			{ q: 'Czy coś jest zapisywane?', a: 'Tylko to, co zapiszesz w „Moi ludzie”, zaszyfrowane na twoim koncie. W przeciwnym razie horoskop jest obliczany w twojej przeglądarce, a dane urodzenia nigdy jej nie opuszczają. Do odczytu wysyłany jest tylko obliczony horoskop i nic nie zostaje zapisane.' },
			{ q: 'Jaka ajanamsa i jakie domy są tu używane?', a: 'Ajanamsa Lahiri, najczęściej używana w Indiach, i domy całych znaków, jak w klasycznym Jyotish.' },
			{ q: 'Czym są okresy (dasze)?', a: 'System dasz Vimshottari dzieli życie na okresy, a każdym rządzi jedna planeta. Strona pokazuje twój obecny okres, jego podokres i to, kiedy ten podokres się kończy.' }
		]
	}
};

export default pl;
