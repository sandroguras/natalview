import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// These aspect names and terms have the same spelling in both languages.
	'patterns.orb',
	'patterns.aspect',
	'patterns.yod',
	'dayDashboard.direct',
	'dayDashboard.observer.north',
	'dayDashboard.observer.south',
	'dayDashboard.observer.east',

	'bodies.vesta',
	'bodies.juno',
	'bodies.pallas',
	'bodies.ceres',
	'form.autoOrb',
	'pair.numbered',
	'pair.aspect',
	'pair.orb',
	'reading.orb',
	'bodies.venus',
	'bodies.jupiter',
	'bodies.saturn',
	'bodies.uranus',
	'bodies.pluto',
	'bodies.lilith',
	'bodies.chiron',
	'bodies.vertex',
	'signs[9]',
	'form.zodiac',
	'form.tropical',
	'table.modes.fixed',
	'table.modes.mutable',
	'table.separatingShort',
	'vedic.d9',
	'vedic.table.nakshatra',
	'vedic.table.pada',
	'astro.line',
	'astro.places.km',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic',
	// "Contrast": the same word in Romanian.
	'wheelView.contrast',
	'wheelLayers.gates',
	// "Dragon": the same word in Romanian.
	'wheelLayers.animals[2]'
];

/** Romanian counts: 1 punct, 2–19 puncte, 20 de puncte (Intl: one, few, other). */
const plural = new Intl.PluralRules('ro');
const POINTS: Record<string, string> = { one: 'punct', few: 'puncte', other: 'de puncte' };
const ASPECTS: Record<string, string> = { one: 'aspect', few: 'aspecte', other: 'de aspecte' };
const HARMONIOUS: Record<string, string> = { one: 'armonios', few: 'armonioase', other: 'armonioase' };
const TENSE: Record<string, string> = { one: 'tensionat', few: 'tensionate', other: 'tensionate' };
const CONJUNCTIONS: Record<string, string> = { one: 'conjuncție', few: 'conjuncții', other: 'de conjuncții' };

const chartPrivacy =
	'Folosim Claude acolo unde este disponibil și DeepSeek în celelalte regiuni. Hărțile sunt calculate în browserul tău. Pentru o interpretare cu IA, îi trimitem furnizorului de IA datele calculate ale hărții, fără nume sau date de naștere. Nu stocăm hărți sau interpretări pe serverele noastre. Oricine are linkul unei hărți poate vedea datele nașterii pe care le conține. Doar dacă pui o întrebare, furnizorul de IA primește și tot textul întrebării pe care o scrii.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km la est de oraș` : `${km} km la vest de oraș`;

