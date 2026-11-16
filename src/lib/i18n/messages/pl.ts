import type { Messages } from '../index';
import type { BigPointId, BigThreeSummary } from '$lib/bigthree/bigThree';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = ['pair.numbered', 'pair.orb', 'reading.orb', 'bodies.mars', 'bodies.saturn', 'bodies.lilith', 'bodies.chiron', 'bodies.vertex', 'share.incognito', 'vedic.d9', 'vedic.table.pada'];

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

/** "Słońce", "Słońce i Księżyc", "Słońce, Księżyc i ascendent". */
const andList = (xs: string[]) => (xs.length < 3 ? xs.join(' i ') : `${xs.slice(0, -1).join(', ')} i ${xs[xs.length - 1]}`);
const POINT_NAMES: Record<BigPointId, string> = { sun: 'Słońce', moon: 'Księżyc', asc: 'ascendent' };
/** "Your" agreeing with each point: twoje Słońce, twój Księżyc, twój ascendent. */
const YOUR_POINT: Record<BigPointId, string> = { sun: 'twoje', moon: 'twój', asc: 'twój' };
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** What the Big three page says over the rows: the headline (*starred* words in gold) and the sentence under it. */
function bigThreeSummary(s: BigThreeSummary & { shared: boolean; signs: Record<BigPointId, string> }): { verdict: string; detail: string } {
	/** "twoje Słońce i Księżyc"; just "Słońce i Księżyc" for someone else's chart. */
	const names = (ids: BigPointId[]) => {
		const list = andList(ids.map((id) => POINT_NAMES[id]));
		return s.shared ? list : `${ids.length === 1 ? YOUR_POINT[ids[0]] : 'twoje'} ${list}`;
	};
	const Names = (ids: BigPointId[]) => capital(names(ids));
	const verb = (ids: BigPointId[], one: string, many: string) => (ids.length === 1 ? one : many);
	/** The sign keeps its dictionary form after "w znaku". */
	// «w Skorpionie»; «w znaku X» only for a name without a case form.
	const inSignOf = (id: BigPointId) => inSign(s.signs[id]);
	let verdict: string;
	if (s.timeKnown) {
		const n = s.moved.length;
		const ofThree = s.shared ? 'z trzech znaków' : 'z trzech twoich znaków';
		verdict = n === 0 ? `${s.shared ? 'Wielka trójka' : 'Twoja wielka trójka'} *zostaje na miejscu.*` : n === 3 ? 'Wszystkie trzy znaki *przesuwają się.*'
			: n === 2 ? `Dwa ${ofThree} *przesuwają się.*` : `Jeden ${ofThree} *przesuwa się.*`;
	} else if (s.moved.length === 2) verdict = `${Names(s.moved)} *przesuwają się.*`;
	else if (s.stayed.length === 2) verdict = `${Names(s.stayed)} *zostają na miejscu.*`;
	else if (s.moved.length === 1) verdict = `${Names(s.moved)} *przesuwa się.*`;
	else if (s.stayed.length === 1) verdict = `${Names(s.stayed)} *zostaje na miejscu.*`;
	else verdict = `${Names(['sun', 'moon'])} *zależą od godziny urodzenia.*`;

	const parts: string[] = [];
	if (s.moved.length) parts.push(`W horoskopie wedyjskim ${names(s.moved)} ${verb(s.moved, 'leży', 'leżą')} o jeden znak wcześniej.`);
	if (s.stayed.length) {
		const same = s.stayed.every((id) => s.signs[id] === s.signs[s.stayed[0]]);
		if (same) parts.push(`${Names(s.stayed)} ${verb(s.stayed, 'pozostaje', 'pozostają')} ${inSignOf(s.stayed[0])}.`);
		else {
			const each = s.stayed.map((id, i) => (i ? `${names([id])} ${inSignOf(id)}` : `${Names([id])} pozostaje ${inSignOf(id)}`));
			parts.push(`${each.slice(0, -1).join(', ')}, a ${each[each.length - 1]}.`);
		}
	}
	if (s.depends.length) parts.push(`${Names(s.depends)} ${verb(s.depends, 'zależy', 'zależą')} od godziny urodzenia.`);
	if (!s.timeKnown) parts.push(s.shared ? 'Bez godziny urodzenia nie ma ascendentu.' : 'Dodaj godzinę urodzenia, aby zobaczyć swój ascendent.');
	return { verdict, detail: parts.join(' ') };
}

