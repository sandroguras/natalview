import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'share.text',
	'bodies.venus', 'bodies.jupiter', 'bodies.saturn', 'bodies.uranus', 'bodies.pluto',
	'bodies.lilith', 'bodies.chiron', 'bodies.vertex', 'signs[9]',
	'form.zodiac', 'form.tropical', 'table.modes.fixed', 'table.modes.mutable', 'table.separatingShort'
];

/** Romanian counts: 1 punct, 2–19 puncte, 20 de puncte (Intl: one, few, other). */
const plural = new Intl.PluralRules('ro');
const POINTS: Record<string, string> = { one: 'punct', few: 'puncte', other: 'de puncte' };
const ASPECTS: Record<string, string> = { one: 'aspect', few: 'aspecte', other: 'de aspecte' };

const ro: Messages = {
	head: {
		title: 'Natal: harta ta natală exactă, gratuită și gata pentru AI',
		description: 'Harta ta natală exactă, gratuit și fără cont. Citește-o aici sau dă-o asistentului tău AI.'
	},
	hero: {
		titleBefore: 'Cerul',
		titleAccent: 'în clipa',
		titleAfter: 'în care ai venit pe lume.',
		lede: 'Harta ta exactă, gata de citit aici sau de dat asistentului tău AI.'
	},
	header: {
		tagline: 'Gratuit. Fără cont. Cod deschis.',
		themeToggle: 'Comută între modul luminos și cel întunecat',
		light: 'Luminos',
		dark: 'Întunecat',
		language: 'Limbă'
	},
	form: {
		date: 'Data',
		dateFormatHint: 'ZZ.LL.AAAA',
		datePlaceholder: 'ZZ.LL.AAAA',
		noSuchDate: 'Data nu există',
		badDay: 'Ziua: de la 01 la 31',
		badMonth: 'Luna: de la 01 la 12',
		calendar: 'Alege data din calendar',
		calendarTitle: 'Alege din calendar',
		time: 'Ora',
		unknownTime: 'Nu știu ora nașterii',
		future: 'Data este în viitor. Introdu o dată de naștere până la ziua de azi.',
		tooEarly: 'Calculăm hărți pentru nașteri începând cu 1900.',
		offsetLabel: 'Decalaj față de UTC',
		offsetSave: 'salvează',
		offsetCancel: 'anulează',
		offsetEdit: 'modifică',
		offsetReset: 'resetează',
		offsetFormatError: 'Folosește un format ca +04:00 sau -05:30.',
		offsetSetByYou: 'setat de tine',
		offsetLmt: 'timp mediu local',
		offsetDst: 'ora de vară',
		pre1970: 'Verifică decalajul UTC pentru nașterile dinainte de 1970',
		lmtNote: 'Înainte de fusurile orare standard, ceasurile urmau soarele. Pentru acest loc folosim timpul mediu local.',
		limitedTesting: 'Acest an a fost testat mai puțin. Pozițiile ar trebui totuși să fie exacte.',
		overlap: (tz: string) => `Această oră a existat de două ori în fusul ${tz}, pentru că ceasurile au fost date înapoi. Pe care o alegi?`,
		overlapFirst: (offset: string) => `Prima (${offset})`,
		overlapSecond: (offset: string) => `A doua (${offset})`,
		gap: 'Aici ceasurile au fost date înainte, așa că această oră nu a existat.',
		gapUse: (time: string) => `Folosește ${time}`,
		outOfRange: 'Putem calcula nașteri între 1800 și 2399.',
		settings: 'Setări',
		zodiac: 'Zodiac',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Case',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Semne întregi', koch: 'Koch', equal: 'Egale',
			porphyry: 'Porphyry', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nod lunar',
		meanNode: 'Nod mediu',
		trueNode: 'Nod adevărat',
		cast: 'Calculează-mi harta',
		privacy: 'Calculat în browserul tău. Nimic nu se salvează pe un server.'
	},
	place: {
		label: 'Locul nașterii',
		placeholder: 'Oraș, de ex. Cluj sau Chișinău',
		formerly: (name: string) => `odinioară ${name}`,
		also: (name: string) => `sau ${name}`,
		noMatch: 'Niciun rezultat. Încearcă altă grafie sau introdu coordonatele.',
		useCoordinates: 'Introdu coordonatele',
		useCity: 'Caută după oraș',
		latitude: 'Latitudine',
		latitudePlaceholder: 'Latitudine, de ex. 44.43',
		longitude: 'Longitudine',
		longitudePlaceholder: 'Longitudine, de ex. 26.10',
		timeZone: 'Fus orar',
		useThese: 'Folosește-le',
		loadError: 'Nu am putut încărca localitățile. Verifică conexiunea sau introdu coordonatele.',
		rangeError: 'Latitudinea trebuie să fie între −90 și 90, iar longitudinea între −180 și 180.'
	},
	blocker: {
		date: 'Introdu data nașterii.',
		time: 'Introdu ora nașterii sau bifează „Nu știu ora nașterii”.',
		place: 'Alege locul nașterii din sugestii.'
	},
	errors: {
		engine: 'Motorul de calcul nu s-a încărcat. Reîncarcă pagina.',
		linkPlace: 'Nu am găsit locul din acest link. Introdu datele mai jos.',
		timeZone: 'Nu am putut stabili fusul orar pentru acest loc. Încearcă să introduci manual decalajul UTC.',
		calculation: 'Ceva n-a mers bine la calculul hărții. Încearcă din nou.'
	},
	result: {
		sun: 'Soare',
		moon: 'Lună',
		rising: 'Ascendent',
		sharedChart: 'Hartă distribuită',
		mismatch: 'Ceva pare în neregulă cu acest calcul',
		polarHouses: 'Sistemul Placidus nu e definit atât de departe de ecuator, așa că afișăm casele Porphyry.',
		unknownTime: 'Ora nașterii necunoscută: Luna poate fi deplasată cu până la 7°, iar casele și Ascendentul sunt ascunse.',
		readingFocus: 'Tema interpretării',
		imageError: 'Nu am putut crea imaginea. Încearcă fișierul text.'
	},
	buttons: {
		askAi: 'Întreabă ChatGPT',
		askAiSub: (topic: string) => `hartă + prompt gata făcut: ${topic}`,
		copiedAi: 'Copiat. Lipește-l în chatul cu AI',
		aiOr: 'sau',
		copyText: 'Copiază textul',
		aiPaste: 'Textul e și copiat: dacă chatul e gol, lipește-l',
		download: 'Descarcă',
		preparingImage: 'Pregătesc imaginea…',
		share: 'Distribuie',
		copyLink: 'Copiază linkul',
		copied: 'Copiat',
		deep: 'Interpretare amplă, anul care vine, compatibilitate',
		makeOwn: 'Fă-ți propria hartă',
		editDetails: 'Modifică datele',
		gotIt: 'Am înțeles'
	},
	download: {
		image: 'Imagine',
		imageSub: 'JPG · roata și tabelul',
		text: 'Text pentru AI',
		textSub: '.txt · hartă și prompt'
	},
	share: {
		on: (network: string) => `Distribuie pe ${network}`,
		moreApps: 'Alte aplicații',
		privacy: 'Oricine are linkul vede aceste date de naștere.',
		image: 'Imagine',
		text: 'Text',
		hide: 'Ascunde data și locul nașterii',
		saved: 'Imagine salvată',
		savedCopied: 'Imagine salvată, text copiat. Pune imaginea în postarea ta',
		savedDrop: 'Imagine salvată. Trage-o în postare',
		pasteNote: (keys: string) => `Imagine copiată. Apasă ${keys} în fereastra postării`,
		instagramNeedsImage: 'Bifează „Imagine” ca să distribui pe Instagram',
		sheetHint: 'Se deschide meniul telefonului: alege acolo aplicația',
		desktopHint: (keys: string) => `Imaginea se copiază: în fereastra postării apasă ${keys}`,
		formatLabel: 'Formatul imaginii',
		formatTall: 'Obișnuită',
		formatInstagram: '4:5 pentru Instagram',
		downloadImage: 'Descarcă imaginea',
		nativeTitle: 'Harta mea natală',
		post: (sun: string, moon: string, rising?: string) =>
			`Harta mea natală: Soarele în ${sun}, Luna în ${moon}${rising ? `, Ascendentul în ${rising}` : ''}.`
	},
	deep: {
		title: 'Interpretare amplă',
		body: 'În curând. Verificăm dacă oamenii își doresc asta. Nu ți s-a perceput nicio plată.',
		hint: 'Până atunci, „Întreabă ChatGPT” îi dă asistentului tău AI tot ce îi trebuie pentru o interpretare completă.'
	},
	headings: {
		chartData: 'Datele hărții',
		toTable: 'Derulează la tabelul cu datele hărții'
	},
	table: {
		calculating: 'se calculează…',
		counts: (points: number, aspects: number) =>
			`${points} ${POINTS[plural.select(points)] ?? POINTS.other} · ${aspects} ${ASPECTS[plural.select(aspects)] ?? ASPECTS.other}`,
		hint: 'Atinge numele unei planete pentru o scurtă semnificație.',
		inSign: (body: string, sign: string) => `${body} în ${sign}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orb ${orb}°, ${applying ? 'în formare' : 'în separare'}`,
		applyingShort: 'f',
		separatingShort: 's',
		elementsLabel: 'Elemente și modalități',
		elements: { fire: 'FOC', air: 'AER', earth: 'PĂM', water: 'APĂ' },
		modes: { cardinal: 'CARD', fixed: 'FIX', mutable: 'MUT' }
	},
	wheel: {
		label: 'Roata hărții natale',
		skipLabel: 'Roata hărții natale. Apasă pentru a sări peste animație.'
	},
	image: {
		title: 'Hartă natală',
		chartData: 'Datele hărții',
		timeUnknown: 'oră necunoscută',
		hidden: 'Datele nașterii sunt ascunse',
		footer: 'Calculat cu Swiss Ephemeris  ·  project-webway.vercel.app'
	},
	footer: {
		source: 'Cod deschis (AGPL-3.0)',
		engine: 'Calculat cu Swiss Ephemeris',
		places: 'Localități: GeoNames (CC BY 4.0)',
		purpose: 'Pentru divertisment și autocunoaștere'
	},
	ai: {
		intro: [
			'Ești un astrolog atent și cu experiență. Citește harta natală de mai jos și',
			'explic-o într-un limbaj simplu și cald, pentru cineva fără cunoștințe de astrologie.'
		],
		focus: (topic: string) => `Tema: ${topic}.`,
		guidelinesTitle: 'Indicații:',
		guidelines: [
			'- Tratează astrologia ca pe un instrument de autocunoaștere, nu ca pe o predicție a destinului.',
			'- Fără sfaturi medicale, juridice sau financiare. Fără predicții despre moarte, boală sau dezastre.',
			'- Începe cu imaginea de ansamblu (Soare, Lună, Ascendent), apoi treci la temele cele mai puternice.',
			'- Menționează pozițiile concrete pe care se bazează fiecare idee.',
			'- La final, invită-mă să pun întrebări suplimentare.'
		],
		unknownTime: 'Ora nașterii nu este cunoscută: ignoră casele, Ascendentul și MC-ul.',
		answerIn: 'Răspunde în limba română.'
	},
	topics: {
		personality: 'Personalitate',
		love: 'Iubire și relații',
		work: 'Carieră și menire',
		year: 'Anul care vine'
	},
	signs: ['Berbec', 'Taur', 'Gemeni', 'Rac', 'Leu', 'Fecioară', 'Balanță', 'Scorpion', 'Săgetător', 'Capricorn', 'Vărsător', 'Pești'],
	bodies: {
		sun: 'Soare', moon: 'Lună', mercury: 'Mercur', venus: 'Venus', mars: 'Marte', jupiter: 'Jupiter', saturn: 'Saturn',
		uranus: 'Uranus', neptune: 'Neptun', pluto: 'Pluto', node: 'Nod', lilith: 'Lilith', chiron: 'Chiron',
		fortune: 'Fortuna', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjuncție', sextile: 'sextil', square: 'careu', trine: 'trigon', opposition: 'opoziție' }
};

export default ro;
