import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic'
];

const chartPrivacy =
	'在支持 Claude 的地区，我们使用 Claude，其他地区则使用 DeepSeek。星盘在你的浏览器中计算。生成 AI 解读时，我们会将计算出的星盘数据发送给 AI 服务商，不包含姓名或出生信息。只有在你提问时，问题全文才会发送给 AI 服务商。我们不会在服务器上存储星盘或解读。任何拥有星盘链接的人都能看到其中包含的出生信息。';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `位于该市以东 ${km} 公里` : `位于该市以西 ${km} 公里`;

const zh: Messages = {
	head: {
		social: '想知道自己的上升星座？输入出生日期、时间和地点，免费生成本命盘。查看太阳、月亮和上升星座的含义，了解行星落入哪些宫位、彼此形成哪些相位。无需注册，还可以下载星盘留作参考。',
		title: '星盘查询与免费解读：在线生成你的本命星盘，了解太阳、月亮、上升星座与行星宫位的含义 | NatalView',
		description:
			'免费星盘查询：输入出生日期、时间和地点，在线生成你的本命星盘。查看太阳、月亮和上升星座，了解行星落在哪些宫位，以及相位的含义。不确定出生时间也能排盘，但不会显示上升星座和宫位。无需注册，还可以下载星盘，交给常用的 AI 解读，或切换宫位制比较不同设置下的星盘。'
	},
	notFound: {
		title: '找不到页面',
		heading: '这个页面不在星空里',
		lede: '链接可能已过期，或者有拼写错误。你保存的星盘仍在这个浏览器里。',
		home: '回到你的星盘',
		or: '或打开',
		error: '出了点问题',
		errorLede: '请稍后再试。你保存的星盘仍在这个浏览器里。'
	},
	hero: {
		titleBefore: '你出生',
		titleAccent: '那一刻',
		titleAfter: '的天空。',
		lede: '免费在线查询本命星盘，附通俗易懂的解读。也可以下载星盘，交给你常用的 AI 解读。',
		pairTitleBefore: '两片星空，',
		pairTitleAccent: '交相辉映。',
		pairLede: '免费在线合盘：把你的本命星盘和你在乎的人的星盘放在一起比较。'
	},
	home: {
		tabsLabel: '本命星盘、合盘、吠陀星盘或占星地图',
		otherTools: '其他工具',
		single: '本命盘',
		pair: '合盘',
		vedic: '印度占星',
		map: '地图',
		singleFull: '本命星盘',
		pairFull: '合盘',
		vedicFull: '吠陀星盘（印度占星）',
		mapFull: '占星地图'
	},
	header: {
		themeToggle: '切换浅色或深色模式',
		light: '浅色',
		dark: '深色',
		language: '语言',
		blog: '博客'
	},
	form: {
		date: '日期',
		dateFormatHint: 'YYYY.MM.DD',
		datePlaceholder: 'YYYY.MM.DD',
		noSuchDate: '没有这个日期',
		badDay: '日：01 至 31',
		badMonth: '月份：01 至 12',
		calendar: '从日历中选择日期',
		calendarTitle: '从日历中选择',
		time: '时间',
		unknownTime: '我不知道出生时间',
		future: '这个日期还没到。请输入今天或更早的出生日期。',
		tooEarly: '我们只计算 1900 年及以后出生的星盘。',
		offsetLabel: 'UTC 时差',
		offsetSave: '保存',
		offsetCancel: '取消',
		offsetEdit: '修改',
		offsetReset: '重置',
		offsetFormatError: '请使用 +04:00 或 -05:30 这样的格式。',
		offsetSetByYou: '手动设置',
		offsetLmt: '地方平时',
		offsetDst: '夏令时',
		pre1970: '1970 年以前出生，请核对 UTC 时差',
		lmtNote: '在标准时区出现之前，时间以太阳为准。这个地点我们采用地方平时。',
		limitedTesting: '这一年份的测试还比较有限，但位置应该仍然准确。',
		overlap: (tz: string) => `由于时钟回拨，这个时间在 ${tz} 出现了两次。是哪一次？`,
		overlapFirst: (offset: string) => `第一次（${offset}）`,
		overlapSecond: (offset: string) => `第二次（${offset}）`,
		gap: '这里的时钟向前拨快了，所以这个时间并不存在。',
		gapUse: (time: string) => `改用 ${time}`,
		outOfRange: '请输入 1900 年 1 月 1 日至今天之间的出生日期。',
		settings: '设置',
		advanced: '高级设置',
		resetAdvanced: '重置',
		orbs: '相位与容许度',
		orbHint: '容许度是偏离精确角度的允许范围。自动模式会根据每对天体使用常规容许度。',
		autoOrb: '自动',
		asteroids: '小行星',
		customAdvanced: '已自定义',
		zodiac: '黄道',
		tropical: '回归黄道',
		sidereal: '恒星黄道（Lahiri）',
		houses: '宫位',
		houseSystems: {
			placidus: '普拉西度制',
			'whole-sign': '整宫制',
			koch: '科赫制',
			equal: '等宫制',
			porphyry: '波菲利制',
			regiomontanus: '雷格蒙塔努斯制',
			campanus: '坎帕努斯制'
		},
		node: '月交点',
		meanNode: '平均交点',
		trueNode: '真实交点',
		cast: '排出我的星盘'
	},
	place: {
		label: '出生地',
		placeholder: '例如北京或上海',
		formerly: (name: string) => `旧称 ${name}`,
		also: (name: string) => `又称 ${name}`,
		noMatch: '没有找到。换一种写法试试，或者输入经纬度。',
		useCoordinates: '改为输入经纬度',
		useCity: '改为按城市搜索',
		latitude: '纬度',
		latitudePlaceholder: '纬度，例如 39.90',
		longitude: '经度',
		longitudePlaceholder: '经度，例如 116.40',
		timeZone: '时区',
		useThese: '使用此坐标',
		loadError: '无法加载地点。请检查网络连接，或者输入经纬度。',
		rangeError: '纬度必须在 −90 到 90 之间，经度必须在 −180 到 180 之间。'
	},
	blocker: {
		date: '请输入你的出生日期。',
		time: '请输入你的出生时间，或勾选“我不知道出生时间”。',
		place: '请从建议列表中选择你的出生地。'
	},
	errors: {
		engine: '计算引擎没有加载成功。请刷新页面。',
		linkPlace: '无法从这个链接中找到地点。请在下方填写信息。',
		timeZone: '无法确定这个地点的时区。请尝试手动输入 UTC 时差。',
		calculation: '计算这张星盘时出了点问题。请再试一次。'
	},
	result: {
		sun: '太阳',
		moon: '月亮',
		rising: '上升',
		sharedChart: '分享的星盘',
		mismatch: '这次计算的结果似乎有些不对',
		polarHouses: '普拉西度制在离赤道这么远的地方无法成立，因此改用波菲利制宫位。',
		unknownTime: '出生时间未知：月亮位置可能偏差多达 7°，宫位和上升点已隐藏。',
		readingFocus: '解读重点',
		imageError: '无法生成图片。请改用文本文件。'
	},
	buttons: {
		download: '下载',
		preparingImage: '正在生成图片…',
		share: '分享',
		copyLink: '复制链接',
		copied: '已复制',
		deep: '深度解读、年度运势',
		makeOwn: '排出你自己的星盘',
		editDetails: '修改信息',
		gotIt: '知道了'
	},
	download: {
		image: '图片',
		imageSub: 'PNG · 星盘图和表格',
		text: '给 AI 的文本',
		textSub: '.txt · 星盘和提示词'
	},
	share: {
		on: (network: string) => `分享到 ${network}`,
		moreApps: '更多应用',
		privacy: '任何拿到链接的人都能看到这些出生信息。',
		saved: '图片已保存',
		savedDrop: '图片已保存，把它拖进帖子里',
		pasteNote: (keys: string) => `图片已复制，在帖子里按 ${keys} 粘贴`,
		sheetHint: '将打开手机的分享菜单：在那里选择应用',
		desktopHint: (keys: string) => `图片已复制：在帖子里按 ${keys} 粘贴`,
		formatLabel: '图片格式',
		formatTall: '标准',
		formatInstagram: 'Instagram 4:5',
		downloadImage: '下载图片',
		nativeTitle: '我的本命星盘',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: '隐藏出生信息',
		incognitoHint: '不含链接、出生日期、时间和地点',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: '出生信息已隐藏'
	},
	deep: {
		title: '深度解读',
		body: '即将推出。我们正在了解大家是否需要这项服务。没有产生任何费用。',
		hint: '在此之前，“获取我的解读”会在这里免费为你写一份解读。'
	},
	question: {
		button: '向你的星盘提一个问题',
		buttonOf: (name: string) => `关于${name}的星盘提问`,
		left: (n: number) => (n === 1 ? '还剩 1 个免费问题' : `还剩 ${n} 个免费问题`),
		noneLeft: '暂时没有免费提问机会',
		title: '向星盘提问',
		titleOf: (name: string) => `关于${name}的星盘提问`,
		label: '你的问题',
		placeholder: '例如：为什么我很难放慢节奏？',
		placeholderOther: '例如：什么能让这个人感到安心？',
		examplesLabel: '或者选一个：',
		examples: ['什么样的工作适合我？', '在感情里我需要什么？', '我怎样才能最好地恢复精力？'],
		examplesOther: ['什么样的工作适合这个人？', '在感情里这个人需要什么？', '这个人怎样才能最好地恢复精力？'],
		ask: '提问',
		privacy: {
			claude: '你的问题和星盘（行星位置，绝不包括名字）会发送给 Claude，用来撰写回答。NatalView 不会保存这些数据。请不要写下你不想发送的内容。',
			deepseek:
				'你的问题和星盘（行星位置，绝不包括名字）会发送给 DeepSeek，用来撰写回答。DeepSeek 可能会在中国处理这些数据。NatalView 不会保存这些数据。请不要写下你不想发送的内容。'
		},
		notice: '我们不会保存回答。如果想留着，请先复制。',
		asked: '你的问题',
		short: '简而言之',
		writing: '正在撰写回答…',
		limit: '你已用完 3 次免费提问机会。每收到一次回答，24 小时后就会恢复一次免费提问机会。在此期间，你可以继续向我们的 Telegram 机器人提问。',
		limitBot: '在 Telegram 提问'
	},
	bot: {
		title: '在 Telegram 里查看你的星盘',
		sub: '保存在我们的机器人里，随时提问',
		pairTitle: '在 Telegram 里看合盘',
		pairSub: '在我们的机器人里获取完整的合盘解读'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: '解读',
		year: '年运',
		free: '获取免费解读',
		privacy: { claude: 'Claude 如何使用你的星盘', deepseek: 'DeepSeek 如何使用你的星盘' },
		compatibility: '查看契合度',
		add: '添加第二个人',
		telegram: '在 Telegram 中打开',
		edit: '编辑出生信息'
	},
	reading: {
		get: '获取我的解读',
		open: '打开我的解读',
		getPair: '获取合盘解读',
		openPair: '打开合盘解读',
		sub: (topic: string) => `在这里专门为你撰写：${topic}`,
		privacy: {
			claude: '你的星盘（行星位置，绝不包括你的名字）会发送给 Claude，用来撰写解读。NatalView 不会保存这些数据。',
			deepseek:
				'你的星盘（行星位置，绝不包括你的名字）会发送给 DeepSeek，用来撰写解读。DeepSeek 可能会在中国处理这些数据。NatalView 不会保存这些数据。'
		},
		title: (topic: string) => `你的解读 · ${topic}`,
		titlePair: (topic: string) => `你们的合盘 · ${topic}`,
		close: '关闭',
		notice: '我们不会保存你的解读。离开或刷新此页面后它就会消失，请在离开前保存。',
		writing: '正在撰写你的解读…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'正在查看太阳、月亮和行星…',
			'正在解读行星之间的相位…',
			'正在看行星之间如何相互支持…',
			'正在留意它们彼此拉扯的地方…',
			'正在寻找最突出的主题…'
		],
		strengths: '优势',
		watchOut: '需要留意',
		summary: '一段话总结',
		disclaimer: '星盘是一种用于自我反思的象征语言，而非命运的定论。',
		keep: '请在离开此页面前保存一份解读。',
		copy: '复制文本',
		copied: '已复制',
		save: '保存为 .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: '复制',
		saveShort: '保存',
		more: '看看你星盘的另一面',
		morePair: '你们关系的另一面',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: '这里的解读是免费的。如果这份解读对你有帮助：',
		busy: '你短时间内的解读次数较多，请稍后再来。',
		unavailable: '解读暂时休息中，请稍后再试。',
		stopped: '解读提前中断了。',
		retry: '重试',
		orb: (orb: string) => `容许度 ${orb}`,
		house: (n: number) => `第${n}宫`
	},
	patterns: {
		title: '相位格局',
		empty: '当前设置下未发现格局。',
		minor: '次要相位容许度',
		off: '关闭',
		method: '范围为太阳至冥王星。主要相位采用星盘设置。额外角度为72°、135°、144°和150°。',
		orb: '容许度',
		aspect: '相位',
		grandTrine: '大三角',
		tSquare: 'T三角',
		grandCross: '大十字',
		yod: '上帝之指',
		kite: '风筝',
		mysticRectangle: '神秘矩形',
		pentagram: '五角星',
		hexagram: '六芒星',
		minorTrine: '小三角',
		cradle: '摇篮',
		hammer: '雷神之锤',
		boomerang: '回力镖',
		wedge: '楔形'
	},
	returns: {
		title: '行星回归',
		planet: '行星',
		anchor: '搜索基准日期',
		earlier: '更早的回归',
		later: '更晚的回归',
		searching: '正在查找回归…',
		empty: '此范围内未找到回归。',
		failure: '无法计算回归。请尝试其他日期。',
		approximate: '出生时间未知。回归时间为近似值。宫位和四轴已隐藏。',
		method: '每次经过都表示行星回到本命黄经。星盘以出生地计算。时间均为 UTC。',
		direct: '顺行',
		retrograde: '逆行',
		natal: '本命盘',
		both: '双盘',
		returned: '回归盘'
	},
	releasing: {
		earlier: '上一时段',
		later: '下一时段',
		title: '黄道释放法',
		spirit: '精神点',
		fortune: '福点',
		level: '层级',
		bond: '纽带松解',
		year: '年长度',
		days: '天',
		method: '每一行划分其上方所选的时期。选择一个星座即可跳转到该时期的第一分钟。',
		chart: '所选时刻的天象',
		outside: '所选时刻超出星历表范围。',
		unknown: '请输入出生时间，以查看时期划分和所选时刻的天象。'
	},
	firdaria: {
		title: '法达星限',
		day: '日间出生',
		night: '夜间出生',
		order: '夜间顺序',
		early: '交点位于火星之后',
		late: '交点位于水星之后',
		major: '主限',
		minor: '子限',
		method: '周期每75年重复一次。每个行星主限分为七个等份。月交点没有子限。',
		north: '北交点',
		south: '南交点'
	},
	dayDashboard: {
		calendar: {
			title: '历法',
			maya: '玛雅历',
			more: '更多历法',
			personal: '个人流日',
			method: '计算方法',
			explain: '将出生月、日的各位数字与所选日期的各位数字相加，重复相加，直到只剩一位数。',
			numerology: '数字命理',
			civil: '日期在午夜更替 · 伊斯兰民用历'
		},
		patterns: {
			rose: '行星玫瑰',
			threads: '时间之线',
			earth: '地球',
			sun: '太阳',
			projection: '观察点',
			rotation: '旋转',
			tilt: '倾斜',
			approaches: '最接近时刻',
			reset: '重置视图',
			roseHelp: '八年的运行轨迹。选择一个最接近时刻，即可将时钟移到该时间。',
			threadHelp: '左右拖动可旋转，上下拖动可在时间中移动。',
			threadsDate: '所选日期',
			distance: '与地球的距离（天文单位）'
		},
		differentHouse: '宫位不同的行星',
		birthDate: '出生日期',
		title: '当日概览',
		active: '活跃相位',
		upcoming: '精确行运 · 木星至冥王星',
		empty: '未来 365 天内没有精确行运。',
		life: '出生至今天数',
		illuminated: '月面照亮比例',
		balance: '相位平衡',
		none: '无',
		nextYear: '未来 365 天',
		stations: '顺逆行转换',
		houses: '慢行星所在的本命宫位',
		direct: '顺行',
		retrograde: '逆行',
		unknownHouses: '需要出生时间才能显示本命宫位。',
		noChanges: '此期间没有变化',
		eclipses: {
			title: '日食与月食',
			note: '全球食甚时刻 · 能否看到取决于所在地点',
			solar: '日食',
			lunar: '月食',
			total: '全食',
			partial: '偏食',
			annular: '环食',
			hybrid: '全环食',
			penumbral: '半影食',
			empty: '此期间没有日食或月食'
		},
		observer: {
			sky: '当地天空',
			place: '星盘地点',
			hour: '行星时',
			rise: '日出',
			set: '日落',
			day: '白天',
			night: '夜晚',
			above: '地平线上',
			below: '地平线下',
			altitude: '高度角',
			azimuth: '方位角',
			north: '北',
			south: '南',
			east: '东',
			west: '西',
			unavailable: '一天的周期内需有日出和日落，才能计算行星时。',
			note: '几何地平线 · 不计大气折射和地形'
		}
	},
	wheelView: {
		zoomIn: '放大',
		zoomOut: '缩小',
		fit: '重置视图',
		pan: '拖动或使用方向键平移。',
		inward: '向内移动',
		outward: '向外移动',
		order: '图层顺序',
		appearance: '外观',
		classic: '经典',
		luminous: '发光',
		contrast: '高对比度'
	},
	wheelLayers: {
		title: '星盘图层',
		gates: '人类图',
		numerology: '数字命理',
		chinese: '十二生肖',
		hebrew: '希伯来月份',
		vedic: '月宿',
		tarot: '塔罗旬星',
		reset: '清除图层',
		unavailable: '不可用',
		animals: ['虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪', '鼠', '牛'],
		suits: ['权杖', '星币', '宝剑', '圣杯']
	},
	timingTools: {
		pin: '固定',
		pinned: '已固定',
		pinPanel: '固定面板',
		unpinPanel: '取消固定面板',
		iconsOnly: '仅显示图标',
		paneWidth: '主窗格宽度',
		paneHeight: '上方预览高度',
		paneReset: '拖动或使用方向键调整大小。双击或按 Enter 键可重置。',
		showLabels: '显示文字',
		tools: '时间工具',
		settings: '星盘设置',
		periods: '时期',
		explore: '探索',
		display: '显示',
		planet: '所选行星'
	},
	timingFocus: {
		title: '主视图',
		all: '概览',
		bands: '时间轴',
		tunnel: '隧道',
		wheel: '星盘'
	},
	tunnel: {
		title: '行运隧道',
		rotate: '旋转隧道',
		reset: '重置旋转',
		span: '时间范围',
		help: '拖动即可旋转。选择一个圆环可更改日期。',
		unavailable: '该日期无法显示隧道。'
	},
	angleTracks: {
		title: '出生地四轴',
		earlier: '上次换座',
		later: '下次换座',
		back: '后退一分钟',
		forward: '前进一分钟',
		span: '时间跨度',
		local: '当地时间',
		zoomIn: '放大',
		zoomOut: '缩小',
		play: '播放',
		pause: '暂停',
		hide: '隐藏时间轴',
		show: '显示时间轴',
		speed: '每秒分钟数'
	},
	election: {
		title: '查找时刻',
		help: '所有条件须在出生地同时成立。时间均为 UTC。结果显示符合条件的首个和最后一个整分钟。',
		sign: '星座',
		aspect: '相位',
		motion: '运行方向',
		phase: '月相',
		horizon: '地平线',
		house: '整宫制宫位',
		above: '地平线上',
		below: '地平线下',
		retro: '逆行',
		direct: '顺行',
		waxing: '渐盈',
		waning: '渐亏',
		body: '行星',
		other: '第二颗行星',
		orb: '容许度',
		condition: '条件',
		remove: '移除',
		add: '添加条件',
		search: '搜索',
		cancel: '取消',
		empty: '没有符合条件的时刻。',
		failure: '请检查条件后重试。',
		more: '显示更多',
		days: '天数',
		start: '开始',
		limit: '整宫制宫位搜索仅适用于纬度 60° 以内。',
		results: '符合条件的时间',
		open: '查看星空'
	},
	directions: {
		sky: '天空',
		progressed: '次限推运',
		arc: '太阳弧',
		method: '星盘方法',
		progressedInfo: '出生后的一天代表人生中的 365.2422 天。四轴按出生地的推运时间计算。',
		arcInfo: '每个本命点和宫头都按推运期间太阳黄经的变化量移动。',
		epoch: '推运时间',
		amount: '太阳弧',
		unknown: '出生时间未知。位置按估算时间计算。月亮可能换座。四轴和宫位已省略。'
	},
	profections: {
		overview: '时期概览',
		zoom: '时间尺度',
		title: '年小限',
		age: '年龄',
		ruler: '年主星',
		months: '月小限',
		cycle: '12年周期',
		previous: '上一年',
		next: '下一年',
		current: '当前年份',
		unknown: '请输入出生时间以计算年小限。',
		method: '从上升星座起，每过一个生日推进一个完整星座。每年从UTC出生时刻开始。月小限将一年分为十二等份。',
		leap: '在没有2月29日的年份，周期从2月28日开始。',
		monthRuler: '月主星',
		before: '小限从出生时开始。'
	},
	workspace: {
		invalidLink: '无法打开此星盘链接。请重新输入出生信息。',
		title: '推运工作台',
		sample: '示例星盘',
		edit: '编辑出生信息',
		open: '打开推运工作台',
		explorer: '时间探索器',
		openExplorer: '打开时间探索器',
		frameError: '无法加载探索器。请重新加载页面，或打开推运工作台。'
	},
	headings: {
		chartData: '星盘数据',
		toTable: '滚动到星盘数据表'
	},
	table: {
		calculating: '计算中…',
		retrograde: '逆行',
		counts: (points: number, aspects: number) => `${points} 个点 · ${aspects} 个相位`,
		hint: '点按行星名称或相位，即可查看简短解读。',
		inSign: (body: string, sign: string) => `${body}落在${sign}`,
		house: (n: number) => `第${n}宫`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}，容许度 ${orb}°，${applying ? '入相位' : '离相位'}`,
		applyingShort: '入',
		separatingShort: '离',
		elementsLabel: '元素与模式',
		elements: { fire: '火', air: '风', earth: '土', water: '水' },
		modes: { cardinal: '基本', fixed: '固定', mutable: '变动' }
	},
	wheel: {
		label: '本命星盘图',
		skipLabel: '本命星盘图。点击可跳过动画。'
	},
	image: {
		title: '本命星盘',
		chartData: '星盘数据',
		timeUnknown: '时间未知',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: '生成于',
		footer: '计算引擎  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: '开源（AGPL-3.0）',
		places: '地点数据：GeoNames（CC BY 4.0）',
		engine: '天体计算采用',
		siteBy: '网站制作：',
		bot: 'Telegram 机器人'
	},
	ai: {
		intro: [
			'你是一位体贴、经验丰富的占星师。请解读下面的本命星盘，',
			'用平实、温暖的语言，讲给一位完全没有占星基础的人听。'
		],
		focus: (topic: string) => `重点：${topic}。`,
		guidelinesTitle: '要求：',
		guidelines: [
			'- 把占星当作自我反思的工具，而不是对命运的预言。',
			'- 不提供医疗、法律或财务建议。不预言死亡、疾病或灾难。',
			'- 先讲整体（太阳、月亮、上升），再讲最突出的主题。',
			'- 每一点都注明你所依据的具体星体落点。',
			'- 最后邀请我继续提问。'
		],
		unknownTime: '出生时间未知：请忽略宫位、上升点和天顶（MC），并把月亮视为近似值。',
		answerIn: '请用简体中文回答。'
	},
	topics: {
		personality: '性格',
		love: '爱情与关系',
		work: '事业与使命',
		year: '未来一年'
	},
	signs: [
		'白羊座',
		'金牛座',
		'双子座',
		'巨蟹座',
		'狮子座',
		'处女座',
		'天秤座',
		'天蝎座',
		'射手座',
		'摩羯座',
		'水瓶座',
		'双鱼座'
	],
	bodies: {
		sun: '太阳',
		moon: '月亮',
		mercury: '水星',
		venus: '金星',
		mars: '火星',
		jupiter: '木星',
		saturn: '土星',
		uranus: '天王星',
		neptune: '海王星',
		pluto: '冥王星',
		node: '北交点',
		lilith: '莉莉丝',
		chiron: '凯龙星',
		ceres: '谷神星',
		pallas: '智神星',
		juno: '婚神星',
		vesta: '灶神星',
		fortune: '福点',
		vertex: '宿命点',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: { conjunction: '合相', sextile: '六分相', square: '四分相', trine: '三分相', opposition: '对分相' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: '你们的月亮和金星之间有什么相位？把两张本命盘并排放在一起，免费查看双人合盘。选择恋爱、友情或工作关系，了解彼此在哪些方面容易合拍，哪些地方可能需要多一些沟通和理解。',
			title: '合盘查询与解读：免费对比两张本命星盘，了解行星相位对恋爱、友情和工作关系的影响 | NatalView',
			description:
				'免费在线合盘查询：输入两个人的出生信息，生成双人比较盘。想了解星座配对？你可以查看一方的太阳、月亮和其他行星与另一方的行星形成了哪些相位。你可以选择恋爱、友情或工作关系，了解彼此在沟通和相处中可能遇到的挑战。两张星盘并排显示，无需注册即可阅读相位解读。'
		},
		add: '合盘：添加第二个人',
		firstPerson: '第一个人',
		samePerson: '出生信息与第一人相同。请选择其他人。',
		secondTitle: '第二个人',
		next: '下一步：第二个人',
		edit: '修改',
		secondLocal: '对方的星盘在你的浏览器里计算，服务器不保存任何数据。',
		sameSettings: (s: string) => `与第一张星盘设置相同：${s}`,
		show: '查看合盘',
		cancel: '取消',
		blocker: {
			date: '请输入对方的出生日期。',
			time: '请输入对方的出生时间，或勾选“我不知道出生时间”。',
			place: '请从建议列表中选择对方的出生地。'
		},
		and: (a: string, b: string) => `${a}和${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign}（${name}）`,
		shared: '分享的合盘',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`两张星盘之间共有 ${total} 个相位：${harmonious} 个和谐，${tense} 个紧张，${conjunctions} 个合相。`,
		closestHead: '最精确的相位',
		angles: { asc: '上升点', mc: '天顶' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aLabel ?? '你'}的${aBody}与${bLabel ?? '你'}的${bBody}形成${aspect}`,
		noContacts: '这两张星盘之间在容许度内没有相位。',
		unknownTime: (label: string) => `${label}：出生时间未知，所以月亮位置是近似的，上升点和宫位已省略。`,
		timeUnknownCell: '时间未知',
		change: '更换第二个人',
		back: '返回单张星盘',
		privacy: '这个链接包含两个人的出生信息。',
		crossTitle: '星盘之间的相位',
		crossCount: (n: number) => `${n} 个相位`,
		aspect: '相位',
		orb: '容许度',
		chartDataOf: (label: string) => `星盘数据 · ${label}`,
		linkPartial: '无法通过这个链接打开第二张星盘。',
		imageTitle: '合盘',
		nativeTitle: '我们的合盘'
	},
	pairTopics: {
		love: '爱情与浪漫',
		friendship: '友谊',
		work: '合作共事'
	},
	aiPair: {
		intro: [
			'你是一位体贴、经验丰富的占星师。',
			'下面是两张本命星盘（Person A 和 Person B）以及它们之间的相位。请用平实、温暖的语言，说明这两个人如何相配。'
		],
		focus: (topic: string) => `重点：${topic}。`,
		guidelinesTitle: '要求：',
		guidelines: [
			'- 把占星当作反思的工具，而不是命运。不要说一段关系注定失败或命中注定。',
			'- 不提供医疗、法律或财务建议。',
			'- 先讲两个人各自的整体（太阳、月亮、上升），再讲两张星盘之间最突出的相位。',
			'- 每一点都注明你所依据的具体相位。',
			'- 既讲优势也讲摩擦，并说明如何应对摩擦。',
			'- 最后邀请我继续提问。'
		],
		unknownTime: (who: string) =>
			`${who} 的出生时间未知：请忽略 ${who} 的宫位、上升点和天顶（MC），并把 ${who} 的月亮视为近似值。`
	},
	people: {
		title: '我的亲友',
		header: '亲友',
		edit: '修改',
		done: '完成',
		close: '关闭',
		save: '存到我的亲友',
		saveAs: '保存为',
		defaultMe: '我',
		you: '你',
		thisIsMe: '这是我',
		notMe: '不是我',
		meTag: '我',
		local: '这份列表只保存在这个浏览器里。',
		cancel: '取消',
		saveButton: '保存',
		savedAs: (name: string) => `已保存为“${name}”`,
		// \u200b (zero width) marks where the button may wrap, so a long name doesn't split the words around it (see ja.ts).
		getReading: (name: string) => `获取\u200b${name}\u200b的\u200b解读`,
		openReading: (name: string) => `打开\u200b${name}\u200b的\u200b解读`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `${name}的解读 · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `看看${name}星盘的另一面`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `${pair}关系的另一面`,
		rename: '重命名',
		forget: '删除',
		forgetAsk: (name: string) => `删除“${name}”？`,
		forgetAll: '全部删除',
		forgetAllAsk: '删除这个浏览器里保存的所有人？',
		storage: '只保存在这台设备的这个浏览器里。清除浏览器的网站数据也会把它们删掉。',
		failed: '这个浏览器不允许保存。无痕窗口常常会阻止保存。',
		orSomeoneNew: '或添加新的人',
		newChart: '新建星盘',
		timeUnknown: '时间未知'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: '出生时，月亮落在哪个星宿？用印度占星的恒星黄道免费排出你的吠陀星盘，查看行星所在的星座和宫位。对照大运时间表，了解你目前处于哪个阶段、由哪颗行星主宰，并阅读中文解读。',
			title: '印度占星免费排盘与解读：在线生成你的吠陀星盘，查看出生月宿、行星位置与当前大运 | NatalView',
			description:
				'印度占星（吠陀占星）免费在线排盘：输入出生日期、时间和地点，生成你的吠陀星盘。采用恒星黄道，查看出生时月亮所在的星宿和各行星的位置。沿着大运时间表，看看你目前处于哪个阶段，以及这一阶段由哪颗行星主宰。阅读星盘解读，了解月宿、行星位置与大运阶段在印度占星中的含义。'
		},
		titleBefore: '你的星盘，',
		titleAccent: '以吠陀方式解读。',
		lede: '免费在线查询吠陀星盘（印度占星）：恒星黄道、方形星盘、月宿，以及你人生的各个大运。',
		style: { label: '星盘样式', north: '北印度式', south: '南印度式' },
		d1: '本命盘',
		d9: '九分盘（D9）',
		d9Note: '九分盘与本命盘对照阅读，用来看每颗行星的内在一面。',
		table: {
			graha: '行星',
			sign: '星座',
			degree: '度数',
			house: '宫位',
			nakshatra: '月宿',
			approx: '约',
			pada: (n: number) => `第${n}足`,
			hint: '点按行星名称，即可查看简短解读。',
			or: (a: string, b: string) => `${a}或${b}`
		},
		lagna: '拉格纳',
		lagnaPlain: '上升星座',
		sanskrit: {
			sun: '苏利耶',
			moon: '钱德拉',
			mars: '曼加拉',
			mercury: '布达',
			jupiter: '古鲁',
			venus: '舒克拉',
			saturn: '沙尼',
			rahu: '罗睺',
			ketu: '计都'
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
			'娄宿',
			'胃宿',
			'昴宿',
			'毕宿',
			'觜宿',
			'参宿',
			'井宿',
			'鬼宿',
			'柳宿',
			'星宿',
			'张宿',
			'翼宿',
			'轸宿',
			'角宿',
			'亢宿',
			'氐宿',
			'房宿',
			'心宿',
			'尾宿',
			'箕宿',
			'斗宿',
			'女宿',
			'虚宿',
			'危宿',
			'室宿',
			'壁宿',
			'奎宿'
		],
		period: {
			now: '你当前的大运',
			terms: '大运 = Mahadasha，小运 = Antardasha',
			timeline: '你一生的大运',
			current: '当前',
			subPeriods: '小运',
			none: '没有正在进行的大运：从出生起算的 120 年周期已经结束。',
			line: (maha: string, antar: string) => `${maha}大运，${antar}小运`,
			until: (name: string, date: string) => `${name}至${date}`
		},
		unknown: {
			chandra: '因为出生时间未知，宫位从月亮所在的星座起算（Chandra lagna）。',
			noHouses: '这一天月亮会换星座，所以没有出生时间就无法排出宫位。',
			southOnly: '以南印度式显示：北印度式需要第一宫。',
			noDasha: '大运和九分盘需要出生时间：相差一小时，日期就会差几个月。添加出生时间即可查看。'
		},
		skipLabel: '吠陀星盘图。点击可跳过动画。',
		sharedChart: '别人分享的吠陀星盘',
		basis: {
			aspects: (a: string, b: string) => `${a}对${b}形成相位`,
			period: (maha: string, antar: string) => `${maha} / ${antar} 大运`
		},
		download: { imageSub: 'PNG · 方形星盘和表格', textSub: '.txt · 星盘、大运和提示词' },
		share: { nativeTitle: '我的吠陀星盘' },
		image: { title: '吠陀星盘' },
		ai: {
			intro: [
				'你是一位体贴、经验丰富的吠陀占星师。请解读下面的吠陀星盘（印度占星），',
				'用平实、温暖的语言，讲给一位完全没有占星基础的人听。'
			],
			guidelines: [
				'- 把占星当作自我反思的工具，而不是对命运的预言。',
				'- 不提供医疗、法律或财务建议。不预言死亡、疾病或灾难。',
				'- 先讲整体（拉格纳、月亮星座、月亮所在月宿），再讲最突出的主题和当前的大运。',
				'- 每一点都注明你所依据的具体星体落点。',
				'- 最后邀请我继续提问。'
			],
			unknownTime: '出生时间未知：没有拉格纳，也没有大运。如列出宫位，则从月亮起算。'
		}
	},
	sky: {
		birthChart: '本命盘',
		withSky: '叠加今日天象',
		date: '日期',
		prevDay: '前一天',
		nextDay: '后一天',
		play: '播放',
		pause: '暂停',
		today: '今天',
		yourSky: '你的天象',
		strongest: '这一天最强的行运',
		quiet: '这一天没有明显的行运，比较平静。',
		next12: '未来 12 个月',
		moon: (sign: string) => `月亮在${sign}`,
		moonHouse: (sign: string, house: number) => `月亮在${sign}，你的第${house}宫`,
		span: (start: string, end: string) => `${start}至${end}`,
		exact: (day: string) => `${day}精确`,
		wasExact: (day: string) => `${day}曾精确`,
		name: {
			conjunction: (t: string, n: string) => `${t}合${n}`,
			sextile: (t: string, n: string) => `${t}六合${n}`,
			square: (t: string, n: string) => `${t}刑${n}`,
			trine: (t: string, n: string) => `${t}拱${n}`,
			opposition: (t: string, n: string) => `${t}冲${n}`
		},
		natal: {
			sun: '你的太阳',
			moon: '你的月亮',
			mercury: '你的水星',
			venus: '你的金星',
			mars: '你的火星',
			jupiter: '你的木星',
			saturn: '你的土星',
			asc: '你的上升点',
			mc: '你的天顶'
		},
		theme: {
			jupiter: '成长与好运',
			saturn: '考验与秩序',
			uranus: '突然的变化',
			neptune: '梦想与迷雾',
			pluto: '深层转变'
		},
		area: {
			sun: '自我',
			moon: '情绪',
			mercury: '思考与表达',
			venus: '爱情与金钱',
			mars: '行动力与怒气',
			jupiter: '希望与信念',
			saturn: '责任',
			asc: '给人的印象',
			mc: '事业与名声'
		},
		meaning: (theme: string, area: string) => `${area}方面：${theme}`,
		overall: '总体',
		readingToday: '为你今天的天象而写',
		readingOn: (date: string) => `为你${date}的天象而写`,
		viewTitle: (date: string) => `你的天象 · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: '免费生成你的个人占星地图，看看出生那一刻各行星的线路经过世界哪些地方。搜索你居住、向往或打算搬去的城市，查看附近有哪些行星线，了解它们在占星学中与爱情、事业和家庭生活的联系，比较不同地点的特点。',
			title: '免费占星地图查询：在世界地图上查看个人行星线，探索不同城市与爱情、事业和家庭的联系 | NatalView',
			description:
				'输入出生日期、时间和地点，免费生成你的个人占星地图。在世界地图上查看太阳、月亮和其他行星的线路，搜索你感兴趣的城市，了解附近的行星线在爱情、事业和家庭生活方面分别代表什么。如果正在考虑搬家或旅行，还可以按你关心的主题查找城市，逐个查看附近有哪些行星线经过，以及它们与城市的距离。'
		},
		titleBefore: '你的行星，',
		titleAccent: '落在世界地图上。',
		lede: '免费在线占星地图：在你的行星线附近，找到爱情、事业、家庭等各方面最适合你的城市。',
		timeNote: '地图需要你的出生时间：时间每误差 4 分钟，线就会移动约 100 公里。',
		needTime:
			'地图需要出生时间。地球每四分钟自转一度，所以没有出生时间，这些线可能落在任何地方。请添加时间，哪怕只是大概的，或者先看看不含出生时间的星盘。',
		seeChart: '查看不含出生时间的星盘',
		showMap: '查看我的最佳城市',
		/** The four kinds of line: "金星上升线", "土星天底线". */
		kinds: { asc: '上升', dsc: '下降', mc: '天顶', ic: '天底' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet}${kind}线`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: '综合最佳',
			love: '爱情',
			career: '事业',
			home: '家庭与安宁',
			luck: '好运与成长',
			creative: '创造力'
		},
		themesLabel: '这些地方适合什么',
		map: {
			label: '标有你的行星线和适合你的地方的世界地图',
			zoomIn: '放大',
			zoomOut: '缩小',
			credit: '地图数据',
			/** The button that turns the flat map into a globe, and back. */
			globe: '地球仪',
			flat: '平面地图'
		},
		places: {
			title: '适合你的地方',
			sub: '各国按其最佳城市排名：这一主题的线离得越近，排名越高。',
			onLine: '就在线上',
			km: (km: string) => `${km} 公里`,
			back: '所有地方',
			why: (city: string) => `为什么是${city}`,
			/** "金星天顶线，在莫斯科以东 60 公里". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}，${cityDistance(km, side)}`,
			through: (line: string) => `${line}，穿城而过`,
			also: (list: string) => `附近还有：${list}。`
		},
		city: {
			label: '查看一座城市',
			placeholder: '城市，例如里斯本',
			near: '这里附近的线',
			none: '这里 700 公里以内没有线。',
			/** One line near the city: "以西 180 公里". */
			distance: cityDistance,
			strong: '在这里较强',
			felt: '在这里能感受到',
			angles: (rising: string, mc: string) => `在这里，你的上升星座会是${rising}，天顶会是${mc}。`
		},
		download: { text: '地点文本', imageSub: 'PNG · 地图和适合你的地方', textSub: '.txt · 每个主题适合你的地方' },
		share: { nativeTitle: '我的占星地图' },
		image: { brand: '占星地图' },
		reading: {
			more: '这座城市的其他主题',
			get: '获取我的城市解读',
			open: '打开我的城市解读',
			privacy: {
				claude: '你的星盘（行星位置，绝不包括你的名字或出生信息）和城市名称、所在国家（如有）及附近的行星线会发送给 Claude，用来撰写解读。NatalView 不会保存这些数据。',
				deepseek:
					'你的星盘（行星位置，绝不包括你的名字或出生信息）和城市名称、所在国家（如有）及附近的行星线会发送给 DeepSeek，用来撰写解读。DeepSeek 可能会在中国处理这些数据。NatalView 不会保存这些数据。'
			}
		},
		pair: {
			show: '显示适合你们俩的地方',
			title: '适合你们俩的地方',
			sub: '按对你们俩最好的城市给国家排序：靠近各自的线。',
			back: '回到我的地图'
		},
		reflect: '仅供自我反思：这些线描述的是占星师在各个地方看到的倾向，而不是让你搬家或旅行的建议。'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: '常见问题',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: '你的星盘*展示*了什么',
				body: [
					'本命星盘就是你出生那一分钟、那个地点的天空：**太阳、月亮和各行星**在十二星座中的位置，以及它们各自落在**十二宫**中的哪一宫，也就是人生的哪个领域。',
					'**上升星座**是那一分钟正从东方地平线升起的星座。它大约每两小时就会换一次，所以出生时间很重要。星盘圆环里的连线是**相位**，也就是行星之间的角度，显示它们如何相互配合。'
				],
				facts: [
					{ value: '12', label: '个黄道星座' },
					{ value: '12', label: '个宫位，每宫对应一个人生领域' },
					{ value: '~2', label: '小时，一个上升星座持续的时间' }
				]
			},
			pair: {
				title: '*合盘*是如何运作的',
				body: [
					'合盘把两张本命星盘并排放在一起。关键在于**一个人的行星**如何与**另一个人的行星**相遇：它们之间的角度，称为相位。',
					'三分相和六分相显示你们在哪里**相处顺畅**，四分相和对分相显示你们在哪里**摩擦并成长**，合相则显示你们在哪里**融为一体**。解读会从爱情、友谊或合作共事的角度来看这些相位。'
				],
				facts: [
					{ value: '5', label: '种星盘之间的相位' },
					{ value: '3', label: '个解读方向：爱情、友谊、合作' },
					{ value: '0', label: '条关于你们的信息存在服务器上' }
				]
			},
			vedic: {
				title: '星座为何会*移动*',
				body: [
					'西方黄道以春分时太阳所在的位置为起点。这个点相对于恒星缓慢后移，大约**每 72 年一度**。吠陀黄道始终以恒星为准，所以两千年下来，两者已**相差约 24°**。',
					'因此，位于**西方星座前 24° 的行星**，在吠陀星盘中会落入前一个星座；位于星座后段的行星则留在原处。这就是为什么你有些星座会移动，有些不会，而且移动时总是只往回退一个星座。'
				],
				facts: [
					{ value: '24°', label: '如今两种黄道的差距' },
					{ value: '1°', label: '每 72 年再多一度' },
					{ value: '~80%', label: '的太阳会退回前一个星座' }
				]
			},
			astro: {
				title: '这些*线*是怎么画出来的',
				body: [
					'在你出生的那一分钟，每颗行星都在地球上的某处**升起**，在另一处**落下**。沿着一条经线，它正处于**天顶（MC）**，也就是每日运行轨迹的最高点。沿着地球另一侧相对的经线，它正处于**天底（IC）**，也就是最低点。把这些地方连起来，每颗行星就有四条线。',
					'占星师认为，在**靠近一条线**的地方，那颗行星的主题会更加突出。地球每四分钟自转一度，所以**出生时间**决定了这些线落在哪里。'
				],
				facts: [
					{ value: '40', label: '条线：十颗行星各四条' },
					{ value: '~100 公里', label: '4 分钟的时间差让一条线移动的距离' },
					{ value: '0', label: '个能看到你在看哪里的地图服务' }
				]
			}
		},
		natal: [
			{ q: 'NatalView 免费吗？', a: '是的。本页的星盘、完整的行星位置表和解读都是免费的，也无需注册。' },
			{
				q: '我需要准确的出生时间吗？',
				a: '要看上升星座和宫位，就需要：上升星座大约每两小时就会换一次。没有出生时间，你仍然能看到每颗行星所在的星座，只需勾选“我不知道出生时间”。'
			},
			{
				q: '使用哪种黄道和宫位制？',
				a: '回归黄道和普拉西度制，与大多数西方占星师相同。在“设置”中，你可以改用恒星黄道，或换成其他宫位制，例如整宫制、科赫制或等宫制。'
			},
			{
				q: '星盘有多准确？',
				a: '我们使用 Sizuste Ephemeris 计算行星位置和宫位。计算会考虑你的出生时间和地点，以及当天适用的时区和夏令时规则。'
			},
			{
				q: '我的出生信息会被保存吗？',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: '这里的合盘是怎么做的？',
				a: '两张本命星盘分别计算后并排放在一起。一个人的行星与另一个人的行星之间的相位，显示出你们在哪里相处顺畅、在哪里容易摩擦，这正是占星师解读合盘的方式。'
			},
			{
				q: '我们两个人都需要准确的出生时间吗？',
				a: '有会更好，但不是必需的。没有出生时间时，这个人的上升星座和宫位会被省略，行星仍然可以比较。'
			},
			{ q: '免费吗？', a: '是的。两张星盘、它们之间的相位表和本页的解读都是免费的，无需注册。' },
			{
				q: '会保存任何信息吗？',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: '哪一个才是对的？',
				a: '两个都对，各自衡量的东西不同。西方黄道跟随季节，吠陀黄道跟随恒星。西方占星解读前者，印度占星一直解读后者。'
			},
			{
				q: '我需要出生时间吗？',
				a: '需要。上升星座、九分盘（Navamsa）和大运（Dasha）都要有出生时间才能计算。没有出生时间时，如果某颗行星当天换了星座，我们会列出可能的星座。出生时间未知时，只有当月亮全天都在同一个星座时，宫位才会从月亮起算（Chandra lagna）。'
			},
			{
				q: '为什么我的太阳换了星座，上升却没有？',
				a: '每个点只有位于它所在西方星座的前 24° 时才会移动。你的各个点所在度数不同，所以结果也可能不同。'
			},
			{
				q: '会保存任何信息吗？',
				a: chartPrivacy
			},
			{
				q: '使用哪种岁差和宫位制？',
				a: '使用 Lahiri 岁差（Ayanamsa），这是印度最常用的一种；宫位采用整宫制，与古典印度占星相同。'
			},
			{
				q: '什么是大运（Dasha）？',
				a: 'Vimshottari 大运体系把人的一生分成若干时期，每个时期由一颗行星主管。页面会显示你当前所处的大运、其中的小运，以及这个小运何时结束。'
			}
		],
		astro: [
			{
				q: '什么是占星地图？',
				a: '就是把你的本命星盘画在世界地图上。这些线显示在你出生的那一分钟，每颗行星在哪里升起、落下、处于天顶（MC）或天底（IC）。同一颗行星的 MC 线和 IC 线位于相对的两条经线上。占星师用它来思考适合居住、工作或旅行的地方。'
			},
			{
				q: '我需要准确的出生时间吗？',
				a: '需要。地球每四分钟自转一度，所以 4 分钟的误差会让每条线在赤道上移动约 100 公里。没有出生时间，就画不出地图。'
			},
			{
				q: '离一条线多近才算数？',
				a: '大约 300 公里以内，通常认为这条线的影响较强；大约 700 公里以内，仍然能感受到。超出这个范围，就不会列在城市的结果里。'
			},
			{
				q: '我应该因为一条线而搬家吗？',
				a: '不应该。这些线描述的是占星师在各个地方看到的倾向，用于自我反思。搬家要考虑的远不止一张地图。'
			},
			{
				q: '会把任何信息发送到别处吗？',
				a: '在支持 Claude 的地区，我们使用 Claude，其他地区则使用 DeepSeek。生成城市解读时，我们会将你选择的城市、所在国家（如有）、附近的行星线和星盘中的行星位置发送给 AI 服务商，不包含你的姓名或出生信息。地图在你的浏览器中绘制。任何拥有地图分享链接的人都能看到其中包含的出生信息。'
			}
		]
	}
};

export default zh;
