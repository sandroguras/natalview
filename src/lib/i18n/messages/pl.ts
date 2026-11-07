import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = ['bodies.mars', 'bodies.saturn', 'bodies.lilith', 'bodies.chiron', 'bodies.vertex'];

const plural = new Intl.PluralRules('pl');
const POINTS: Record<string, string> = { one: 'punkt', few: 'punkty', many: 'punktów', other: 'punktu' };
const ASPECTS: Record<string, string> = { one: 'aspekt', few: 'aspekty', many: 'aspektów', other: 'aspektu' };

/** "w Bliźniętach": a sign after the preposition w, in the locative case. */
const IN_SIGN: Record<string, string> = {
	Baran: 'w Baranie', Byk: 'w Byku', Bliźnięta: 'w Bliźniętach', Rak: 'w Raku', Lew: 'we Lwie', Panna: 'w Pannie',
	Waga: 'w Wadze', Skorpion: 'w Skorpionie', Strzelec: 'w Strzelcu', Koziorożec: 'w Koziorożcu', Wodnik: 'w Wodniku', Ryby: 'w Rybach'
};
const inSign = (sign: string) => IN_SIGN[sign] ?? `w znaku ${sign}`;

const pl: Messages = {
	head: {
		title: 'Natal: dokładny horoskop urodzeniowy, za darmo i gotowy dla AI',
		description: 'Twój dokładny horoskop urodzeniowy, za darmo i bez rejestracji. Przeczytaj go tutaj albo przekaż własnej AI.'
	},
	hero: {
		titleBefore: 'Niebo',
		titleAccent: 'w chwili',
		titleAfter: 'twoich narodzin.',
		lede: 'Twój dokładny horoskop, gotowy do czytania tutaj albo do przekazania własnej AI.'
	},
	header: {
		tagline: 'Za darmo. Bez rejestracji. Otwarty kod.',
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
		lmtNote: 'Zanim wprowadzono strefy czasowe, zegary szły za słońcem. Dla tego miejsca używamy średniego czasu miejscowego.',
		limitedTesting: 'Ten rok był testowany w ograniczonym zakresie. Pozycje powinny mimo to być dokładne.',
		overlap: (tz: string) => `Ta godzina wystąpiła w strefie ${tz} dwa razy, bo zegary cofnięto. Którą wybierasz?`,
		overlapFirst: (offset: string) => `Pierwsza (${offset})`,
		overlapSecond: (offset: string) => `Druga (${offset})`,
		gap: 'Zegary przestawiono tu do przodu, więc ta godzina nie istniała.',
		gapUse: (time: string) => `Wybierz ${time}`,
		outOfRange: 'Możemy obliczyć horoskopy dla urodzeń z lat 1800–2399.',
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
		privacy: 'Obliczane w twojej przeglądarce. Nic nie trafia na serwer.'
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
		useThese: 'Użyj tych',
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
		imageError: 'Nie udało się utworzyć obrazu. Spróbuj pliku tekstowego.'
	},
	buttons: {
		askAi: 'Zapytaj ChatGPT',
		askAiSub: (topic: string) => `horoskop + gotowy prompt: ${topic}`,
		copiedAi: 'Skopiowano. Wklej do czatu z AI',
		aiOr: 'lub',
		copyText: 'Kopiuj tekst',
		aiPaste: 'Tekst też skopiowany: jeśli czat jest pusty, wklej go',
		download: 'Pobierz',
		preparingImage: 'Przygotowuję obraz…',
		share: 'Udostępnij',
		copyLink: 'Kopiuj link',
		copied: 'Skopiowano',
		deep: 'Pełny odczyt, prognoza na rok, zgodność',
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
		image: 'Obraz',
		text: 'Tekst',
		hide: 'Ukryj datę i miejsce urodzenia',
		saved: 'Obraz zapisany',
		savedCopied: 'Obraz zapisany, tekst skopiowany. Wstaw obraz do swojego posta',
		savedDrop: 'Obraz zapisany. Przeciągnij go do posta',
		pasteNote: (keys: string) => `Obraz skopiowany. Naciśnij ${keys} w oknie posta`,
		instagramNeedsImage: 'Zaznacz „Obraz”, aby udostępnić na Instagramie',
		sheetHint: 'Otworzy się menu telefonu: wybierz tam aplikację',
		desktopHint: (keys: string) => `Obraz zostanie skopiowany: w oknie posta naciśnij ${keys}`,
		formatLabel: 'Format obrazu',
		formatTall: 'Zwykły',
		formatInstagram: '4:5 na Instagram',
		downloadImage: 'Pobierz obraz',
		nativeTitle: 'Mój horoskop urodzeniowy',
		post: (sun: string, moon: string, rising?: string) =>
			`Mój horoskop urodzeniowy: Słońce ${inSign(sun)}, Księżyc ${inSign(moon)}${rising ? `, ascendent ${inSign(rising)}` : ''}.`
	},
	deep: {
		title: 'Pełny odczyt',
		body: 'Już wkrótce. Sprawdzamy, czy ludzie tego chcą. Nie pobraliśmy żadnej opłaty.',
		hint: 'Tymczasem „Zapytaj ChatGPT” daje twojej AI wszystko, czego potrzebuje do pełnego odczytu.'
	},
	headings: {
		chartData: 'Dane horoskopu',
		toTable: 'Przewiń do tabeli danych horoskopu'
	},
	table: {
		calculating: 'obliczanie…',
		counts: (points: number, aspects: number) =>
			`${points} ${POINTS[plural.select(points)] ?? POINTS.other} · ${aspects} ${ASPECTS[plural.select(aspects)] ?? ASPECTS.other}`,
		hint: 'Stuknij nazwę planety, by zobaczyć krótkie znaczenie.',
		inSign: (body: string, sign: string) => `${body} ${inSign(sign)}`,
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
		hidden: 'Dane urodzenia ukryte',
		footer: 'Obliczono za pomocą Swiss Ephemeris  ·  project-webway.vercel.app'
	},
	footer: {
		source: 'Otwarty kod (AGPL-3.0)',
		engine: 'Obliczono za pomocą Swiss Ephemeris',
		places: 'Miejsca: GeoNames (CC BY 4.0)',
		purpose: 'Dla rozrywki i autorefleksji'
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
	aspects: { conjunction: 'koniunkcja', sextile: 'sekstyl', square: 'kwadratura', trine: 'trygon', opposition: 'opozycja' }
};

export default pl;
