import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// These aspect names and terms have the same spelling in both languages.
	'patterns.yod',

	'bodies.vesta',
	'bodies.juno',
	'bodies.pallas',
	'bodies.ceres',
	'form.autoOrb',
	'pair.numbered',
	'share.formatTall',
	'bodies.venus',
	'bodies.mars',
	'bodies.jupiter',
	'bodies.saturn',
	'bodies.uranus',
	'bodies.pluto',
	'bodies.lilith',
	'bodies.chiron',
	'bodies.vertex',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.fixed',
	// Only the fallback for an unknown sign name ("Sonne in X") equals English; real signs get "im Widder" etc.
	'table.inSign',
	'vedic.d9',
	'vedic.table.graha',
	'vedic.table.nakshatra',
	// "Venus aufgehend": the planet, then the word for the line, as in English.
	'astro.line',
	'astro.places.km',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic',
	'dayDashboard.calendar.maya',
	'dayDashboard.eclipses.total',
	'dayDashboard.eclipses.hybrid',
	'dayDashboard.observer.north',
	'dayDashboard.observer.south',
	'dayDashboard.observer.west',
	'wheelLayers.gates',
	'wheelLayers.vedic',
	'wheelLayers.animals[0]'
];

/** Sign name (nominative) → "in" + dative, as German astrologers write it: "im Widder", "in den Zwillingen". */
const IN_SIGN: Record<string, string> = {
	Widder: 'im Widder',
	Stier: 'im Stier',
	Zwillinge: 'in den Zwillingen',
	Krebs: 'im Krebs',
	Löwe: 'im Löwen',
	Jungfrau: 'in der Jungfrau',
	Waage: 'in der Waage',
	Skorpion: 'im Skorpion',
	Schütze: 'im Schützen',
	Steinbock: 'im Steinbock',
	Wassermann: 'im Wassermann',
	Fische: 'in den Fischen'
};
const inSign = (sign: string) => IN_SIGN[sign] ?? `in ${sign}`;

const chartPrivacy =
	'Wir nutzen Claude, wo es verfügbar ist, und andernfalls DeepSeek. Horoskope werden in deinem Browser berechnet. Für eine KI-Deutung senden wir dem KI-Anbieter die berechneten Horoskopdaten ohne Namen oder Geburtsdaten. Den Text einer Frage erhält der KI-Anbieter nur, wenn du eine stellst, dann aber vollständig. Wir speichern keine Horoskope oder Deutungen auf unseren Servern. Wer einen Horoskop-Link hat, kann die darin enthaltenen Geburtsdaten sehen.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km östlich der Stadt` : `${km} km westlich der Stadt`;