const pl: Messages = {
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
		tabsLabel: 'Horoskop urodzeniowy, zgodność albo horoskop wedyjski',
		single: 'Horoskop',
		pair: 'Zgodność',
		vedic: 'Wedyjski',
		singleFull: 'Horoskop urodzeniowy',
		pairFull: 'Zgodność',
		vedicFull: 'Horoskop wedyjski (Jyotish)'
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
		bigThree: 'Kalkulator wielkiej trójki'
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
		local: 'Zapisane tylko w tej przeglądarce. Nic nie trafia na serwer.',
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
	/** The Big three page (/big-three/): Sun, Moon and rising in the Western and the Vedic zodiac, side by side. */
	bigThree: {
		head: {
			title: 'Wielka trójka: Słońce, Księżyc i ascendent w obu zodiakach | NatalView',
			description: 'Twoje Słońce, Księżyc i ascendent w zodiaku zachodnim i wedyjskim, obok siebie. Za darmo, bez rejestracji, liczone w twojej przeglądarce.'
		},
		eyebrow: 'Kalkulator wielkiej trójki',
		/** The heading: the first line, then the highlighted phrase under it. */
		titleBefore: 'Twoja wielka trójka,',
		titleAccent: 'w obu zodiakach.',
		lede: 'Słońce, Księżyc i ascendent w zodiaku zachodnim i w wedyjskim, obok siebie. U większości osób przesuwa się co najmniej jeden znak.',
		submit: 'Pokaż moją wielką trójkę',
		/** The column heads. */
		western: 'Zachodni',
		vedic: 'Wedyjski',
		/** The row labels. */
		points: { sun: 'Słońce', moon: 'Księżyc', asc: 'Ascendent' },
		/** The rising row without a birth time. */
		needsTime: 'Potrzebna godzina urodzenia',
		/** Between two possible signs on a day one changes: "Pisces or Aries". */
		or: 'lub',
		/** In the birth line, instead of the time. */
		timeUnknown: 'godzina nieznana',
		/** Over someone else's big three, opened from a link. */
		sharedEyebrow: 'Udostępniona wielka trójka',
		wheel: {
			label: 'Na zewnątrz zodiak zachodni, w środku wedyjski, około 24 stopni od siebie',
			western: 'Zachodni (tropikalny)',
			vedic: 'Wedyjski (syderyczny)',
			captionForm: 'Na zewnątrz zodiak zachodni, w środku wedyjski. Dzieli je około 24°, więc niektóre znaki cofają się o jeden.',
			captionResult: 'Każda linia to jeden z twoich punktów. Stoi w jednym miejscu na niebie, zmienia się tylko siatka znaków wokół niego.'
		},
		actions: {
			share: 'Udostępnij moją wielką trójkę',
			natal: 'Pełny horoskop urodzeniowy',
			vedic: 'Horoskop wedyjski',
			again: 'Wpisz inne dane urodzenia',
			own: 'Sprawdź swoją',
			copied: 'Link skopiowany'
		},
		summary: bigThreeSummary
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
					{ value: '0', label: 'danych o was zapisanych na serwerze' }
				]
			},
			bigThree: {
				title: 'Czym jest twoja *wielka trójka*',
				body: [
					'Twoje **Słońce** to twój rdzeń, **Księżyc** to życie wewnętrzne i emocje, a **ascendent** to sposób, w jaki wychodzisz do świata. Razem mówią o tobie dużo więcej niż sam znak Słońca.',
					'**Zodiak wedyjski** jest cofnięty o około **24°** względem zachodniego. Punkt z początku swojego znaku zachodniego trafia do znaku poprzedniego, a punkt dalej w znaku w nim zostaje, dlatego obie kolumny mogą się różnić.'
				],
				facts: [
					{ value: '3', label: 'punkty, które najlepiej cię opisują' },
					{ value: '~2', label: 'godziny, zanim zmieni się ascendent' },
					{ value: '2½', label: 'dnia spędza Księżyc w każdym znaku' }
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
		bigThree: [
			{ q: 'Czym jest wielka trójka?', a: 'To twoje Słońce, Księżyc i ascendent: trzy punkty, na które astrolodzy patrzą najpierw. Słońce to twój rdzeń, Księżyc życie wewnętrzne, a ascendent to, jak odbierają cię inni.' },
			{ q: 'Dlaczego moje znaki wedyjskie są inne?', a: 'Zodiak zachodni jest związany z porami roku, a wedyjski z gwiazdami. Przez wieki rozeszły się o około 24°, więc punkt w pierwszych 24° znaku zachodniego trafia w horoskopie wedyjskim do znaku poprzedniego.' },
			{ q: 'Którym zodiakiem się kierować?', a: 'Tym z tradycji, którą wybierasz: astrologia zachodnia używa zodiaku tropikalnego, wedyjska (Jyotish) syderycznego. Wiele osób lubi czytać oba.' },
			{ q: 'Czy potrzebuję godziny urodzenia?', a: 'Tylko do ascendentu, który zmienia się mniej więcej co dwie godziny. Bez godziny i tak poznasz swoje Słońce i Księżyc, a w dniu, w którym Księżyc zmienia znak, strona pokaże oba możliwe znaki.' },
			{ q: 'Czy coś jest zapisywane?', a: 'Nie. Wszystko jest liczone w twojej przeglądarce, a dane urodzenia nigdy jej nie opuszczają.' }
		],
		vedic: [
			{ q: 'Który jest właściwy?', a: 'Oba, każdy w tym, co mierzy. Zodiak zachodni podąża za porami roku, wedyjski za gwiazdami. Astrologia zachodnia czyta pierwszy, a Jyotish od zawsze czyta drugi.' },
			{ q: 'Czy potrzebuję godziny urodzenia?', a: 'Do ascendentu tak: zmienia się mniej więcej co dwie godziny. Słońce jej nie potrzebuje, a Księżyc tylko rzadko, w dniu, w którym zmienia znak. Bez godziny domy liczy się od znaku Księżyca (Chandra lagna).' },
			{ q: 'Dlaczego moje Słońce się przesuwa, a ascendent nie?', a: 'Każdy punkt przesuwa się tylko wtedy, gdy leży w pierwszych 24° swojego znaku zachodniego. Twoje punkty leżą na różnych stopniach, więc mogą trafić w różne miejsca.' },
			{ q: 'Czy coś jest zapisywane?', a: 'Nie. Horoskop jest obliczany w twojej przeglądarce, a dane urodzenia nigdy jej nie opuszczają. Do odczytu wysyłany jest tylko obliczony horoskop i nic nie zostaje zapisane.' },
			{ q: 'Jaka ajanamsa i jakie domy są tu używane?', a: 'Ajanamsa Lahiri, najczęściej używana w Indiach, i domy całych znaków, jak w klasycznym Jyotish.' },
			{ q: 'Czym są okresy (dasze)?', a: 'System dasz Vimshottari dzieli życie na okresy, a każdym rządzi jedna planeta. Strona pokazuje twój obecny okres, jego podokres i to, kiedy ten podokres się kończy.' }
		]
	}
};

export default pl;
