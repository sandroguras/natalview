import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'share.formatTall',
	'share.text',
	'bodies.venus', 'bodies.mars', 'bodies.jupiter', 'bodies.saturn', 'bodies.uranus', 'bodies.pluto',
	'bodies.lilith', 'bodies.chiron', 'bodies.vertex',
	'table.applyingShort', 'table.separatingShort', 'table.modes.fixed',
	// Only the fallback for an unknown sign name ("Sonne in X") equals English; real signs get "im Widder" etc.
	'table.inSign'
];

/** Sign name (nominative) → "in" + dative, as German astrologers write it: "im Widder", "in den Zwillingen". */
const IN_SIGN: Record<string, string> = {
	Widder: 'im Widder', Stier: 'im Stier', Zwillinge: 'in den Zwillingen', Krebs: 'im Krebs',
	Löwe: 'im Löwen', Jungfrau: 'in der Jungfrau', Waage: 'in der Waage', Skorpion: 'im Skorpion',
	Schütze: 'im Schützen', Steinbock: 'im Steinbock', Wassermann: 'im Wassermann', Fische: 'in den Fischen'
};
const inSign = (sign: string) => IN_SIGN[sign] ?? `in ${sign}`;

const de: Messages = {
	head: {
		title: 'Natal: dein genaues Geburtshoroskop, kostenlos und gemacht für KI',
		description: 'Dein genaues Geburtshoroskop, kostenlos und ohne Anmeldung. Lies es hier oder gib es deiner eigenen KI.'
	},
	hero: {
		titleBefore: 'Der Himmel',
		titleAccent: 'in dem Moment,',
		titleAfter: 'als du zur Welt kamst.',
		lede: 'Dein genaues Horoskop, bereit zum Lesen hier oder für deine eigene KI.'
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
		unknownTime: 'Ich kenne meine Geburtszeit nicht',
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
		privacy: 'Berechnet in deinem Browser. Nichts wird auf einem Server gespeichert.'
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
		time: 'Gib deine Geburtszeit ein oder setze den Haken bei „Ich kenne meine Geburtszeit nicht“.',
		place: 'Wähle deinen Geburtsort aus den Vorschlägen.'
	},
	errors: {
		engine: 'Die Berechnung konnte nicht geladen werden. Bitte lade die Seite neu.',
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
		askAi: 'ChatGPT fragen',
		askAiSub: (topic: string) => `Horoskop + fertiger Prompt: ${topic}`,
		copiedAi: 'Kopiert. Füg es in deinen KI-Chat ein',
		aiOr: 'oder',
		copyText: 'Text kopieren',
		aiPaste: 'Text kopiert: Ist der Chat leer, füg ihn dort ein',
		download: 'Herunterladen',
		preparingImage: 'Bild wird erstellt…',
		share: 'Teilen',
		copyLink: 'Link kopieren',
		copied: 'Kopiert',
		deep: 'Tiefe Deutung, Jahresausblick, Partnerschaft',
		makeOwn: 'Eigenes Horoskop erstellen',
		editDetails: 'Daten ändern',
		gotIt: 'Verstanden'
	},
	download: {
		image: 'Bild',
		imageSub: 'JPG · Rad und Tabelle',
		text: 'Text für KI',
		textSub: '.txt · Horoskop und Prompt'
	},
	share: {
		on: (network: string) => `Auf ${network} teilen`,
		moreApps: 'Weitere Apps',
		privacy: 'Alle mit dem Link sehen diese Geburtsdaten.',
		image: 'Bild',
		text: 'Text',
		hide: 'Geburtsdatum und -ort ausblenden',
		saved: 'Bild gespeichert',
		savedCopied: 'Bild gespeichert, Text kopiert. Füge das Bild in deinen Beitrag ein',
		savedDrop: 'Bild gespeichert. Zieh es in deinen Beitrag',
		pasteNote: (keys: string) => `Bild kopiert. Drück ${keys} im Beitrag`,
		instagramNeedsImage: 'Hake „Bild“ an, um auf Instagram zu teilen',
		sheetHint: 'Das Teilen-Menü des Handys öffnet sich: Wähl dort die App',
		desktopHint: 'Das Bild wird kopiert und das Netzwerk öffnet sich in einem neuen Tab',
		formatLabel: 'Bildformat',
		formatTall: 'Standard',
		formatInstagram: '4:5 für Instagram',
		downloadImage: 'Bild herunterladen',
		nativeTitle: 'Mein Geburtshoroskop',
		post: (sun: string, moon: string, rising?: string) =>
			`Mein Geburtshoroskop: Sonne ${inSign(sun)}, Mond ${inSign(moon)}${rising ? `, Aszendent ${rising}` : ''}.`
	},
	deep: {
		title: 'Tiefe Deutung',
		body: 'Kommt bald. Wir prüfen gerade, ob sich Menschen das wünschen. Es wurde nichts abgebucht.',
		hint: 'Bis dahin gibt „ChatGPT fragen“ deiner eigenen KI alles, was sie für eine vollständige Deutung braucht.'
	},
	headings: {
		chartData: 'Horoskopdaten',
		toTable: 'Zur Tabelle der Horoskopdaten scrollen'
	},
	table: {
		calculating: 'wird berechnet…',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'Punkt' : 'Punkte'} · ${aspects} ${aspects === 1 ? 'Aspekt' : 'Aspekte'}`,
		hint: 'Tippe auf den Namen eines Planeten für eine kurze Bedeutung.',
		inSign: (body: string, sign: string) => `${body} ${inSign(sign)}`,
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
		hidden: 'Geburtsdaten ausgeblendet',
		footer: 'Berechnet mit Swiss Ephemeris  ·  project-webway.vercel.app'
	},
	footer: {
		source: 'Open Source (AGPL-3.0)',
		engine: 'Berechnet mit Swiss Ephemeris',
		places: 'Orte: GeoNames (CC BY 4.0)',
		purpose: 'Zur Unterhaltung und Selbstreflexion'
	},
	ai: {
		intro: [
			'Du bist ein einfühlsamer, erfahrener Astrologe. Lies das Geburtshoroskop unten und',
			'erkläre es in klarer, warmer Sprache für jemanden ohne Vorwissen in Astrologie.'
		],
		focus: (topic: string) => `Schwerpunkt: ${topic}.`,
		guidelinesTitle: 'Richtlinien:',
		guidelines: [
			'- Behandle Astrologie als Werkzeug zur Selbstreflexion, nicht als Vorhersage des Schicksals.',
			'- Keine medizinischen, rechtlichen oder finanziellen Ratschläge. Keine Vorhersagen von Tod, Krankheit oder Unglück.',
			'- Beginne mit dem Gesamtbild (Sonne, Mond, Aszendent), dann die stärksten Themen.',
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
	aspects: { conjunction: 'Konjunktion', sextile: 'Sextil', square: 'Quadrat', trine: 'Trigon', opposition: 'Opposition' }
};

export default de;
