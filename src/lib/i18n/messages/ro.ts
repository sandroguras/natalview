import type { BigPointId, BigThreeSummary } from '$lib/bigthree/bigThree';
import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered', 'pair.aspect', 'pair.orb', 'reading.orb',
	'bodies.venus', 'bodies.jupiter', 'bodies.saturn', 'bodies.uranus', 'bodies.pluto',
	'bodies.lilith', 'bodies.chiron', 'bodies.vertex', 'signs[9]',
	'form.zodiac', 'form.tropical', 'table.modes.fixed', 'table.modes.mutable', 'table.separatingShort', 'share.incognito',
	'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada', 'bigThree.vedic'
];

/** Romanian counts: 1 punct, 2–19 puncte, 20 de puncte (Intl: one, few, other). */
const plural = new Intl.PluralRules('ro');
const POINTS: Record<string, string> = { one: 'punct', few: 'puncte', other: 'de puncte' };
const ASPECTS: Record<string, string> = { one: 'aspect', few: 'aspecte', other: 'de aspecte' };
const HARMONIOUS: Record<string, string> = { one: 'armonios', few: 'armonioase', other: 'de armonioase' };
const TENSE: Record<string, string> = { one: 'tensionat', few: 'tensionate', other: 'de tensionate' };
const CONJUNCTIONS: Record<string, string> = { one: 'conjuncție', few: 'conjuncții', other: 'de conjuncții' };

/** The Big three points with «tău/ta» and, for someone else's chart, without it. */
const BIG_POINTS: Record<BigPointId, { own: string; shared: string }> = {
	sun: { own: 'Soarele tău', shared: 'Soarele' },
	moon: { own: 'Luna ta', shared: 'Luna' },
	asc: { own: 'Ascendentul tău', shared: 'Ascendentul' }
};
/** "a", "a și b", "a, b și c". */
const siList = (xs: string[]) => (xs.length < 3 ? xs.join(' și ') : `${xs.slice(0, -1).join(', ')} și ${xs[xs.length - 1]}`);

/** What the Big three page says over the rows: the headline (*starred* words in gold) and the sentence under it. */
function bigThreeSummary(s: BigThreeSummary & { shared: boolean; signs: Record<BigPointId, string> }): { verdict: string; detail: string } {
	const the = (id: BigPointId) => (s.shared ? BIG_POINTS[id].shared : BIG_POINTS[id].own);
	const list = (ids: BigPointId[]) => siList(ids.map(the));
	const verb = (ids: BigPointId[], one: string, many: string) => (ids.length === 1 ? one : many);
	// The count speaks of «semne» (neuter): unul, două, toate trei.
	const yours = s.shared ? '' : ' ale tale';
	let verdict: string;
	if (s.timeKnown) {
		const n = s.moved.length;
		verdict = n === 0 ? `Cele trei semne${yours} *rămân pe loc.*` : n === 3 ? 'Toate cele trei semne *se mută.*'
			: `${n === 2 ? 'Două' : 'Unul'} dintre cele trei semne${yours} *se mută.*`;
	} else if (s.moved.length === 2) verdict = `Atât ${the('sun')}, cât și ${the('moon')} *se mută.*`;
	else if (s.stayed.length === 2) verdict = `${list(s.stayed)} *rămân pe loc.*`;
	else if (s.moved.length === 1) verdict = `${list(s.moved)} *se mută.*`;
	else if (s.stayed.length === 1) verdict = `${list(s.stayed)} *rămâne pe loc.*`;
	else verdict = `${list(s.depends)} *depind de ora nașterii.*`;

	const parts: string[] = [];
	if (s.moved.length) parts.push(`În harta vedică, ${list(s.moved)} ${verb(s.moved, 'cade', 'cad')} în semnul dinainte.`);
	if (s.stayed.length) {
		const [first, ...rest] = s.stayed;
		if (s.stayed.every((id) => s.signs[id] === s.signs[first])) {
			parts.push(`${list(s.stayed)} ${verb(s.stayed, 'rămâne', 'rămân')} în ${s.signs[first]}.`);
		} else {
			// «Luna ta rămâne în Pești, iar Ascendentul tău în Scorpion.» / «Soarele tău rămâne în Leu, Luna ta în Pești, iar Ascendentul tău în Scorpion.»
			const items = [`${the(first)} rămâne în ${s.signs[first]}`, ...rest.map((id) => `${the(id)} în ${s.signs[id]}`)];
			parts.push(`${items.slice(0, -1).join(', ')}, iar ${items[items.length - 1]}.`);
		}
	}
	if (s.depends.length) parts.push(`${list(s.depends)} ${verb(s.depends, 'depinde', 'depind')} de ora nașterii.`);
	if (!s.timeKnown) parts.push(s.shared ? 'Fără ora nașterii nu există Ascendent.' : 'Adaugă ora nașterii ca să-ți vezi Ascendentul.');
	return { verdict, detail: parts.join(' ') };
}

