import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// These aspect names and terms have the same spelling in both languages.
	'patterns.yod',

	'bodies.vesta',
	'bodies.juno',
	'bodies.ceres',
	'form.autoOrb',
	'pair.numbered',
	'form.tropical',
	'place.latitude',
	'place.longitude',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.mutable',
	'signs[6]',
	'bodies.lilith',
	'vedic.d9',
	'vedic.table.nakshatra',
	'vedic.table.pada',
	// "Vênus nascente": the planet, then the kind, as in English.
	'astro.line',
	'astro.places.km',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic',
	'dayDashboard.eclipses.title',
	'dayDashboard.eclipses.total',
	'dayDashboard.eclipses.penumbral',
	'dayDashboard.observer.north',
	'dayDashboard.observer.south',
	'wheelLayers.vedic'
];

/** Portuguese counts: 1 is singular, everything else (including 0) plural. */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Your" before a body's name, by its gender: sua Lua, seu Sol. */

const chartPrivacy =
	'Usamos o Claude onde está disponível e o DeepSeek nas demais regiões. Os mapas são calculados no seu navegador. Para uma leitura com IA, enviamos ao provedor de IA os dados calculados do mapa, sem nomes nem dados de nascimento. Se você fizer uma pergunta, o provedor de IA também recebe o texto completo da pergunta. Não armazenamos mapas nem leituras em nossos servidores. Qualquer pessoa com o link de um mapa pode ver os dados de nascimento que ele contém.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km a leste da cidade` : `${km} km a oeste da cidade`;