const ro: Messages = {
	head: {
		social: 'Creează-ți gratuit harta natală și descoperă Soarele, Luna, ascendentul, casele și aspectele, fără înregistrare.',
		title: 'Hartă natală gratuită cu interpretare online | NatalView',
		description:
			'Calculează gratuit harta natală pe baza datei, orei și locului nașterii. Descoperă ce înseamnă Soarele, Luna și ascendentul în astrograma ta.'
	},
	notFound: {
		title: 'Pagina nu a fost găsită',
		heading: 'Această pagină nu e pe cer',
		lede: 'Linkul poate fi vechi sau greșit scris. Hărțile salvate sunt încă în acest browser.',
		home: 'Înapoi la harta natală',
		or: 'sau deschide',
		error: 'Ceva nu a mers bine',
		errorLede: 'Încearcă din nou peste puțin timp. Hărțile salvate sunt încă în acest browser.'
	},
	hero: {
		titleBefore: 'Cerul',
		titleAccent: 'în clipa',
		titleAfter: 'în care ai venit pe lume.',
		lede: 'Calculator gratuit de hartă natală, cu interpretare în cuvinte simple. Poți descărca harta și pentru asistentul tău AI.',
		pairTitleBefore: 'Două ceruri,',
		pairTitleAccent: 'alături.',
		pairLede: 'Calculator gratuit de sinastrie: compară harta ta natală cu cea a unei persoane dragi.'
	},
	home: {
		tabsLabel: 'Hartă natală, compatibilitate, hartă vedică sau hartă astrocartografică',
		otherTools: 'Alte instrumente',
		single: 'Natală',
		pair: 'Cuplu',
		vedic: 'Vedică',
		map: 'Hartă',
		singleFull: 'Hartă natală',
		pairFull: 'Compatibilitate',
		vedicFull: 'Hartă vedică (Jyotish)',
		mapFull: 'Hartă astrocartografică'
	},
	header: {
		themeToggle: 'Comută între modul luminos și cel întunecat',
		light: 'Luminos',
		dark: 'Întunecat',
		language: 'Limbă',
		blog: 'Blog'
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
		future: 'Data nașterii nu poate fi în viitor.',
		tooEarly: 'Introdu o dată de naștere începând cu 1 ianuarie 1900.',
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
		lmtNote:
			'Înainte de fusurile orare standard, ceasurile urmau soarele. Pentru acest loc folosim timpul mediu local.',
		limitedTesting: 'Acest an a fost testat mai puțin. Pozițiile ar trebui totuși să fie exacte.',
		overlap: (tz: string) =>
			`Această oră a existat de două ori în fusul ${tz}, pentru că ceasurile au fost date înapoi. Pe care o alegi?`,
		overlapFirst: (offset: string) => `Prima (${offset})`,
		overlapSecond: (offset: string) => `A doua (${offset})`,
		gap: 'Aici ceasurile au fost date înainte, așa că această oră nu a existat.',
		gapUse: (time: string) => `Folosește ${time}`,
		outOfRange: 'Introdu o dată de naștere între 1 ianuarie 1900 și azi.',
		settings: 'Setări',
		advanced: 'Setări avansate',
		resetAdvanced: 'Resetează',
		orbs: 'Aspecte și orburi',
		orbHint:
			'Orbul este abaterea admisă de la unghiul exact. Modul automat folosește limitele obișnuite pentru fiecare pereche de corpuri.',
		autoOrb: 'Auto',
		asteroids: 'Asteroizi',
		customAdvanced: 'Modificate',
		zodiac: 'Zodiac',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Case',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Semne întregi',
			koch: 'Koch',
			equal: 'Egale',
			porphyry: 'Porphyry',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Nod lunar',
		meanNode: 'Nod mediu',
		trueNode: 'Nod adevărat',
		cast: 'Calculează-mi harta'
	},
	place: {
		label: 'Locul nașterii',
		placeholder: 'Cluj sau Chișinău',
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
		unknownTime:
			'Ora nașterii este necunoscută: poziția Lunii poate varia cu până la 7°, iar casele și Ascendentul sunt ascunse.',
		readingFocus: 'Tema interpretării',
		imageError: 'Nu am putut crea imaginea. Încearcă fișierul text.'
	},
	buttons: {
		download: 'Descarcă',
		preparingImage: 'Pregătesc imaginea…',
		share: 'Distribuie',
		copyLink: 'Copiază linkul',
		copied: 'Copiat',
		deep: 'Interpretare amplă și anul care vine',
		makeOwn: 'Fă-ți propria hartă',
		editDetails: 'Modifică datele',
		gotIt: 'Am înțeles'
	},
	download: {
		image: 'Imagine',
		imageSub: 'PNG · roata și tabelul',
		text: 'Text pentru AI',
		textSub: '.txt · hartă și prompt'
	},
	share: {
		on: (network: string) => `Distribuie pe ${network}`,
		moreApps: 'Alte aplicații',
		privacy: 'Oricine are linkul vede aceste date de naștere.',
		saved: 'Imagine salvată',
		savedDrop: 'Imagine salvată. Trage-o în postare',
		pasteNote: (keys: string) => `Imagine copiată. Apasă ${keys} în fereastra postării`,
		sheetHint: 'Se deschide meniul de distribuire al telefonului: alege acolo aplicația',
		desktopHint: (keys: string) => `Imaginea a fost copiată: în fereastra postării apasă ${keys}`,
		formatLabel: 'Formatul imaginii',
		formatTall: 'Obișnuită',
		formatInstagram: '4:5 pentru Instagram',
		downloadImage: 'Descarcă imaginea',
		nativeTitle: 'Harta mea natală',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Ascunde datele nașterii',
		incognitoHint: 'Fără link, fără data, ora și locul nașterii',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Datele nașterii sunt ascunse'
	},
	deep: {
		title: 'Interpretare amplă',
		body: 'În curând. Verificăm dacă oamenii își doresc asta. Nu ți s-a perceput nicio plată.',
		hint: 'Până atunci, „Obține interpretarea” îți scrie gratuit o interpretare chiar aici.'
	},
	question: {
		button: 'Pune o întrebare hărții tale',
		buttonOf: (name: string) => `Întreabă despre harta pentru ${name}`,
		left: (n: number) => (n === 1 ? 'Mai ai 1 întrebare gratuită' : `Mai ai ${n} întrebări gratuite`),
		noneLeft: 'Momentan nu mai ai întrebări gratuite',
		title: 'Întreabă-ți harta',
		titleOf: (name: string) => `Întrebare despre harta pentru ${name}`,
		label: 'Întrebarea ta',
		placeholder: 'De exemplu: de ce îmi vine greu să încetinesc?',
		placeholderOther: 'De exemplu: ce o ajută pe această persoană să se liniștească?',
		examplesLabel: 'Sau alege:',
		examples: [
			'Ce fel de muncă mi se potrivește?',
			'De ce am nevoie în dragoste?',
			'Cum îmi refac cel mai bine forțele?'
		],
		examplesOther: [
			'Ce fel de muncă i se potrivește acestei persoane?',
			'De ce are nevoie această persoană în dragoste?',
			'Cum își reface cel mai bine forțele această persoană?'
		],
		ask: 'Întreabă',
		privacy: {
			claude: 'Întrebarea ta și harta (pozițiile planetelor, niciodată un nume) sunt trimise către Claude, care scrie răspunsul. NatalView nu stochează aceste date. Nu scrie nimic din ce n-ai vrea să trimiți.',
			deepseek:
				'Întrebarea ta și harta (pozițiile planetelor, niciodată un nume) sunt trimise către DeepSeek, care scrie răspunsul. DeepSeek poate prelucra aceste date în China. NatalView nu le stochează. Nu scrie nimic din ce n-ai vrea să trimiți.'
		},
		notice: 'Nu păstrăm răspunsurile. Copiază un răspuns dacă vrei să-l păstrezi.',
		asked: 'Întrebarea',
		short: 'Pe scurt',
		writing: 'Scriem răspunsul…',
		limit: 'Ai folosit toate cele 3 întrebări gratuite. La 24 de ore după fiecare răspuns, poți pune încă o întrebare gratuită. Între timp, poți continua să întrebi botul nostru de Telegram.',
		limitBot: 'Întreabă pe Telegram'
	},
	bot: {
		title: 'Harta ta pe Telegram',
		sub: 'Păstrează-o în botul nostru și pune-i întrebări',
		pairTitle: 'Compatibilitatea pe Telegram',
		pairSub: 'O interpretare completă a compatibilității în botul nostru'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: 'Interpretare',
		year: 'An',
		free: 'Obține interpretarea gratuită',
		privacy: { claude: 'Cum folosește Claude harta ta', deepseek: 'Cum folosește DeepSeek harta ta' },
		compatibility: 'Verifică compatibilitatea',
		add: 'Adaugă a doua persoană',
		telegram: 'Deschide în Telegram',
		edit: 'Editează datele nașterii'
	},
	reading: {
		get: 'Obține interpretarea',
		open: 'Deschide interpretarea',
		getPair: 'Obține interpretarea compatibilității',
		openPair: 'Deschide interpretarea compatibilității',
		sub: (topic: string) => `scrisă aici, doar pentru tine: ${topic}`,
		privacy: {
			claude: 'Harta ta (pozițiile planetelor, niciodată numele tău) este trimisă către Claude, care scrie interpretarea. NatalView nu stochează aceste date.',
			deepseek:
				'Harta ta (pozițiile planetelor, niciodată numele tău) este trimisă către DeepSeek, care scrie interpretarea. DeepSeek poate prelucra aceste date în China. NatalView nu le stochează.'
		},
		title: (topic: string) => `Interpretarea ta · ${topic}`,
		titlePair: (topic: string) => `Compatibilitatea voastră · ${topic}`,
		close: 'Închide',
		notice: 'Nu păstrăm interpretarea ta. Dacă părăsești sau reîncarci pagina, dispare, așa că salveaz-o înainte să pleci.',
		writing: 'Îți scriem interpretarea…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Privim Soarele, Luna și planetele…',
			'Citim aspectele dintre planete…',
			'Vedem cum se sprijină planetele între ele…',
			'Observăm unde trag în direcții diferite…',
			'Căutăm temele cele mai puternice…'
		],
		strengths: 'Puncte forte',
		watchOut: 'Puncte de atenție',
		summary: 'Pe scurt',
		disclaimer: 'O hartă natală este un limbaj simbolic pentru reflecție, nu o sentință a destinului.',
		keep: 'Salvează o copie înainte de a părăsi pagina.',
		copy: 'Copiază textul',
		copied: 'Copiat',
		save: 'Salvează ca .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copiază',
		saveShort: 'Salvează',
		more: 'Citește despre altă latură a hărții tale',
		morePair: 'O altă latură a relației voastre',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Interpretările de aici sunt gratuite. Dacă aceasta ți-a folosit:',
		busy: 'Ai primit deja multe interpretări. Revino puțin mai târziu.',
		unavailable: 'Interpretările se odihnesc acum. Încearcă din nou mai târziu.',
		stopped: 'Interpretarea s-a oprit prea devreme.',
		retry: 'Încearcă din nou',
		orb: (orb: string) => `orb ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	patterns: {
		title: 'Configurații de aspecte',
		empty: 'Nicio configurație găsită cu aceste setări.',
		minor: 'Orb aspecte minore',
		off: 'Oprit',
		method: 'De la Soare la Pluto. Aspectele majore folosesc setările hărții tale. Unghiurile suplimentare sunt 72°, 135°, 144° și 150°.',
		orb: 'Orb',
		aspect: 'Aspect',
		grandTrine: 'Marele trigon',
		tSquare: 'Careu în T',
		grandCross: 'Marea cruce',
		yod: 'Yod',
		kite: 'Zmeu',
		mysticRectangle: 'Dreptunghi mistic',
		pentagram: 'Pentagramă',
		hexagram: 'Hexagramă',
		minorTrine: 'Trigon mic',
		cradle: 'Leagăn',
		hammer: 'Ciocanul lui Thor',
		boomerang: 'Bumerang',
		wedge: 'Pană'
	},
	returns: {
		title: 'Reveniri planetare',
		planet: 'Planetă',
		anchor: 'Caută în jurul datei',
		earlier: 'Reveniri anterioare',
		later: 'Reveniri ulterioare',
		searching: 'Se caută revenirile…',
		empty: 'Nu s-au găsit reveniri în acest interval.',
		failure: 'Revenirile nu au putut fi calculate. Încearcă altă dată.',
		approximate:
			'Ora nașterii este necunoscută. Orele revenirilor sunt aproximative. Casele și unghiurile sunt ascunse.',
		method: 'Fiecare trecere marchează o revenire la longitudinea natală. Hărțile folosesc locul nașterii. Orele sunt în UTC.',
		direct: 'Mișcare directă',
		retrograde: 'Mișcare retrogradă',
		natal: 'Harta natală',
		both: 'Ambele',
		returned: 'Harta revenirii'
	},
	releasing: {
		earlier: 'Perioada anterioară',
		later: 'Perioada următoare',
		title: 'Eliberare zodiacală',
		spirit: 'Lotul Spiritului',
		fortune: 'Lotul Fortunei',
		level: 'Nivel',
		bond: 'Desfacerea legăturii',
		year: 'Durata anului',
		days: 'zile',
		method: 'Fiecare rând împarte perioada selectată de deasupra. Alege un semn pentru a trece la primul său minut.',
		chart: 'Cerul la momentul selectat',
		outside: 'Momentul selectat este în afara intervalului efemeridelor.',
		unknown: 'Introdu ora nașterii pentru a vedea perioadele și cerul la un moment selectat.'
	},
	firdaria: {
		title: 'Firdaria',
		day: 'Naștere diurnă',
		night: 'Naștere nocturnă',
		order: 'Ordine nocturnă',
		early: 'Nodurile după Marte',
		late: 'Nodurile după Mercur',
		major: 'Perioadă majoră',
		minor: 'Subperioadă',
		method: 'Ciclul se repetă la fiecare 75 de ani. Fiecare perioadă planetară are șapte părți egale. Nodurile lunare nu au subperioade.',
		north: 'Nodul Nord',
		south: 'Nodul Sud'
	},
	dayDashboard: {
		calendar: {
			title: 'Calendare',
			maya: 'Mayaș',
			more: 'Mai multe calendare',
			personal: 'Ziua personală',
			method: 'Cum se calculează',
			explain:
				'Adună cifrele lunii și zilei tale de naștere cu cele ale datei selectate. Repetă până rămâne o singură cifră.',
			numerology: 'Numerologie',
			civil: 'Data se schimbă la miezul nopții · Calendar islamic civil'
		},
		patterns: {
			rose: 'Roza planetelor',
			threads: 'Firele timpului',
			earth: 'Pământ',
			sun: 'Soare',
			projection: 'Punct de observare',
			rotation: 'Rotație',
			tilt: 'Înclinare',
			approaches: 'Apropieri maxime',
			reset: 'Resetează vizualizarea',
			roseHelp: 'Opt ani de mișcare. Selectează o apropiere pentru a muta ceasul la acel moment.',
			threadHelp: 'Trage în lateral pentru a roti sau pe verticală pentru a te deplasa în timp.',
			threadsDate: 'Data selectată',
			distance: 'Distanța față de Pământ în UA'
		},
		differentHouse: 'Planete în altă casă',
		birthDate: 'Data nașterii',
		title: 'Panoul zilei',
		active: 'Aspecte active',
		upcoming: 'Tranzite exacte · de la Jupiter la Pluto',
		empty: 'Niciun tranzit exact în următoarele 365 de zile.',
		life: 'Zile de la naștere',
		illuminated: 'Iluminată',
		balance: 'Echilibrul aspectelor',
		none: 'Niciunul',
		nextYear: 'Următoarele 365 de zile',
		stations: 'Schimbări de direcție',
		houses: 'Planete lente în casele natale',
		direct: 'Direct',
		retrograde: 'Retrograd',
		unknownHouses: 'Pentru a afișa casele natale este nevoie de ora nașterii.',
		noChanges: 'Nicio schimbare în această perioadă',
		eclipses: {
			title: 'Eclipse',
			note: 'Maxim global · Vizibilitatea depinde de loc',
			solar: 'Eclipsă de Soare',
			lunar: 'Eclipsă de Lună',
			total: 'Totală',
			partial: 'Parțială',
			annular: 'Inelară',
			hybrid: 'Hibridă',
			penumbral: 'Penumbrală',
			empty: 'Nicio eclipsă în această perioadă'
		},
		observer: {
			sky: 'Cerul local',
			place: 'Locul hărții',
			hour: 'Oră planetară',
			rise: 'Răsărit',
			set: 'Apus',
			day: 'Zi',
			night: 'Noapte',
			above: 'Deasupra orizontului',
			below: 'Sub orizont',
			altitude: 'Înălțime',
			azimuth: 'Azimut',
			north: 'N',
			south: 'S',
			east: 'E',
			west: 'V',
			unavailable: 'Pentru orele planetare, soarele trebuie să răsară și să apună în ciclul zilnic.',
			note: 'Orizont geometric · Fără refracție sau relief'
		}
	},
	wheelView: {
		zoomIn: 'Mărește',
		zoomOut: 'Micșorează',
		fit: 'Resetează vizualizarea',
		pan: 'Trage sau folosește tastele săgeți pentru a deplasa vizualizarea.',
		inward: 'Mută spre interior',
		outward: 'Mută spre exterior',
		order: 'Ordinea straturilor',
		appearance: 'Aspect vizual',
		classic: 'Clasic',
		luminous: 'Luminos',
		contrast: 'Contrast'
	},
	wheelLayers: {
		title: 'Straturile roții',
		gates: 'Human Design',
		numerology: 'Numerologie',
		chinese: 'Zodiac chinezesc',
		hebrew: 'Luni ebraice',
		vedic: 'Nakshatre',
		tarot: 'Decanii tarotului',
		reset: 'Șterge straturile',
		unavailable: 'Indisponibil',
		animals: [
			'Tigru',
			'Iepure',
			'Dragon',
			'Șarpe',
			'Cal',
			'Capră',
			'Maimuță',
			'Cocoș',
			'Câine',
			'Porc',
			'Șobolan',
			'Bivol'
		],
		suits: ['Bâte', 'Monede', 'Spade', 'Cupe']
	},
	timingTools: {
		pin: 'Fixează',
		pinned: 'Fixate',
		pinPanel: 'Fixează panoul',
		unpinPanel: 'Anulează fixarea panoului',
		iconsOnly: 'Doar pictograme',
		paneWidth: 'Lățimea panoului principal',
		paneHeight: 'Înălțimea previzualizării de sus',
		paneReset:
			'Trage sau folosește tastele săgeți pentru a redimensiona. Dă dublu clic sau apasă Enter pentru a reseta.',
		showLabels: 'Afișează etichetele',
		tools: 'Instrumente de timp',
		settings: 'Setările hărții',
		periods: 'Perioade',
		explore: 'Explorează',
		display: 'Afișare',
		planet: 'Planeta selectată'
	},
	timingFocus: {
		title: 'Vizualizare principală',
		all: 'Ansamblu',
		bands: 'Cronologii',
		tunnel: 'Tunel',
		wheel: 'Roată'
	},
	tunnel: {
		title: 'Tunelul tranzitelor',
		rotate: 'Rotește tunelul',
		reset: 'Resetează rotația',
		span: 'Interval de timp',
		help: 'Trage pentru a roti. Selectează un inel pentru a schimba data.',
		unavailable: 'Tunelul nu este disponibil pentru această dată.'
	},
	angleTracks: {
		title: 'Unghiuri la locul nașterii',
		earlier: 'Schimbarea de semn anterioară',
		later: 'Următoarea schimbare de semn',
		back: 'Înapoi un minut',
		forward: 'Înainte un minut',
		span: 'Interval de timp',
		local: 'Ora locală',
		zoomIn: 'Mărește',
		zoomOut: 'Micșorează',
		play: 'Redă',
		pause: 'Pauză',
		hide: 'Ascunde cronologiile',
		show: 'Arată cronologiile',
		speed: 'Minute pe secundă'
	},
	election: {
		title: 'Găsește un moment',
		help: 'Toate condițiile trebuie îndeplinite la locul nașterii. Orele sunt în UTC. Rezultatele arată primul și ultimul minut întreg care corespund.',
		sign: 'Semn zodiacal',
		aspect: 'Aspect planetar',
		motion: 'Mișcare',
		phase: 'Faza Lunii',
		horizon: 'Orizont',
		house: 'Casă în semne întregi',
		above: 'Deasupra orizontului',
		below: 'Sub orizont',
		retro: 'Retrograd',
		direct: 'Mișcare directă',
		waxing: 'În creștere',
		waning: 'În descreștere',
		body: 'Planetă',
		other: 'A doua planetă',
		orb: 'Orb admis',
		condition: 'Condiție',
		remove: 'Elimină',
		add: 'Adaugă o condiție',
		search: 'Caută',
		cancel: 'Anulează',
		empty: 'Niciun minut corespunzător.',
		failure: 'Verifică condițiile și încearcă din nou.',
		more: 'Arată mai mult',
		days: 'Zile',
		start: 'Început',
		limit: 'Căutarea după case în semne întregi este disponibilă până la latitudinea de 60°.',
		results: 'Momente potrivite',
		open: 'Arată cerul'
	},
	directions: {
		sky: 'Cer',
		progressed: 'Progresii secundare',
		arc: 'Arc solar',
		method: 'Metoda hărții',
		progressedInfo:
			'O zi după naștere reprezintă 365,2422 de zile de viață. Unghiurile folosesc ora progresată la locul nașterii.',
		arcInfo:
			'Fiecare punct natal și fiecare cuspidă avansează cu variația longitudinii Soarelui în intervalul progresat.',
		epoch: 'Moment progresat',
		amount: 'Arc solar',
		unknown:
			'Ora nașterii este necunoscută. Pozițiile folosesc o oră estimată. Luna poate schimba semnul. Unghiurile și casele sunt omise.'
	},
	profections: {
		overview: 'Privire de ansamblu asupra perioadelor',
		zoom: 'Scară de timp',
		title: 'Profecții anuale',
		age: 'Vârstă',
		ruler: 'Guvernatorul anului',
		months: 'Profecții lunare',
		cycle: 'Ciclu de 12 ani',
		previous: 'Anul anterior',
		next: 'Anul următor',
		current: 'Anul curent',
		unknown: 'Introdu o oră a nașterii pentru a calcula profecțiile anuale.',
		method: 'La fiecare zi de naștere se avansează cu un semn întreg, pornind de la Ascendent. Anul începe la ora nașterii în UTC. Perioadele lunare îl împart în douăsprezece părți egale.',
		leap: 'În anii fără 29 februarie, perioada începe pe 28 februarie.',
		monthRuler: 'Guvernatorul lunii',
		before: 'Profecțiile încep la naștere.'
	},
	workspace: {
		invalidLink: 'Linkul către hartă nu a putut fi deschis. Introdu din nou datele nașterii.',
		title: 'Spațiul de lucru pentru perioade',
		sample: 'Hartă exemplu',
		edit: 'Editează datele nașterii',
		open: 'Deschide spațiul pentru perioade',
		explorer: 'Exploratorul timpului',
		openExplorer: 'Deschide exploratorul timpului',
		frameError: 'Exploratorul nu a putut fi încărcat. Reîncarcă pagina sau deschide spațiul pentru perioade.'
	},
	headings: {
		chartData: 'Datele hărții',
		toTable: 'Derulează la tabelul cu datele hărții'
	},
	table: {
		calculating: 'se calculează…',
		retrograde: 'retrograd',
		counts: (points: number, aspects: number) =>
			`${points} ${POINTS[plural.select(points)] ?? POINTS.other} · ${aspects} ${ASPECTS[plural.select(aspects)] ?? ASPECTS.other}`,
		hint: 'Atinge numele unei planete sau un aspect pentru o scurtă explicație.',
		inSign: (body: string, sign: string) => `${body} în ${sign}`,
		house: (n: number) => `Casa ${n}`,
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
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Generat pe',
		footer: 'Calcul  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Cod deschis (AGPL-3.0)',
		places: 'Localități: GeoNames (CC BY 4.0)',
		engine: 'Calcule cu',
		siteBy: 'Site creat de',
		bot: 'Bot pe Telegram'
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
		unknownTime:
			'Ora nașterii nu este cunoscută: ignoră casele, Ascendentul și MC-ul, iar Luna consider-o aproximativă.',
		answerIn: 'Răspunde în limba română.'
	},
	topics: {
		personality: 'Personalitate',
		love: 'Iubire și relații',
		work: 'Carieră și menire',
		year: 'Anul care vine'
	},
	signs: [
		'Berbec',
		'Taur',
		'Gemeni',
		'Rac',
		'Leu',
		'Fecioară',
		'Balanță',
		'Scorpion',
		'Săgetător',
		'Capricorn',
		'Vărsător',
		'Pești'
	],
	bodies: {
		sun: 'Soare',
		moon: 'Lună',
		mercury: 'Mercur',
		venus: 'Venus',
		mars: 'Marte',
		jupiter: 'Jupiter',
		saturn: 'Saturn',
		uranus: 'Uranus',
		neptune: 'Neptun',
		pluto: 'Pluto',
		node: 'Nod',
		lilith: 'Lilith',
		chiron: 'Chiron',
		ceres: 'Ceres',
		pallas: 'Pallas',
		juno: 'Juno',
		vesta: 'Vesta',
		fortune: 'Fortuna',
		vertex: 'Vertex',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: { conjunction: 'conjuncție', sextile: 'sextil', square: 'careu', trine: 'trigon', opposition: 'opoziție' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Compară gratuit două hărți natale și vezi ce vă apropie sau vă pune la încercare în iubire, prietenie ori la muncă.',
			title: 'Calculator de sinastrie gratuit: compatibilitate | NatalView',
			description:
				'Calculator gratuit de sinastrie, fără cont: două hărți natale una lângă alta, aspectele dintre voi și o interpretare a compatibilității chiar pe pagină.'
		},
		add: 'Compatibilitate: adaugă a doua persoană',
		firstPerson: 'Prima persoană',
		samePerson: 'Aceste date de naștere sunt identice cu ale primei persoane. Alege altă persoană.',
		secondTitle: 'A doua persoană',
		next: 'Continuă: a doua persoană',
		edit: 'Modifică',
		secondLocal:
			'Harta celei de-a doua persoane se calculează în browserul tău. Nimic nu se salvează pe un server.',
		sameSettings: (s: string) => `Aceleași setări ca la prima hartă: ${s}`,
		show: 'Arată compatibilitatea',
		cancel: 'Anulează',
		blocker: {
			date: 'Introdu data nașterii celei de-a doua persoane.',
			time: 'Introdu ora nașterii celei de-a doua persoane sau bifează „Nu știu ora nașterii”.',
			place: 'Alege locul nașterii celei de-a doua persoane din sugestii.'
		},
		and: (a: string, b: string) => `${a} și ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilitate din link',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${ASPECTS[plural.select(total)] ?? ASPECTS.other} între cele două hărți: ${harmonious} ${HARMONIOUS[plural.select(harmonious)] ?? HARMONIOUS.other}, ${tense} ${TENSE[plural.select(tense)] ?? TENSE.other}, ${conjunctions} ${CONJUNCTIONS[plural.select(conjunctions)] ?? CONJUNCTIONS.other}.`,
		closestHead: 'Cele mai exacte aspecte',
		angles: { asc: 'Ascendentul', mc: 'Mijlocul Cerului' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aBody} (${aLabel ?? 'Tu'}) și ${bBody} (${bLabel ?? 'Tu'}): ${aspect}`,
		noContacts: 'Între aceste hărți nu există aspecte în limitele de orb admise.',
		unknownTime: (label: string) =>
			`${label}: ora nașterii nu este cunoscută, așa că Luna este aproximativă, iar Ascendentul și casele sunt omise.`,
		timeUnknownCell: 'oră necunoscută',
		change: 'Schimbă a doua persoană',
		back: 'Înapoi la o singură hartă',
		privacy: 'Acest link conține datele de naștere ale a două persoane.',
		crossTitle: 'Aspecte între hărți',
		crossCount: (n: number) => `${n} ${ASPECTS[plural.select(n)] ?? ASPECTS.other}`,
		aspect: 'Aspect',
		orb: 'Orb',
		chartDataOf: (label: string) => `Datele hărții · ${label}`,
		linkPartial: 'Nu am putut deschide a doua hartă din acest link.',
		imageTitle: 'Compatibilitate',
		nativeTitle: 'Compatibilitatea noastră'
	},
	pairTopics: {
		love: 'Dragoste și romantism',
		friendship: 'Prietenie',
		work: 'Lucrul împreună'
	},
	aiPair: {
		intro: [
			'Ești un astrolog atent și cu experiență.',
			'Mai jos sunt două hărți natale, Person A și Person B, și aspectele dintre ele. Explică într-un limbaj simplu și cald cum se potrivesc cele două persoane.'
		],
		focus: (topic: string) => `Tema: ${topic}.`,
		guidelinesTitle: 'Indicații:',
		guidelines: [
			'- Tratează astrologia ca pe un instrument de reflecție, nu ca pe o sentință a sorții. Nu spune niciodată că o relație este condamnată sau predestinată.',
			'- Fără sfaturi medicale, juridice sau financiare.',
			'- Începe cu imaginea de ansamblu a fiecăruia (Soare, Lună, Ascendent), apoi treci la cele mai puternice aspecte dintre hărți.',
			'- Menționează contactele concrete pe care se bazează fiecare idee.',
			'- Arată atât punctele forte, cât și fricțiunile, plus cum se poate lucra cu fricțiunile.',
			'- La final, invită la întrebări suplimentare.'
		],
		unknownTime: (who: string) =>
			`Ora nașterii pentru ${who} nu este cunoscută: ignoră casele, Ascendentul și MC-ul lui ${who}, iar Luna lui ${who} consider-o aproximativă.`
	},
	people: {
		title: 'Oamenii mei',
		header: 'Oameni',
		edit: 'Modifică',
		done: 'Gata',
		close: 'Închide',
		save: 'Salvează în Oamenii mei',
		saveAs: 'Salvează ca',
		defaultMe: 'Eu',
		you: 'Tu',
		thisIsMe: 'Sunt eu',
		notMe: 'Nu sunt eu',
		meTag: 'eu',
		local: 'Lista aceasta este salvată doar în acest browser.',
		cancel: 'Anulează',
		saveButton: 'Salvează',
		savedAs: (name: string) => `S-a salvat ca ${name}`,
		getReading: (name: string) => `Obține interpretarea pentru ${name}`,
		openReading: (name: string) => `Deschide interpretarea pentru ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Interpretarea pentru ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Citește despre altă latură a hărții pentru ${name}`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `O altă latură a relației dintre ${pair}`,
		rename: 'Redenumește',
		forget: 'Șterge',
		forgetAsk: (name: string) => `Ștergi „${name}” din lista salvată?`,
		forgetAll: 'Șterge toate persoanele',
		forgetAllAsk: 'Ștergi toate persoanele salvate în acest browser?',
		storage:
			'Salvate doar în acest browser, pe acest dispozitiv. Dacă ștergi datele site-ului din browser, dispar și ele.',
		failed: 'Acest browser nu a permis salvarea. Ferestrele private o blochează adesea.',
		orSomeoneNew: 'sau cineva nou',
		newChart: 'Hartă nouă',
		timeUnknown: 'oră necunoscută'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'Descoperă în harta vedică în ce nakshatra se afla Luna la naștere și ce planetă guvernează perioada dasha de acum.',
			title: 'Hartă vedică gratuită cu interpretare (Jyotish) | NatalView',
			description:
				'Calculator gratuit de hartă natală vedică (Jyotish), fără cont: harta pătrată, nakshatrele, perioada ta actuală (dasha) și o interpretare în cuvinte simple.'
		},
		titleBefore: 'Harta ta,',
		titleAccent: 'în stil vedic.',
		lede: 'Calculator gratuit de hartă natală vedică (Jyotish): zodiacul sideral, harta pătrată, nakshatrele și perioadele vieții tale.',
		style: { label: 'Stilul hărții', north: 'Nord-indian', south: 'Sud-indian' },
		d1: 'Harta natală',
		d9: 'Navamsa (D9)',
		d9Note: 'Harta împărțirii în nouă, citită alături de harta natală ca să arate latura interioară a fiecărei planete.',
		table: {
			graha: 'Planetă',
			sign: 'Semn',
			degree: 'Grad',
			house: 'Casă',
			nakshatra: 'Nakshatra',
			approx: 'circa',
			pada: (n: number) => `pada ${n}`,
			hint: 'Atinge numele unei planete pentru o scurtă explicație.',
			or: (a: string, b: string) => `${a} sau ${b}`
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
			now: 'Perioada ta acum',
			terms: 'perioadă = mahadasha, subperioadă = antardasha',
			timeline: 'Perioadele vieții tale',
			current: 'acum',
			subPeriods: 'Subperioade',
			none: 'Nicio perioadă în curs: ciclul de 120 de ani socotit de la această naștere s-a încheiat.',
			line: (maha: string, antar: string) => `Perioada ${maha}, subperioada ${antar}`,
			until: (name: string, date: string) => `${name} până în ${date}`
		},
		unknown: {
			chandra:
				'Casele sunt numărate de la semnul Lunii (Chandra lagna), pentru că ora nașterii este necunoscută.',
			noHouses: 'În această zi Luna își schimbă semnul, așa că fără ora nașterii harta nu are case.',
			southOnly: 'Afișată în stil sud-indian: cel nord-indian are nevoie de casa 1.',
			noDasha:
				'Perioadele și navamsa au nevoie de ora nașterii: o oră mută datele cu luni întregi. Adaugă ora nașterii ca să le vezi.'
		},
		skipLabel: 'Hartă vedică. Apasă pentru a sări peste animație.',
		sharedChart: 'O hartă vedică distribuită de cineva',
		basis: {
			aspects: (a: string, b: string) => `Aspect: ${a} → ${b}`,
			period: (maha: string, antar: string) => `Perioada ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · harta pătrată și tabelul', textSub: '.txt · hartă, perioade și prompt' },
		share: { nativeTitle: 'Harta mea vedică' },
		image: { title: 'Hartă vedică' },
		ai: {
			intro: [
				'Ești un astrolog vedic atent și cu experiență. Citește harta vedică (Jyotish) de mai jos și',
				'explic-o într-un limbaj simplu și cald, pentru cineva fără cunoștințe de astrologie.'
			],
			guidelines: [
				'- Tratează astrologia ca pe un instrument de autocunoaștere, nu ca pe o predicție a destinului.',
				'- Fără sfaturi medicale, juridice sau financiare. Fără predicții despre moarte, boală sau dezastre.',
				'- Începe cu imaginea de ansamblu (Lagna, semnul Lunii, nakshatra Lunii), apoi treci la temele cele mai puternice și la perioada actuală.',
				'- Menționează pozițiile concrete pe care se bazează fiecare idee.',
				'- La final, invită-mă să pun întrebări suplimentare.'
			],
			unknownTime:
				'Ora nașterii nu este cunoscută: nu există Lagna și nici perioade. Casele, dacă apar, se numără de la Lună.'
		}
	},
	sky: {
		birthChart: 'Harta natală',
		withSky: 'Cu cerul de azi',
		date: 'Data',
		prevDay: 'Ziua anterioară',
		nextDay: 'Ziua următoare',
		play: 'Pornește',
		pause: 'Pauză',
		today: 'Azi',
		yourSky: 'Cerul tău',
		strongest: 'Cele mai puternice în această zi',
		quiet: 'Niciun tranzit mare în această zi. O perioadă liniștită.',
		next12: 'Următoarele 12 luni',
		moon: (sign: string) => `Luna în ${sign}`,
		moonHouse: (sign: string, house: number) => `Luna în ${sign}, în casa ${house} din harta ta`,
		span: (start: string, end: string) => `${start} → ${end}`,
		exact: (day: string) => `exact pe ${day}`,
		wasExact: (day: string) => `a fost exact pe ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} pe ${n}`,
			sextile: (t: string, n: string) => `${t} în sextil cu ${n}`,
			square: (t: string, n: string) => `${t} în careu cu ${n}`,
			trine: (t: string, n: string) => `${t} în trigon cu ${n}`,
			opposition: (t: string, n: string) => `${t} în opoziție cu ${n}`
		},
		natal: {
			sun: 'Soarele tău',
			moon: 'Luna ta',
			mercury: 'Mercurul tău',
			venus: 'Venus a ta',
			mars: 'Marte al tău',
			jupiter: 'Jupiterul tău',
			saturn: 'Saturnul tău',
			asc: 'Ascendentul tău',
			mc: 'Mijlocul Cerului tău'
		},
		theme: {
			jupiter: 'creștere și noroc',
			saturn: 'încercări și structură',
			uranus: 'schimbare bruscă',
			neptune: 'vise și ceață',
			pluto: 'transformare profundă'
		},
		area: {
			sun: 'în identitatea ta',
			moon: 'în emoțiile tale',
			mercury: 'în felul în care gândești și vorbești',
			venus: 'în dragoste și bani',
			mars: 'în energie și furie',
			jupiter: 'în speranțele și convingerile tale',
			saturn: 'în îndatoririle tale',
			asc: 'în felul în care te văd ceilalți',
			mc: 'în carieră și reputație'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'În ansamblu',
		readingToday: 'pentru cerul tău de azi',
		readingOn: (date: string) => `pentru cerul tău din ${date}`,
		viewTitle: (date: string) => `Cerul tău · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: 'Ce linii planetare trec pe lângă orașul tău? Compară locurile care te atrag pe harta ta de astrocartografie.',
			title: 'Astrocartografie gratuită: harta și liniile tale | NatalView',
			description:
				'Calculator gratuit de astrocartografie, fără cont: liniile planetelor tale pe harta lumii, cele mai bune orașe pentru tine și liniile din jurul oricărui oraș.'
		},
		titleBefore: 'Planetele tale,',
		titleAccent: 'pe harta lumii.',
		lede: 'Calculator gratuit de astrocartografie: găsește, lângă liniile planetelor tale, orașele care ți se potrivesc cel mai bine pentru iubire, carieră, casă și nu numai.',
		timeNote: 'Harta are nevoie de ora nașterii: la fiecare 4 minute de eroare, liniile se mută cu circa 100 km.',
		needTime:
			'Harta are nevoie de ora nașterii. Pământul se rotește cu un grad la fiecare patru minute, așa că fără ea liniile ar putea trece oriunde. Adaugă ora, chiar și aproximativă, sau vezi-ți harta natală fără ea.',
		seeChart: 'Vezi harta mea natală fără oră',
		showMap: 'Arată-mi cele mai bune orașe',
		kinds: { asc: 'la răsărit', dsc: 'la apus', mc: 'la MC', ic: 'la IC' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		/** „Venus la răsărit”, „Saturn la nadir”. */
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'Per ansamblu',
			love: 'Iubire',
			career: 'Carieră',
			home: 'Casă și liniște',
			luck: 'Noroc și creștere',
			creative: 'Creativitate'
		},
		themesLabel: 'La ce sunt bune locurile',
		map: {
			label: 'Harta lumii cu liniile planetelor tale și locurile care ți se potrivesc',
			zoomIn: 'Mărește',
			zoomOut: 'Micșorează',
			credit: 'Datele hărții',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Glob',
			flat: 'Hartă plană'
		},
		places: {
			title: 'Locuri care ți se potrivesc',
			sub: 'Țări ordonate după cel mai bun oraș al lor: cu cât liniile tale pentru tema aceasta trec mai aproape, cu atât mai sus.',
			onLine: 'pe o linie',
			km: (km: string) => `${km} km`,
			back: 'Toate locurile',
			why: (city: string) => `De ce ${city}`,
			/** „Venus la zenit, la 60 km est de Moscova”. */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, la ${cityDistance(km, side)}`,
			through: (line: string) => `${line}, chiar prin oraș`,
			also: (list: string) => `Tot în apropiere: ${list}.`
		},
		city: {
			label: 'Verifică un oraș',
			placeholder: 'Oraș, de ex. Lisabona',
			near: 'Linii în apropiere',
			none: 'Nicio linie pe o rază de 700 km de aici.',
			distance: cityDistance,
			strong: 'se simte puternic aici',
			felt: 'se mai simte aici',
			/** "ar fi Balanță": the sign names stay in the nominative. */
			angles: (rising: string, mc: string) => `Aici Ascendentul tău ar fi ${rising}, iar Mijlocul Cerului, ${mc}.`
		},
		download: {
			text: 'Locurile ca text',
			imageSub: 'PNG · harta și locurile tale',
			textSub: '.txt · locurile tale pentru fiecare temă'
		},
		share: { nativeTitle: 'Harta mea astrocartografică' },
		image: { brand: 'Astrocartografie' },
		reading: {
			more: 'Acest oraș pentru altă temă',
			get: 'Obține interpretarea orașului',
			open: 'Deschide interpretarea orașului',
			privacy: {
				claude: 'Harta ta (pozițiile planetelor, niciodată numele tău sau datele de naștere), numele orașului, țara (dacă este cunoscută) și liniile din apropiere sunt trimise către Claude, care scrie interpretarea. NatalView nu stochează aceste date.',
				deepseek:
					'Harta ta (pozițiile planetelor, niciodată numele tău sau datele de naștere), numele orașului, țara (dacă este cunoscută) și liniile din apropiere sunt trimise către DeepSeek, care scrie interpretarea. DeepSeek poate prelucra aceste date în China. NatalView nu le stochează.'
			}
		},
		pair: {
			show: 'Arată locurile pentru voi doi',
			title: 'Locuri pentru voi doi',
			sub: 'Țări după cel mai bun oraș pentru amândoi: aproape de liniile fiecăruia.',
			back: 'Înapoi la harta mea'
		},
		reflect:
			'Pentru autocunoaștere: liniile descriu tendințe pe care astrologii le văd în anumite locuri. Nu sunt sfaturi de a te muta sau de a călători.'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Întrebări frecvente',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Ce *arată* harta ta',
				body: [
					'Harta natală este cerul din minutul și locul nașterii tale: unde se aflau **Soarele, Luna și planetele** printre cele douăsprezece semne și în care dintre cele **douăsprezece case**, domeniile vieții, cade fiecare.',
					'**Ascendentul** este semnul care răsărea la orizontul estic în acel minut. Se schimbă cam la fiecare două ore, de aceea ora nașterii contează. Liniile din interiorul roții sunt **aspectele**, unghiurile dintre planete care arată cum lucrează ele împreună.'
				],
				facts: [
					{ value: '12', label: 'semne zodiacale' },
					{ value: '12', label: 'case, câte una pentru fiecare domeniu al vieții' },
					{ value: '~2', label: 'ore durează un Ascendent' }
				]
			},
			pair: {
				title: 'Cum funcționează *sinastria*',
				body: [
					'Sinastria pune două hărți natale una lângă alta. Contează felul în care **planetele unei persoane** le întâlnesc pe **ale celeilalte**: unghiurile dintre ele, numite aspecte.',
					'Trigoanele și sextilele arată unde lucrurile **curg ușor**, careurile și opozițiile unde vă **ciocniți și creșteți**, iar conjuncțiile unde vă **contopiți**. Interpretarea le citește pentru dragoste, prietenie sau lucrul împreună.'
				],
				facts: [
					{ value: '5', label: 'tipuri de aspecte între hărți' },
					{ value: '3', label: 'teme de interpretare: dragoste, prietenie, muncă' },
					{ value: '0', label: 'date despre voi păstrate pe un server' }
				]
			},
			vedic: {
				title: 'De ce se *mută* semnele',
				body: [
					'Zodiacul occidental începe acolo unde se află Soarele la echinocțiul de primăvară. Acest punct alunecă încet înapoi față de stele, cu circa **un grad la 72 de ani**. Zodiacul vedic rămâne legat de stele, așa că după două mii de ani cele două sunt la circa **24° distanță**.',
					'Așa că o planetă aflată în **primele 24° ale unui semn occidental** cade în harta vedică în semnul dinainte. O planetă aflată mai departe în semn rămâne pe loc. De aceea unele dintre semnele tale se mută și altele nu, și de aceea se mută mereu doar cu un semn înapoi.'
				],
				facts: [
					{ value: '24°', label: 'între zodiacuri azi' },
					{ value: '1°', label: 'în plus la fiecare 72 de ani' },
					{ value: '~80%', label: 'dintre semnele solare se mută cu unul înapoi' }
				]
			},
			astro: {
				title: 'Cum se trasează *liniile*',
				body: [
					'În minutul în care te-ai născut, fiecare planetă **răsărea** în unele locuri de pe Pământ și **apunea** în altele. De-a lungul unui meridian era la **Mijlocul Cerului (MC)**, punctul cel mai înalt al drumului ei zilnic, iar de-a lungul meridianului opus era la **Fundul Cerului (IC)**, punctul cel mai de jos. Unind aceste locuri, obții patru linii pentru fiecare planetă.',
					'Astrologii consideră că un loc **aproape de o linie** aduce în prim-plan temele acelei planete. Pământul se rotește cu un grad la fiecare patru minute, așa că **ora nașterii** hotărăște pe unde trec liniile.'
				],
				facts: [
					{ value: '40', label: 'de linii: câte patru pentru fiecare dintre cele zece planete' },
					{ value: '~100 km', label: 'se mută o linie la o eroare de 4 minute' },
					{ value: '0', label: 'servicii de hărți care văd unde te uiți' }
				]
			}
		},
		natal: [
			{
				q: 'Este NatalView gratuit?',
				a: 'Da. Harta, tabelul complet al pozițiilor și interpretarea de pe această pagină sunt gratuite și nu e nevoie de cont.'
			},
			{
				q: 'Am nevoie de ora exactă a nașterii?',
				a: 'Pentru Ascendent și case, da: Ascendentul se schimbă cam la fiecare două ore. Fără oră primești totuși fiecare planetă în semnul ei; doar bifează „Nu știu ora nașterii”.'
			},
			{
				q: 'Ce zodiac și ce sistem de case folosește?',
				a: 'Zodiacul tropical și casele Placidus, ca la majoritatea astrologilor occidentali. În Setări poți trece la zodiacul sideral sau la alt sistem de case, de exemplu semne întregi, Koch sau case egale.'
			},
			{
				q: 'Cât de exactă este harta?',
				a: 'Calculăm pozițiile planetelor și casele cu Sizuste Ephemeris. Ținem cont de ora și locul nașterii, de fusul orar și de ora de vară din acea zi.'
			},
			{
				q: 'Datele mele de naștere sunt stocate?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'Cum funcționează aici compatibilitatea?',
				a: 'Ambele hărți natale sunt calculate și puse una lângă alta. Aspectele dintre planetele unei persoane și cele ale celeilalte arată unde vă înțelegeți ușor și unde apar frecări, așa cum citesc astrologii sinastria.'
			},
			{
				q: 'E nevoie de ora exactă a nașterii pentru ambele persoane?',
				a: 'Ajută, dar nu e obligatoriu. Fără oră, Ascendentul și casele acelei persoane sunt lăsate deoparte, dar planetele se compară în continuare.'
			},
			{
				q: 'Este gratuit?',
				a: 'Da. Ambele hărți, tabelul aspectelor dintre ele și interpretarea de pe această pagină sunt gratuite, fără cont.'
			},
			{
				q: 'Se stochează ceva?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'Care dintre ele e corect?',
				a: 'Amândouă, pentru ceea ce măsoară. Zodiacul occidental urmează anotimpurile, cel vedic urmează stelele. Astrologia occidentală îl citește pe primul, Jyotish l-a citit dintotdeauna pe al doilea.'
			},
			{
				q: 'Am nevoie de ora nașterii?',
				a: 'Da, pentru Ascendent, navamsa și perioadele dasha ai nevoie de oră. Fără oră, dacă o planetă își schimbă semnul în ziua aceea, îți arătăm semnele posibile. Când ora nașterii nu se cunoaște, casele se numără de la semnul Lunii (Chandra lagna) doar dacă Luna rămâne în același semn toată ziua.'
			},
			{
				q: 'De ce mi se mută Soarele, dar nu și Ascendentul?',
				a: 'Un punct se mută doar dacă se află în primele 24° ale semnului său occidental. Punctele tale stau la grade diferite, așa că pot ajunge în locuri diferite.'
			},
			{
				q: 'Se stochează ceva?',
				a: chartPrivacy
			},
			{
				q: 'Ce ayanamsa și ce case folosește?',
				a: 'Ayanamsa Lahiri, cea mai folosită în India, și casele pe semne întregi, ca în Jyotish-ul clasic.'
			},
			{
				q: 'Ce sunt perioadele (dasha)?',
				a: 'Sistemul Vimshottari dasha împarte viața în perioade, fiecare guvernată de o planetă. Pagina arată perioada în care te afli acum, subperioada ei și când se încheie acea subperioadă.'
			}
		],
		astro: [
			{
				q: 'Ce este astrocartografia?',
				a: 'Este harta ta natală așezată pe harta lumii. Liniile arată unde fiecare planetă răsărea, apunea, era la Mijlocul Cerului (MC) sau, de-a lungul meridianului opus, la Fundul Cerului (IC) în minutul nașterii tale. Astrologii o folosesc când se gândesc unde să locuiască, să lucreze sau să călătorească.'
			},
			{
				q: 'Am nevoie de ora exactă a nașterii?',
				a: 'Da. Pământul se rotește cu un grad la fiecare patru minute, așa că o eroare de 4 minute mută fiecare linie cu circa 100 km la ecuator. Fără oră nu există hartă.'
			},
			{
				q: 'Cât de aproape trebuie să fie o linie ca să conteze?',
				a: 'Până la circa 300 km, o linie este de obicei considerată puternică, iar până la circa 700 km se mai simte. Mai departe de atât nu mai apare în lista unui oraș.'
			},
			{
				q: 'Ar trebui să mă mut din cauza unei linii?',
				a: 'Nu. Liniile descriu tendințe pe care astrologii le văd în anumite locuri și sunt pentru autocunoaștere. O mutare depinde de mult mai multe lucruri decât o hartă.'
			},
			{
				q: 'Se trimite ceva undeva?',
				a: 'Folosim Claude acolo unde este disponibil și DeepSeek în celelalte regiuni. Pentru interpretarea unui oraș, îi trimitem furnizorului de IA orașul ales, țara (dacă este cunoscută), liniile din apropiere și pozițiile calculate din harta ta astrală, fără numele sau datele nașterii tale. Harta lumii este desenată în browserul tău. Oricine are linkul unei hărți distribuite poate vedea datele nașterii pe care le conține.'
			}
		]
	}
};

export default ro;
