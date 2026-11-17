import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered', 'pair.crossCount', 'pair.aspect',
	'share.formatTall', 'share.incognito',
	'form.date',
	'form.tropical',
	'place.latitude',
	'place.longitude',
	'download.image',
	'table.applyingShort',
	'table.separatingShort',
	'table.elements.air',
	'table.modes.mutable',
	'signs[3]',
	'bodies.mars',
	'bodies.jupiter',
	'bodies.uranus',
	'bodies.neptune',
	'bodies.lilith',
	'bodies.chiron',
	'bodies.fortune',
	'bodies.vertex',
	'aspects.sextile',
	'aspects.opposition',
	'table.counts',
	'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada',
	'sky.pause',
	'account.code'
];

/** French counts: 0 and 1 are singular, 2 and more plural. */
const count = (n: number, one: string, many: string) => `${n} ${n < 2 ? one : many}`;

/** The first of the month is written « 1er » in French ("1 novembre" from Intl becomes "1er novembre"). */
const first = (date: string) => date.replace(/^1(?=\s)/, '1er');

// French typography: no-break space ( ) before a colon and inside « », narrow no-break space ( ) before ? ! ;
const fr: Messages = {
	head: {
		title: 'NatalView : votre thème astral exact, gratuit et pensé pour l’IA',
		description: 'Votre thème astral exact, gratuit et sans inscription. Connectez-vous pour une lecture, ou pour télécharger le thème pour votre propre IA.'
	},
	hero: {
		titleBefore: 'Le ciel,',
		titleAccent: 'à l’instant',
		titleAfter: 'de votre arrivée.',
		lede: 'Votre thème exact, gratuit. Connectez-vous pour une lecture ici même, ou obtenez le texte pour votre propre IA.',
		pairTitleBefore: 'Deux ciels,',
		pairTitleAccent: 'côte à côte.',
		pairLede: 'Vous et une personne qui vous est chère : découvrez où vos thèmes se rejoignent.'
	},
	home: {
		tabsLabel: 'Thème astral, compatibilité ou thème védique',
		single: 'Astral',
		pair: 'Duo',
		vedic: 'Védique',
		singleFull: 'Thème astral',
		pairFull: 'Compatibilité',
		vedicFull: 'Thème védique (Jyotish)'
	},
	header: {
		tagline: 'Thème gratuit. Logiciel libre.',
		themeToggle: 'Basculer entre mode clair et mode sombre',
		light: 'Clair',
		dark: 'Sombre',
		language: 'Langue'
	},
	form: {
		date: 'Date',
		dateFormatHint: 'JJ.MM.AAAA',
		datePlaceholder: 'JJ.MM.AAAA',
		noSuchDate: 'Cette date n’existe pas',
		badDay: 'Jour : de 01 à 31',
		badMonth: 'Mois : de 01 à 12',
		calendar: 'Choisir la date dans un calendrier',
		calendarTitle: 'Choisir dans un calendrier',
		time: 'Heure',
		unknownTime: 'Je ne connais pas l’heure de naissance',
		future: 'Cette date est dans le futur. Saisissez une date passée ou celle d’aujourd’hui.',
		tooEarly: 'Nous calculons les thèmes des personnes nées à partir de 1900.',
		offsetLabel: 'Décalage UTC',
		offsetSave: 'enregistrer',
		offsetCancel: 'annuler',
		offsetEdit: 'modifier',
		offsetReset: 'réinitialiser',
		offsetFormatError: 'Utilisez un format comme +04:00 ou -05:30.',
		offsetSetByYou: 'défini par vous',
		offsetLmt: 'temps moyen local',
		offsetDst: 'heure d’été',
		pre1970: 'Vérifiez le décalage UTC pour les naissances avant 1970',
		lmtNote: 'Avant l’adoption des fuseaux horaires, les horloges suivaient le soleil. Nous utilisons le temps moyen local de ce lieu.',
		limitedTesting: 'Cette année a été peu testée. Les positions devraient malgré tout être exactes.',
		overlap: (tz: string) => `Cette heure a existé deux fois dans le fuseau ${tz}, car on a reculé les horloges. Laquelle ?`,
		overlapFirst: (offset: string) => `Première (${offset})`,
		overlapSecond: (offset: string) => `Deuxième (${offset})`,
		gap: 'Ici, les horloges ont avancé, donc cette heure n’a pas existé.',
		gapUse: (time: string) => `Utiliser ${time}`,
		outOfRange: 'Nous pouvons calculer les naissances entre 1800 et 2399.',
		settings: 'Réglages',
		zodiac: 'Zodiaque',
		tropical: 'Tropical',
		sidereal: 'Sidéral (Lahiri)',
		houses: 'Maisons',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Signes entiers', koch: 'Koch', equal: 'Maisons égales',
			porphyry: 'Porphyre', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nœud lunaire',
		meanNode: 'Nœud moyen',
		trueNode: 'Nœud vrai',
		cast: 'Calculer mon thème',
		privacy: 'Calculé dans votre navigateur. Conservé seulement si vous vous connectez et l’enregistrez.'
	},
	place: {
		label: 'Lieu de naissance',
		placeholder: 'Ville, par ex. Lyon ou Montréal',
		formerly: (name: string) => `anciennement ${name}`,
		also: (name: string) => `aussi ${name}`,
		noMatch: 'Aucun résultat. Essayez une autre orthographe ou saisissez des coordonnées.',
		useCoordinates: 'Saisir des coordonnées',
		useCity: 'Rechercher par ville',
		latitude: 'Latitude',
		latitudePlaceholder: 'Latitude, par ex. 38.72',
		longitude: 'Longitude',
		longitudePlaceholder: 'Longitude, par ex. -9.14',
		timeZone: 'Fuseau horaire',
		useThese: 'Utiliser',
		loadError: 'Impossible de charger les lieux. Vérifiez votre connexion ou saisissez des coordonnées.',
		rangeError: 'La latitude doit être comprise entre −90 et 90, la longitude entre −180 et 180.'
	},
	blocker: {
		date: 'Saisissez votre date de naissance.',
		time: 'Saisissez votre heure de naissance ou cochez « Je ne connais pas l’heure de naissance ».',
		place: 'Choisissez votre lieu de naissance parmi les suggestions.'
	},
	errors: {
		engine: 'Le moteur de calcul ne s’est pas chargé. Veuillez recharger la page.',
		linkPlace: 'Nous n’avons pas trouvé le lieu indiqué dans ce lien. Saisissez les informations ci-dessous.',
		timeZone: 'Nous n’avons pas pu déterminer le fuseau horaire de ce lieu. Essayez de saisir le décalage UTC à la main.',
		calculation: 'Une erreur s’est produite lors du calcul de ce thème. Veuillez réessayer.'
	},
	result: {
		sun: 'Soleil',
		moon: 'Lune',
		rising: 'Ascendant',
		sharedChart: 'Thème partagé',
		mismatch: 'Quelque chose semble clocher dans ce calcul',
		polarHouses: 'Le système Placidus n’est pas défini aussi loin de l’équateur : les maisons sont donc affichées en Porphyre.',
		unknownTime: 'Heure de naissance inconnue : la Lune peut être décalée jusqu’à 7°, et les maisons et l’Ascendant sont masqués.',
		readingFocus: 'Axe de lecture',
		imageError: 'Impossible de créer l’image. Essayez plutôt le fichier texte.'
	},
	buttons: {
		download: 'Télécharger',
		preparingImage: 'Préparation de l’image…',
		share: 'Partager',
		copyLink: 'Copier le lien',
		copied: 'Copié',
		deep: 'Lecture approfondie, année à venir',
		makeOwn: 'Créer mon thème',
		editDetails: 'Modifier les données',
		gotIt: 'Compris'
	},
	download: {
		image: 'Image',
		imageSub: 'PNG · roue et tableau',
		text: 'Texte pour l’IA',
		textSub: '.txt · thème et prompt'
	},
	share: {
		on: (network: string) => `Partager sur ${network}`,
		moreApps: 'Autres applis',
		privacy: 'Toute personne disposant du lien voit ces données de naissance.',
		saved: 'Image enregistrée',
		savedDrop: 'Image enregistrée. Glissez-la dans votre publication',
		pasteNote: (keys: string) => `Image copiée. Appuyez sur ${keys} dans la publication`,
		sheetHint: 'Le menu de partage du téléphone s’ouvre : choisissez l’appli',
		desktopHint: (keys: string) => `L’image est copiée : dans la publication, appuyez sur ${keys}`,
		formatLabel: 'Format de l’image',
		formatTall: 'Standard',
		formatInstagram: '4:5 pour Instagram',
		downloadImage: 'Télécharger l’image',
		nativeTitle: 'Mon thème astral',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Incognito',
		incognitoHint: 'Sans lien ni date, heure ou lieu de naissance',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Mode incognito activé'
	},
	deep: {
		title: 'Lecture approfondie',
		body: 'Bientôt disponible. Nous évaluons d’abord l’intérêt pour cette fonction. Rien n’a été débité.',
		hint: 'En attendant, « Obtenir ma lecture » vous écrit une lecture, ici même.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Obtenir ma lecture',
		open: 'Ouvrir ma lecture',
		getPair: 'Obtenir la lecture de compatibilité',
		openPair: 'Ouvrir la lecture de compatibilité',
		sub: (topic: string) => `écrite ici, rien que pour vous : ${topic}`,
		privacy: 'Votre thème (les positions des planètes, jamais votre nom) est envoyé à Claude d’Anthropic pour écrire la lecture. Il ne sert pas à l’entraînement, et nous ne gardons ni votre thème ni votre lecture.',
		title: (topic: string) => `Votre lecture · ${topic}`,
		titlePair: (topic: string) => `Votre compatibilité · ${topic}`,
		close: 'Fermer',
		notice: 'Nous ne gardons pas votre lecture. Si vous quittez ou rechargez cette page, elle disparaît : enregistrez-la avant de partir.',
		writing: 'Rédaction de votre lecture…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Nous regardons le Soleil, la Lune et les planètes…', 'Nous lisons les aspects entre les planètes…', 'Nous voyons comment les planètes se soutiennent…', 'Nous repérons où elles tirent en sens contraire…', 'Nous cherchons les tendances les plus fortes…'],
		strengths: 'Points forts',
		watchOut: 'Points de vigilance',
		summary: 'En un paragraphe',
		disclaimer: 'Un thème natal est un langage symbolique pour réfléchir, pas un destin tout tracé.',
		keep: 'Cette lecture n’est enregistrée nulle part. Gardez-la :',
		copy: 'Copier le texte',
		copied: 'Copié',
		save: 'Enregistrer en .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copier',
		saveShort: 'Enregistrer',
		more: 'Lire une autre facette de votre thème',
		morePair: 'Une autre facette de votre duo',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Si cette lecture vous a été utile :',
		busy: 'Vous avez demandé beaucoup de lectures pour le moment. Revenez un peu plus tard.',
		unavailable: 'Les lectures se reposent en ce moment. Réessayez plus tard.',
		stopped: 'La lecture s’est arrêtée trop tôt.',
		retry: 'Réessayer',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'C’était la lecture courte. L’abonnement a la complète.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: '3 lectures courtes par jour. Demain, il y en aura d’autres, ou toutes avec l’abonnement.',
		limitPlan: '30 lectures par jour. Demain, il y en aura d’autres.',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `maison ${n}`
	},
	headings: {
		chartData: 'Données du thème',
		toTable: 'Aller au tableau des données du thème'
	},
	table: {
		calculating: 'calcul en cours…',
		retrograde: 'rétrograde',
		counts: (points: number, aspects: number) => `${count(points, 'point', 'points')} · ${count(aspects, 'aspect', 'aspects')}`,
		hint: 'Touchez le nom d’une planète ou un aspect pour lire une courte explication.',
		inSign: (body: string, sign: string) => `${body} en ${sign}`,
		house: (n: number) => `Maison ${n}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, orbe ${orb}°, aspect ${applying ? 'appliquant' : 'séparant'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Éléments et modes',
		elements: { fire: 'FEU', air: 'AIR', earth: 'TER', water: 'EAU' },
		modes: { cardinal: 'CARD', fixed: 'FIXE', mutable: 'MUT' }
	},
	wheel: {
		label: 'Roue du thème astral',
		skipLabel: 'Roue du thème astral. Appuyez pour passer l’animation.'
	},
	image: {
		title: 'Thème astral',
		chartData: 'Données du thème',
		timeUnknown: 'heure inconnue',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Généré sur',
		footer: 'Calculé avec Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Logiciel libre (AGPL-3.0)',
		engine: 'Calculé avec Swiss Ephemeris',
		places: 'Lieux : GeoNames (CC BY 4.0)',
		purpose: 'À des fins de divertissement et d’introspection',
		privacy: 'Confidentialité',
		/** The link to the terms page. */
		terms: 'Conditions'
	},
	ai: {
		intro: [
			'Vous êtes un astrologue attentif et expérimenté. Lisez le thème natal ci-dessous et',
			'expliquez-le dans un langage simple et chaleureux, pour une personne qui ne connaît pas l’astrologie.'
		],
		focus: (topic: string) => `Axe de lecture : ${topic}.`,
		guidelinesTitle: 'Consignes :',
		guidelines: [
			'- Abordez l’astrologie comme un outil d’introspection, pas comme une prédiction du destin.',
			'- Aucun conseil médical, juridique ou financier. Aucune prédiction de mort, de maladie ou de catastrophe.',
			'- Commencez par la vue d’ensemble (Soleil, Lune, Ascendant), puis les tendances les plus marquantes.',
			'- Citez les positions précises sur lesquelles repose chaque point.',
			'- Terminez en m’invitant à poser d’autres questions.'
		],
		unknownTime: 'L’heure de naissance est inconnue : ignorez les maisons, l’Ascendant et le MC.',
		answerIn: 'Répondez en français.'
	},
	topics: {
		personality: 'Personnalité',
		love: 'Amour et relations',
		work: 'Travail et vocation',
		year: 'L’année à venir'
	},
	signs: ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'],
	bodies: {
		sun: 'Soleil', moon: 'Lune', mercury: 'Mercure', venus: 'Vénus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturne',
		uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluton', node: 'Nœud', lilith: 'Lilith', chiron: 'Chiron',
		fortune: 'Fortune', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjonction', sextile: 'sextile', square: 'carré', trine: 'trigone', opposition: 'opposition' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibilité par date de naissance : synastrie gratuite pour deux | NatalView',
			description: 'Comparez deux thèmes astraux gratuitement et sans inscription : les deux roues côte à côte et les aspects entre vous.'
		},
		add: 'Compatibilité : ajouter une deuxième personne',
		firstPerson: 'Première personne',
		secondTitle: 'Deuxième personne',
		next: 'Suivant : deuxième personne',
		edit: 'Modifier',
		secondLocal: 'Son thème est calculé dans votre navigateur. Conservé seulement si vous vous connectez et l’enregistrez.',
		sameSettings: (s: string) => `Mêmes réglages que le premier thème : ${s}`,
		show: 'Afficher la compatibilité',
		cancel: 'Annuler',
		blocker: {
			date: 'Saisissez sa date de naissance.',
			time: 'Saisissez son heure de naissance ou cochez « Je ne connais pas l’heure de naissance ».',
			place: 'Choisissez son lieu de naissance parmi les suggestions.'
		},
		and: (a: string, b: string) => `${a} et ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilité partagée',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${count(total, 'aspect', 'aspects')} entre vos deux thèmes : ${count(harmonious, 'harmonieux', 'harmonieux')}, ${count(tense, 'tendu', 'tendus')}, ${count(conjunctions, 'conjonction', 'conjonctions')}.`,
		closest: (list: string) => `Les plus serrés : ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) en ${aspect} avec ${bBody} (${bLabel})`,
		noContacts: 'Aucun aspect entre ces thèmes dans les orbes retenus.',
		unknownTime: (label: string) =>
			`${label} : l’heure de naissance est inconnue, donc la Lune est approximative ; l’Ascendant et les maisons sont omis.`,
		timeUnknownCell: 'heure inconnue',
		change: 'Changer de deuxième personne',
		back: 'Revenir à un seul thème',
		privacy: 'Ce lien contient les données de naissance de deux personnes.',
		crossTitle: 'Aspects entre les thèmes',
		crossCount: (n: number) => count(n, 'aspect', 'aspects'),
		aspect: 'Aspect',
		orb: 'Orbe',
		chartDataOf: (label: string) => `Données du thème · ${label}`,
		linkPartial: 'Impossible d’ouvrir le deuxième thème à partir de ce lien.',
		imageTitle: 'Compatibilité',
		nativeTitle: 'Notre compatibilité'
	},
	pairTopics: {
		love: 'Amour et couple',
		friendship: 'Amitié',
		work: 'Travailler ensemble'
	},
	aiPair: {
		intro: [
			'Vous êtes un astrologue attentif et expérimenté.',
			'Ci-dessous figurent deux thèmes natals, Person A et Person B, ainsi que les aspects entre eux. Expliquez dans un langage simple et chaleureux comment ces deux personnes s’accordent.'
		],
		focus: (topic: string) => `Axe de lecture : ${topic}.`,
		guidelinesTitle: 'Consignes :',
		guidelines: [
			'- Abordez l’astrologie comme un outil de réflexion, pas comme un destin. Ne dites jamais qu’une relation est condamnée ou prédestinée.',
			'- Aucun conseil médical, juridique ou financier.',
			'- Commencez par la vue d’ensemble des deux personnes (Soleil, Lune, Ascendant), puis les aspects les plus marquants entre les thèmes.',
			'- Citez les contacts précis sur lesquels repose chaque point.',
			'- Présentez à la fois les points forts et les points de friction, et la façon de composer avec ces frictions.',
			'- Terminez en invitant à poser d’autres questions.'
		],
		unknownTime: (who: string) =>
			`L’heure de naissance de ${who} est inconnue : ignorez les maisons, l’Ascendant et le MC de ${who}, et considérez la Lune de ${who} comme approximative.`
	},
	people: {
		title: 'Mes proches',
		header: 'Proches',
		edit: 'Modifier',
		done: 'Terminé',
		close: 'Fermer',
		save: 'Ajouter à Mes proches',
		saveAs: 'Enregistrer sous',
		defaultMe: 'Moi',
		you: 'Vous',
		thisIsMe: 'C’est moi',
		notMe: 'Ce n’est pas moi',
		meTag: 'moi',
		local: 'Enregistré dans votre compte, chiffré.',
		cancel: 'Annuler',
		saveButton: 'Enregistrer',
		savedAs: (name: string) => `Enregistré sous ${name}`,
		getReading: (name: string) => `Obtenir la lecture pour ${name}`,
		openReading: (name: string) => `Ouvrir la lecture pour ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Lecture pour ${name} · ${topic}`,
		rename: 'Renommer',
		forget: 'Oublier',
		forgetAsk: (name: string) => `Oublier ${name} ?`,
		forgetAll: 'Tout oublier',
		forgetAllAsk: 'Oublier toutes les personnes de Mes proches ?',
		storage: 'Ces personnes sont enregistrées dans votre compte, chiffrées, et vous les retrouvez sur chaque appareil où vous vous connectez.',
		failed: 'Impossible d’enregistrer. Vérifiez la connexion et réessayez.',
		orSomeoneNew: 'ou une nouvelle personne',
		newChart: 'Nouveau thème',
		timeUnknown: 'heure inconnue'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Se connecter',
		title: 'Se connecter à NatalView',
		lede: 'Retrouvez vos thèmes sur tous vos appareils. Gratuit, sans mot de passe.',
		email: 'E-mail',
		sendCode: 'Recevoir un code par e-mail',
		/** Between the email button and Google. */
		or: 'ou',
		google: 'Continuer avec Google',
		codeTitle: 'Consultez vos e-mails',
		codeSent: (email: string) => `Nous avons envoyé un code à 6 chiffres à ${email}.`,
		code: 'Code',
		/** The button under the code field. */
		verify: 'Se connecter',
		resend: 'Envoyer un nouveau code',
		resendIn: (s: number) => `Nouveau code dans ${s} s`,
		otherEmail: 'Utiliser une autre adresse',
		errors: {
			email: 'Cette adresse e-mail ne semble pas valide.',
			code: 'Ce code ne correspond pas. Réessayez.',
			expired: 'Ce code a expiré. Demandez-en un nouveau.',
			unavailable: 'La connexion par e-mail n’est pas disponible pour le moment.',
			network: 'Pas de connexion. Réessayez.',
			'too-many': 'Trop d’essais. Attendez une minute et demandez un nouveau code.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'Première visite ? Les mêmes étapes créent votre compte gratuit. Vos thèmes sont stockés chiffrés.',
		privacy: 'Confidentialité',
		signedInAs: (email: string) => `Compte : ${email}`,
		signOut: 'Se déconnecter',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Connectez-vous pour garder ces thèmes sur tous vos appareils.',
		deleteAccount: 'Supprimer le compte',
		deleteAsk: 'Supprimer votre compte et tous les thèmes enregistrés ? C’est définitif.',
		deleteConfirm: 'Supprimer',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Par sécurité, reconnectez-vous, puis supprimez le compte.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Connectez-vous pour enregistrer des thèmes dans Mes proches.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Connectez-vous pour lire votre thème. C’est gratuit.',
		readPlanNeedsAccount: 'Connectez-vous d’abord. Les lectures de couple, du ciel et du thème védique font partie de l’abonnement mensuel.',
		textNeedsAccount: 'Connectez-vous pour télécharger le texte pour l’IA. C’est gratuit.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Impossible de charger vos thèmes. Vérifiez la connexion et rechargez la page.',
		signOutFailed: 'Impossible de se déconnecter. Vérifiez la connexion et réessayez.',
		empty: 'Vous n’avez encore enregistré personne. Créez un thème et enregistrez-le ici.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Chaque lecture, en entier',
			/** The price keeps its figure; the words around it are the language's. */
			price: '$4.99 par mois',
			line1: 'Chaque lecture complète : votre thème par sujet, un couple, le ciel d’un jour au choix, le thème védique',
			line2: 'Jusqu’à 30 lectures par jour',
			line3: 'Résiliez à tout moment',
			reasonPlan: 'La lecture complète fait partie de l’abonnement mensuel.',
			reasonLimit: 'Vos lectures du jour sont épuisées. L’abonnement en offre jusqu’à 30 par jour.',
			get: 'Prendre l’abonnement',
			fine: 'Paiement par Stripe via Link. Des taxes peuvent s’ajouter au paiement.',
			terms: 'Conditions',
			unavailable: 'Les paiements sont indisponibles pour le moment. Réessayez plus tard.',
			failed: 'Impossible de lancer le paiement. Vérifiez la connexion et réessayez.',
			free: 'Compte gratuit',
			getMonthly: 'Prendre l’abonnement mensuel',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Abonnement mensuel · se renouvelle le ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Abonnement mensuel · se termine le ${date}`,
			manage: 'Gérer',
			on: 'Votre abonnement mensuel est actif.',
			dismiss: 'Fermer'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Astrologie védique (Jyotish) : thème astral gratuit avec nakshatras et dashas | NatalView',
			description: 'Votre thème astral védique, gratuit et sans inscription : la carte carrée, les nakshatras et votre période actuelle.'
		},
		titleBefore: 'Votre thème,',
		titleAccent: 'à la manière védique.',
		lede: 'Le Jyotish, aussi appelé astrologie védique : le zodiaque sidéral, la carte carrée, les nakshatras et les périodes de votre vie.',
		style: { label: 'Style de carte', north: 'Nord-indien', south: 'Sud-indien' },
		d1: 'Thème astral',
		d9: 'Navamsa (D9)',
		d9Note: 'La carte des neuvièmes de signe, lue avec le thème astral pour éclairer la nature profonde de chaque planète.',
		table: {
			graha: 'Planète',
			sign: 'Signe',
			degree: 'Degré',
			house: 'Maison',
			nakshatra: 'Nakshatra',
			approx: 'env.',
			pada: (n: number) => `pada ${n}`,
			or: (a: string, b: string) => `${a} ou ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendant',
		sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
		],
		period: {
			now: 'Votre période actuelle',
			terms: 'période = mahadasha, sous-période = antardasha',
			timeline: 'Les périodes de votre vie',
			current: 'en cours',
			subPeriods: 'Sous-périodes',
			none: 'Aucune période en cours : le cycle de 120 ans compté depuis cette naissance est terminé.',
			line: (maha: string, antar: string) => `Période : ${maha}, sous-période : ${antar}`,
			until: (name: string, date: string) => `${name} jusqu’en ${date}`
		},
		unknown: {
			chandra: 'Les maisons sont comptées depuis le signe de la Lune (Chandra lagna), car l’heure de naissance est inconnue.',
			noHouses: 'Ce jour-là, la Lune change de signe : sans heure de naissance, le thème n’a donc pas de maisons.',
			southOnly: 'Affichage en style sud-indien : le style nord-indien a besoin d’une première maison.',
			noDasha: 'Les périodes et la navamsa demandent l’heure de naissance : une heure d’écart décale les dates de plusieurs mois. Ajoutez votre heure de naissance pour les voir.'
		},
		skipLabel: 'Thème védique. Appuyez pour passer l’animation.',
		sharedChart: 'Un thème védique partagé',
		basis: {
			aspects: (a: string, b: string) => `Aspect : ${a} sur ${b}`,
			period: (maha: string, antar: string) => `Période ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · carte carrée et tableau', textSub: '.txt · thème, périodes et prompt' },
		share: { nativeTitle: 'Mon thème védique' },
		image: { title: 'Thème védique' },
		ai: {
			intro: [
				'Vous êtes un astrologue védique attentif et expérimenté. Lisez le thème védique (Jyotish) ci-dessous et',
				'expliquez-le dans un langage simple et chaleureux, pour une personne qui ne connaît pas l’astrologie.'
			],
			guidelines: [
				'- Abordez l’astrologie comme un outil d’introspection, pas comme une prédiction du destin.',
				'- Aucun conseil médical, juridique ou financier. Aucune prédiction de mort, de maladie ou de catastrophe.',
				'- Commencez par la vue d’ensemble (Lagna, signe de la Lune, nakshatra de la Lune), puis les tendances les plus marquantes et la période actuelle.',
				'- Citez les positions précises sur lesquelles repose chaque point.',
				'- Terminez en m’invitant à poser d’autres questions.'
			],
			unknownTime: 'L’heure de naissance est inconnue : il n’y a ni Lagna ni périodes. Les maisons, si elles figurent, partent de la Lune.'
		}
	},
	sky: {
		birthChart: 'Thème natal',
		withSky: 'Avec le ciel du jour',
		date: 'Jour',
		prevDay: 'Jour précédent',
		nextDay: 'Jour suivant',
		play: 'Lancer',
		pause: 'Pause',
		today: 'Aujourd’hui',
		yourSky: 'Votre ciel',
		strongest: 'Le plus fort ce jour-là',
		quiet: 'Aucun grand transit ce jour-là. Une période calme.',
		next12: 'Les 12 prochains mois',
		moon: (sign: string) => `Lune en ${sign}`,
		moonHouse: (sign: string, house: number) => `Lune en ${sign}, dans votre maison ${house}`,
		span: (start: string, end: string) => `${start} → ${end}`,
		exact: (day: string) => `exact le ${first(day)}`,
		wasExact: (day: string) => `était exact le ${first(day)}`,
		name: {
			conjunction: (t: string, n: string) => `${t} sur ${n}`,
			sextile: (t: string, n: string) => `${t} en sextile à ${n}`,
			square: (t: string, n: string) => `${t} en carré à ${n}`,
			trine: (t: string, n: string) => `${t} en trigone à ${n}`,
			opposition: (t: string, n: string) => `${t} en opposition à ${n}`
		},
		natal: {
			sun: 'votre Soleil', moon: 'votre Lune', mercury: 'votre Mercure', venus: 'votre Vénus', mars: 'votre Mars',
			jupiter: 'votre Jupiter', saturn: 'votre Saturne', asc: 'votre Ascendant', mc: 'votre Milieu du Ciel'
		},
		theme: { jupiter: 'croissance et chance', saturn: 'épreuves et structure', uranus: 'changement soudain', neptune: 'rêves et brouillard', pluto: 'transformation profonde' },
		area: {
			sun: 'dans votre identité', moon: 'dans vos émotions', mercury: 'dans votre façon de penser et de parler', venus: 'en amour et en argent', mars: 'dans votre énergie et votre colère',
			jupiter: 'dans vos espoirs et vos convictions', saturn: 'dans vos devoirs', asc: 'dans l’image que vous donnez', mc: 'dans votre carrière et votre réputation'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Vue d’ensemble',
		readingToday: 'pour votre ciel d’aujourd’hui',
		readingOn: (date: string) => `pour votre ciel du ${first(date)}`,
		viewTitle: (date: string) => `Votre ciel · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Questions fréquentes',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Ce que *montre* votre thème',
				body: [
					'Un thème astral, c’est le ciel à la minute et au lieu de votre naissance : où se trouvaient le **Soleil, la Lune et les planètes** parmi les douze signes, et dans laquelle des **douze maisons**, les domaines de la vie, tombe chacun d’eux.',
					'Le **signe ascendant** est celui qui se lève à l’horizon est à cette minute. Il change environ toutes les deux heures, d’où l’importance de l’heure de naissance. Les lignes à l’intérieur de la roue sont les **aspects**, les angles entre planètes qui montrent comment elles agissent ensemble.'
				],
				facts: [
					{ value: '12', label: 'signes du zodiaque' },
					{ value: '12', label: 'maisons, une par domaine de la vie' },
					{ value: '~2', label: 'heures que dure un Ascendant' }
				]
			},
			pair: {
				title: 'Comment fonctionne la *synastrie*',
				body: [
					'La synastrie place deux thèmes astraux côte à côte. Ce qui compte, c’est la façon dont **les planètes d’une personne** rencontrent **celles de l’autre** : les angles entre elles, appelés aspects.',
					'Les trigones et les sextiles montrent où tout **coule facilement**, les carrés et les oppositions où vous **vous frottez et grandissez**, et les conjonctions où vous **vous fondez**. La lecture les examine pour l’amour, l’amitié ou le travail en commun.'
				],
				facts: [
					{ value: '5', label: 'types d’aspect entre les thèmes' },
					{ value: '3', label: 'axes de lecture : amour, amitié, travail' },
					{ value: '0', label: 'données de naissance envoyées à l’IA' }
				]
			},
			vedic: {
				title: 'Pourquoi les signes se *décalent*',
				body: [
					'Le zodiaque occidental commence là où se trouve le Soleil à l’équinoxe de printemps. Ce point recule lentement par rapport aux étoiles, d’environ **un degré tous les 72 ans**. Le zodiaque védique reste lié aux étoiles : après deux mille ans, **24° environ** séparent les deux.',
					'Ainsi, une planète située dans les **24 premiers degrés d’un signe occidental** tombe dans le signe précédent dans le thème védique. Une planète plus avancée dans le signe reste où elle est. C’est pourquoi certains de vos signes se décalent et d’autres non, et pourquoi ils ne reculent jamais que d’un signe.'
				],
				facts: [
					{ value: '24°', label: 'entre les zodiaques aujourd’hui' },
					{ value: '1°', label: 'de plus tous les 72 ans' },
					{ value: '~80%', label: 'des Soleils reculent d’un signe' }
				]
			}
		},
		natal: [
			{ q: 'NatalView est-il gratuit ?', a: 'Le thème et le tableau complet des positions sont gratuits, sans compte. Un compte gratuit garde vos thèmes, écrit des lectures courtes (3 par jour) et donne le texte pour l’IA. L’abonnement mensuel, $4.99 par mois, comprend chaque lecture complète.' },
			{ q: 'Faut-il connaître son heure de naissance exacte ?', a: 'Pour l’Ascendant et les maisons, oui : l’Ascendant change environ toutes les deux heures. Sans heure, vous voyez tout de même chaque planète dans son signe. Il suffit de cocher « Je ne connais pas l’heure de naissance ».' },
			{ q: 'Quel zodiaque et quel système de maisons sont utilisés ?', a: 'Le zodiaque tropical et les maisons Placidus, les plus courants en astrologie occidentale. Dans Réglages, vous pouvez passer au zodiaque sidéral ou à un autre système de maisons, comme Signes entiers, Koch ou Maisons égales.' },
			{ q: 'Le thème est-il précis ?', a: 'Les positions viennent de la Swiss Ephemeris, les mêmes données que celles des logiciels d’astrologie professionnels, pour la minute et le lieu exacts de votre naissance, avec le fuseau horaire et l’heure d’été de cette date.' },
			{ q: 'Mes données de naissance sont-elles stockées ?', a: 'Seulement si vous les enregistrez dans Mes proches : elles sont alors conservées chiffrées dans votre compte. Sinon, votre thème est calculé dans votre navigateur, et vos date, heure et lieu de naissance ainsi que votre nom n’en sortent jamais. Une lecture n’envoie que le thème calculé, et rien n’est conservé.' }
		],
		pair: [
			{ q: 'Comment fonctionne la compatibilité ici ?', a: 'Les deux thèmes astraux sont calculés et placés côte à côte. Les aspects entre les planètes d’une personne et celles de l’autre montrent où le courant passe facilement et où il y a des frictions, comme on lit une synastrie en astrologie.' },
			{ q: 'Faut-il les deux heures de naissance exactes ?', a: 'C’est mieux, mais ce n’est pas obligatoire. Sans heure, l’Ascendant et les maisons de cette personne sont laissés de côté, mais les planètes se comparent quand même.' },
			{ q: 'Est-ce gratuit ?', a: 'Les deux thèmes et le tableau des aspects entre eux sont gratuits, sans inscription. La lecture complète de compatibilité fait partie de l’abonnement mensuel, $4.99 par mois.' },
			{ q: 'Quelque chose est-il stocké ?', a: 'Seulement ce que vous enregistrez dans Mes proches, chiffré dans votre compte. Sinon, les deux thèmes sont calculés dans votre navigateur, et rien sur l’une ou l’autre personne n’est enregistré sur un serveur. Une lecture n’envoie que les thèmes calculés, et rien n’est conservé.' }
		],
		vedic: [
			{ q: 'Lequel est le bon ?', a: 'Les deux, pour ce qu’ils mesurent. Le zodiaque occidental suit les saisons, le védique suit les étoiles. L’astrologie occidentale lit le premier, le Jyotish a toujours lu le second.' },
			{ q: 'Ai-je besoin de mon heure de naissance ?', a: 'Pour l’Ascendant, oui : il change environ toutes les deux heures. Le Soleil n’en a pas besoin, et la Lune rarement, le jour où elle change de signe. Sans heure, les maisons sont comptées depuis le signe de la Lune (Chandra lagna).' },
			{ q: 'Pourquoi mon Soleil change-t-il de signe, mais pas mon Ascendant ?', a: 'Un point ne se décale que s’il se trouve dans les 24 premiers degrés de son signe occidental. Vos points sont à des degrés différents, ils peuvent donc tomber différemment.' },
			{ q: 'Quelque chose est-il stocké ?', a: 'Seulement ce que vous enregistrez dans Mes proches, chiffré dans votre compte. Sinon, votre thème est calculé dans votre navigateur et vos données de naissance n’en sortent jamais. Une lecture n’envoie que le thème calculé, et rien n’est conservé.' },
			{ q: 'Quel ayanamsa et quelles maisons sont utilisés ?', a: 'L’ayanamsa Lahiri, le plus utilisé en Inde, et les maisons en signes entiers, comme dans le Jyotish classique.' },
			{ q: 'Que sont les périodes (dashas) ?', a: 'Le système des dashas Vimshottari divise une vie en périodes, chacune gouvernée par une planète. La page montre la période dans laquelle vous êtes, sa sous-période et la date où cette sous-période se termine.' }
		]
	}
};

export default fr;
