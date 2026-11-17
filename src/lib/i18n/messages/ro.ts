import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered', 'pair.aspect', 'pair.orb', 'reading.orb',
	'bodies.venus', 'bodies.jupiter', 'bodies.saturn', 'bodies.uranus', 'bodies.pluto',
	'bodies.lilith', 'bodies.chiron', 'bodies.vertex', 'signs[9]',
	'form.zodiac', 'form.tropical', 'table.modes.fixed', 'table.modes.mutable', 'table.separatingShort', 'share.incognito',
	'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada',
];

/** Romanian counts: 1 punct, 2–19 puncte, 20 de puncte (Intl: one, few, other). */
const plural = new Intl.PluralRules('ro');
const POINTS: Record<string, string> = { one: 'punct', few: 'puncte', other: 'de puncte' };
const ASPECTS: Record<string, string> = { one: 'aspect', few: 'aspecte', other: 'de aspecte' };
const HARMONIOUS: Record<string, string> = { one: 'armonios', few: 'armonioase', other: 'de armonioase' };
const TENSE: Record<string, string> = { one: 'tensionat', few: 'tensionate', other: 'de tensionate' };
const CONJUNCTIONS: Record<string, string> = { one: 'conjuncție', few: 'conjuncții', other: 'de conjuncții' };