const ro: Messages = {
	head: {
		title: 'NatalView: harta ta natală exactă, gratuită și gata pentru AI',
		description: 'Harta ta natală exactă, gratuit și fără cont. Primește o interpretare gratuită chiar aici sau descarc-o pentru asistentul tău AI.'
	},
	hero: {
		titleBefore: 'Cerul',
		titleAccent: 'în clipa',
		titleAfter: 'în care ai venit pe lume.',
		lede: 'Harta ta exactă, cu o interpretare gratuită chiar aici. Sau descarc-o pentru asistentul tău AI.',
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
		hint: 'Până atunci, „Obține interpretarea” îți scrie gratuit o interpretare chiar aici.'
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
		tipLead: 'Interpretările de aici sunt gratuite. Dacă aceasta ți-a folosit:',
		busy: 'Ai primit deja multe interpretări. Revino puțin mai târziu.',
		unavailable: 'Interpretările se odihnesc acum. Încearcă din nou mai târziu.',
		stopped: 'Interpretarea s-a oprit prea devreme.',
		retry: 'Încearcă din nou',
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
		bigThree: 'Calculator big three'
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
			description: 'Compară gratuit două hărți natale, fără cont: ambele roți una lângă alta, aspectele dintre voi și o interpretare scrisă chiar pe pagină.'
		},
		add: 'Compatibilitate: adaugă a doua persoană',
		firstPerson: 'Prima persoană',
		secondTitle: 'A doua persoană',
		next: 'Continuă: a doua persoană',
		edit: 'Modifică',
		secondLocal: 'Harta celei de-a doua persoane se calculează în browserul tău. Nimic nu se salvează pe un server.',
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
		local: 'Salvat doar în acest browser. Nimic nu ajunge pe un server.',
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
		forgetAllAsk: 'Uiți toate persoanele salvate în acest browser?',
		storage: 'Salvate doar în acest browser, pe acest dispozitiv. Dacă ștergi datele site-ului din browser, dispar și ele.',
		failed: 'Acest browser nu a permis salvarea. Ferestrele private o blochează adesea.',
		orSomeoneNew: 'sau cineva nou',
		newChart: 'Hartă nouă',
		timeUnknown: 'oră necunoscută'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Hartă vedică (Jyotish): hartă natală gratuită cu nakshatre și dasha | NatalView',
			description: 'Harta ta natală vedică, gratuit și fără cont: harta pătrată, nakshatrele, perioada ta actuală și o interpretare scrisă chiar pe pagină.'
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
	/** The Big three page (/big-three/): Sun, Moon and rising in the Western and the Vedic zodiac, side by side. */
	bigThree: {
		head: {
			title: 'Big three: Soare, Lună și Ascendent în ambele zodiacuri | NatalView',
			description: 'Soarele, Luna și Ascendentul tău în zodiacul occidental și în cel vedic, unul lângă altul. Gratuit, fără cont, calculat în browserul tău.'
		},
		eyebrow: 'Calculator big three',
		titleBefore: 'Cei trei mari ai tăi,',
		titleAccent: 'în ambele ceruri.',
		lede: 'Soare, Lună și Ascendent în zodiacul occidental și în cel vedic, unul lângă altul. La cei mai mulți, cel puțin un semn se mută.',
		submit: 'Arată-mi semnele',
		western: 'Occidental',
		vedic: 'Vedic',
		points: { sun: 'Soare', moon: 'Lună', asc: 'Ascendent' },
		needsTime: 'Necesită ora nașterii',
		or: 'sau',
		timeUnknown: 'ora necunoscută',
		sharedEyebrow: 'Un big three distribuit de cineva',
		wheel: {
			label: 'Zodiacul occidental în exterior și cel vedic în interior, la circa 24 de grade unul de altul',
			western: 'Occidental (tropical)',
			vedic: 'Vedic (sideral)',
			captionForm: 'În exterior zodiacul occidental, în interior cel vedic. Sunt la circa 24° distanță, așa că unele puncte cad în semnul dinainte.',
			captionResult: 'Fiecare linie este unul dintre punctele tale. Stă într-un singur loc pe cer: diferă doar grila de semne din jurul lui.'
		},
		actions: {
			share: 'Distribuie semnele mele',
			natal: 'Harta natală completă',
			vedic: 'Harta vedică',
			again: 'Încearcă alte date de naștere',
			own: 'Află-ți semnele',
			copied: 'Link copiat'
		},
		summary: bigThreeSummary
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
					{ value: '0', label: 'date despre voi păstrate pe un server' }
				]
			},
			bigThree: {
				title: 'Ce sunt *cei trei mari*',
				body: [
					'**Soarele** tău este esența ta, **Luna** viața ta interioară și emoțională, iar **Ascendentul** felul în care întâmpini lumea. Împreună spun despre tine mult mai mult decât semnul solar singur.',
					'**Zodiacul vedic** stă cu circa **24° în urma** celui occidental. Un punct de la începutul semnului său occidental ajunge în semnul dinainte, iar unul aflat mai departe în semn rămâne pe loc. De aceea cele două coloane pot diferi.'
				],
				facts: [
					{ value: '3', label: 'puncte care te descriu cel mai bine' },
					{ value: '~2', label: 'ore până se schimbă Ascendentul' },
					{ value: '2½', label: 'zile stă Luna în fiecare semn' }
				]
			},
			vedic: {
				title:'De ce se *mută* semnele',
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
			{ q: 'Este NatalView gratuit?', a: 'Da. Harta, tabelul complet al pozițiilor și interpretarea de pe această pagină sunt gratuite și nu e nevoie de cont.' },
			{ q: 'Am nevoie de ora exactă a nașterii?', a: 'Pentru Ascendent și case, da: Ascendentul se schimbă cam la fiecare două ore. Fără oră primești totuși fiecare planetă în semnul ei; doar bifează „Nu știu ora nașterii”.' },
			{ q: 'Ce zodiac și ce sistem de case folosește?', a: 'Zodiacul tropical și casele Placidus, ca la majoritatea astrologilor occidentali. În Setări poți trece la zodiacul sideral sau la alt sistem de case, de exemplu semne întregi, Koch sau case egale.' },
			{ q: 'Cât de exactă este harta?', a: 'Pozițiile provin din Swiss Ephemeris, aceleași date pe care le folosesc programele profesionale de astrologie, pentru minutul și locul exact al nașterii tale, cu fusul orar și ora de vară din acea zi.' },
			{ q: 'Datele mele de naștere sunt stocate?', a: 'Nu. Harta ta se calculează în browserul tău, iar data, ora, locul nașterii și numele tău nu ies niciodată din el. O interpretare trimite doar harta calculată și nu se păstrează nimic.' }
		],
		pair: [
			{ q: 'Cum funcționează aici compatibilitatea?', a: 'Ambele hărți natale sunt calculate și puse una lângă alta. Aspectele dintre planetele unei persoane și cele ale celeilalte arată unde vă înțelegeți ușor și unde apar frecări, așa cum citesc astrologii sinastria.' },
			{ q: 'E nevoie de ora exactă a nașterii pentru ambele persoane?', a: 'Ajută, dar nu e obligatoriu. Fără oră, Ascendentul și casele acelei persoane sunt lăsate deoparte, dar planetele se compară în continuare.' },
			{ q: 'Este gratuit?', a: 'Da. Ambele hărți, tabelul aspectelor dintre ele și interpretarea de pe această pagină sunt gratuite, fără cont.' },
			{ q: 'Se stochează ceva?', a: 'Nu. Ambele hărți se calculează în browserul tău și nimic despre vreuna dintre persoane nu se salvează pe un server. O interpretare trimite doar hărțile calculate și nu se păstrează nimic.' }
		],
		bigThree: [
			{ q: 'Ce înseamnă big three?', a: 'Soarele, Luna și Ascendentul tău: cele trei puncte la care se uită astrologii mai întâi. Soarele este esența ta, Luna viața ta interioară, iar Ascendentul felul în care te văd ceilalți.' },
			{ q: 'De ce îmi diferă semnele vedice?', a: 'Zodiacul occidental urmează anotimpurile, iar cel vedic urmează stelele, și de-a lungul secolelor cele două s-au depărtat cu circa 24°. Un punct aflat în primele 24° ale unui semn occidental se mută cu un semn înapoi în harta vedică.' },
			{ q: 'După ce zodiac să mă iau?', a: 'După cel al tradiției pe care o urmezi: astrologia occidentală folosește zodiacul tropical, iar cea vedică (Jyotish), pe cel sideral. Mulți oameni le citesc cu plăcere pe amândouă.' },
			{ q: 'Îmi trebuie ora nașterii?', a: 'Doar pentru Ascendent, care se schimbă cam la fiecare două ore. Fără oră vezi totuși Soarele și Luna, iar dacă Luna își schimbă semnul chiar în acea zi, pagina arată ambele semne posibile.' },
			{ q: 'Se salvează ceva?', a: 'Nu. Totul se calculează în browserul tău, iar datele tale de naștere nu ies niciodată de acolo.' }
		],
		vedic: [
			{ q:'Care dintre ele e corect?', a: 'Amândouă, pentru ceea ce măsoară. Zodiacul occidental urmează anotimpurile, cel vedic urmează stelele. Astrologia occidentală îl citește pe primul, Jyotish l-a citit dintotdeauna pe al doilea.' },
			{ q: 'Am nevoie de ora nașterii?', a: 'Pentru Ascendent, da: se schimbă cam la fiecare două ore. Soarele nu are nevoie de ea, iar Luna doar rareori, în ziua în care își schimbă semnul. Fără oră, casele se numără de la semnul Lunii (Chandra lagna).' },
			{ q: 'De ce mi se mută Soarele, dar nu și Ascendentul?', a: 'Un punct se mută doar dacă se află în primele 24° ale semnului său occidental. Punctele tale stau la grade diferite, așa că pot ajunge în locuri diferite.' },
			{ q: 'Se stochează ceva?', a: 'Nu. Harta ta se calculează în browserul tău, iar datele tale de naștere nu ies niciodată din el. O interpretare trimite doar harta calculată și nu se păstrează nimic.' },
			{ q: 'Ce ayanamsa și ce case folosește?', a: 'Ayanamsa Lahiri, cea mai folosită în India, și casele pe semne întregi, ca în Jyotish-ul clasic.' },
			{ q: 'Ce sunt perioadele (dasha)?', a: 'Sistemul Vimshottari dasha împarte viața în perioade, fiecare guvernată de o planetă. Pagina arată perioada în care te afli acum, subperioada ei și când se încheie acea subperioadă.' }
		]
	}
};

export default ro;