const pt: Messages = {
	head: {
		social: 'Em que signo estava a Lua quando você nasceu? Faça seu mapa astral grátis e descubra também o seu ascendente.',
		title: 'Mapa astral grátis online, com interpretação | NatalView',
		description:
			'Faça seu mapa astral grátis com a data, a hora e o local de nascimento. Descubra o significado do Sol, da Lua e do ascendente no seu mapa natal.'
	},
	notFound: {
		title: 'Página não encontrada',
		heading: 'Esta página não está no céu',
		lede: 'O link pode estar antigo ou com erro de digitação. Seus mapas salvos continuam neste navegador.',
		home: 'Voltar ao seu mapa',
		or: 'ou abra',
		error: 'Algo deu errado',
		errorLede: 'Tente de novo daqui a pouco. Seus mapas salvos continuam neste navegador.'
	},
	hero: {
		titleBefore: 'O céu,',
		titleAccent: 'no instante',
		titleAfter: 'em que você chegou.',
		lede: 'Calcule seu mapa astral grátis, com uma leitura em palavras simples. Você também pode baixar o mapa para usar com a sua IA.',
		pairTitleBefore: 'Dois céus,',
		pairTitleAccent: 'lado a lado.',
		pairLede: 'Calculadora de sinastria grátis: compare seu mapa astral com o de alguém especial para você.'
	},
	home: {
		tabsLabel: 'Mapa astral, compatibilidade, mapa védico ou mapa-múndi de astrocartografia',
		otherTools: 'Outras ferramentas',
		single: 'Astral',
		pair: 'Dupla',
		vedic: 'Védico',
		map: 'Mundo',
		singleFull: 'Mapa astral',
		pairFull: 'Compatibilidade',
		vedicFull: 'Mapa védico (Jyotish)',
		mapFull: 'Mapa-múndi de astrocartografia'
	},
	header: {
		themeToggle: 'Alternar entre modo claro e escuro',
		light: 'Claro',
		dark: 'Escuro',
		language: 'Idioma',
		blog: 'Blog'
	},
	form: {
		date: 'Data',
		dateFormatHint: 'DD.MM.AAAA',
		datePlaceholder: 'DD.MM.AAAA',
		noSuchDate: 'Essa data não existe',
		badDay: 'Dia: de 01 a 31',
		badMonth: 'Mês: de 01 a 12',
		calendar: 'Escolher a data no calendário',
		calendarTitle: 'Escolher no calendário',
		time: 'Hora',
		unknownTime: 'Não sei a hora de nascimento',
		future: 'Essa data está no futuro. Informe uma data de nascimento até hoje.',
		tooEarly: 'Calculamos mapas para nascimentos a partir de 1900.',
		offsetLabel: 'Fuso UTC',
		offsetSave: 'salvar',
		offsetCancel: 'cancelar',
		offsetEdit: 'editar',
		offsetReset: 'redefinir',
		offsetFormatError: 'Use um formato como +04:00 ou -05:30.',
		offsetSetByYou: 'definido por você',
		offsetLmt: 'hora média local',
		offsetDst: 'horário de verão',
		pre1970: 'Confira o fuso UTC para nascimentos antes de 1970',
		lmtNote:
			'Antes dos fusos horários padronizados, os relógios seguiam o sol. Usamos a hora média local deste lugar.',
		limitedTesting: 'Este ano foi pouco testado. Ainda assim, as posições devem estar corretas.',
		overlap: (tz: string) =>
			`Este horário aconteceu duas vezes no fuso ${tz}, porque os relógios foram atrasados. Qual deles?`,
		overlapFirst: (offset: string) => `Primeiro (${offset})`,
		overlapSecond: (offset: string) => `Segundo (${offset})`,
		gap: 'Aqui os relógios foram adiantados, então este horário não existiu.',
		gapUse: (time: string) => `Usar ${time}`,
		outOfRange: 'Informe uma data de nascimento entre 1º de janeiro de 1900 e hoje.',
		settings: 'Configurações',
		advanced: 'Configurações avançadas',
		resetAdvanced: 'Redefinir',
		orbs: 'Aspectos e orbes',
		orbHint:
			'O orbe é a distância permitida em relação ao ângulo exato. O modo automático usa os limites habituais de cada par de astros.',
		autoOrb: 'Auto',
		asteroids: 'Asteroides',
		customAdvanced: 'Personalizadas',
		zodiac: 'Zodíaco',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Casas',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Signos inteiros',
			koch: 'Koch',
			equal: 'Casas iguais',
			porphyry: 'Porfírio',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Nodo lunar',
		meanNode: 'Nodo médio',
		trueNode: 'Nodo verdadeiro',
		cast: 'Calcular meu mapa'
	},
	place: {
		label: 'Local de nascimento',
		placeholder: 'São Paulo ou Lisboa',
		formerly: (name: string) => `antiga ${name}`,
		also: (name: string) => `também ${name}`,
		noMatch: 'Nada encontrado. Tente outra grafia ou informe as coordenadas.',
		useCoordinates: 'Informar coordenadas',
		useCity: 'Buscar por cidade',
		latitude: 'Latitude',
		latitudePlaceholder: 'Latitude, ex.: 38.72',
		longitude: 'Longitude',
		longitudePlaceholder: 'Longitude, ex.: -9.14',
		timeZone: 'Fuso horário',
		useThese: 'Usar estas',
		loadError: 'Não foi possível carregar os locais. Verifique sua conexão ou informe as coordenadas.',
		rangeError: 'A latitude deve estar entre −90 e 90, e a longitude entre −180 e 180.'
	},
	blocker: {
		date: 'Informe sua data de nascimento.',
		time: 'Informe a hora de nascimento ou marque “Não sei a hora de nascimento”.',
		place: 'Escolha seu local de nascimento entre as sugestões.'
	},
	errors: {
		engine: 'O motor de cálculo não carregou. Recarregue a página.',
		linkPlace: 'Não encontramos o local deste link. Preencha os dados abaixo.',
		timeZone: 'Não conseguimos determinar o fuso horário deste local. Tente informar o fuso UTC manualmente.',
		calculation: 'Algo deu errado ao calcular este mapa. Tente novamente.'
	},
	result: {
		sun: 'Sol',
		moon: 'Lua',
		rising: 'Ascendente',
		sharedChart: 'Mapa compartilhado',
		mismatch: 'Algo parece estranho neste cálculo',
		polarHouses: 'O sistema Placidus não é definido tão longe do equador, então mostramos as casas Porfírio.',
		unknownTime:
			'Hora de nascimento desconhecida: a Lua pode variar até 7°, e as casas e o Ascendente ficam ocultos.',
		readingFocus: 'Foco da leitura',
		imageError: 'Não foi possível criar a imagem. Tente o arquivo de texto.'
	},
	buttons: {
		download: 'Baixar',
		preparingImage: 'Preparando imagem…',
		share: 'Compartilhar',
		copyLink: 'Copiar link',
		copied: 'Copiado',
		deep: 'Leitura profunda, próximos 12 meses',
		makeOwn: 'Faça o seu mapa',
		editDetails: 'Editar dados',
		gotIt: 'Entendi'
	},
	download: {
		image: 'Imagem',
		imageSub: 'PNG · mandala e tabela',
		text: 'Texto para IA',
		textSub: '.txt · mapa e prompt'
	},
	share: {
		on: (network: string) => `Compartilhar via ${network}`,
		moreApps: 'Mais apps',
		privacy: 'Quem tiver o link verá estes dados de nascimento.',
		saved: 'Imagem salva',
		savedDrop: 'Imagem salva. Arraste-a para a sua publicação',
		pasteNote: (keys: string) => `Imagem copiada. Pressione ${keys} na publicação`,
		sheetHint: 'O menu de compartilhamento do celular vai abrir: escolha o app lá',
		desktopHint: (keys: string) => `A imagem fica copiada: pressione ${keys} na publicação`,
		formatLabel: 'Formato da imagem',
		formatTall: 'Padrão',
		formatInstagram: '4:5 para o Instagram',
		downloadImage: 'Baixar imagem',
		nativeTitle: 'Meu mapa astral',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Ocultar dados de nascimento',
		incognitoHint: 'Sem link, data, hora ou local de nascimento',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Dados de nascimento ocultos'
	},
	deep: {
		title: 'Leitura profunda',
		body: 'Em breve. Estamos vendo se as pessoas querem isso. Nada foi cobrado.',
		hint: 'Enquanto isso, “Receber minha leitura” escreve uma leitura grátis para você aqui mesmo.'
	},
	question: {
		button: 'Faça uma pergunta ao seu mapa',
		buttonOf: (name: string) => `Pergunte sobre o mapa de ${name}`,
		left: (n: number) => (n === 1 ? 'Resta 1 pergunta grátis' : `Restam ${n} perguntas grátis`),
		noneLeft: 'Por enquanto, não restam perguntas grátis',
		title: 'Pergunte ao seu mapa',
		titleOf: (name: string) => `Pergunta sobre o mapa de ${name}`,
		label: 'Sua pergunta',
		placeholder: 'Por exemplo: por que é difícil para mim desacelerar?',
		placeholderOther: 'Por exemplo: o que ajuda essa pessoa a se sentir em paz?',
		examplesLabel: 'Ou escolha uma:',
		examples: [
			'Que tipo de trabalho combina comigo?',
			'Do que eu preciso no amor?',
			'Como eu recarrego melhor as energias?'
		],
		examplesOther: [
			'Que tipo de trabalho combina com essa pessoa?',
			'Do que essa pessoa precisa no amor?',
			'Como essa pessoa recarrega melhor as energias?'
		],
		ask: 'Perguntar',
		privacy: {
			claude: 'Sua pergunta e o mapa (as posições dos planetas, nunca um nome) são enviados ao Claude, para escrever a resposta. O NatalView não armazena esses dados. Não escreva nada que você não queira enviar.',
			deepseek:
				'Sua pergunta e o mapa (as posições dos planetas, nunca um nome) são enviados ao DeepSeek, para escrever a resposta. O DeepSeek pode processar esses dados na China. O NatalView não os armazena. Não escreva nada que você não queira enviar.'
		},
		notice: 'Não guardamos as respostas. Copie uma se quiser guardá-la.',
		asked: 'Sua pergunta',
		short: 'Em poucas palavras',
		writing: 'Escrevendo a resposta…',
		limit: 'Você já usou as 3 perguntas grátis. Você pode fazer mais uma pergunta grátis 24 horas após cada resposta. Enquanto isso, você pode continuar perguntando ao nosso bot no Telegram.',
		limitBot: 'Perguntar no Telegram'
	},
	bot: {
		title: 'Seu mapa no Telegram',
		sub: 'Guarde no nosso bot e faça perguntas',
		pairTitle: 'Compatibilidade no Telegram',
		pairSub: 'Uma leitura completa de compatibilidade no nosso bot'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: 'Leitura',
		year: 'Ano',
		free: 'Receber minha leitura grátis',
		privacy: { claude: 'Como o Claude usa seu mapa', deepseek: 'Como o DeepSeek usa seu mapa' },
		compatibility: 'Ver compatibilidade',
		add: 'Adicionar outra pessoa',
		telegram: 'Abrir no Telegram',
		edit: 'Editar dados de nascimento'
	},
	reading: {
		get: 'Receber minha leitura',
		open: 'Abrir minha leitura',
		getPair: 'Receber a leitura de compatibilidade',
		openPair: 'Abrir a leitura de compatibilidade',
		sub: (topic: string) => `escrita aqui, só para você: ${topic}`,
		privacy: {
			claude: 'Seu mapa (as posições dos planetas, nunca o seu nome) é enviado ao Claude, para escrever a leitura. O NatalView não armazena esses dados.',
			deepseek:
				'Seu mapa (as posições dos planetas, nunca o seu nome) é enviado ao DeepSeek, para escrever a leitura. O DeepSeek pode processar esses dados na China. O NatalView não os armazena.'
		},
		title: (topic: string) => `Sua leitura · ${topic}`,
		titlePair: (topic: string) => `Compatibilidade · ${topic}`,
		close: 'Fechar',
		notice: 'Não guardamos sua leitura. Se você sair ou recarregar esta página, ela some, então salve antes de ir.',
		writing: 'Escrevendo sua leitura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Olhando o Sol, a Lua e os planetas…',
			'Lendo os aspectos entre os planetas…',
			'Vendo como os planetas se apoiam…',
			'Notando onde eles puxam para lados opostos…',
			'Buscando os temas mais fortes…'
		],
		strengths: 'Pontos fortes',
		watchOut: 'Pontos de atenção',
		summary: 'Em um parágrafo',
		disclaimer: 'Um mapa natal é uma linguagem simbólica para reflexão, não um destino traçado.',
		keep: 'Salve uma cópia antes de sair da página.',
		copy: 'Copiar texto',
		copied: 'Copiado',
		save: 'Salvar como .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copiar',
		saveShort: 'Salvar',
		more: 'Ler outro lado do seu mapa',
		morePair: 'Outro lado desta relação',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'As leituras aqui são grátis. Se esta foi útil para você:',
		busy: 'Por enquanto, você já recebeu muitas leituras. Volte mais tarde.',
		unavailable: 'As leituras estão descansando agora. Tente de novo mais tarde.',
		stopped: 'A leitura parou antes da hora.',
		retry: 'Tentar de novo',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	patterns: {
		title: 'Padrões de aspectos',
		empty: 'Nenhum padrão encontrado com estas configurações.',
		minor: 'Orbe de aspectos menores',
		off: 'Não',
		method: 'Do Sol a Plutão. Os aspectos maiores usam as configurações do seu mapa. Os ângulos adicionais são 72°, 135°, 144° e 150°.',
		orb: 'Orbe',
		aspect: 'Aspecto',
		grandTrine: 'Grande trígono',
		tSquare: 'Quadratura T',
		grandCross: 'Grande cruz',
		yod: 'Yod',
		kite: 'Pipa',
		mysticRectangle: 'Retângulo místico',
		pentagram: 'Pentagrama',
		hexagram: 'Hexagrama',
		minorTrine: 'Pequeno trígono',
		cradle: 'Berço',
		hammer: 'Martelo de Thor',
		boomerang: 'Bumerangue',
		wedge: 'Cunha'
	},
	returns: {
		title: 'Retornos planetários',
		planet: 'Planeta',
		anchor: 'Buscar em torno de',
		earlier: 'Retornos anteriores',
		later: 'Retornos posteriores',
		searching: 'Buscando retornos…',
		empty: 'Nenhum retorno encontrado neste intervalo.',
		failure: 'Não foi possível calcular os retornos. Tente outra data.',
		approximate:
			'Hora de nascimento desconhecida. Os horários dos retornos são aproximados. As casas e os ângulos estão ocultos.',
		method: 'Cada passagem marca um retorno à longitude natal. Os mapas usam o local de nascimento. Os horários estão em UTC.',
		direct: 'Movimento direto',
		retrograde: 'Movimento retrógrado',
		natal: 'Mapa natal',
		both: 'Ambos',
		returned: 'Mapa de retorno'
	},
	releasing: {
		earlier: 'Período anterior',
		later: 'Próximo período',
		title: 'Liberação zodiacal',
		spirit: 'Lote do Espírito',
		fortune: 'Lote da Fortuna',
		level: 'Nível',
		bond: 'Liberação do vínculo',
		year: 'Duração do ano',
		days: 'dias',
		method: 'Cada linha divide o período selecionado acima dela. Escolha um signo para ir ao seu primeiro minuto.',
		chart: 'Céu no momento selecionado',
		outside: 'O momento selecionado está fora do intervalo das efemérides.',
		unknown: 'Informe a hora de nascimento para ver os períodos e o céu em um momento selecionado.'
	},
	firdaria: {
		title: 'Firdaria',
		day: 'Nascimento diurno',
		night: 'Nascimento noturno',
		order: 'Ordem noturna',
		early: 'Nodos após Marte',
		late: 'Nodos após Mercúrio',
		major: 'Período maior',
		minor: 'Subperíodo',
		method: 'O ciclo se repete a cada 75 anos. Cada período planetário tem sete partes iguais. Os nodos lunares não têm subperíodos.',
		north: 'Nodo Norte',
		south: 'Nodo Sul'
	},
	dayDashboard: {
		calendar: {
			title: 'Calendários',
			maya: 'Maia',
			more: 'Mais calendários',
			personal: 'Dia pessoal',
			method: 'Como é calculado',
			explain:
				'Some os algarismos do seu mês e dia de nascimento aos da data selecionada. Repita até restar um só algarismo.',
			numerology: 'Numerologia',
			civil: 'Mudança de data à meia-noite · Calendário islâmico civil'
		},
		patterns: {
			rose: 'Rosa dos planetas',
			threads: 'Fios do tempo',
			earth: 'Terra',
			sun: 'Sol',
			projection: 'Ponto de observação',
			rotation: 'Rotação',
			tilt: 'Inclinação',
			approaches: 'Maiores aproximações',
			reset: 'Redefinir a visualização',
			roseHelp: 'Oito anos de movimento. Selecione uma aproximação para mover o relógio até esse momento.',
			threadHelp: 'Arraste para os lados para girar ou na vertical para se mover no tempo.',
			threadsDate: 'Data selecionada',
			distance: 'Distância da Terra em UA'
		},
		differentHouse: 'Planetas noutra casa',
		birthDate: 'Data de nascimento',
		title: 'Painel do dia',
		active: 'Aspectos ativos',
		upcoming: 'Trânsitos exatos · de Júpiter a Plutão',
		empty: 'Nenhum trânsito exato nos próximos 365 dias.',
		life: 'Dias desde o nascimento',
		illuminated: 'Iluminada',
		balance: 'Equilíbrio dos aspectos',
		none: 'Nenhum',
		nextYear: 'Próximos 365 dias',
		stations: 'Mudanças de direção',
		houses: 'Planetas lentos nas casas natais',
		direct: 'Direto',
		retrograde: 'Retrógrado',
		unknownHouses: 'É preciso ter a hora de nascimento para mostrar as casas natais.',
		noChanges: 'Nenhuma mudança neste período',
		eclipses: {
			title: 'Eclipses',
			note: 'Máximo global · A visibilidade depende do local',
			solar: 'Eclipse solar',
			lunar: 'Eclipse lunar',
			total: 'Total',
			partial: 'Parcial',
			annular: 'Anular',
			hybrid: 'Híbrido',
			penumbral: 'Penumbral',
			empty: 'Nenhum eclipse neste período'
		},
		observer: {
			sky: 'Céu local',
			place: 'Local do mapa',
			hour: 'Hora planetária',
			rise: 'Nascer do sol',
			set: 'Pôr do sol',
			day: 'Dia',
			night: 'Noite',
			above: 'Acima do horizonte',
			below: 'Abaixo do horizonte',
			altitude: 'Altura',
			azimuth: 'Azimute',
			north: 'N',
			south: 'S',
			east: 'L',
			west: 'O',
			unavailable: 'Para calcular as horas planetárias, o sol precisa nascer e se pôr no ciclo diário.',
			note: 'Horizonte geométrico · Sem refração nem relevo'
		}
	},
	wheelView: {
		zoomIn: 'Ampliar',
		zoomOut: 'Reduzir',
		fit: 'Redefinir visualização',
		pan: 'Arraste ou use as setas do teclado para mover.',
		inward: 'Mover para dentro',
		outward: 'Mover para fora',
		order: 'Ordem das camadas',
		appearance: 'Aparência',
		classic: 'Clássico',
		luminous: 'Luminoso',
		contrast: 'Contraste'
	},
	wheelLayers: {
		title: 'Camadas da mandala',
		gates: 'Desenho Humano',
		numerology: 'Numerologia',
		chinese: 'Zodíaco chinês',
		hebrew: 'Meses hebraicos',
		vedic: 'Nakshatras',
		tarot: 'Decanatos do tarô',
		reset: 'Limpar camadas',
		unavailable: 'Indisponível',
		animals: [
			'Tigre',
			'Coelho',
			'Dragão',
			'Serpente',
			'Cavalo',
			'Cabra',
			'Macaco',
			'Galo',
			'Cão',
			'Porco',
			'Rato',
			'Boi'
		],
		suits: ['Paus', 'Ouros', 'Espadas', 'Copas']
	},
	timingTools: {
		pin: 'Fixar',
		pinned: 'Fixados',
		pinPanel: 'Fixar painel',
		unpinPanel: 'Desafixar painel',
		iconsOnly: 'Só ícones',
		paneWidth: 'Largura do painel principal',
		paneHeight: 'Altura da prévia superior',
		paneReset:
			'Arraste ou use as teclas de seta para redimensionar. Clique duas vezes ou pressione Enter para redefinir.',
		showLabels: 'Mostrar rótulos',
		tools: 'Ferramentas de tempo',
		settings: 'Configurações do mapa',
		periods: 'Períodos',
		explore: 'Explorar',
		display: 'Exibição',
		planet: 'Planeta selecionado'
	},
	timingFocus: {
		title: 'Visualização principal',
		all: 'Visão geral',
		bands: 'Linhas do tempo',
		tunnel: 'Túnel',
		wheel: 'Mandala'
	},
	tunnel: {
		title: 'Túnel de trânsitos',
		rotate: 'Girar o túnel',
		reset: 'Redefinir a rotação',
		span: 'Intervalo de tempo',
		help: 'Arraste para girar. Selecione um anel para mudar a data.',
		unavailable: 'O túnel não está disponível para esta data.'
	},
	angleTracks: {
		title: 'Ângulos no local de nascimento',
		earlier: 'Mudança de signo anterior',
		later: 'Próxima mudança de signo',
		back: 'Voltar um minuto',
		forward: 'Avançar um minuto',
		span: 'Intervalo de tempo',
		local: 'Hora local',
		zoomIn: 'Ampliar',
		zoomOut: 'Reduzir',
		play: 'Reproduzir',
		pause: 'Pausar',
		hide: 'Ocultar linhas do tempo',
		show: 'Mostrar linhas do tempo',
		speed: 'Minutos por segundo'
	},
	election: {
		title: 'Encontrar um momento',
		help: 'Todas as condições devem ser atendidas no local de nascimento. Os horários estão em UTC. Os resultados mostram o primeiro e o último minuto inteiro correspondente.',
		sign: 'Signo do zodíaco',
		aspect: 'Aspecto',
		motion: 'Movimento',
		phase: 'Fase da Lua',
		horizon: 'Horizonte',
		house: 'Casa de signo inteiro',
		above: 'Acima do horizonte',
		below: 'Abaixo do horizonte',
		retro: 'Retrógrado',
		direct: 'Direto',
		waxing: 'Crescente',
		waning: 'Minguante',
		body: 'Planeta',
		other: 'Segundo planeta',
		orb: 'Orbe',
		condition: 'Condição',
		remove: 'Remover',
		add: 'Adicionar condição',
		search: 'Buscar',
		cancel: 'Cancelar',
		empty: 'Nenhum minuto correspondente.',
		failure: 'Verifique as condições e tente novamente.',
		more: 'Mostrar mais',
		days: 'Dias',
		start: 'Início',
		limit: 'A busca por casas de signo inteiro está disponível até 60° de latitude.',
		results: 'Momentos correspondentes',
		open: 'Ver o céu'
	},
	directions: {
		sky: 'Céu',
		progressed: 'Progressões secundárias',
		arc: 'Arco solar',
		method: 'Método do mapa',
		progressedInfo:
			'Um dia após o nascimento representa 365,2422 dias de vida. Os ângulos usam a hora progredida no local de nascimento.',
		arcInfo:
			'Cada ponto natal e cada cúspide avança conforme a variação da longitude do Sol no intervalo progredido.',
		epoch: 'Momento progredido',
		amount: 'Arco solar',
		unknown:
			'Hora de nascimento desconhecida. As posições usam uma hora estimada. A Lua pode mudar de signo. Os ângulos e as casas são omitidos.'
	},
	profections: {
		overview: 'Visão geral dos períodos',
		zoom: 'Escala de tempo',
		title: 'Profecções anuais',
		age: 'Idade',
		ruler: 'Regente do ano',
		months: 'Profecções mensais',
		cycle: 'Ciclo de 12 anos',
		previous: 'Ano anterior',
		next: 'Próximo ano',
		current: 'Ano atual',
		unknown: 'Insira uma hora de nascimento para calcular as profecções anuais.',
		method: 'Cada aniversário avança um signo inteiro a partir do Ascendente. O ano começa na hora de nascimento em UTC. Os períodos mensais dividem o ano em doze partes iguais.',
		leap: 'Em anos sem 29 de fevereiro, o período começa em 28 de fevereiro.',
		monthRuler: 'Regente do mês',
		before: 'As profecções começam no nascimento.'
	},
	workspace: {
		invalidLink: 'Não foi possível abrir o link do mapa. Insira novamente os dados de nascimento.',
		title: 'Área de trabalho de períodos',
		sample: 'Mapa de exemplo',
		edit: 'Editar dados de nascimento',
		open: 'Abrir a área de períodos',
		explorer: 'Explorador do tempo',
		openExplorer: 'Abrir o explorador do tempo',
		frameError: 'Não foi possível carregar o explorador. Recarregue a página ou abra a área de períodos.'
	},
	headings: {
		chartData: 'Dados do mapa',
		toTable: 'Ir para a tabela de dados do mapa'
	},
	table: {
		calculating: 'calculando…',
		retrograde: 'retrógrado',
		counts: (points: number, aspects: number) =>
			`${count(points, 'ponto', 'pontos')} · ${count(aspects, 'aspecto', 'aspectos')}`,
		hint: 'Toque no nome de um planeta ou num aspecto para ler um breve significado.',
		inSign: (body: string, sign: string) => `${body} em ${sign}`,
		house: (n: number) => `Casa ${n}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orbe ${orb}°, ${applying ? 'em aplicação' : 'em separação'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elementos e modalidades',
		elements: { fire: 'FOGO', air: 'AR', earth: 'TERRA', water: 'ÁGUA' },
		modes: { cardinal: 'CARD', fixed: 'FIXO', mutable: 'MUT' }
	},
	wheel: {
		label: 'Mandala do mapa astral',
		skipLabel: 'Mandala do mapa astral. Toque para pular a animação.'
	},
	image: {
		title: 'Mapa astral',
		chartData: 'Dados do mapa',
		timeUnknown: 'hora desconhecida',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Gerado em',
		footer: 'Cálculo  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Código aberto (AGPL-3.0)',
		places: 'Locais: GeoNames (CC BY 4.0)',
		engine: 'Cálculos com',
		siteBy: 'Site criado por',
		bot: 'Bot do Telegram'
	},
	ai: {
		intro: [
			'Você é um astrólogo atencioso e experiente. Leia o mapa natal abaixo e',
			'explique-o em linguagem simples e calorosa para alguém sem conhecimento de astrologia.'
		],
		focus: (topic: string) => `Foco: ${topic}.`,
		guidelinesTitle: 'Diretrizes:',
		guidelines: [
			'- Trate a astrologia como uma ferramenta de autoconhecimento, não como uma previsão do destino.',
			'- Nada de conselhos médicos, jurídicos ou financeiros. Nada de previsões de morte, doença ou desastre.',
			'- Comece pelo panorama geral (Sol, Lua, Ascendente) e depois passe aos temas mais fortes.',
			'- Cite as posições específicas em que cada ponto se baseia.',
			'- Termine me convidando a fazer mais perguntas.'
		],
		unknownTime:
			'A hora de nascimento é desconhecida: ignore as casas, o Ascendente e o MC, e trate a Lua como aproximada.',
		answerIn: 'Responda em português do Brasil.'
	},
	topics: {
		personality: 'Personalidade',
		love: 'Amor e relacionamentos',
		work: 'Trabalho e propósito',
		year: 'Os próximos 12 meses'
	},
	signs: [
		'Áries',
		'Touro',
		'Gêmeos',
		'Câncer',
		'Leão',
		'Virgem',
		'Libra',
		'Escorpião',
		'Sagitário',
		'Capricórnio',
		'Aquário',
		'Peixes'
	],
	bodies: {
		sun: 'Sol',
		moon: 'Lua',
		mercury: 'Mercúrio',
		venus: 'Vênus',
		mars: 'Marte',
		jupiter: 'Júpiter',
		saturn: 'Saturno',
		uranus: 'Urano',
		neptune: 'Netuno',
		pluto: 'Plutão',
		node: 'Nodo',
		lilith: 'Lilith',
		chiron: 'Quíron',
		ceres: 'Ceres',
		pallas: 'Palas',
		juno: 'Juno',
		vesta: 'Vesta',
		fortune: 'Fortuna',
		vertex: 'Vértice',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'conjunção',
		sextile: 'sêxtil',
		square: 'quadratura',
		trine: 'trígono',
		opposition: 'oposição'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Compare dois mapas astrais e veja o que a sinastria revela sobre a comunicação entre vocês no amor ou na amizade.',
			title: 'Sinastria grátis: calcule a compatibilidade | NatalView',
			description:
				'Calculadora de sinastria grátis e sem cadastro: dois mapas astrais lado a lado, os aspectos entre vocês e uma leitura da compatibilidade aqui mesmo na página.'
		},
		add: 'Compatibilidade: adicionar uma segunda pessoa',
		firstPerson: 'Primeira pessoa',
		samePerson: 'Os dados de nascimento são iguais aos da primeira pessoa. Escolha outra pessoa.',
		secondTitle: 'Segunda pessoa',
		next: 'Próximo: segunda pessoa',
		edit: 'Editar',
		secondLocal: 'O mapa da segunda pessoa é calculado no seu navegador. Nada fica salvo em servidor.',
		sameSettings: (s: string) => `Mesmas configurações do primeiro mapa: ${s}`,
		show: 'Ver a compatibilidade',
		cancel: 'Cancelar',
		blocker: {
			date: 'Informe a data de nascimento da segunda pessoa.',
			time: 'Informe a hora de nascimento da segunda pessoa ou marque “Não sei a hora de nascimento”.',
			place: 'Escolha o local de nascimento da segunda pessoa entre as sugestões.'
		},
		and: (a: string, b: string) => `${a} e ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilidade compartilhada',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${count(total, 'aspecto', 'aspectos')} entre os dois mapas: ${count(harmonious, 'harmonioso', 'harmoniosos')}, ${count(tense, 'tenso', 'tensos')}, ${count(conjunctions, 'conjunção', 'conjunções')}.`,
		closestHead: 'Os aspectos mais exatos',
		angles: { asc: 'Ascendente', mc: 'Meio do Céu' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aBody} (${aLabel ?? 'você'}) · ${aspect} · ${bBody} (${bLabel ?? 'você'})`,
		noContacts: 'Nenhum aspecto entre estes mapas dentro dos orbes.',
		unknownTime: (label: string) =>
			`${label}: a hora de nascimento é desconhecida, então a Lua é aproximada e o Ascendente e as casas ficam de fora.`,
		timeUnknownCell: 'hora desconhecida',
		change: 'Trocar a segunda pessoa',
		back: 'Voltar a um só mapa',
		privacy: 'Este link contém os dados de nascimento de duas pessoas.',
		crossTitle: 'Aspectos entre os mapas',
		crossCount: (n: number) => count(n, 'aspecto', 'aspectos'),
		aspect: 'Aspecto',
		orb: 'Orbe',
		chartDataOf: (label: string) => `Dados do mapa · ${label}`,
		linkPartial: 'Não foi possível abrir o segundo mapa a partir deste link.',
		imageTitle: 'Compatibilidade',
		nativeTitle: 'Nossa compatibilidade'
	},
	pairTopics: {
		love: 'Amor e romance',
		friendship: 'Amizade',
		work: 'Parceria no trabalho'
	},
	aiPair: {
		intro: [
			'Você é um astrólogo atencioso e experiente.',
			'Abaixo estão dois mapas natais, Person A e Person B, e os aspectos entre eles. Explique em linguagem simples e calorosa como essas duas pessoas se encaixam.'
		],
		focus: (topic: string) => `Foco: ${topic}.`,
		guidelinesTitle: 'Diretrizes:',
		guidelines: [
			'- Trate a astrologia como uma ferramenta de reflexão, não como destino. Nunca diga que uma relação está condenada ou predestinada.',
			'- Nada de conselhos médicos, jurídicos ou financeiros.',
			'- Comece pelo panorama geral de ambos (Sol, Lua, Ascendente) e depois passe aos aspectos mais fortes entre os mapas.',
			'- Cite os contatos específicos em que cada ponto se baseia.',
			'- Aponte tanto os pontos fortes quanto os atritos, e como lidar com os atritos.',
			'- Termine convidando a fazer mais perguntas.'
		],
		unknownTime: (who: string) =>
			`A hora de nascimento de ${who} é desconhecida: ignore as casas, o Ascendente e o MC de ${who}, e trate a Lua de ${who} como aproximada.`
	},
	people: {
		title: 'Minhas pessoas',
		header: 'Pessoas',
		edit: 'Editar',
		done: 'Pronto',
		close: 'Fechar',
		save: 'Salvar em Minhas pessoas',
		saveAs: 'Salvar como',
		defaultMe: 'Eu',
		you: 'Você',
		thisIsMe: 'Sou eu',
		notMe: 'Não sou eu',
		meTag: 'eu',
		local: 'A lista salva neste navegador fica só aqui. Ela não é enviada a nenhum servidor.',
		cancel: 'Cancelar',
		saveButton: 'Salvar',
		savedAs: (name: string) => `Salvo como ${name}`,
		getReading: (name: string) => `Receber a leitura de ${name}`,
		openReading: (name: string) => `Abrir a leitura de ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Leitura de ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Ler outro lado do mapa de ${name}`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Outro lado da relação entre ${pair}`,
		rename: 'Renomear',
		forget: 'Esquecer',
		forgetAsk: (name: string) => `Esquecer ${name}?`,
		forgetAll: 'Esquecer todo mundo',
		forgetAllAsk: 'Esquecer todas as pessoas salvas neste navegador?',
		storage:
			'Ficam salvas só neste navegador, neste dispositivo. Limpar os dados do site no navegador também as apaga.',
		failed: 'Este navegador não permitiu salvar. Janelas anônimas costumam bloquear isso.',
		orSomeoneNew: 'ou outra pessoa',
		newChart: 'Novo mapa',
		timeUnknown: 'hora desconhecida'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'Descubra o nakshatra da Lua no momento do seu nascimento e veja qual planeta rege seu dasha atual no mapa védico.',
			title: 'Mapa astral védico grátis (Jyotish): calculadora | NatalView',
			description:
				'Calculadora de mapa astral védico (Jyotish) grátis e sem cadastro: o mapa quadrado, os nakshatras, seu período atual (dasha) e uma leitura em palavras simples.'
		},
		titleBefore: 'Seu mapa,',
		titleAccent: 'do jeito védico.',
		lede: 'Calculadora de mapa astral védico (Jyotish) grátis: o zodíaco sideral, o mapa quadrado, os nakshatras e os períodos da sua vida.',
		style: { label: 'Estilo do mapa', north: 'Norte-indiano', south: 'Sul-indiano' },
		d1: 'Mapa astral',
		d9: 'Navamsa (D9)',
		d9Note: 'O mapa da nona parte, lido ao lado do mapa astral para mostrar o lado interior de cada planeta.',
		table: {
			graha: 'Planeta',
			sign: 'Signo',
			degree: 'Grau',
			house: 'Casa',
			nakshatra: 'Nakshatra',
			approx: 'cerca de',
			pada: (n: number) => `pada ${n}`,
			hint: 'Toque no nome de um planeta para ler um breve significado.',
			or: (a: string, b: string) => `${a} ou ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendente',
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
			now: 'Seu período atual',
			terms: 'período = mahadasha, subperíodo = antardasha',
			timeline: 'Os períodos da sua vida',
			current: 'agora',
			subPeriods: 'Subperíodos',
			none: 'Nenhum período em curso: o ciclo de 120 anos contado a partir deste nascimento já terminou.',
			line: (maha: string, antar: string) => `Período: ${maha}, subperíodo: ${antar}`,
			until: (name: string, date: string) => `${name} até ${date}`
		},
		unknown: {
			chandra: 'Sem a hora de nascimento, as casas são contadas a partir do signo da Lua (Chandra lagna).',
			noHouses: 'Neste dia a Lua muda de signo, então sem a hora de nascimento o mapa não tem casas.',
			southOnly: 'Mostrado no estilo sul-indiano: o norte-indiano precisa de uma primeira casa.',
			noDasha:
				'Os períodos e a navamsa precisam da hora de nascimento: uma hora muda as datas em meses. Adicione sua hora de nascimento para vê-los.'
		},
		skipLabel: 'Mapa védico. Toque para pular a animação.',
		sharedChart: 'Um mapa védico que alguém compartilhou',
		basis: {
			aspects: (a: string, b: string) => `Aspecto: ${a} sobre ${b}`,
			period: (maha: string, antar: string) => `Período ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · mapa quadrado e tabela', textSub: '.txt · mapa, períodos e prompt' },
		share: { nativeTitle: 'Meu mapa védico' },
		image: { title: 'Mapa védico' },
		ai: {
			intro: [
				'Você é um astrólogo védico atencioso e experiente. Leia o mapa védico (Jyotish) abaixo e',
				'explique-o em linguagem simples e calorosa para alguém sem conhecimento de astrologia.'
			],
			guidelines: [
				'- Trate a astrologia como uma ferramenta de autoconhecimento, não como uma previsão do destino.',
				'- Nada de conselhos médicos, jurídicos ou financeiros. Nada de previsões de morte, doença ou desastre.',
				'- Comece pelo panorama geral (Lagna, signo da Lua, nakshatra da Lua) e depois passe aos temas mais fortes e ao período atual.',
				'- Cite as posições específicas em que cada ponto se baseia.',
				'- Termine me convidando a fazer mais perguntas.'
			],
			unknownTime:
				'A hora de nascimento é desconhecida: não há Lagna nem períodos. As casas, se aparecerem, são contadas a partir da Lua.'
		}
	},
	sky: {
		birthChart: 'Mapa natal',
		withSky: 'Com o céu de hoje',
		date: 'Data',
		prevDay: 'Dia anterior',
		nextDay: 'Próximo dia',
		play: 'Reproduzir',
		pause: 'Pausar',
		today: 'Hoje',
		yourSky: 'Seu céu',
		strongest: 'Os mais fortes neste dia',
		quiet: 'Nenhum trânsito importante neste dia. Uma fase tranquila.',
		next12: 'Os próximos 12 meses',
		moon: (sign: string) => `Lua em ${sign}`,
		moonHouse: (sign: string, house: number) => `Lua em ${sign}, na sua casa ${house}`,
		span: (start: string, end: string) => `de ${start} a ${end}`,
		exact: (day: string) => `exato em ${day}`,
		wasExact: (day: string) => `foi exato em ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} sobre ${n}`,
			sextile: (t: string, n: string) => `${t} em sêxtil com ${n}`,
			square: (t: string, n: string) => `${t} em quadratura com ${n}`,
			trine: (t: string, n: string) => `${t} em trígono com ${n}`,
			opposition: (t: string, n: string) => `${t} em oposição a ${n}`
		},
		natal: {
			sun: 'seu Sol',
			moon: 'sua Lua',
			mercury: 'seu Mercúrio',
			venus: 'sua Vênus',
			mars: 'seu Marte',
			jupiter: 'seu Júpiter',
			saturn: 'seu Saturno',
			asc: 'seu Ascendente',
			mc: 'seu Meio do Céu'
		},
		theme: {
			jupiter: 'crescimento e sorte',
			saturn: 'provas e estrutura',
			uranus: 'mudança repentina',
			neptune: 'sonhos e névoa',
			pluto: 'transformação profunda'
		},
		area: {
			sun: 'em quem você é',
			moon: 'nas suas emoções',
			mercury: 'no seu jeito de pensar e falar',
			venus: 'no amor e no dinheiro',
			mars: 'na sua garra e na sua raiva',
			jupiter: 'nas suas esperanças e crenças',
			saturn: 'nos seus deveres',
			asc: 'em como os outros veem você',
			mc: 'na carreira e na reputação'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Geral',
		readingToday: 'para o seu céu de hoje',
		readingOn: (date: string) => `para o seu céu em ${date}`,
		viewTitle: (date: string) => `Seu céu · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: 'Quais linhas planetárias passam perto da sua cidade? Compare lugares para morar ou viajar no seu mapa de astrocartografia.',
			title: 'Astrocartografia grátis: mapa e linhas | NatalView',
			description:
				'Astrocartografia grátis e sem cadastro: as linhas dos seus planetas no mapa, as cidades que mais combinam com você e as linhas perto de qualquer cidade.'
		},
		titleBefore: 'Seus planetas,',
		titleAccent: 'no mapa-múndi.',
		lede: 'Calculadora de astrocartografia grátis: encontre, perto das linhas dos seus planetas, as cidades que mais combinam com você para o amor, a carreira, o lar e mais.',
		timeNote:
			'O mapa-múndi precisa da sua hora de nascimento: cada 4 minutos de erro deslocam as linhas cerca de 100 km.',
		needTime:
			'O mapa-múndi precisa de uma hora de nascimento. A Terra gira um grau a cada quatro minutos, então, sem ela, as linhas poderiam passar por qualquer lugar. Adicione a hora, mesmo que aproximada, ou veja seu mapa astral sem ela.',
		seeChart: 'Ver meu mapa astral sem a hora',
		showMap: 'Ver minhas melhores cidades',
		/** The four kinds of line: "Vênus nascente", "Saturno sob os pés". */
		kinds: { asc: 'nascente', dsc: 'poente', mc: 'no MC', ic: 'no IC' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'No geral',
			love: 'Amor',
			career: 'Carreira',
			home: 'Lar e calma',
			luck: 'Sorte e expansão',
			creative: 'Criatividade'
		},
		themesLabel: 'O que os lugares favorecem',
		map: {
			label: 'Mapa-múndi com as suas linhas planetárias e os lugares que combinam com você',
			zoomIn: 'Aproximar',
			zoomOut: 'Afastar',
			credit: 'Dados do mapa',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globo',
			flat: 'Mapa plano'
		},
		places: {
			title: 'Lugares que combinam com você',
			sub: 'Países ordenados pela sua melhor cidade: quanto mais perto passam as suas linhas para este tema, mais alto.',
			onLine: 'sobre uma linha',
			km: (km: string) => `${km} km`,
			back: 'Todos os lugares',
			why: (city: string) => `Por que ${city}`,
			/** "Vênus no alto do céu, a 60 km a leste de Moscou". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, a ${cityDistance(km, side)}`,
			through: (line: string) => `${line}, passando pela cidade`,
			also: (list: string) => `Também por perto: ${list}.`
		},
		city: {
			label: 'Consultar uma cidade',
			placeholder: 'Cidade, ex.: Lisboa',
			near: 'Linhas perto daqui',
			none: 'Nenhuma linha a menos de 700 km daqui.',
			/** One line near the city: "180 km a oeste". */
			distance: cityDistance,
			strong: 'forte aqui',
			felt: 'sentida aqui',
			angles: (rising: string, mc: string) => `Aqui, seu Ascendente seria ${rising}, e seu Meio do Céu, ${mc}.`
		},
		download: {
			text: 'Lugares em texto',
			imageSub: 'PNG · o mapa e os seus lugares',
			textSub: '.txt · os seus lugares em cada tema'
		},
		share: { nativeTitle: 'Meu mapa de astrocartografia' },
		image: { brand: 'Astrocartografia' },
		reading: {
			more: 'Esta cidade para outro tema',
			get: 'Receber minha leitura da cidade',
			open: 'Abrir minha leitura da cidade',
			privacy: {
				claude: 'Seu mapa (as posições dos planetas, nunca o seu nome nem seus dados de nascimento), o nome da cidade, o país se disponível e as linhas próximas são enviados ao Claude, para escrever a leitura. O NatalView não armazena esses dados.',
				deepseek:
					'Seu mapa (as posições dos planetas, nunca o seu nome nem seus dados de nascimento), o nome da cidade, o país se disponível e as linhas próximas são enviados ao DeepSeek, para escrever a leitura. O DeepSeek pode processar esses dados na China. O NatalView não os armazena.'
			}
		},
		pair: {
			show: 'Ver lugares para vocês dois',
			title: 'Lugares para vocês dois',
			sub: 'Países pela melhor cidade para os dois: perto das linhas de cada um.',
			back: 'Voltar ao meu mapa'
		},
		reflect:
			'Para autoconhecimento: as linhas descrevem tendências que os astrólogos veem nos lugares, não são conselhos para se mudar ou viajar.'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Perguntas frequentes',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'O que o seu mapa *mostra*',
				body: [
					'Um mapa astral é o céu no minuto e no lugar em que você nasceu: onde estavam o **Sol, a Lua e os planetas** entre os doze signos, e em qual das **doze casas**, as áreas da vida, cada um cai.',
					'O **Ascendente** é o signo que surge no horizonte leste naquele minuto. Ele muda mais ou menos a cada duas horas, e é por isso que a hora de nascimento importa. As linhas dentro da mandala são os **aspectos**, os ângulos entre os planetas que mostram como eles trabalham juntos.'
				],
				facts: [
					{ value: '12', label: 'signos do zodíaco' },
					{ value: '12', label: 'casas, uma para cada área da vida' },
					{ value: '~2', label: 'horas que dura um Ascendente' }
				]
			},
			pair: {
				title: 'Como funciona a *sinastria*',
				body: [
					'A sinastria coloca dois mapas astrais lado a lado. O que importa é como **os planetas de uma pessoa** encontram **os da outra**: os ângulos entre eles, chamados aspectos.',
					'Trígonos e sêxteis mostram onde as coisas **fluem com facilidade**, quadraturas e oposições onde vocês **se atritam e crescem**, e conjunções onde vocês **se fundem**. A leitura olha para eles no amor, na amizade ou no trabalho em conjunto.'
				],
				facts: [
					{ value: '5', label: 'tipos de aspecto entre os mapas' },
					{ value: '3', label: 'focos de leitura: amor, amizade, trabalho' },
					{ value: '0', label: 'dados das duas pessoas salvos em servidor' }
				]
			},
			vedic: {
				title: 'Por que os signos *mudam*',
				body: [
					'O zodíaco ocidental começa onde o Sol está no equinócio de primavera. Esse ponto recua devagar em relação às estrelas, cerca de **um grau a cada 72 anos**. O zodíaco védico continua ligado às estrelas, então, depois de dois mil anos, há cerca de **24° de distância** entre os dois.',
					'Assim, um planeta nos **primeiros 24° de um signo ocidental** cai no signo anterior no mapa védico. Um planeta mais adiante no signo fica onde está. Por isso alguns dos seus signos mudam e outros não, e por isso eles só mudam um signo para trás.'
				],
				facts: [
					{ value: '24°', label: 'entre os dois zodíacos hoje' },
					{ value: '1°', label: 'a mais a cada 72 anos' },
					{ value: '~80%', label: 'dos Sóis voltam um signo' }
				]
			},
			astro: {
				title: 'Como as *linhas* são traçadas',
				body: [
					'No minuto em que você nasceu, cada planeta estava **nascendo** em algum lugar da Terra, **se pondo** em outro, **no Meio do Céu (MC)** ao longo de um meridiano e **no Fundo do Céu (IC)** ao longo do meridiano oposto, do outro lado do globo. Ligar esses lugares dá quatro linhas por planeta.',
					'Os astrólogos leem um lugar **perto de uma linha** como um lugar onde os temas daquele planeta ganham destaque. A Terra gira um grau a cada quatro minutos, então é a **hora de nascimento** que decide por onde passam as linhas.'
				],
				facts: [
					{ value: '40', label: 'linhas: quatro para cada um dos dez planetas' },
					{ value: '~100 km', label: 'que uma linha se desloca com 4 minutos de diferença' },
					{ value: '0', label: 'serviços de mapas que veem onde você olha' }
				]
			}
		},
		natal: [
			{
				q: 'O NatalView é grátis?',
				a: 'Sim. O mapa, a tabela completa de posições e a leitura nesta página são grátis, e não é preciso fazer cadastro.'
			},
			{
				q: 'Preciso da hora exata de nascimento?',
				a: 'Para o Ascendente e as casas, sim: o Ascendente muda mais ou menos a cada duas horas. Sem a hora, você ainda vê cada planeta no seu signo: é só marcar “Não sei a hora de nascimento”.'
			},
			{
				q: 'Qual zodíaco e qual sistema de casas o site usa?',
				a: 'O zodíaco tropical e as casas Placidus, como na maior parte da astrologia ocidental. Em Configurações você pode mudar para o zodíaco sideral ou para outro sistema de casas, como Signos inteiros, Koch ou Casas iguais.'
			},
			{
				q: 'Qual é a precisão do mapa?',
				a: 'Usamos o Sizuste Ephemeris para calcular as posições dos planetas e as casas. Consideramos a hora e o local de nascimento, o fuso horário e o horário de verão em vigor naquele dia.'
			},
			{
				q: 'Meus dados de nascimento ficam salvos?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'Como funciona a compatibilidade aqui?',
				a: 'Os dois mapas astrais são calculados e colocados lado a lado. Os aspectos entre os planetas de uma pessoa e os da outra mostram onde vocês fluem com facilidade e onde há atrito, do jeito que a astrologia lê a sinastria.'
			},
			{
				q: 'Precisa da hora exata de nascimento das duas pessoas?',
				a: 'Ajuda, mas não é obrigatório. Sem a hora, o Ascendente e as casas dessa pessoa ficam de fora, mas os planetas ainda são comparados.'
			},
			{
				q: 'É grátis?',
				a: 'Sim. Os dois mapas, a tabela de aspectos entre eles e a leitura nesta página são grátis, sem cadastro.'
			},
			{
				q: 'Alguma coisa fica salva?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'Qual dos dois está certo?',
				a: 'Os dois, para o que medem. O zodíaco ocidental segue as estações, o védico segue as estrelas. A astrologia ocidental lê o primeiro, e a Jyotish sempre leu o segundo.'
			},
			{
				q: 'Preciso da hora de nascimento?',
				a: 'O Ascendente, o navamsa e os dashas precisam da hora de nascimento. Sem ela, se um planeta muda de signo naquele dia, mostramos os signos possíveis. Sem a hora de nascimento, as casas são contadas a partir da Lua (Chandra lagna) só se ela ficar em um único signo o dia todo.'
			},
			{
				q: 'Por que meu Sol muda de signo, mas meu Ascendente não?',
				a: 'Cada ponto só muda se estiver nos primeiros 24° do seu signo ocidental. Seus pontos estão em graus diferentes, então podem cair de formas diferentes.'
			},
			{
				q: 'Alguma coisa fica salva?',
				a: chartPrivacy
			},
			{
				q: 'Qual ayanamsa e quais casas ele usa?',
				a: 'A ayanamsa Lahiri, a mais usada na Índia, e casas de signos inteiros, como na Jyotish clássica.'
			},
			{
				q: 'O que são os períodos (dashas)?',
				a: 'O sistema de dashas Vimshottari divide a vida em períodos, cada um regido por um planeta. A página mostra o período em que você está agora, o subperíodo e quando esse subperíodo termina.'
			}
		],
		astro: [
			{
				q: 'O que é astrocartografia?',
				a: 'É o seu mapa astral sobre o mapa-múndi, com as linhas onde cada planeta estava nascendo, se pondo, no Meio do Céu (MC) ou no Fundo do Céu (IC) no minuto em que você nasceu. As linhas MC e IC de um planeta seguem dois meridianos opostos. Os astrólogos usam esse mapa para pensar em lugares para morar, trabalhar ou viajar.'
			},
			{
				q: 'Preciso da hora exata de nascimento?',
				a: 'Sim. A Terra gira um grau a cada quatro minutos, então 4 minutos de erro deslocam cada linha cerca de 100 km no equador. Sem a hora, não há mapa.'
			},
			{
				q: 'Até que distância uma linha conta?',
				a: 'Até cerca de 300 km, uma linha costuma ser lida como forte, e até cerca de 700 km, como ainda sentida. Mais longe que isso, ela não entra na lista de uma cidade.'
			},
			{
				q: 'Devo me mudar por causa de uma linha?',
				a: 'Não. As linhas descrevem tendências que os astrólogos veem nos lugares, para o autoconhecimento. Uma mudança depende de muito mais do que um mapa.'
			},
			{
				q: 'Alguma coisa é enviada para algum lugar?',
				a: 'Usamos o Claude onde está disponível e o DeepSeek nas demais regiões. Para a leitura de uma cidade, enviamos ao provedor de IA a cidade escolhida, o país se disponível, as linhas próximas e as posições calculadas do mapa astral, sem seu nome nem seus dados de nascimento. O mapa-múndi é desenhado no seu navegador. Qualquer pessoa com o link de um mapa compartilhado pode ver os dados de nascimento que ele contém.'
			}
		]
	}
};

export default pt;
