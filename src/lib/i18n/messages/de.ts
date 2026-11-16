import type { Messages } from '../index';
import type { BigPointId, BigThreeSummary } from '$lib/bigthree/bigThree';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered',
	'share.formatTall',
	'bodies.venus', 'bodies.mars', 'bodies.jupiter', 'bodies.saturn', 'bodies.uranus', 'bodies.pluto',
	'bodies.lilith', 'bodies.chiron', 'bodies.vertex',
	'table.applyingShort', 'table.separatingShort', 'table.modes.fixed',
	// Only the fallback for an unknown sign name ("Sonne in X") equals English; real signs get "im Widder" etc.
	'table.inSign',
	'vedic.d9', 'vedic.table.graha', 'vedic.table.nakshatra'
];

/** Sign name (nominative) → "in" + dative, as German astrologers write it: "im Widder", "in den Zwillingen". */
const IN_SIGN: Record<string, string> = {
	Widder: 'im Widder', Stier: 'im Stier', Zwillinge: 'in den Zwillingen', Krebs: 'im Krebs',
	Löwe: 'im Löwen', Jungfrau: 'in der Jungfrau', Waage: 'in der Waage', Skorpion: 'im Skorpion',
	Schütze: 'im Schützen', Steinbock: 'im Steinbock', Wassermann: 'im Wassermann', Fische: 'in den Fischen'
};
const inSign = (sign: string) => IN_SIGN[sign] ?? `in ${sign}`;