const ro: Messages = {
	head: {
		title: 'NatalView: harta ta natală exactă, gratuită și gata pentru AI',
		description: 'Harta ta natală exactă, gratuit și fără cont. Conectează-te pentru o interpretare sau pentru a descărca harta pentru asistentul tău AI.'
	},
	hero: {
		titleBefore: 'Cerul',
		titleAccent: 'în clipa',
		titleAfter: 'în care ai venit pe lume.',
		lede: 'Harta ta exactă, gratuit. Conectează-te pentru o interpretare chiar aici sau ia textul pentru asistentul tău AI.',
		pairTitleBefore: 'Două ceruri,',
		pairTitleAccent: 'alături.',
		pairLede: 'Tu și cineva la care ții: vezi unde se întâlnesc hărțile voastre.'
	},
	home: {
		tabsLabel: 'Hartă natală, compatibilitate sau hartă vedică',
		single: 'Natală',
		pair: 'Cuplu',
		vedic: 'Vedică',
		singleFull: 'Hartă natală',
		pairFull: 'Compatibilitate',
		vedicFull: 'Hartă vedică (Jyotish)'
	},
	header: {
		tagline: 'Hartă gratuită. Cod deschis.',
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
		privacy: 'Calculat în browserul tău. Se păstrează doar dacă te conectezi și o salvezi.'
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
		unknownTime: 'Ora nașterii este necunoscută: poziția Lunii poate varia cu până la 7°, iar casele și Ascendentul sunt ascunse.',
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
		incognito: 'Incognito',
		incognitoHint: 'Fără link, fără data, ora și locul nașterii',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Modul incognito este activ'
	},
	deep: {
		title: 'Interpretare amplă',
		body: 'În curând. Verificăm dacă oamenii își doresc asta. Nu ți s-a perceput nicio plată.',
		hint: 'Până atunci, „Obține interpretarea” îți scrie o interpretare chiar aici.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Obține interpretarea',
		open: 'Deschide interpretarea',
		getPair: 'Obține interpretarea compatibilității',
		openPair: 'Deschide interpretarea compatibilității',
		sub: (topic: string) => `scrisă aici, doar pentru tine: ${topic}`,
		privacy: 'Harta ta (pozițiile planetelor, niciodată numele tău) este trimisă către Claude de la Anthropic, care scrie interpretarea. Nu este folosită pentru antrenare, iar noi nu păstrăm nici harta, nici interpretarea.',
		title: (topic: string) => `Interpretarea ta · ${topic}`,
		titlePair: (topic: string) => `Compatibilitatea voastră · ${topic}`,
		close: 'Închide',
		notice: 'Nu păstrăm interpretarea ta. Dacă părăsești sau reîncarci pagina, dispare, așa că salveaz-o înainte să pleci.',
		writing: 'Îți scriem interpretarea…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Privim Soarele, Luna și planetele…', 'Citim aspectele dintre planete…', 'Vedem cum se sprijină planetele între ele…', 'Observăm unde trag în direcții diferite…', 'Căutăm temele cele mai puternice…'],
		strengths: 'Puncte forte',
		watchOut: 'Puncte de atenție',
		summary: 'Pe scurt',
		disclaimer: 'O hartă natală este un limbaj simbolic pentru reflecție, nu o sentință a destinului.',
		keep: 'Interpretarea aceasta nu este salvată nicăieri. Păstreaz-o:',
		copy: 'Copiază textul',
		copied: 'Copiat',
		save: 'Salvează ca .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copiază',
		saveShort: 'Salvează',
		more: 'Citește despre altă latură a hărții tale',
		morePair: 'O altă latură a relației voastre',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Dacă această interpretare ți-a folosit:',
		busy: 'Ai primit deja multe interpretări. Revino puțin mai târziu.',
		unavailable: 'Interpretările se odihnesc acum. Încearcă din nou mai târziu.',
		stopped: 'Interpretarea s-a oprit prea devreme.',
		retry: 'Încearcă din nou',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'Aceasta a fost interpretarea scurtă. Planul o are pe cea completă.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: '3 interpretări scurte pe zi. Mâine sunt altele, sau toate cu planul.',
		limitPlan: '30 de interpretări pe zi. Mâine sunt altele.',
		orb: (orb: string) => `orb ${orb}`,
		house: (n: number) => `casa ${n}`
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
		footer: 'Calculat cu Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Cod deschis (AGPL-3.0)',
		engine: 'Calculat cu Swiss Ephemeris',
		places: 'Localități: GeoNames (CC BY 4.0)',
		purpose: 'Pentru divertisment și autocunoaștere',
		privacy: 'Confidențialitate',
		/** The link to the terms page. */
		terms: 'Termeni'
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
	aspects: { conjunction: 'conjuncție', sextile: 'sextil', square: 'careu', trine: 'trigon', opposition: 'opoziție' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibilitate după data nașterii: sinastrie gratuită pentru doi | NatalView',
			description: 'Compară gratuit două hărți natale, fără cont: ambele roți una lângă alta și aspectele dintre voi.'
		},
		add: 'Compatibilitate: adaugă a doua persoană',
		firstPerson: 'Prima persoană',
		secondTitle: 'A doua persoană',
		next: 'Continuă: a doua persoană',
		edit: 'Modifică',
		secondLocal: 'Harta celei de-a doua persoane se calculează în browserul tău. Se păstrează doar dacă te conectezi și o salvezi.',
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
			`${total} ${ASPECTS[plural.select(total)] ?? ASPECTS.other} între hărțile voastre: ${harmonious} ${HARMONIOUS[plural.select(harmonious)] ?? HARMONIOUS.other}, ${tense} ${TENSE[plural.select(tense)] ?? TENSE.other}, ${conjunctions} ${CONJUNCTIONS[plural.select(conjunctions)] ?? CONJUNCTIONS.other}.`,
		closest: (list: string) => `Cele mai exacte: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) și ${bBody} (${bLabel}): ${aspect}`,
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
		local: 'Se salvează în contul tău, criptată.',
		cancel: 'Anulează',
		saveButton: 'Salvează',
		savedAs: (name: string) => `S-a salvat ca ${name}`,
		getReading: (name: string) => `Obține interpretarea pentru ${name}`,
		openReading: (name: string) => `Deschide interpretarea pentru ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Interpretarea pentru ${name} · ${topic}`,
		rename: 'Redenumește',
		forget: 'Uită',
		forgetAsk: (name: string) => `Uiți de ${name}?`,
		forgetAll: 'Uită toate persoanele',
		forgetAllAsk: 'Uiți toate persoanele din Oamenii mei?',
		storage: 'Salvate în contul tău, criptate, pe orice dispozitiv pe care te conectezi.',
		failed: 'Nu s-a putut salva. Verifică conexiunea și încearcă din nou.',
		orSomeoneNew: 'sau cineva nou',
		newChart: 'Hartă nouă',
		timeUnknown: 'oră necunoscută'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Conectează-te',
		title: 'Conectează-te la NatalView',
		lede: 'Hărțile tale pe toate dispozitivele. Gratuit, fără parolă.',
		email: 'E-mail',
		sendCode: 'Trimite-mi un cod',
		/** Between the email button and Google. */
		or: 'sau',
		google: 'Continuă cu Google',
		codeTitle: 'Verifică-ți e-mailul',
		codeSent: (email: string) => `Am trimis un cod de 6 cifre la ${email}.`,
		code: 'Cod',
		/** The button under the code field. */
		verify: 'Conectează-te',
		resend: 'Trimite un cod nou',
		resendIn: (s: number) => `Cod nou în ${s} s`,
		otherEmail: 'Folosește alt e-mail',
		errors: {
			email: 'Nu pare a fi o adresă de e-mail.',
			code: 'Codul nu se potrivește. Încearcă din nou.',
			expired: 'Codul a expirat. Cere unul nou.',
			unavailable: 'Conectarea prin e-mail nu este disponibilă acum.',
			network: 'Nu există conexiune. Încearcă din nou.',
			'too-many': 'Prea multe încercări. Așteaptă un minut și cere un cod nou.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'Prima dată aici? Aceiași pași îți creează contul gratuit. Hărțile tale sunt stocate criptat.',
		privacy: 'Confidențialitate',
		signedInAs: (email: string) => `Contul tău: ${email}`,
		signOut: 'Deconectează-te',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Conectează-te ca să păstrezi aceste hărți pe toate dispozitivele.',
		deleteAccount: 'Șterge contul',
		deleteAsk: 'Ștergi contul și toate hărțile salvate? Nu se poate anula.',
		deleteConfirm: 'Șterge',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Pentru siguranță, conectează-te din nou, apoi șterge contul.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Conectează-te ca să salvezi hărți în Oamenii mei.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Conectează-te ca să-ți citești harta. Este gratuit.',
		readPlanNeedsAccount: 'Mai întâi conectează-te. Interpretările pentru cuplu, cer și harta vedică fac parte din planul lunar.',
		textNeedsAccount: 'Conectează-te ca să descarci textul pentru AI. Este gratuit.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Nu ți-am putut încărca hărțile. Verifică conexiunea și reîncarcă pagina.',
		signOutFailed: 'Nu te-am putut deconecta. Verifică conexiunea și încearcă din nou.',
		empty: 'Încă n-ai salvat pe nimeni. Fă o hartă și salveaz-o aici.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Fiecare interpretare, completă',
			/** The price keeps its figure; the words around it are the language's. */
			price: '$4.99 pe lună',
			line1: 'Fiecare interpretare completă: harta ta pe teme, un cuplu, cerul în orice zi, harta vedică',
			line2: 'Până la 30 de interpretări pe zi',
			line3: 'Anulezi oricând',
			reasonPlan: 'Interpretarea completă face parte din planul lunar.',
			reasonLimit: 'Interpretările de azi s-au terminat. Planul are până la 30 pe zi.',
			get: 'Ia planul',
			fine: 'Plată prin Stripe și Link. La plată se poate adăuga taxă.',
			terms: 'Termeni',
			unavailable: 'Plățile nu sunt disponibile acum. Încearcă mai târziu.',
			failed: 'Nu am putut începe plata. Verifică conexiunea și încearcă din nou.',
			free: 'Cont gratuit',
			getMonthly: 'Ia planul lunar',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Plan lunar · se reînnoiește ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Plan lunar · până la ${date}`,
			manage: 'Gestionează',
			on: 'Planul tău lunar este activ.',
			dismiss: 'Închide'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Hartă vedică (Jyotish): hartă natală gratuită cu nakshatre și dasha | NatalView',
			description: 'Harta ta natală vedică, gratuit și fără cont: harta pătrată, nakshatrele și perioada ta actuală.'
		},
		titleBefore: 'Harta ta,',
		titleAccent: 'în stil vedic.',
		lede: 'Jyotish, numită și astrologie vedică: zodiacul sideral, harta pătrată, nakshatrele și perioadele vieții tale.',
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
			or: (a: string, b: string) => `${a} sau ${b}`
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
			chandra: 'Casele sunt numărate de la semnul Lunii (Chandra lagna), pentru că ora nașterii este necunoscută.',
			noHouses: 'În această zi Luna își schimbă semnul, așa că fără ora nașterii harta nu are case.',
			southOnly: 'Afișată în stil sud-indian: cel nord-indian are nevoie de casa 1.',
			noDasha: 'Perioadele și navamsa au nevoie de ora nașterii: o oră mută datele cu luni întregi. Adaugă ora nașterii ca să le vezi.'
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
			unknownTime: 'Ora nașterii nu este cunoscută: nu există Lagna și nici perioade. Casele, dacă apar, se numără de la Lună.'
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
			sun: 'Soarele tău', moon: 'Luna ta', mercury: 'Mercurul tău', venus: 'Venus a ta', mars: 'Marte al tău',
			jupiter: 'Jupiterul tău', saturn: 'Saturnul tău', asc: 'Ascendentul tău', mc: 'Mijlocul Cerului tău'
		},
		theme: { jupiter: 'creștere și noroc', saturn: 'încercări și structură', uranus: 'schimbare bruscă', neptune: 'vise și ceață', pluto: 'transformare profundă' },
		area: {
			sun: 'în identitatea ta', moon: 'în emoțiile tale', mercury: 'în felul în care gândești și vorbești', venus: 'în dragoste și bani', mars: 'în energie și furie',
			jupiter: 'în speranțele și convingerile tale', saturn: 'în îndatoririle tale', asc: 'în felul în care te văd ceilalți', mc: 'în carieră și reputație'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'În ansamblu',
		readingToday: 'pentru cerul tău de azi',
		readingOn: (date: string) => `pentru cerul tău din ${date}`,
		viewTitle: (date: string) => `Cerul tău · ${date}`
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
					{ value: '0', label: 'date de naștere trimise către AI' }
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
			}
		},
		natal: [
			{ q: 'Este NatalView gratuit?', a: 'Harta și tabelul complet al pozițiilor sunt gratuite, fără cont. Un cont gratuit îți salvează hărțile, scrie interpretări scurte (3 pe zi) și dă textul pentru AI. Planul lunar, $4.99 pe lună, are fiecare interpretare completă.' },
			{ q: 'Am nevoie de ora exactă a nașterii?', a: 'Pentru Ascendent și case, da: Ascendentul se schimbă cam la fiecare două ore. Fără oră primești totuși fiecare planetă în semnul ei; doar bifează „Nu știu ora nașterii”.' },
			{ q: 'Ce zodiac și ce sistem de case folosește?', a: 'Zodiacul tropical și casele Placidus, ca la majoritatea astrologilor occidentali. În Setări poți trece la zodiacul sideral sau la alt sistem de case, de exemplu semne întregi, Koch sau case egale.' },
			{ q: 'Cât de exactă este harta?', a: 'Pozițiile provin din Swiss Ephemeris, aceleași date pe care le folosesc programele profesionale de astrologie, pentru minutul și locul exact al nașterii tale, cu fusul orar și ora de vară din acea zi.' },
			{ q: 'Datele mele de naștere sunt stocate?', a: 'Doar dacă le salvezi în Oamenii mei: atunci se păstrează criptate în contul tău. Altfel, harta ta se calculează în browserul tău, iar data, ora, locul nașterii și numele tău nu ies niciodată din el. O interpretare trimite doar harta calculată și nu se păstrează nimic.' }
		],
		pair: [
			{ q: 'Cum funcționează aici compatibilitatea?', a: 'Ambele hărți natale sunt calculate și puse una lângă alta. Aspectele dintre planetele unei persoane și cele ale celeilalte arată unde vă înțelegeți ușor și unde apar frecări, așa cum citesc astrologii sinastria.' },
			{ q: 'E nevoie de ora exactă a nașterii pentru ambele persoane?', a: 'Ajută, dar nu e obligatoriu. Fără oră, Ascendentul și casele acelei persoane sunt lăsate deoparte, dar planetele se compară în continuare.' },
			{ q: 'Este gratuit?', a: 'Ambele hărți și tabelul aspectelor dintre ele sunt gratuite, fără cont. Interpretarea completă a compatibilității face parte din planul lunar, $4.99 pe lună.' },
			{ q: 'Se stochează ceva?', a: 'Doar ce salvezi în Oamenii mei, criptat în contul tău. Altfel, ambele hărți se calculează în browserul tău și nimic despre vreuna dintre persoane nu se salvează pe un server. O interpretare trimite doar hărțile calculate și nu se păstrează nimic.' }
		],
		vedic: [
			{ q: 'Care dintre ele e corect?', a: 'Amândouă, pentru ceea ce măsoară. Zodiacul occidental urmează anotimpurile, cel vedic urmează stelele. Astrologia occidentală îl citește pe primul, Jyotish l-a citit dintotdeauna pe al doilea.' },
			{ q: 'Am nevoie de ora nașterii?', a: 'Pentru Ascendent, da: se schimbă cam la fiecare două ore. Soarele nu are nevoie de ea, iar Luna doar rareori, în ziua în care își schimbă semnul. Fără oră, casele se numără de la semnul Lunii (Chandra lagna).' },
			{ q: 'De ce mi se mută Soarele, dar nu și Ascendentul?', a: 'Un punct se mută doar dacă se află în primele 24° ale semnului său occidental. Punctele tale stau la grade diferite, așa că pot ajunge în locuri diferite.' },
			{ q: 'Se stochează ceva?', a: 'Doar ce salvezi în Oamenii mei, criptat în contul tău. Altfel, harta ta se calculează în browserul tău, iar datele tale de naștere nu ies niciodată din el. O interpretare trimite doar harta calculată și nu se păstrează nimic.' },
			{ q: 'Ce ayanamsa și ce case folosește?', a: 'Ayanamsa Lahiri, cea mai folosită în India, și casele pe semne întregi, ca în Jyotish-ul clasic.' },
			{ q: 'Ce sunt perioadele (dasha)?', a: 'Sistemul Vimshottari dasha împarte viața în perioade, fiecare guvernată de o planetă. Pagina arată perioada în care te afli acum, subperioada ei și când se încheie acea subperioadă.' }
		]
	}
};

export default ro;
