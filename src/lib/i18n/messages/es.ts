import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'signs[0]',
	'signs[4]',
	'signs[5]',
	'signs[6]',
	'form.tropical',
	'bodies.venus',
	'bodies.lilith',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.cardinal',
	'table.modes.mutable'
];

const es: Messages = {
	head: {
		title: 'Natal: tu carta natal exacta, gratis y hecha para la IA',
		description: 'Tu carta natal exacta, gratis y sin registro. Léela aquí o pásasela a tu propia IA.'
	},
	hero: {
		titleBefore: 'El cielo,',
		titleAccent: 'el momento',
		titleAfter: 'en que llegaste.',
		lede: 'Tu carta exacta, lista para leerla aquí o para pasársela a tu propia IA.'
	},
	header: {
		tagline: 'Gratis. Sin registro. Código abierto.',
		themeToggle: 'Cambiar entre modo claro y oscuro',
		light: 'Claro',
		dark: 'Oscuro',
		language: 'Idioma'
	},
	form: {
		date: 'Fecha',
		dateFormatHint: 'DD.MM.AAAA',
		datePlaceholder: 'DD.MM.AAAA',
		noSuchDate: 'Esa fecha no existe',
		badDay: 'Día: de 01 a 31',
		badMonth: 'Mes: de 01 a 12',
		calendar: 'Elegir la fecha en un calendario',
		calendarTitle: 'Elegir en el calendario',
		time: 'Hora',
		unknownTime: 'No sé la hora de nacimiento',
		future: 'Esa fecha está en el futuro. Introduce una fecha de nacimiento hasta hoy.',
		tooEarly: 'Calculamos cartas para nacimientos desde 1900 en adelante.',
		offsetLabel: 'Diferencia con UTC',
		offsetSave: 'guardar',
		offsetCancel: 'cancelar',
		offsetEdit: 'editar',
		offsetReset: 'restablecer',
		offsetFormatError: 'Usa un formato como +04:00 o -05:30.',
		offsetSetByYou: 'fijado por ti',
		offsetLmt: 'hora media local',
		offsetDst: 'horario de verano',
		pre1970: 'Revisa la diferencia con UTC para nacimientos antes de 1970',
		lmtNote: 'Antes de los husos horarios, los relojes seguían al sol. Para este lugar usamos la hora media local.',
		limitedTesting: 'Este año se ha probado poco. Aun así, las posiciones deberían ser precisas.',
		overlap: (tz: string) => `Esta hora ocurrió dos veces en ${tz} porque se atrasaron los relojes. ¿Cuál de las dos?`,
		overlapFirst: (offset: string) => `La primera (${offset})`,
		overlapSecond: (offset: string) => `La segunda (${offset})`,
		gap: 'Aquí se adelantaron los relojes, así que esta hora no existió.',
		gapUse: (time: string) => `Usar ${time}`,
		outOfRange: 'Podemos calcular nacimientos entre 1800 y 2399.',
		settings: 'Ajustes',
		zodiac: 'Zodiaco',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Casas',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Signos enteros', koch: 'Koch', equal: 'Iguales',
			porphyry: 'Porphyry', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nodo lunar',
		meanNode: 'Nodo medio',
		trueNode: 'Nodo verdadero',
		cast: 'Calcular mi carta',
		privacy: 'Se calcula en tu navegador. No se guarda nada en ningún servidor.'
	},
	place: {
		label: 'Lugar de nacimiento',
		placeholder: 'Ciudad, p. ej. Sevilla o Buenos Aires',
		formerly: (name: string) => `antes ${name}`,
		also: (name: string) => `también ${name}`,
		noMatch: 'Sin resultados. Prueba otra forma de escribirlo o introduce coordenadas.',
		useCoordinates: 'Introducir coordenadas',
		useCity: 'Buscar por ciudad',
		latitude: 'Latitud',
		latitudePlaceholder: 'Latitud, p. ej. 38.72',
		longitude: 'Longitud',
		longitudePlaceholder: 'Longitud, p. ej. -9.14',
		timeZone: 'Zona horaria',
		useThese: 'Usar estas',
		loadError: 'No se pudieron cargar los lugares. Revisa tu conexión o introduce coordenadas.',
		rangeError: 'La latitud debe estar entre −90 y 90, y la longitud entre −180 y 180.'
	},
	blocker: {
		date: 'Introduce tu fecha de nacimiento.',
		time: 'Introduce tu hora de nacimiento o marca “No sé la hora de nacimiento”.',
		place: 'Elige tu lugar de nacimiento entre las sugerencias.'
	},
	errors: {
		engine: 'El motor de cálculo no se ha cargado. Vuelve a cargar la página.',
		linkPlace: 'No hemos encontrado el lugar de este enlace. Introduce los datos abajo.',
		timeZone: 'No hemos podido determinar la zona horaria de este lugar. Prueba a introducir a mano la diferencia con UTC.',
		calculation: 'Algo salió mal al calcular esta carta. Inténtalo de nuevo.'
	},
	result: {
		sun: 'Sol',
		moon: 'Luna',
		rising: 'Ascendente',
		sharedChart: 'Carta compartida',
		mismatch: 'Algo no cuadra en este cálculo',
		polarHouses: 'Placidus no está definido tan lejos del ecuador, así que se muestran las casas Porphyry.',
		unknownTime: 'Hora de nacimiento desconocida: la Luna puede variar hasta 7°, y las casas y el Ascendente quedan ocultos.',
		readingFocus: 'Enfoque de la lectura',
		imageError: 'No se pudo crear la imagen. Prueba con el archivo de texto.'
	},
	buttons: {
		askAi: 'Preguntar a ChatGPT',
		askAiSub: (topic: string) => `carta + prompt listo: ${topic}`,
		copiedAi: 'Copiado. Pégalo en el chat de tu IA',
		aiOr: 'o',
		copyText: 'Copiar texto',
		aiPaste: 'Texto copiado: si el chat está vacío, pégalo',
		download: 'Descargar',
		preparingImage: 'Preparando imagen…',
		share: 'Compartir',
		copyLink: 'Copiar enlace',
		copied: 'Copiado',
		deep: 'Lectura profunda, año próximo, compatibilidad',
		makeOwn: 'Haz tu propia carta',
		editDetails: 'Editar datos',
		gotIt: 'Entendido'
	},
	download: {
		image: 'Imagen',
		imageSub: 'PNG · rueda y tabla',
		text: 'Texto para la IA',
		textSub: '.txt · carta y prompt'
	},
	share: {
		on: (network: string) => `Compartir en ${network}`,
		moreApps: 'Más apps',
		privacy: 'Cualquiera con el enlace ve estos datos de nacimiento.',
		image: 'Imagen',
		text: 'Texto',
		hide: 'Ocultar fecha y lugar de nacimiento',
		saved: 'Imagen guardada',
		savedCopied: 'Imagen guardada y texto copiado. Añade la imagen a tu publicación',
		savedDrop: 'Imagen guardada. Arrástrala a tu publicación',
		pasteNote: (keys: string) => `Imagen copiada. Pulsa ${keys} en la publicación`,
		instagramNeedsImage: 'Marca «Imagen» para compartir en Instagram',
		sheetHint: 'Se abre el menú del teléfono: elige ahí la app',
		desktopHint: (keys: string) => `La imagen se copia: en la publicación pulsa ${keys}`,
		formatLabel: 'Formato de imagen',
		formatTall: 'Estándar',
		formatInstagram: '4:5 para Instagram',
		downloadImage: 'Descargar imagen',
		nativeTitle: 'Mi carta natal',
		post: (sun: string, moon: string, rising?: string) =>
			`Mi carta natal: Sol en ${sun}, Luna en ${moon}${rising ? `, ascendente ${rising}` : ''}.`
	},
	deep: {
		title: 'Lectura profunda',
		body: 'Muy pronto. Estamos viendo si a la gente le interesa. No se te ha cobrado nada.',
		hint: 'Mientras tanto, “Preguntar a ChatGPT” le da a tu propia IA todo lo que necesita para una lectura completa.'
	},
	headings: {
		chartData: 'Datos de la carta',
		toTable: 'Ir a la tabla de datos de la carta'
	},
	table: {
		calculating: 'calculando…',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'punto' : 'puntos'} · ${aspects} ${aspects === 1 ? 'aspecto' : 'aspectos'}`,
		hint: 'Toca el nombre de un planeta para ver su significado.',
		inSign: (body: string, sign: string) => `${body} en ${sign}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orbe ${orb}°, ${applying ? 'en aplicación' : 'en separación'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elementos y modalidades',
		elements: { fire: 'FUE', air: 'AIRE', earth: 'TIE', water: 'AGUA' },
		modes: { cardinal: 'CAR', fixed: 'FIJO', mutable: 'MUT' }
	},
	wheel: {
		label: 'Rueda de la carta natal',
		skipLabel: 'Rueda de la carta natal. Pulsa para saltar la animación.'
	},
	image: {
		title: 'Carta natal',
		chartData: 'Datos de la carta',
		timeUnknown: 'hora desconocida',
		hidden: 'Datos de nacimiento ocultos',
		footer: 'Calculado con Swiss Ephemeris  ·  project-webway.vercel.app'
	},
	footer: {
		source: 'Código abierto (AGPL-3.0)',
		engine: 'Calculado con Swiss Ephemeris',
		places: 'Lugares: GeoNames (CC BY 4.0)',
		purpose: 'Para entretenimiento y autoconocimiento'
	},
	ai: {
		intro: [
			'Eres un astrólogo reflexivo y con experiencia. Lee la carta natal de abajo y',
			'explícala con un lenguaje sencillo y cálido para alguien sin conocimientos de astrología.'
		],
		focus: (topic: string) => `Enfoque: ${topic}.`,
		guidelinesTitle: 'Pautas:',
		guidelines: [
			'- Trata la astrología como una herramienta de autoconocimiento, no como una predicción del destino.',
			'- Nada de consejos médicos, legales ni financieros. Nada de predicciones de muerte, enfermedad o desgracias.',
			'- Empieza por el panorama general (Sol, Luna, Ascendente) y luego pasa a los temas más fuertes.',
			'- Menciona las posiciones concretas en las que basas cada punto.',
			'- Termina invitándome a hacer más preguntas.'
		],
		unknownTime: 'La hora de nacimiento es desconocida: ignora las casas, el Ascendente y el MC.',
		answerIn: 'Responde en español.'
	},
	topics: {
		personality: 'Personalidad',
		love: 'Amor y relaciones',
		work: 'Trabajo y propósito',
		year: 'El año que viene'
	},
	signs: ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'],
	bodies: {
		sun: 'Sol', moon: 'Luna', mercury: 'Mercurio', venus: 'Venus', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno',
		uranus: 'Urano', neptune: 'Neptuno', pluto: 'Plutón', node: 'Nodo', lilith: 'Lilith', chiron: 'Quirón',
		fortune: 'Fortuna', vertex: 'Vértice', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjunción', sextile: 'sextil', square: 'cuadratura', trine: 'trígono', opposition: 'oposición' }
};

export default es;