const de: Messages = {
	head: {
		social: 'In welchem Zeichen stand der Mond bei deiner Geburt? Entdecke dein Mondzeichen und deinen Aszendenten im Geburtshoroskop.',
		title: 'Geburtshoroskop kostenlos berechnen, mit Deutung | NatalView',
		description:
			'Berechne dein Geburtshoroskop kostenlos mit Geburtsdatum, Uhrzeit und Ort. Erfahre, was Sonne, Mond und Aszendent in deiner Radix bedeuten.'
	},
	notFound: {
		title: 'Seite nicht gefunden',
		heading: 'Diese Seite steht nicht am Himmel',
		lede: 'Der Link ist vielleicht veraltet oder enthält einen Tippfehler. Deine Horoskope sind weiterhin in diesem Browser gespeichert.',
		home: 'Zurück zu deinem Horoskop',
		or: 'oder öffne',
		error: 'Etwas ist schiefgelaufen',
		errorLede: 'Versuch es gleich noch einmal. Deine Horoskope sind weiterhin in diesem Browser gespeichert.'
	},
	hero: {
		titleBefore: 'Der Himmel',
		titleAccent: 'in dem Moment,',
		titleAfter: 'als du zur Welt kamst.',
		lede: 'Geburtshoroskop kostenlos berechnen, mit einer Deutung in einfachen Worten. Du kannst es auch für deine eigene KI herunterladen.',
		pairTitleBefore: 'Zwei Himmel,',
		pairTitleAccent: 'Seite an Seite.',
		pairLede:
			'Partnerhoroskop kostenlos berechnen: Vergleiche dein Horoskop mit dem eines Menschen, der dir wichtig ist.'
	},
	home: {
		tabsLabel: 'Geburtshoroskop, Kompatibilität, vedisches Horoskop oder Astrokartografie',
		otherTools: 'Weitere Tools',
		single: 'Horoskop',
		pair: 'Paar',
		vedic: 'Vedisch',
		map: 'Karte',
		singleFull: 'Geburtshoroskop',
		pairFull: 'Kompatibilität',
		vedicFull: 'Vedisches Horoskop (Jyotish)',
		mapFull: 'Astrokartografie'
	},
	header: {
		themeToggle: 'Zwischen hellem und dunklem Modus wechseln',
		light: 'Hell',
		dark: 'Dunkel',
		language: 'Sprache',
		blog: 'Blog'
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
		lmtNote:
			'Vor den Standardzeitzonen richteten sich die Uhren nach der Sonne. Wir verwenden für diesen Ort die mittlere Ortszeit.',
		limitedTesting: 'Dieses Jahr ist weniger gut getestet. Die Positionen sollten trotzdem stimmen.',
		overlap: (tz: string) =>
			`Diese Uhrzeit gab es in ${tz} zweimal, weil die Uhren zurückgestellt wurden. Welche meinst du?`,
		overlapFirst: (offset: string) => `Erste (${offset})`,
		overlapSecond: (offset: string) => `Zweite (${offset})`,
		gap: 'Hier wurden die Uhren vorgestellt, diese Uhrzeit gab es also nicht.',
		gapUse: (time: string) => `${time} verwenden`,
		outOfRange: 'Gib ein Geburtsdatum zwischen dem 1. Januar 1900 und heute ein.',
		settings: 'Einstellungen',
		advanced: 'Erweiterte Einstellungen',
		resetAdvanced: 'Zurücksetzen',
		orbs: 'Aspekte und Orben',
		orbHint:
			'Der Orbis ist die erlaubte Abweichung vom exakten Winkel. Automatisch gelten die üblichen Werte für jedes Paar von Himmelskörpern.',
		autoOrb: 'Auto',
		asteroids: 'Asteroiden',
		customAdvanced: 'Angepasst',
		zodiac: 'Tierkreis',
		tropical: 'Tropisch',
		sidereal: 'Siderisch (Lahiri)',
		houses: 'Häuser',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Ganzzeichen',
			koch: 'Koch',
			equal: 'Äqual',
			porphyry: 'Porphyrius',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Mondknoten',
		meanNode: 'Mittlerer Knoten',
		trueNode: 'Wahrer Knoten',
		cast: 'Horoskop berechnen'
	},
	place: {
		label: 'Geburtsort',
		placeholder: 'Hamburg oder Wien',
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
		polarHouses:
			'So weit vom Äquator entfernt ist Placidus nicht definiert, daher werden Porphyrius-Häuser gezeigt.',
		unknownTime:
			'Geburtszeit unbekannt: Der Mond kann bis zu 7° abweichen, Häuser und Aszendent sind ausgeblendet.',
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
		incognito: 'Geburtsdaten ausblenden',
		incognitoHint: 'Ohne Link, Geburtsdatum, -zeit und -ort',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Geburtsdaten ausgeblendet'
	},
	deep: {
		title: 'Ausführliche Deutung',
		body: 'Kommt bald. Wir prüfen gerade, ob Interesse daran besteht. Es wurde nichts abgebucht.',
		hint: 'Bis dahin schreibt dir „Meine Deutung erhalten“ kostenlos eine Deutung, direkt hier.'
	},
	question: {
		button: 'Stell deinem Horoskop eine Frage',
		buttonOf: (name: string) => `Frage zum Horoskop von ${name}`,
		left: (n: number) => (n === 1 ? 'Noch 1 kostenlose Frage' : `Noch ${n} kostenlose Fragen`),
		noneLeft: 'Momentan sind keine kostenlosen Fragen mehr verfügbar',
		title: 'Frag dein Horoskop',
		titleOf: (name: string) => `Frage zum Horoskop von ${name}`,
		label: 'Deine Frage',
		placeholder: 'Zum Beispiel: Warum fällt es mir schwer, einen Gang zurückzuschalten?',
		placeholderOther: 'Zum Beispiel: Was hilft dieser Person, zur Ruhe zu kommen?',
		examplesLabel: 'Oder wähle eine:',
		examples: ['Welche Arbeit passt zu mir?', 'Was brauche ich in der Liebe?', 'Wie tanke ich am besten auf?'],
		examplesOther: [
			'Welche Arbeit passt zu dieser Person?',
			'Was braucht diese Person in der Liebe?',
			'Wie tankt diese Person am besten auf?'
		],
		ask: 'Fragen',
		privacy: {
			claude: 'Für die Antwort werden deine Frage und das Horoskop (die Planetenstände, nie ein Name) an Claude geschickt. NatalView speichert diese Daten nicht. Schreib nichts hinein, was du nicht verschicken willst.',
			deepseek:
				'Für die Antwort werden deine Frage und das Horoskop (die Planetenstände, nie ein Name) an DeepSeek geschickt. DeepSeek kann diese Daten in China verarbeiten. NatalView speichert sie nicht. Schreib nichts hinein, was du nicht verschicken willst.'
		},
		notice: 'Wir speichern keine Antworten. Kopiere eine Antwort, wenn du sie behalten willst.',
		asked: 'Deine Frage',
		short: 'Kurz gesagt',
		writing: 'Die Antwort wird geschrieben…',
		limit: 'Du hast alle 3 kostenlosen Fragen genutzt. 24 Stunden nach jeder Antwort kannst du wieder eine Frage kostenlos stellen. Bis dahin kannst du weiter unseren Telegram-Bot fragen.',
		limitBot: 'In Telegram fragen'
	},
	bot: {
		title: 'Dein Horoskop in Telegram',
		sub: 'Speichere es in unserem Bot und stell ihm Fragen',
		pairTitle: 'Kompatibilität in Telegram',
		pairSub: 'Eine ausführliche Kompatibilitätsdeutung in unserem Bot'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: 'Deutung',
		year: 'Jahr',
		free: 'Kostenlose Deutung erhalten',
		privacy: { claude: 'So nutzt Claude dein Horoskop', deepseek: 'So nutzt DeepSeek dein Horoskop' },
		compatibility: 'Kompatibilität prüfen',
		add: 'Zweite Person hinzufügen',
		telegram: 'In Telegram öffnen',
		edit: 'Geburtsdaten bearbeiten'
	},
	reading: {
		get: 'Meine Deutung erhalten',
		open: 'Meine Deutung öffnen',
		getPair: 'Kompatibilitätsdeutung erhalten',
		openPair: 'Kompatibilitätsdeutung öffnen',
		sub: (topic: string) => `hier geschrieben, nur für dich: ${topic}`,
		privacy: {
			claude: 'Für die Deutung wird dein Horoskop (die Planetenstände, nie dein Name) an Claude geschickt. NatalView speichert diese Daten nicht.',
			deepseek:
				'Für die Deutung wird dein Horoskop (die Planetenstände, nie dein Name) an DeepSeek geschickt. DeepSeek kann diese Daten in China verarbeiten. NatalView speichert sie nicht.'
		},
		title: (topic: string) => `Deine Deutung · ${topic}`,
		titlePair: (topic: string) => `Eure Kompatibilität · ${topic}`,
		close: 'Schließen',
		notice: 'Wir speichern deine Deutung nicht. Wenn du die Seite verlässt oder neu lädst, ist sie weg. Speichere sie also, bevor du gehst.',
		writing: 'Deine Deutung wird geschrieben…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Wir schauen auf Sonne, Mond und Planeten…',
			'Wir lesen die Aspekte zwischen den Planeten…',
			'Wir sehen, wie die Planeten einander stützen…',
			'Wir bemerken, wo sie sich aneinander reiben…',
			'Wir suchen die stärksten Themen…'
		],
		strengths: 'Stärken',
		watchOut: 'Worauf du achten solltest',
		summary: 'In einem Absatz',
		disclaimer: 'Ein Horoskop ist eine symbolische Sprache zum Nachdenken, kein festgeschriebenes Schicksal.',
		keep: 'Speichere eine Kopie, bevor du die Seite verlässt.',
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
	patterns: {
		title: 'Aspektfiguren',
		empty: 'Mit diesen Einstellungen keine Figuren gefunden.',
		minor: 'Orbis für Nebenaspekte',
		off: 'Aus',
		method: 'Sonne bis Pluto. Für Hauptaspekte gelten deine Horoskop-Einstellungen. Die zusätzlichen Winkel sind 72°, 135°, 144° und 150°.',
		orb: 'Orbis',
		aspect: 'Aspekt',
		grandTrine: 'Großes Trigon',
		tSquare: 'T-Quadrat',
		grandCross: 'Großes Kreuz',
		yod: 'Yod',
		kite: 'Drachen',
		mysticRectangle: 'Mystisches Rechteck',
		pentagram: 'Pentagramm',
		hexagram: 'Hexagramm',
		minorTrine: 'Kleines Trigon',
		cradle: 'Wiege',
		hammer: 'Thors Hammer',
		boomerang: 'Bumerang',
		wedge: 'Keil'
	},
	returns: {
		title: 'Planetenrückkehr',
		planet: 'Planet wählen',
		anchor: 'Suchen um',
		earlier: 'Frühere Rückkehren',
		later: 'Spätere Rückkehren',
		searching: 'Rückkehren werden gesucht…',
		empty: 'Keine Rückkehren in diesem Zeitraum gefunden.',
		failure: 'Rückkehren konnten nicht berechnet werden. Versuche ein anderes Datum.',
		approximate: 'Geburtszeit unbekannt. Die Rückkehrzeiten sind ungefähr. Häuser und Achsen sind ausgeblendet.',
		method: 'Jeder Übergang markiert eine Rückkehr zur Geburtslänge. Die Horoskope gelten für den Geburtsort. Zeiten in UTC.',
		direct: 'Direktläufig',
		retrograde: 'Rückläufig',
		natal: 'Geburtshoroskop',
		both: 'Beide',
		returned: 'Rückkehrhoroskop'
	},
	releasing: {
		earlier: 'Vorherige Periode',
		later: 'Nächste Periode',
		title: 'Zodiacal Releasing',
		spirit: 'Los des Geistes',
		fortune: 'Los des Glücks',
		level: 'Ebene',
		bond: 'Lösung des Bandes',
		year: 'Jahreslänge',
		days: 'Tage',
		method: 'Jede Zeile unterteilt den darüber ausgewählten Zeitraum. Wähle ein Zeichen, um zu seiner ersten Minute zu springen.',
		chart: 'Himmel zum gewählten Zeitpunkt',
		outside: 'Der gewählte Zeitpunkt liegt außerhalb des Ephemeridenbereichs.',
		unknown: 'Gib eine Geburtszeit ein, um die Zeitperioden und den Himmel zu einem gewählten Zeitpunkt zu sehen.'
	},
	firdaria: {
		title: 'Firdaria',
		day: 'Taggeburt',
		night: 'Nachtgeburt',
		order: 'Nachtreihenfolge',
		early: 'Mondknoten nach Mars',
		late: 'Mondknoten nach Merkur',
		major: 'Hauptperiode',
		minor: 'Unterperiode',
		method: 'Der Zyklus wiederholt sich alle 75 Jahre. Jede Planetenperiode hat sieben gleiche Teile. Die Mondknoten haben keine Unterperioden.',
		north: 'Nördlicher Mondknoten',
		south: 'Südlicher Mondknoten'
	},
	dayDashboard: {
		calendar: {
			title: 'Kalender',
			maya: 'Maya',
			more: 'Weitere Kalender',
			personal: 'Persönlicher Tag',
			method: 'So wird gerechnet',
			explain:
				'Addiere die Ziffern deines Geburtsmonats und Geburtstags zu denen des gewählten Datums. Bilde so lange die Quersumme, bis eine Ziffer übrig bleibt.',
			numerology: 'Numerologie',
			civil: 'Datumswechsel um Mitternacht · Bürgerlicher islamischer Kalender'
		},
		patterns: {
			rose: 'Planetenrose',
			threads: 'Fäden der Zeit',
			earth: 'Erde',
			sun: 'Sonne',
			projection: 'Beobachtungspunkt',
			rotation: 'Drehung',
			tilt: 'Neigung',
			approaches: 'Größte Annäherungen',
			reset: 'Ansicht zurücksetzen',
			roseHelp: 'Acht Jahre Bewegung. Wähle eine Annäherung, um die Uhr dorthin zu stellen.',
			threadHelp: 'Zieh seitwärts, um die Ansicht zu drehen, oder senkrecht, um dich durch die Zeit zu bewegen.',
			threadsDate: 'Gewähltes Datum',
			distance: 'Abstand zur Erde in AE'
		},
		differentHouse: 'Planeten in einem anderen Haus',
		birthDate: 'Geburtsdatum',
		title: 'Tagesübersicht',
		active: 'Aktive Aspekte',
		upcoming: 'Exakte Transite · Jupiter bis Pluto',
		empty: 'Keine exakten Transite in den nächsten 365 Tagen.',
		life: 'Tage seit der Geburt',
		illuminated: 'Beleuchtet',
		balance: 'Aspektverteilung',
		none: 'Keine',
		nextYear: 'Nächste 365 Tage',
		stations: 'Richtungswechsel',
		houses: 'Langsame Planeten in den Geburtshäusern',
		direct: 'Direktläufig',
		retrograde: 'Rückläufig',
		unknownHouses: 'Für die Geburtshäuser wird eine Geburtszeit benötigt.',
		noChanges: 'Keine Änderungen in diesem Zeitraum',
		eclipses: {
			title: 'Finsternisse',
			note: 'Globales Maximum · Sichtbarkeit je nach Standort',
			solar: 'Sonnenfinsternis',
			lunar: 'Mondfinsternis',
			total: 'Total',
			partial: 'Partiell',
			annular: 'Ringförmig',
			hybrid: 'Hybrid',
			penumbral: 'Halbschatten',
			empty: 'Keine Finsternisse in diesem Zeitraum'
		},
		observer: {
			sky: 'Himmel vor Ort',
			place: 'Ort des Horoskops',
			hour: 'Planetenstunde',
			rise: 'Sonnenaufgang',
			set: 'Sonnenuntergang',
			day: 'Tag',
			night: 'Nacht',
			above: 'Über dem Horizont',
			below: 'Unter dem Horizont',
			altitude: 'Höhe',
			azimuth: 'Azimut',
			north: 'N',
			south: 'S',
			east: 'O',
			west: 'W',
			unavailable: 'Für Planetenstunden muss die Sonne im Tageslauf auf- und untergehen.',
			note: 'Geometrischer Horizont · Ohne Refraktion und Gelände'
		}
	},
	wheelView: {
		zoomIn: 'Vergrößern',
		zoomOut: 'Verkleinern',
		fit: 'Ansicht zurücksetzen',
		pan: 'Zum Verschieben ziehen oder Pfeiltasten verwenden.',
		inward: 'Nach innen',
		outward: 'Nach außen',
		order: 'Ebenenfolge',
		appearance: 'Darstellung',
		classic: 'Klassisch',
		luminous: 'Leuchtend',
		contrast: 'Kontrast'
	},
	wheelLayers: {
		title: 'Radebenen',
		gates: 'Human Design',
		numerology: 'Numerologie',
		chinese: 'Chinesische Tierkreiszeichen',
		hebrew: 'Hebräische Monate',
		vedic: 'Nakshatras',
		tarot: 'Tarot-Dekane',
		reset: 'Ebenen ausblenden',
		unavailable: 'Nicht verfügbar',
		animals: [
			'Tiger',
			'Hase',
			'Drache',
			'Schlange',
			'Pferd',
			'Ziege',
			'Affe',
			'Hahn',
			'Hund',
			'Schwein',
			'Ratte',
			'Büffel'
		],
		suits: ['Stäbe', 'Münzen', 'Schwerter', 'Kelche']
	},
	timingTools: {
		pin: 'Anheften',
		pinned: 'Angeheftet',
		pinPanel: 'Panel anheften',
		unpinPanel: 'Panel lösen',
		iconsOnly: 'Nur Symbole',
		paneWidth: 'Breite des Hauptbereichs',
		paneHeight: 'Höhe der oberen Vorschau',
		paneReset:
			'Zieh oder nutze die Pfeiltasten, um die Größe zu ändern. Doppelklicke oder drücke die Eingabetaste, um sie zurückzusetzen.',
		showLabels: 'Beschriftungen anzeigen',
		tools: 'Zeitwerkzeuge',
		settings: 'Horoskopeinstellungen',
		periods: 'Perioden',
		explore: 'Erkunden',
		display: 'Anzeige',
		planet: 'Ausgewählter Planet'
	},
	timingFocus: {
		title: 'Fokusansicht',
		all: 'Übersicht',
		bands: 'Zeitleisten',
		tunnel: 'Tunnel',
		wheel: 'Rad'
	},
	tunnel: {
		title: 'Transittunnel',
		rotate: 'Tunnel drehen',
		reset: 'Drehung zurücksetzen',
		span: 'Zeitspanne',
		help: 'Zieh, um den Tunnel zu drehen. Wähle einen Ring, um das Datum zu ändern.',
		unavailable: 'Der Tunnel ist für dieses Datum nicht verfügbar.'
	},
	angleTracks: {
		title: 'Achsen am Geburtsort',
		earlier: 'Vorheriger Zeichenwechsel',
		later: 'Nächster Zeichenwechsel',
		back: 'Eine Minute zurück',
		forward: 'Eine Minute vor',
		span: 'Zeitspanne',
		local: 'Ortszeit',
		zoomIn: 'Vergrößern',
		zoomOut: 'Verkleinern',
		play: 'Abspielen',
		pause: 'Anhalten',
		hide: 'Zeitleisten ausblenden',
		show: 'Zeitleisten einblenden',
		speed: 'Minuten pro Sekunde'
	},
	election: {
		title: 'Zeitpunkt finden',
		help: 'Alle Bedingungen müssen am Geburtsort erfüllt sein. Zeiten in UTC. Die Ergebnisse zeigen die erste und letzte passende volle Minute.',
		sign: 'Tierkreiszeichen',
		aspect: 'Aspekt',
		motion: 'Bewegung',
		phase: 'Mondphase',
		horizon: 'Horizont',
		house: 'Ganzzeichenhaus',
		above: 'Über dem Horizont',
		below: 'Unter dem Horizont',
		retro: 'Rückläufig',
		direct: 'Direktläufig',
		waxing: 'Zunehmend',
		waning: 'Abnehmend',
		body: 'Himmelskörper',
		other: 'Zweiter Planet',
		orb: 'Orbis',
		condition: 'Bedingung',
		remove: 'Entfernen',
		add: 'Bedingung hinzufügen',
		search: 'Suchen',
		cancel: 'Abbrechen',
		empty: 'Keine passenden Minuten.',
		failure: 'Prüfe die Bedingungen und versuche es erneut.',
		more: 'Mehr anzeigen',
		days: 'Tage',
		start: 'Beginn',
		limit: 'Die Suche nach Ganzzeichenhäusern ist bis 60° Breite verfügbar.',
		results: 'Passende Zeiten',
		open: 'Himmel anzeigen'
	},
	directions: {
		sky: 'Himmel',
		progressed: 'Sekundärprogressionen',
		arc: 'Sonnenbogen',
		method: 'Horoskopmethode',
		progressedInfo:
			'Ein Tag nach der Geburt entspricht 365,2422 Lebenstagen. Die Achsen werden für die progressive Zeit am Geburtsort berechnet.',
		arcInfo:
			'Jeder Geburtspunkt und jede Häuserspitze rückt um die Änderung der Sonnenlänge im progressiven Zeitraum vor.',
		epoch: 'Progressive Zeit',
		amount: 'Sonnenbogen',
		unknown:
			'Geburtszeit unbekannt. Die Positionen beruhen auf einer geschätzten Zeit. Der Mond kann das Zeichen wechseln. Achsen und Häuser entfallen.'
	},
	profections: {
		overview: 'Zeitübersicht',
		zoom: 'Zeitskala',
		title: 'Jahresprofektionen',
		age: 'Alter',
		ruler: 'Jahresherrscher',
		months: 'Monatsprofektionen',
		cycle: '12-Jahres-Zyklus',
		previous: 'Vorheriges Jahr',
		next: 'Nächstes Jahr',
		current: 'Aktuelles Jahr',
		unknown: 'Gib eine Geburtszeit ein, um die Jahresprofektionen zu berechnen.',
		method: 'Mit jedem Geburtstag rückt die Profektion vom Aszendenten aus um ein ganzes Zeichen weiter. Das Jahr beginnt zur Geburtszeit in UTC. Die Monatsabschnitte teilen es in zwölf gleiche Teile.',
		leap: 'In Jahren ohne 29. Februar beginnt der Zeitraum am 28. Februar.',
		monthRuler: 'Monatsherrscher',
		before: 'Profektionen beginnen mit der Geburt.'
	},
	workspace: {
		invalidLink: 'Dieser Horoskoplink konnte nicht geöffnet werden. Gib die Geburtsdaten erneut ein.',
		title: 'Arbeitsbereich für Zeitphasen',
		sample: 'Beispielhoroskop',
		edit: 'Geburtsdaten bearbeiten',
		open: 'Arbeitsbereich für Zeitphasen öffnen',
		explorer: 'Zeit-Explorer',
		openExplorer: 'Zeit-Explorer öffnen',
		frameError:
			'Der Zeit-Explorer konnte nicht geladen werden. Lade die Seite neu oder öffne den Arbeitsbereich für Zeitphasen.'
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
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, Orbis ${orb}°, ${applying ? 'applikativ' : 'separativ'}`,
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
		footer: 'Berechnung  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Open Source (AGPL-3.0)',
		places: 'Orte: GeoNames (CC BY 4.0)',
		engine: 'Berechnungen mit',
		siteBy: 'Website von',
		bot: 'Telegram-Bot'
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
		unknownTime:
			'Die Geburtszeit ist unbekannt: Lass Häuser, Aszendent und MC außer Acht und betrachte die Mondposition nur als ungefähr.',
		answerIn: 'Antworte auf Deutsch.'
	},
	topics: {
		personality: 'Persönlichkeit',
		love: 'Liebe & Beziehungen',
		work: 'Beruf & Berufung',
		year: 'Das kommende Jahr'
	},
	signs: [
		'Widder',
		'Stier',
		'Zwillinge',
		'Krebs',
		'Löwe',
		'Jungfrau',
		'Waage',
		'Skorpion',
		'Schütze',
		'Steinbock',
		'Wassermann',
		'Fische'
	],
	bodies: {
		sun: 'Sonne',
		moon: 'Mond',
		mercury: 'Merkur',
		venus: 'Venus',
		mars: 'Mars',
		jupiter: 'Jupiter',
		saturn: 'Saturn',
		uranus: 'Uranus',
		neptune: 'Neptun',
		pluto: 'Pluto',
		node: 'Mondknoten',
		lilith: 'Lilith',
		chiron: 'Chiron',
		ceres: 'Ceres',
		pallas: 'Pallas',
		juno: 'Juno',
		vesta: 'Vesta',
		fortune: 'Glückspunkt',
		vertex: 'Vertex',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'Konjunktion',
		sextile: 'Sextil',
		square: 'Quadrat',
		trine: 'Trigon',
		opposition: 'Opposition'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Was verraten eure Geburtshoroskope über eure Kommunikation? Vergleicht eure Planeten in einer kostenlosen Synastrie.',
			title: 'Partnerhoroskop kostenlos berechnen: Synastrie | NatalView',
			description:
				'Partnerhoroskop (Synastrie) kostenlos berechnen, ohne Anmeldung: zwei Horoskope nebeneinander, die Aspekte zwischen euch und wie gut ihr zusammenpasst.'
		},
		add: 'Kompatibilität: zweite Person hinzufügen',
		firstPerson: 'Erste Person',
		samePerson: 'Diese Geburtsdaten stimmen mit denen der ersten Person überein. Wähle jemand anderen.',
		secondTitle: 'Zweite Person',
		next: 'Weiter: zweite Person',
		edit: 'Ändern',
		secondLocal:
			'Das Horoskop der zweiten Person wird in deinem Browser berechnet. Nichts wird auf einem Server gespeichert.',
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
			`${total} ${total === 1 ? 'Aspekt' : 'Aspekte'} zwischen den beiden Horoskopen: ${harmonious} ${harmonious === 1 ? 'harmonischer' : 'harmonische'}, ${tense} ${tense === 1 ? 'spannungsreicher' : 'spannungsreiche'}, ${conjunctions} ${conjunctions === 1 ? 'Konjunktion' : 'Konjunktionen'}.`,
		closestHead: 'Die engsten Aspekte',
		angles: { asc: 'Aszendent', mc: 'Himmelsmitte' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aBody} (${aLabel ?? 'Du'}) und ${bBody} (${bLabel ?? 'Du'}): ${aspect}`,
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
		local: 'Diese Liste wird nur in diesem Browser gespeichert.',
		cancel: 'Abbrechen',
		saveButton: 'Speichern',
		savedAs: (name: string) => `Als ${name} gespeichert`,
		getReading: (name: string) => `Deutung für ${name} erhalten`,
		openReading: (name: string) => `Deutung für ${name} öffnen`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Deutung für ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Eine andere Seite des Horoskops von ${name} lesen`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Eine andere Seite: ${pair}`,
		rename: 'Umbenennen',
		forget: 'Vergessen',
		forgetAsk: (name: string) => `${name} vergessen?`,
		forgetAll: 'Alle vergessen',
		forgetAllAsk: 'Alle in diesem Browser gespeicherten Personen vergessen?',
		storage:
			'Nur in diesem Browser auf diesem Gerät gespeichert. Wenn du die Websitedaten des Browsers löschst, sind sie auch weg.',
		failed: 'Dieser Browser hat das Speichern nicht erlaubt. Private Fenster blockieren das oft.',
		orSomeoneNew: 'oder jemand Neues',
		newChart: 'Neues Horoskop',
		timeUnknown: 'Zeit unbekannt'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'Entdecke in deinem vedischen Horoskop das Nakshatra des Mondes bei deiner Geburt und den Planeten deiner aktuellen Dasha.',
			title: 'Vedisches Horoskop (Jyotish) kostenlos berechnen | NatalView',
			description:
				'Vedisches Geburtshoroskop (Jyotish) kostenlos berechnen, ohne Anmeldung: das quadratische Horoskop, Nakshatras, deine aktuelle Periode (Dasha) und eine Deutung.'
		},
		titleBefore: 'Dein Horoskop,',
		titleAccent: 'auf vedische Art.',
		lede: 'Vedisches Geburtshoroskop (Jyotish) kostenlos berechnen: der siderische Tierkreis, das quadratische Horoskop, die Nakshatras und die Perioden deines Lebens.',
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
			hint: 'Tippe auf den Namen eines Planeten, um eine kurze Deutung zu sehen.',
			or: (a: string, b: string) => `${a} oder ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'Aszendent',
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
			chandra:
				'Die Häuser werden vom Zeichen des Mondes aus gezählt (Chandra Lagna), weil die Geburtszeit unbekannt ist.',
			noHouses:
				'An diesem Tag wechselt der Mond das Zeichen, deshalb hat das Horoskop ohne Geburtszeit keine Häuser.',
			southOnly: 'Im südindischen Stil gezeigt: Der nordindische braucht ein erstes Haus.',
			noDasha:
				'Die Perioden und das Navamsa brauchen die Geburtszeit: Eine Stunde verschiebt die Daten um Monate. Gib deine Geburtszeit an, um sie zu sehen.'
		},
		skipLabel: 'Vedisches Horoskop. Drücken, um die Animation zu überspringen.',
		sharedChart: 'Ein geteiltes vedisches Horoskop',
		basis: {
			aspects: (a: string, b: string) => `Aspekt: ${a} auf ${b}`,
			period: (maha: string, antar: string) => `Periode ${maha} / ${antar}`
		},
		download: {
			imageSub: 'PNG · quadratisches Horoskop und Tabelle',
			textSub: '.txt · Horoskop, Perioden und Prompt'
		},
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
			unknownTime:
				'Die Geburtszeit ist unbekannt: Es gibt kein Lagna und keine Perioden. Häuser, falls angegeben, zählen vom Mond aus.'
		}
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
			sun: 'deiner Sonne',
			moon: 'deinem Mond',
			mercury: 'deinem Merkur',
			venus: 'deiner Venus',
			mars: 'deinem Mars',
			jupiter: 'deinem Jupiter',
			saturn: 'deinem Saturn',
			asc: 'deinem Aszendenten',
			mc: 'deiner Himmelsmitte'
		},
		theme: {
			jupiter: 'Wachstum und Glück',
			saturn: 'Prüfungen und Struktur',
			uranus: 'plötzlicher Wandel',
			neptune: 'Träume und Nebel',
			pluto: 'tiefer Wandel'
		},
		area: {
			sun: 'in deinem Wesen',
			moon: 'in deinen Gefühlen',
			mercury: 'in deinem Denken und Reden',
			venus: 'in Liebe und Geld',
			mars: 'in Antrieb und Wut',
			jupiter: 'in deinen Hoffnungen und Überzeugungen',
			saturn: 'in deinen Pflichten',
			asc: 'in deiner Wirkung auf andere',
			mc: 'in Beruf und Ansehen'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Insgesamt',
		readingToday: 'für deinen Himmel heute',
		readingOn: (date: string) => `für deinen Himmel am ${date}`,
		viewTitle: (date: string) => `Dein Himmel · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: 'Welche Planetenlinien verlaufen nahe deiner Stadt? Vergleiche Orte auf deiner persönlichen Astrokartografie-Karte.',
			title: 'Astrokartografie kostenlos: Karte und Linien | NatalView',
			description:
				'Mit dem Astrokartographie-Rechner siehst du deine Planetenlinien auf der Weltkarte. Wähle eine Stadt und erfahre, welche Linien in ihrer Nähe verlaufen.'
		},
		titleBefore: 'Deine Planeten,',
		titleAccent: 'auf der Weltkarte.',
		lede: 'Astrokartografie kostenlos berechnen: Finde nahe den Linien deiner Planeten die Städte, die für Liebe, Beruf, Zuhause und mehr am besten zu dir passen.',
		timeNote:
			'Die Karte braucht deine Geburtszeit: Pro 4 Minuten Abweichung verschieben sich die Linien um etwa 100 km.',
		needTime:
			'Die Karte braucht eine Geburtszeit. Die Erde dreht sich alle vier Minuten um ein Grad weiter, deshalb könnten die Linien ohne Uhrzeit überall verlaufen. Gib die Uhrzeit ein, auch eine ungefähre, oder sieh dir dein Horoskop ohne sie an.',
		seeChart: 'Mein Horoskop ohne Uhrzeit ansehen',
		showMap: 'Meine besten Städte zeigen',
		/** Read after the planet's name: "Venus aufgehend", "Saturn im Nadir". */
		kinds: { asc: 'aufgehend', dsc: 'untergehend', mc: 'am MC', ic: 'am IC' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'Insgesamt',
			love: 'Liebe',
			career: 'Beruf',
			home: 'Zuhause & Ruhe',
			luck: 'Glück & Wachstum',
			creative: 'Kreativität'
		},
		themesLabel: 'Wofür die Orte passen',
		map: {
			label: 'Weltkarte mit deinen Planetenlinien und den Orten, die zu dir passen',
			zoomIn: 'Vergrößern',
			zoomOut: 'Verkleinern',
			credit: 'Kartendaten',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globus',
			flat: 'Flache Karte'
		},
		places: {
			title: 'Orte, die zu dir passen',
			sub: 'Länder nach ihrer besten Stadt: Je näher deine Linien dafür liegen, desto höher.',
			onLine: 'auf einer Linie',
			km: (km: string) => `${km} km`,
			back: 'Alle Orte',
			why: (city: string) => `Warum ${city}`,
			/** "Venus im Zenit, 60 km östlich von Moskau". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, ${cityDistance(km, side)}`,
			through: (line: string) => `${line}, mitten durch die Stadt`,
			also: (list: string) => `Auch in der Nähe: ${list}.`
		},
		city: {
			label: 'Eine Stadt prüfen',
			placeholder: 'Stadt, z. B. Lissabon',
			near: 'Linien in der Nähe',
			none: 'Keine Linien im Umkreis von 700 km.',
			distance: cityDistance,
			strong: 'hier stark',
			felt: 'hier spürbar',
			angles: (rising: string, mc: string) => `Hier hättest du Aszendent ${rising} und Himmelsmitte ${mc}.`
		},
		download: {
			text: 'Orte als Text',
			imageSub: 'PNG · die Karte und deine Orte',
			textSub: '.txt · deine Orte für jedes Thema'
		},
		share: { nativeTitle: 'Meine Astrokartografie' },
		image: { brand: 'Astrokartografie' },
		reading: {
			more: 'Diese Stadt für ein anderes Thema',
			get: 'Meine Deutung für die Stadt erhalten',
			open: 'Meine Deutung für die Stadt öffnen',
			privacy: {
				claude: 'Für die Deutung werden dein Horoskop (die Planetenstände, nie dein Name oder deine Geburtsdaten), der Stadtname, das Land (falls bekannt) und nahe Linien an Claude geschickt. NatalView speichert diese Daten nicht.',
				deepseek:
					'Für die Deutung werden dein Horoskop (die Planetenstände, nie dein Name oder deine Geburtsdaten), der Stadtname, das Land (falls bekannt) und nahe Linien an DeepSeek geschickt. DeepSeek kann diese Daten in China verarbeiten. NatalView speichert sie nicht.'
			}
		},
		pair: {
			show: 'Orte für euch beide zeigen',
			title: 'Orte für euch beide',
			sub: 'Länder nach ihrer besten Stadt für euch beide: nah an den Linien von euch beiden.',
			back: 'Zurück zu meiner Karte'
		},
		reflect:
			'Zur Selbstreflexion: Die Linien beschreiben Tendenzen, die Astrologen an Orten sehen, keine Empfehlung, umzuziehen oder zu reisen.'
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
			},
			astro: {
				title: 'Wie die *Linien* entstehen',
				body: [
					'In der Minute deiner Geburt gab es für jeden Planeten Orte auf der Erde, an denen er **aufging**, und andere, an denen er **unterging**. Entlang eines Meridians stand er an der **Himmelsmitte (MC)**, dem höchsten Punkt seiner täglichen Bahn. Entlang des gegenüberliegenden Meridians, auf der anderen Seite der Erde, stand er an der **Himmelstiefe (IC)**, dem tiefsten Punkt dieser Bahn. Verbindet man diese Orte, ergeben sich vier Linien pro Planet.',
					'Für Astrologen rücken an einem Ort **nahe einer Linie** die Themen dieses Planeten in den Vordergrund. Die Erde dreht sich alle vier Minuten um ein Grad, deshalb entscheidet die **Geburtszeit**, wo die Linien verlaufen.'
				],
				facts: [
					{ value: '40', label: 'Linien: vier für jeden der zehn Planeten' },
					{ value: '~100 km', label: 'wandert eine Linie bei 4 Minuten Zeitunterschied' },
					{ value: '0', label: 'Kartendienste, die sehen, wohin du schaust' }
				]
			}
		},
		natal: [
			{
				q: 'Ist NatalView kostenlos?',
				a: 'Ja. Das Horoskop, die vollständige Tabelle der Stellungen und die Deutung auf dieser Seite sind kostenlos, und du musst dich nirgends anmelden.'
			},
			{
				q: 'Brauche ich meine genaue Geburtszeit?',
				a: 'Für den Aszendenten und die Häuser ja: Der Aszendent wechselt etwa alle zwei Stunden das Zeichen. Ohne Uhrzeit bekommst du trotzdem jeden Planeten in seinem Zeichen; setz einfach den Haken bei „Ich kenne die Geburtszeit nicht“.'
			},
			{
				q: 'Welchen Tierkreis und welches Häusersystem verwendet NatalView?',
				a: 'Den tropischen Tierkreis und Placidus-Häuser, wie die meisten westlichen Astrologen. Unter „Einstellungen“ kannst du auf den siderischen Tierkreis oder ein anderes Häusersystem umstellen, etwa Ganzzeichen, Koch oder Äqual.'
			},
			{
				q: 'Wie genau ist das Horoskop?',
				a: 'Für Planetenpositionen und Häuser verwenden wir Sizuste Ephemeris. Wir berücksichtigen Geburtszeit und Geburtsort sowie die damalige Zeitzone und Sommerzeit.'
			},
			{
				q: 'Werden meine Geburtsdaten gespeichert?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'Wie funktioniert die Kompatibilität hier?',
				a: 'Beide Geburtshoroskope werden berechnet und nebeneinandergelegt. Die Aspekte zwischen den Planeten des einen und denen des anderen zeigen, wo es zwischen euch leicht fließt und wo es reibt, so wie Astrologen eine Synastrie lesen.'
			},
			{
				q: 'Brauchen wir beide die genaue Geburtszeit?',
				a: 'Sie hilft, ist aber nicht nötig. Ohne Uhrzeit fallen Aszendent und Häuser für diese Person weg, die Planeten werden trotzdem verglichen.'
			},
			{
				q: 'Ist es kostenlos?',
				a: 'Ja. Beide Horoskope, die Tabelle der Aspekte zwischen ihnen und die Deutung auf dieser Seite sind kostenlos, ohne Anmeldung.'
			},
			{
				q: 'Wird etwas gespeichert?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'Welcher Tierkreis stimmt?',
				a: 'Beide, für das, was sie messen. Der westliche Tierkreis folgt den Jahreszeiten, der vedische den Sternen. Die westliche Astrologie liest den ersten, Jyotish hat schon immer den zweiten gelesen.'
			},
			{
				q: 'Brauche ich meine Geburtszeit?',
				a: 'Für den Aszendenten, das Navamsa und die Dasha-Perioden ja. Allein der Aszendent wechselt etwa alle zwei Stunden das Zeichen. Wenn ein Planet an diesem Tag das Zeichen wechselt, zeigen wir ohne Uhrzeit die möglichen Zeichen. Die Häuser werden dann vom Zeichen des Mondes aus gezählt (Chandra Lagna), aber nur, wenn der Mond den ganzen Tag in einem Zeichen bleibt.'
			},
			{
				q: 'Warum wandert meine Sonne, aber nicht mein Aszendent?',
				a: 'Jeder Punkt wandert nur, wenn er in den ersten 24° seines westlichen Zeichens steht. Deine Punkte stehen auf unterschiedlichen Graden, deshalb können sie unterschiedlich landen.'
			},
			{
				q: 'Wird etwas gespeichert?',
				a: chartPrivacy
			},
			{
				q: 'Welches Ayanamsa und welche Häuser verwendet es?',
				a: 'Das Lahiri-Ayanamsa, das in Indien am häufigsten verwendet wird, und Ganzzeichen-Häuser wie im klassischen Jyotish.'
			},
			{
				q: 'Was sind die Perioden (Dashas)?',
				a: 'Das Vimshottari-Dasha-System teilt ein Leben in Perioden, die jeweils von einem Planeten regiert werden. Die Seite zeigt die Periode, in der du gerade bist, ihre Unterperiode und wann diese Unterperiode endet.'
			}
		],
		astro: [
			{
				q: 'Was ist Astrokartografie?',
				a: 'Eine Weltkarte deines Geburtshoroskops. Ihre Linien zeigen, wo jeder Planet in der Minute deiner Geburt aufging, unterging, an der Himmelsmitte (MC) oder an der Himmelstiefe (IC) stand. Die MC-Linie und die IC-Linie eines Planeten verlaufen auf gegenüberliegenden Meridianen. Astrologen nutzen die Karte, um über Orte zum Leben, Arbeiten oder Reisen nachzudenken.'
			},
			{
				q: 'Brauche ich meine genaue Geburtszeit?',
				a: 'Ja. Die Erde dreht sich alle vier Minuten um ein Grad, deshalb verschieben 4 Minuten Abweichung jede Linie am Äquator um etwa 100 km. Ohne Uhrzeit gibt es keine Karte.'
			},
			{
				q: 'Wie nah muss eine Linie sein?',
				a: 'Im Umkreis von etwa 300 km gilt eine Linie meist als stark, bis etwa 700 km als noch spürbar. Weiter weg wird sie für eine Stadt nicht aufgeführt.'
			},
			{
				q: 'Sollte ich wegen einer Linie umziehen?',
				a: 'Nein. Die Linien beschreiben Tendenzen, die Astrologen an Orten sehen, zur Selbstreflexion. Ein Umzug hängt von weit mehr ab als von einer Karte.'
			},
			{
				q: 'Wird irgendetwas verschickt?',
				a: 'Wir nutzen Claude, wo es verfügbar ist, und andernfalls DeepSeek. Für eine Städtedeutung senden wir dem KI-Anbieter die gewählte Stadt, das Land (falls bekannt), nahe Linien und berechnete Horoskoppositionen, ohne deinen Namen oder deine Geburtsdaten. Die Karte wird in deinem Browser gezeichnet. Wer einen geteilten Kartenlink hat, kann die darin enthaltenen Geburtsdaten sehen.'
			}
		]
	}
};

export default de;