/** "a", "a und b", "a, b und c". */
const undList = (xs: string[]) => (xs.length < 3 ? xs.join(' und ') : `${xs.slice(0, -1).join(', ')} und ${xs[xs.length - 1]}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Each point with its own possessive ("deine Sonne") or, for someone else's chart, its article ("die Sonne"); "er/sie" for it. */
const BIG_POINT: Record<BigPointId, { your: string; the: string; it: string }> = {
	sun: { your: 'deine Sonne', the: 'die Sonne', it: 'sie' },
	moon: { your: 'dein Mond', the: 'der Mond', it: 'er' },
	asc: { your: 'dein Aszendent', the: 'der Aszendent', it: 'er' }
};

/** What the Big three page says over the rows: the headline (*starred* words in gold) and the sentence under it. */
function bigThreeSummary(s: BigThreeSummary & { shared: boolean; signs: Record<BigPointId, string> }): { verdict: string; detail: string } {
	const point = (id: BigPointId) => (s.shared ? BIG_POINT[id].the : BIG_POINT[id].your);
	const names = (ids: BigPointId[]) => undList(ids.map(point));
	const both: BigPointId[] = ['sun', 'moon'];
	let verdict: string;
	if (s.timeKnown) {
		const n = s.moved.length;
		const of = s.shared ? 'der drei Zeichen' : 'deiner drei Zeichen';
		verdict = n === 0 ? `${s.shared ? 'Die' : 'Deine'} Big Three *bleiben, wo sie sind.*` : n === 3 ? 'Alle drei *wandern.*'
			: n === 2 ? `Zwei ${of} *wandern.*` : `Eines ${of} *wandert.*`;
	} else if (s.moved.length === 2) verdict = `${cap(names(both))} *wandern beide.*`;
	else if (s.stayed.length === 2) verdict = `${cap(names(both))} *bleiben, wo sie sind.*`;
	else if (s.moved.length === 1) verdict = `${cap(names(s.moved))} *wandert.*`;
	else if (s.stayed.length === 1) verdict = `${cap(names(s.stayed))} *bleibt, wo ${BIG_POINT[s.stayed[0]].it} ist.*`;
	else verdict = `${cap(names(both))} *hängen von der Geburtszeit ab.*`;

	const parts: string[] = [];
	if (s.moved.length) parts.push(`Im vedischen Horoskop ${s.moved.length === 1 ? 'steht' : 'stehen'} ${names(s.moved)} ein Zeichen früher.`);
	if (s.stayed.length) {
		const same = s.stayed.every((id) => s.signs[id] === s.signs[s.stayed[0]]);
		parts.push(
			same ? `${cap(names(s.stayed))} ${s.stayed.length === 1 ? 'bleibt' : 'bleiben'} ${inSign(s.signs[s.stayed[0]])}.`
				: `${cap(undList(s.stayed.map((id, i) => `${point(id)}${i ? '' : ' bleibt'} ${inSign(s.signs[id])}`)))}.`
		);
	}
	if (s.depends.length) parts.push(`${cap(names(s.depends))} ${s.depends.length === 1 ? 'hängt' : 'hängen'} von der Geburtszeit ab.`);
	if (!s.timeKnown) parts.push(s.shared ? 'Ohne Geburtszeit gibt es keinen Aszendenten.' : 'Gib deine Geburtszeit an, um deinen Aszendenten zu sehen.');
	return { verdict, detail: parts.join(' ') };
}

const de: Messages = {
	head: {
		title: 'NatalView: dein genaues Geburtshoroskop, kostenlos und für KI gemacht',
		description: 'Dein genaues Geburtshoroskop, kostenlos und ohne Anmeldung. Hol dir hier eine kostenlose Deutung oder lade es für deine eigene KI herunter.'
	},
	hero: {
		titleBefore: 'Der Himmel',
		titleAccent: 'in dem Moment,',
		titleAfter: 'als du zur Welt kamst.',
		lede: 'Dein genaues Horoskop mit einer kostenlosen Deutung direkt hier. Oder lade es für deine eigene KI herunter.',
		pairTitleBefore: 'Zwei Himmel,',
		pairTitleAccent: 'Seite an Seite.',
		pairLede: 'Du und jemand, der dir wichtig ist: Schau, wo sich eure Horoskope berühren.'
	},
	home: {
		tabsLabel: 'Geburtshoroskop, Kompatibilität oder vedisches Horoskop',
		single: 'Horoskop',
		pair: 'Paar',
		vedic: 'Vedisch',
		singleFull: 'Geburtshoroskop',
		pairFull: 'Kompatibilität',
		vedicFull: 'Vedisches Horoskop (Jyotish)'
	},
	header: {
		tagline: 'Kostenlos. Ohne Anmeldung. Open Source.',
		themeToggle: 'Zwischen hellem und dunklem Modus wechseln',
		light: 'Hell',
		dark: 'Dunkel',
		language: 'Sprache'
	},
	form: {
		date: 'Datum',
		dateFormatHint: 'TT.MM.JJJJ',
		datePlaceholder: 'TT.MM.JJJJ',
		noSuchDate: 'Dieses Datum gibt es nicht',
		badDay: 'Tag: 01 bis 31',
		badMonth: 'Monat: 01 bis 12',
		calendar: 'Datum im Kalender wählen',
		calendarTitle: 'Im Kalender wählen',
		time: 'Uhrzeit',
		unknownTime: 'Ich kenne die Geburtszeit nicht',
		future: 'Dieses Datum liegt in der Zukunft. Gib ein Geburtsdatum bis heute ein.',
		tooEarly: 'Wir berechnen Horoskope für Geburten ab 1900.',
		offsetLabel: 'UTC-Abweichung',
		offsetSave: 'speichern',
		offsetCancel: 'abbrechen',
		offsetEdit: 'ändern',
		offsetReset: 'zurücksetzen',
		offsetFormatError: 'Nutze ein Format wie +04:00 oder -05:30.',
		offsetSetByYou: 'von dir gesetzt',
		offsetLmt: 'mittlere Ortszeit',
		offsetDst: 'Sommerzeit',
		pre1970: 'Prüfe bei Geburten vor 1970 die UTC-Abweichung',
		lmtNote: 'Vor den Standardzeitzonen richteten sich die Uhren nach der Sonne. Wir verwenden für diesen Ort die mittlere Ortszeit.',
		limitedTesting: 'Dieses Jahr ist weniger gut getestet. Die Positionen sollten trotzdem stimmen.',
		overlap: (tz: string) => `Diese Uhrzeit gab es in ${tz} zweimal, weil die Uhren zurückgestellt wurden. Welche meinst du?`,
		overlapFirst: (offset: string) => `Erste (${offset})`,
		overlapSecond: (offset: string) => `Zweite (${offset})`,
		gap: 'Hier wurden die Uhren vorgestellt, diese Uhrzeit gab es also nicht.',
		gapUse: (time: string) => `${time} verwenden`,
		outOfRange: 'Wir können Geburten zwischen 1800 und 2399 berechnen.',
		settings: 'Einstellungen',
		zodiac: 'Tierkreis',
		tropical: 'Tropisch',
		sidereal: 'Siderisch (Lahiri)',
		houses: 'Häuser',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Ganzzeichen', koch: 'Koch', equal: 'Äqual',
			porphyry: 'Porphyrius', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Mondknoten',
		meanNode: 'Mittlerer Knoten',
		trueNode: 'Wahrer Knoten',
		cast: 'Horoskop berechnen',
		privacy: 'Wird in deinem Browser berechnet. Nichts wird auf einem Server gespeichert.'
	},
	place: {
		label: 'Geburtsort',
		placeholder: 'Stadt, z. B. Hamburg oder Wien',
		formerly: (name: string) => `früher ${name}`,
		also: (name: string) => `auch ${name}`,
		noMatch: 'Kein Treffer. Versuch eine andere Schreibweise oder gib Koordinaten ein.',
		useCoordinates: 'Stattdessen Koordinaten eingeben',
		useCity: 'Stattdessen nach Stadt suchen',
		latitude: 'Breitengrad',
		latitudePlaceholder: 'Breitengrad, z. B. 38.72',
		longitude: 'Längengrad',
		longitudePlaceholder: 'Längengrad, z. B. -9.14',
		timeZone: 'Zeitzone',
		useThese: 'Übernehmen',
		loadError: 'Orte konnten nicht geladen werden. Prüfe deine Verbindung oder gib Koordinaten ein.',
		rangeError: 'Der Breitengrad muss zwischen −90 und 90 liegen, der Längengrad zwischen −180 und 180.'
	},
	blocker: {
		date: 'Gib dein Geburtsdatum ein.',
		time: 'Gib deine Geburtszeit ein oder setze den Haken bei „Ich kenne die Geburtszeit nicht“.',
		place: 'Wähle deinen Geburtsort aus den Vorschlägen.'
	},
	errors: {
		engine: 'Das Rechenmodul konnte nicht geladen werden. Bitte lade die Seite neu.',
		linkPlace: 'Den Ort aus diesem Link konnten wir nicht finden. Gib die Daten unten ein.',
		timeZone: 'Die Zeitzone für diesen Ort konnten wir nicht ermitteln. Gib die UTC-Abweichung von Hand ein.',
		calculation: 'Beim Berechnen dieses Horoskops ist etwas schiefgelaufen. Bitte versuch es noch einmal.'
	},
	result: {
		sun: 'Sonne',
		moon: 'Mond',
		rising: 'Aszendent',
		sharedChart: 'Geteiltes Horoskop',
		mismatch: 'Mit dieser Berechnung scheint etwas nicht zu stimmen',
		polarHouses: 'So weit vom Äquator entfernt ist Placidus nicht definiert, daher werden Porphyrius-Häuser gezeigt.',
		unknownTime: 'Geburtszeit unbekannt: Der Mond kann bis zu 7° abweichen, Häuser und Aszendent sind ausgeblendet.',
		readingFocus: 'Schwerpunkt der Deutung',
		imageError: 'Das Bild konnte nicht erstellt werden. Versuch es stattdessen mit der Textdatei.'
	},
	buttons: {
		download: 'Herunterladen',
		preparingImage: 'Bild wird erstellt…',
		share: 'Teilen',
		copyLink: 'Link kopieren',
		copied: 'Kopiert',
		deep: 'Ausführliche Deutung, Jahresausblick',
		makeOwn: 'Eigenes Horoskop erstellen',
		editDetails: 'Daten ändern',
		gotIt: 'Verstanden'
	},
	download: {
		image: 'Bild',
		imageSub: 'PNG · Rad und Tabelle',
		text: 'Text für KI',
		textSub: '.txt · Horoskop und Prompt'
	},
	share: {
		on: (network: string) => `Auf ${network} teilen`,
		moreApps: 'Weitere Apps',
		privacy: 'Jeder mit dem Link sieht diese Geburtsdaten.',
		saved: 'Bild gespeichert',
		savedDrop: 'Bild gespeichert. Zieh es in deinen Beitrag',
		pasteNote: (keys: string) => `Bild kopiert. Drück ${keys} im Beitrag`,
		sheetHint: 'Das Teilen-Menü deines Handys öffnet sich: Wähl dort die App',
		desktopHint: (keys: string) => `Das Bild ist kopiert: Drück im Beitrag ${keys}`,
		formatLabel: 'Bildformat',
		formatTall: 'Standard',
		formatInstagram: '4:5 für Instagram',
		downloadImage: 'Bild herunterladen',
		nativeTitle: 'Mein Geburtshoroskop',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Inkognito',
		incognitoHint: 'Ohne Link, Geburtsdatum, -zeit und -ort',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Inkognito-Modus ist an'
	},
	deep: {
		title: 'Ausführliche Deutung',
		body: 'Kommt bald. Wir prüfen gerade, ob Interesse daran besteht. Es wurde nichts abgebucht.',
		hint: 'Bis dahin schreibt dir „Meine Deutung erhalten“ kostenlos eine Deutung, direkt hier.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Meine Deutung erhalten',
		open: 'Meine Deutung öffnen',
		getPair: 'Kompatibilitätsdeutung erhalten',
		openPair: 'Kompatibilitätsdeutung öffnen',
		sub: (topic: string) => `hier geschrieben, nur für dich: ${topic}`,
		privacy: 'Für die Deutung wird dein Horoskop (die Planetenstände, nie dein Name) an Claude von Anthropic geschickt. Es wird nicht zum Training verwendet, und wir speichern weder dein Horoskop noch deine Deutung.',
		title: (topic: string) => `Deine Deutung · ${topic}`,
		titlePair: (topic: string) => `Eure Kompatibilität · ${topic}`,
		close: 'Schließen',
		notice: 'Wir speichern deine Deutung nicht. Wenn du die Seite verlässt oder neu lädst, ist sie weg. Speichere sie also, bevor du gehst.',
		writing: 'Deine Deutung wird geschrieben…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Wir schauen auf Sonne, Mond und Planeten…', 'Wir lesen die Aspekte zwischen den Planeten…', 'Wir sehen, wie die Planeten einander stützen…', 'Wir bemerken, wo sie sich aneinander reiben…', 'Wir suchen die stärksten Themen…'],
		strengths: 'Stärken',
		watchOut: 'Worauf du achten solltest',
		summary: 'In einem Absatz',
		disclaimer: 'Ein Horoskop ist eine symbolische Sprache zum Nachdenken, kein festgeschriebenes Schicksal.',
		keep: 'Diese Deutung wird nirgends gespeichert. Bewahre sie auf:',
		copy: 'Text kopieren',
		copied: 'Kopiert',
		save: 'Als .txt speichern',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Kopieren',
		saveShort: 'Speichern',
		more: 'Eine andere Seite deines Horoskops lesen',
		morePair: 'Eine andere Seite von euch beiden',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Die Deutungen hier sind kostenlos. Wenn dir diese etwas gebracht hat:',
		busy: 'Du hast gerade schon viele Deutungen bekommen. Schau bitte später wieder vorbei.',
		unavailable: 'Die Deutungen machen gerade Pause. Versuch es später noch einmal.',
		stopped: 'Die Deutung wurde zu früh abgebrochen.',
		retry: 'Erneut versuchen',
		orb: (orb: string) => `Orbis ${orb}`,
		house: (n: number) => `Haus ${n}`
	},
	headings: {
		chartData: 'Horoskopdaten',
		toTable: 'Zur Tabelle der Horoskopdaten scrollen'
	},
	table: {
		calculating: 'wird berechnet…',
		retrograde: 'rückläufig',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'Punkt' : 'Punkte'} · ${aspects} ${aspects === 1 ? 'Aspekt' : 'Aspekte'}`,
		hint: 'Tippe auf den Namen eines Planeten oder auf einen Aspekt, um eine kurze Deutung zu sehen.',
		inSign: (body: string, sign: string) => `${body} ${inSign(sign)}`,
		house: (n: number) => `${n}. Haus`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, Orbis ${orb}°, ${applying ? 'applikativ' : 'separativ'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elemente und Qualitäten',
		elements: { fire: 'FEU', air: 'LUF', earth: 'ERD', water: 'WAS' },
		modes: { cardinal: 'KAR', fixed: 'FIX', mutable: 'VER' }
	},
	wheel: {
		label: 'Horoskoprad',
		skipLabel: 'Horoskoprad. Drücken, um die Animation zu überspringen.'
	},
	image: {
		title: 'Geburtshoroskop',
		chartData: 'Horoskopdaten',
		timeUnknown: 'Uhrzeit unbekannt',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Erstellt auf',
		footer: 'Berechnet mit Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Open Source (AGPL-3.0)',
		engine: 'Berechnet mit Swiss Ephemeris',
		places: 'Orte: GeoNames (CC BY 4.0)',
		purpose: 'Zur Unterhaltung und Selbstreflexion',
		bigThree: 'Big-Three-Rechner'
	},
	ai: {
		intro: [
			'Du bist ein einfühlsamer, erfahrener Astrologe. Lies das Geburtshoroskop unten und',
			'erkläre es in einfacher, warmer Sprache für jemanden ohne astrologisches Vorwissen.'
		],
		focus: (topic: string) => `Schwerpunkt: ${topic}.`,
		guidelinesTitle: 'Richtlinien:',
		guidelines: [
			'- Behandle Astrologie als Werkzeug zur Selbstreflexion, nicht als Vorhersage des Schicksals.',
			'- Keine medizinischen, rechtlichen oder finanziellen Ratschläge. Keine Vorhersagen von Tod, Krankheit oder Unglück.',
			'- Beginne mit dem Gesamtbild (Sonne, Mond, Aszendent) und geh dann auf die stärksten Themen ein.',
			'- Nenne bei jedem Punkt die konkreten Stellungen, auf die du dich stützt.',
			'- Lade mich am Ende ein, weitere Fragen zu stellen.'
		],
		unknownTime: 'Die Geburtszeit ist unbekannt: Lass Häuser, Aszendent und MC außer Acht.',
		answerIn: 'Antworte auf Deutsch.'
	},
	topics: {
		personality: 'Persönlichkeit',
		love: 'Liebe & Beziehungen',
		work: 'Beruf & Berufung',
		year: 'Das kommende Jahr'
	},
	signs: ['Widder', 'Stier', 'Zwillinge', 'Krebs', 'Löwe', 'Jungfrau', 'Waage', 'Skorpion', 'Schütze', 'Steinbock', 'Wassermann', 'Fische'],
	bodies: {
		sun: 'Sonne', moon: 'Mond', mercury: 'Merkur', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn',
		uranus: 'Uranus', neptune: 'Neptun', pluto: 'Pluto', node: 'Mondknoten', lilith: 'Lilith', chiron: 'Chiron',
		fortune: 'Glückspunkt', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'Konjunktion', sextile: 'Sextil', square: 'Quadrat', trine: 'Trigon', opposition: 'Opposition' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Partnerhoroskop nach Geburtsdatum: kostenloser Synastrie-Vergleich für zwei | NatalView',
			description: 'Vergleiche zwei Geburtshoroskope kostenlos und ohne Anmeldung: beide Horoskope nebeneinander, die Aspekte zwischen euch und eine Deutung direkt auf der Seite.'
		},
		add: 'Kompatibilität: zweite Person hinzufügen',
		firstPerson: 'Erste Person',
		secondTitle: 'Zweite Person',
		next: 'Weiter: zweite Person',
		edit: 'Ändern',
		secondLocal: 'Das Horoskop der zweiten Person wird in deinem Browser berechnet. Nichts wird auf einem Server gespeichert.',
		sameSettings: (s: string) => `Dieselben Einstellungen wie beim ersten Horoskop: ${s}`,
		show: 'Kompatibilität anzeigen',
		cancel: 'Abbrechen',
		blocker: {
			date: 'Gib das Geburtsdatum der zweiten Person ein.',
			time: 'Gib die Geburtszeit der zweiten Person ein oder setze den Haken bei „Ich kenne die Geburtszeit nicht“.',
			place: 'Wähle den Geburtsort der zweiten Person aus den Vorschlägen.'
		},
		and: (a: string, b: string) => `${a} und ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Geteilte Kompatibilität',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${total === 1 ? 'Aspekt' : 'Aspekte'} zwischen euren Horoskopen: ${harmonious} ${harmonious === 1 ? 'harmonischer' : 'harmonische'}, ${tense} ${tense === 1 ? 'spannungsreicher' : 'spannungsreiche'}, ${conjunctions} ${conjunctions === 1 ? 'Konjunktion' : 'Konjunktionen'}.`,
		closest: (list: string) => `Die engsten: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) und ${bBody} (${bLabel}): ${aspect}`,
		noContacts: 'Keine Aspekte zwischen diesen Horoskopen innerhalb der Orben.',
		unknownTime: (label: string) =>
			`${label}: Die Geburtszeit ist unbekannt, daher ist der Mond nur ungefähr bestimmt, und Aszendent und Häuser fehlen.`,
		timeUnknownCell: 'Zeit unbekannt',
		change: 'Zweite Person ändern',
		back: 'Zurück zum Einzelhoroskop',
		privacy: 'Dieser Link enthält die Geburtsdaten von zwei Personen.',
		crossTitle: 'Aspekte zwischen den Horoskopen',
		crossCount: (n: number) => `${n} ${n === 1 ? 'Aspekt' : 'Aspekte'}`,
		aspect: 'Aspekt',
		orb: 'Orbis',
		chartDataOf: (label: string) => `Horoskopdaten · ${label}`,
		linkPartial: 'Das zweite Horoskop konnte aus diesem Link nicht geöffnet werden.',
		imageTitle: 'Kompatibilität',
		nativeTitle: 'Unsere Kompatibilität'
	},
	pairTopics: {
		love: 'Liebe & Romantik',
		friendship: 'Freundschaft',
		work: 'Zusammenarbeit'
	},
	aiPair: {
		intro: [
			'Du bist ein einfühlsamer, erfahrener Astrologe.',
			'Unten stehen zwei Geburtshoroskope, Person A und Person B, und die Aspekte zwischen ihnen. Erkläre in einfacher, warmer Sprache, wie diese beiden Menschen zusammenpassen.'
		],
		focus: (topic: string) => `Schwerpunkt: ${topic}.`,
		guidelinesTitle: 'Richtlinien:',
		guidelines: [
			'- Behandle Astrologie als Werkzeug zur Reflexion, nicht als Schicksal. Sage nie, eine Beziehung sei zum Scheitern verurteilt oder vorherbestimmt.',
			'- Keine medizinischen, rechtlichen oder finanziellen Ratschläge.',
			'- Beginne mit dem Gesamtbild beider (Sonne, Mond, Aszendent) und geh dann auf die stärksten Aspekte zwischen den Horoskopen ein.',
			'- Nenne bei jedem Punkt die konkreten Kontakte, auf die du dich stützt.',
			'- Nenne sowohl Stärken als auch Reibungspunkte und wie man mit den Reibungspunkten umgehen kann.',
			'- Lade am Ende zu weiteren Fragen ein.'
		],
		unknownTime: (who: string) =>
			`Die Geburtszeit von ${who} ist unbekannt: Lass Häuser, Aszendent und MC von ${who} außer Acht und betrachte die Mondposition von ${who} nur als ungefähr.`
	},
	people: {
		title: 'Meine Leute',
		header: 'Leute',
		edit: 'Ändern',
		done: 'Fertig',
		close: 'Schließen',
		save: 'In „Meine Leute“ speichern',
		saveAs: 'Speichern als',
		defaultMe: 'Ich',
		you: 'Du',
		thisIsMe: 'Das bin ich',
		notMe: 'Nicht ich',
		meTag: 'ich',
		local: 'Nur in diesem Browser gespeichert. Nichts geht an einen Server.',
		cancel: 'Abbrechen',
		saveButton: 'Speichern',
		savedAs: (name: string) => `Als ${name} gespeichert`,
		getReading: (name: string) => `Deutung für ${name} erhalten`,
		openReading: (name: string) => `Deutung für ${name} öffnen`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Deutung für ${name} · ${topic}`,
		rename: 'Umbenennen',
		forget: 'Vergessen',
		forgetAsk: (name: string) => `${name} vergessen?`,
		forgetAll: 'Alle vergessen',
		forgetAllAsk: 'Alle in diesem Browser gespeicherten Personen vergessen?',
		storage: 'Nur in diesem Browser auf diesem Gerät gespeichert. Wenn du die Websitedaten des Browsers löschst, sind sie auch weg.',
		failed: 'Dieser Browser hat das Speichern nicht erlaubt. Private Fenster blockieren das oft.',
		orSomeoneNew: 'oder jemand Neues',
		newChart: 'Neues Horoskop',
		timeUnknown: 'Zeit unbekannt'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Vedische Astrologie (Jyotish): kostenloses Geburtshoroskop mit Nakshatras und Dashas | NatalView',
			description: 'Dein vedisches Geburtshoroskop, kostenlos und ohne Anmeldung: das quadratische Horoskop, Nakshatras, deine aktuelle Periode und eine Deutung direkt auf der Seite.'
		},
		titleBefore: 'Dein Horoskop,',
		titleAccent: 'auf vedische Art.',
		lede: 'Jyotish, auch vedische Astrologie genannt: der siderische Tierkreis, das quadratische Horoskop, die Nakshatras und die Perioden deines Lebens.',
		style: { label: 'Horoskopstil', north: 'Nordindisch', south: 'Südindisch' },
		d1: 'Geburtshoroskop',
		d9: 'Navamsa (D9)',
		d9Note: 'Das Neuntel-Horoskop. Es wird neben dem Geburtshoroskop gelesen und zeigt die innere Seite jedes Planeten.',
		table: {
			graha: 'Planet',
			sign: 'Zeichen',
			degree: 'Grad',
			house: 'Haus',
			nakshatra: 'Nakshatra',
			approx: 'ca.',
			pada: (n: number) => `Pada ${n}`,
			or: (a: string, b: string) => `${a} oder ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'Aszendent',
		sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
		],
		period: {
			now: 'Deine aktuelle Periode',
			terms: 'Periode = Mahadasha, Unterperiode = Antardasha',
			timeline: 'Die Perioden deines Lebens',
			current: 'jetzt',
			subPeriods: 'Unterperioden',
			none: 'Keine laufende Periode: Der 120-jährige Zyklus ab dieser Geburt ist abgelaufen.',
			line: (maha: string, antar: string) => `${maha}-Periode, ${antar}-Unterperiode`,
			until: (name: string, date: string) => `${name} bis ${date}`
		},
		unknown: {
			chandra: 'Die Häuser werden vom Zeichen des Mondes aus gezählt (Chandra Lagna), weil die Geburtszeit unbekannt ist.',
			noHouses: 'An diesem Tag wechselt der Mond das Zeichen, deshalb hat das Horoskop ohne Geburtszeit keine Häuser.',
			southOnly: 'Im südindischen Stil gezeigt: Der nordindische braucht ein erstes Haus.',
			noDasha: 'Die Perioden und das Navamsa brauchen die Geburtszeit: Eine Stunde verschiebt die Daten um Monate. Gib deine Geburtszeit an, um sie zu sehen.'
		},
		skipLabel: 'Vedisches Horoskop. Drücken, um die Animation zu überspringen.',
		sharedChart: 'Ein geteiltes vedisches Horoskop',
		basis: {
			aspects: (a: string, b: string) => `Aspekt: ${a} auf ${b}`,
			period: (maha: string, antar: string) => `Periode ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · quadratisches Horoskop und Tabelle', textSub: '.txt · Horoskop, Perioden und Prompt' },
		share: { nativeTitle: 'Mein vedisches Horoskop' },
		image: { title: 'Vedisches Horoskop' },
		ai: {
			intro: [
				'Du bist ein einfühlsamer, erfahrener vedischer Astrologe. Lies das vedische Horoskop (Jyotish) unten und',
				'erkläre es in einfacher, warmer Sprache für jemanden ohne astrologisches Vorwissen.'
			],
			guidelines: [
				'- Behandle Astrologie als Werkzeug zur Selbstreflexion, nicht als Vorhersage des Schicksals.',
				'- Keine medizinischen, rechtlichen oder finanziellen Ratschläge. Keine Vorhersagen von Tod, Krankheit oder Unglück.',
				'- Beginne mit dem Gesamtbild (Lagna, Mondzeichen, Mond-Nakshatra) und geh dann auf die stärksten Themen und die aktuelle Periode ein.',
				'- Nenne bei jedem Punkt die konkreten Stellungen, auf die du dich stützt.',
				'- Lade mich am Ende ein, weitere Fragen zu stellen.'
			],
			unknownTime: 'Die Geburtszeit ist unbekannt: Es gibt kein Lagna und keine Perioden. Häuser, falls angegeben, zählen vom Mond aus.'
		}
	},
	/** The Big three page (/big-three/): Sun, Moon and rising in the Western and the Vedic zodiac, side by side. */
	bigThree: {
		head: {
			title: 'Big Three: Sonne, Mond und Aszendent in beiden Tierkreisen | NatalView',
			description: 'Deine Sonne, dein Mond und dein Aszendent im westlichen und im vedischen Tierkreis, nebeneinander. Kostenlos, ohne Anmeldung, in deinem Browser berechnet.'
		},
		eyebrow: 'Big-Three-Rechner',
		/** The heading: the first line, then the highlighted phrase under it. */
		titleBefore: 'Deine Big Three,',
		titleAccent: 'unter beiden Himmeln.',
		lede: 'Sonne, Mond und Aszendent im westlichen und im vedischen Tierkreis, nebeneinander. Bei den meisten wandert mindestens ein Zeichen.',
		submit: 'Meine Big Three zeigen',
		/** The column heads. */
		western: 'Westlich',
		vedic: 'Vedisch',
		/** The row labels. */
		points: { sun: 'Sonne', moon: 'Mond', asc: 'Aszendent' },
		/** The rising row without a birth time. */
		needsTime: 'Braucht die Geburtszeit',
		/** Between two possible signs on a day one changes: "Pisces or Aries". */
		or: 'oder',
		/** In the birth line, instead of the time. */
		timeUnknown: 'Uhrzeit unbekannt',
		/** Over someone else's big three, opened from a link. */
		sharedEyebrow: 'Geteilte Big Three',
		wheel: {
			label: 'Außen der westliche Tierkreis, innen der vedische, etwa 24 Grad gegeneinander verschoben',
			western: 'Westlich (tropisch)',
			vedic: 'Vedisch (siderisch)',
			captionForm: 'Außen der westliche Tierkreis, innen der vedische. Sie liegen etwa 24° auseinander, deshalb fallen manche Punkte ein Zeichen zurück.',
			captionResult: 'Jede Linie ist einer deiner Punkte. Er steht an genau einer Stelle am Himmel, nur das Raster der Zeichen um ihn herum ist anders.'
		},
		actions: {
			share: 'Meine Big Three teilen',
			natal: 'Ganzes Geburtshoroskop',
			vedic: 'Vedisches Horoskop',
			again: 'Andere Geburt eingeben',
			own: 'Eigene berechnen',
			copied: 'Link kopiert'
		},
		summary: bigThreeSummary
	},
	sky: {
		birthChart: 'Geburtshoroskop',
		withSky: 'Mit dem Himmel von heute',
		date: 'Datum',
		prevDay: 'Vorheriger Tag',
		nextDay: 'Nächster Tag',
		play: 'Abspielen',
		pause: 'Anhalten',
		today: 'Heute',
		yourSky: 'Dein Himmel',
		strongest: 'Am stärksten an diesem Tag',
		quiet: 'An diesem Tag keine großen Transite. Eine ruhige Phase.',
		next12: 'Die nächsten 12 Monate',
		moon: (sign: string) => `Mond ${inSign(sign)}`,
		moonHouse: (sign: string, house: number) => `Mond ${inSign(sign)}, in deinem ${house}. Haus`,
		span: (start: string, end: string) => `${start} bis ${end}`,
		exact: (day: string) => `exakt am ${day}`,
		wasExact: (day: string) => `war exakt am ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} auf ${n}`,
			sextile: (t: string, n: string) => `${t} im Sextil zu ${n}`,
			square: (t: string, n: string) => `${t} im Quadrat zu ${n}`,
			trine: (t: string, n: string) => `${t} im Trigon zu ${n}`,
			opposition: (t: string, n: string) => `${t} in Opposition zu ${n}`
		},
		natal: {
			sun: 'deiner Sonne', moon: 'deinem Mond', mercury: 'deinem Merkur', venus: 'deiner Venus', mars: 'deinem Mars',
			jupiter: 'deinem Jupiter', saturn: 'deinem Saturn', asc: 'deinem Aszendenten', mc: 'deiner Himmelsmitte'
		},
		theme: { jupiter: 'Wachstum und Glück', saturn: 'Prüfungen und Struktur', uranus: 'plötzlicher Wandel', neptune: 'Träume und Nebel', pluto: 'tiefer Wandel' },
		area: {
			sun: 'in deinem Wesen', moon: 'in deinen Gefühlen', mercury: 'in deinem Denken und Reden', venus: 'in Liebe und Geld', mars: 'in Antrieb und Wut',
			jupiter: 'in deinen Hoffnungen und Überzeugungen', saturn: 'in deinen Pflichten', asc: 'in deiner Wirkung auf andere', mc: 'in Beruf und Ansehen'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Insgesamt',
		readingToday: 'für deinen Himmel heute',
		readingOn: (date: string) => `für deinen Himmel am ${date}`,
		viewTitle: (date: string) => `Dein Himmel · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Häufige Fragen',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Was dein Horoskop *zeigt*',
				body: [
					'Ein Geburtshoroskop ist der Himmel in der Minute und an dem Ort deiner Geburt: wo **Sonne, Mond und Planeten** in den zwölf Zeichen standen und in welches der **zwölf Häuser**, der Lebensbereiche, jeder von ihnen fällt.',
					'Der **Aszendent** ist das Zeichen, das in dieser Minute am östlichen Horizont aufsteigt. Er wechselt etwa alle zwei Stunden, deshalb kommt es auf die Geburtszeit an. Die Linien im Kreis sind **Aspekte**, die Winkel zwischen den Planeten, die zeigen, wie sie zusammenwirken.'
				],
				facts: [
					{ value: '12', label: 'Tierkreiszeichen' },
					{ value: '12', label: 'Häuser, eins für jeden Lebensbereich' },
					{ value: '~2', label: 'Stunden dauert ein Aszendent' }
				]
			},
			pair: {
				title: 'So funktioniert *Synastrie*',
				body: [
					'Die Synastrie legt zwei Geburtshoroskope nebeneinander. Entscheidend ist, wie **die Planeten des einen** auf **die des anderen** treffen: die Winkel zwischen ihnen, die Aspekte genannt werden.',
					'Trigone und Sextile zeigen, wo es **leicht fließt**, Quadrate und Oppositionen, wo ihr **euch reibt und wachst**, und Konjunktionen, wo ihr **verschmelzt**. Die Deutung betrachtet sie für Liebe, Freundschaft oder Zusammenarbeit.'
				],
				facts: [
					{ value: '5', label: 'Arten von Aspekten zwischen den Horoskopen' },
					{ value: '3', label: 'Schwerpunkte der Deutung: Liebe, Freundschaft, Arbeit' },
					{ value: '0', label: 'Daten über euch, auf einem Server gespeichert' }
				]
			},
			bigThree: {
				title: 'Was deine *Big Three* sind',
				body: [
					'Deine **Sonne** ist dein Kern, dein **Mond** dein Innen- und Gefühlsleben und dein **Aszendent** die Art, wie du der Welt begegnest. Zusammen sagen sie viel mehr über dich als das Sonnenzeichen allein.',
					'Der **vedische Tierkreis** liegt etwa **24° hinter** dem westlichen. Ein Punkt am Anfang seines westlichen Zeichens landet im Zeichen davor, ein Punkt weiter hinten bleibt, wo er ist. Deshalb können sich die beiden Spalten unterscheiden.'
				],
				facts: [
					{ value: '3', label: 'Punkte, die dich am meisten beschreiben' },
					{ value: '~2', label: 'Stunden, bis der Aszendent wechselt' },
					{ value: '2½', label: 'Tage bleibt der Mond in jedem Zeichen' }
				]
			},
			vedic: {
				title: 'Warum Zeichen *wandern*',
				body: [
					'Der westliche Tierkreis beginnt dort, wo die Sonne zur Frühlings-Tagundnachtgleiche steht. Dieser Punkt rückt gegenüber den Sternen langsam zurück, etwa **ein Grad alle 72 Jahre**. Der vedische Tierkreis bleibt an die Sterne gebunden, deshalb liegen die beiden nach zweitausend Jahren etwa **24° auseinander**.',
					'Ein Planet in den **ersten 24° eines westlichen Zeichens** fällt im vedischen Horoskop deshalb ins Zeichen davor. Ein Planet weiter hinten im Zeichen bleibt, wo er ist. Darum wandern manche deiner Zeichen und andere nicht, und darum immer nur ein Zeichen zurück.'
				],
				facts: [
					{ value: '24°', label: 'zwischen den Tierkreisen heute' },
					{ value: '1°', label: 'mehr alle 72 Jahre' },
					{ value: '~80%', label: 'aller Sonnen fallen ein Zeichen zurück' }
				]
			}
		},
		natal: [
			{ q: 'Ist NatalView kostenlos?', a: 'Ja. Das Horoskop, die vollständige Tabelle der Stellungen und die Deutung auf dieser Seite sind kostenlos, und du musst dich nirgends anmelden.' },
			{ q: 'Brauche ich meine genaue Geburtszeit?', a: 'Für den Aszendenten und die Häuser ja: Der Aszendent wechselt etwa alle zwei Stunden das Zeichen. Ohne Uhrzeit bekommst du trotzdem jeden Planeten in seinem Zeichen; setz einfach den Haken bei „Ich kenne die Geburtszeit nicht“.' },
			{ q: 'Welchen Tierkreis und welches Häusersystem verwendet NatalView?', a: 'Den tropischen Tierkreis und Placidus-Häuser, wie die meisten westlichen Astrologen. Unter „Einstellungen“ kannst du auf den siderischen Tierkreis oder ein anderes Häusersystem umstellen, etwa Ganzzeichen, Koch oder Äqual.' },
			{ q: 'Wie genau ist das Horoskop?', a: 'Die Positionen stammen aus der Swiss Ephemeris, denselben Daten, die professionelle Astrologie-Software nutzt, berechnet für deine genaue Minute und deinen Ort, mit der Zeitzone und Sommerzeit dieses Datums.' },
			{ q: 'Werden meine Geburtsdaten gespeichert?', a: 'Nein. Dein Horoskop wird in deinem Browser berechnet, und dein Geburtsdatum, deine Geburtszeit, dein Geburtsort und dein Name verlassen ihn nie. Für eine Deutung wird nur das berechnete Horoskop gesendet, und nichts wird aufbewahrt.' }
		],
		pair: [
			{ q: 'Wie funktioniert die Kompatibilität hier?', a: 'Beide Geburtshoroskope werden berechnet und nebeneinandergelegt. Die Aspekte zwischen den Planeten des einen und denen des anderen zeigen, wo es zwischen euch leicht fließt und wo es reibt, so wie Astrologen eine Synastrie lesen.' },
			{ q: 'Brauchen wir beide die genaue Geburtszeit?', a: 'Sie hilft, ist aber nicht nötig. Ohne Uhrzeit fallen Aszendent und Häuser für diese Person weg, die Planeten werden trotzdem verglichen.' },
			{ q: 'Ist es kostenlos?', a: 'Ja. Beide Horoskope, die Tabelle der Aspekte zwischen ihnen und die Deutung auf dieser Seite sind kostenlos, ohne Anmeldung.' },
			{ q: 'Wird etwas gespeichert?', a: 'Nein. Beide Horoskope werden in deinem Browser berechnet, und über keine der beiden Personen wird etwas auf einem Server gespeichert. Für eine Deutung werden nur die berechneten Horoskope gesendet, und nichts wird aufbewahrt.' }
		],
		bigThree: [
			{ q: 'Was sind die Big Three?', a: 'Sonne, Mond und Aszendent: die drei Punkte, die sich Astrologen zuerst ansehen. Die Sonne ist dein Kern, der Mond dein Innenleben und der Aszendent die Art, wie du auf andere wirkst.' },
			{ q: 'Warum sind meine vedischen Zeichen anders?', a: 'Der westliche Tierkreis richtet sich nach den Jahreszeiten, der vedische nach den Sternen, und im Lauf der Jahrhunderte sind beide etwa 24° auseinandergedriftet. Ein Punkt in den ersten 24° eines westlichen Zeichens fällt im vedischen Horoskop ein Zeichen zurück.' },
			{ q: 'Welchem Tierkreis soll ich folgen?', a: 'Dem deiner Tradition: Die westliche Astrologie nutzt den tropischen Tierkreis, die vedische Astrologie (Jyotish) den siderischen. Viele lesen gern beide.' },
			{ q: 'Muss ich meine Geburtszeit kennen?', a: 'Nur für den Aszendenten, der etwa alle zwei Stunden wechselt. Ohne Uhrzeit bekommst du trotzdem Sonne und Mond, und an einem Tag, an dem der Mond das Zeichen wechselt, zeigt die Seite beide möglichen Zeichen.' },
			{ q: 'Werden meine Daten gespeichert?', a: 'Nein. Alles wird in deinem Browser berechnet, und deine Geburtsdaten bleiben dort.' }
		],
		vedic: [
			{ q: 'Welcher Tierkreis stimmt?', a: 'Beide, für das, was sie messen. Der westliche Tierkreis folgt den Jahreszeiten, der vedische den Sternen. Die westliche Astrologie liest den ersten, Jyotish hat schon immer den zweiten gelesen.' },
			{ q: 'Brauche ich meine Geburtszeit?', a: 'Für den Aszendenten ja: Er wechselt etwa alle zwei Stunden. Die Sonne braucht sie nicht, und der Mond nur selten, an einem Tag, an dem er das Zeichen wechselt. Ohne Uhrzeit werden die Häuser vom Zeichen des Mondes aus gezählt (Chandra Lagna).' },
			{ q: 'Warum wandert meine Sonne, aber nicht mein Aszendent?', a: 'Jeder Punkt wandert nur, wenn er in den ersten 24° seines westlichen Zeichens steht. Deine Punkte stehen auf unterschiedlichen Graden, deshalb können sie unterschiedlich landen.' },
			{ q: 'Wird etwas gespeichert?', a: 'Nein. Dein Horoskop wird in deinem Browser berechnet, und deine Geburtsdaten verlassen ihn nie. Für eine Deutung wird nur das berechnete Horoskop gesendet, und nichts wird aufbewahrt.' },
			{ q: 'Welches Ayanamsa und welche Häuser verwendet es?', a: 'Das Lahiri-Ayanamsa, das in Indien am häufigsten verwendet wird, und Ganzzeichen-Häuser wie im klassischen Jyotish.' },
			{ q: 'Was sind die Perioden (Dashas)?', a: 'Das Vimshottari-Dasha-System teilt ein Leben in Perioden, die jeweils von einem Planeten regiert werden. Die Seite zeigt die Periode, in der du gerade bist, ihre Unterperiode und wann diese Unterperiode endet.' }
		]
	}
};

export default de;
