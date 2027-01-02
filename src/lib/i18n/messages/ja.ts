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
	'Claude が利用できる地域では Claude を、それ以外の地域では DeepSeek を使用します。チャートはお使いのブラウザで計算されます。AIリーディングでは、計算済みのチャートデータを、名前や出生情報を含めずにAIサービスへ送信します。チャートやリーディングをサイトのサーバーに保存することはありません。チャートのリンクを知っている人は誰でも、そこに含まれる出生情報を見ることができます。質問する場合に限り、入力した質問の文章もすべてAIサービスに送信されます。';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `都市の東 ${km} km` : `都市の西 ${km} km`;

const ja: Messages = {
	head: {
		social: '生年月日、出生時刻、出生地から、あなたのホロスコープを無料で作成。太陽星座、月星座、アセンダントに加え、惑星が入るハウスやアスペクトの意味もわかりやすく解説します。登録不要で、すぐに出生図を読み始められます。',
		title: 'ホロスコープ無料作成と出生図の解説｜太陽星座・月星座・アセンダントの意味を知る | NatalView',
		description:
			'ホロスコープを無料で作成。生年月日、出生時刻、出生地を入力すると、太陽星座や月星座、アセンダントの意味をわかりやすく解説します。出生時刻がわからない場合も、アセンダントとハウスを除いた出生図を作成できます。登録は不要で、出生図のダウンロードもできます。'
	},
	notFound: {
		title: 'ページが見つかりません',
		heading: 'このページは星空にはありません',
		lede: 'リンクが古いか、入力ミスがあるかもしれません。保存したホロスコープはこのブラウザに残っています。',
		home: 'ホロスコープに戻る',
		or: 'または',
		error: '問題が発生しました',
		errorLede: '少し時間をおいて、もう一度お試しください。保存したホロスコープはこのブラウザに残っています。'
	},
	hero: {
		titleBefore: 'あなたが生まれた',
		titleAccent: 'その瞬間',
		titleAfter: 'の空。',
		lede: '無料でホロスコープ（出生図）を作成し、わかりやすい解説が読めます。ダウンロードして、お使いのAIに渡すこともできます。',
		pairTitleBefore: 'ふたつの空、',
		pairTitleAccent: '寄り添って。',
		pairLede: '無料のシナストリー（相性図）で、あなたと大切な人の出生図を比べてみましょう。'
	},
	home: {
		tabsLabel: 'ホロスコープ、相性、インド占星術、アストロカートグラフィー',
		otherTools: 'ほかのツール',
		single: 'ネイタル',
		pair: '相性',
		vedic: 'インド占星',
		map: '地図',
		singleFull: 'ホロスコープ',
		pairFull: '相性',
		vedicFull: 'インド占星術（ジョーティシュ）',
		mapFull: 'アストロカートグラフィーの地図'
	},
	header: {
		themeToggle: 'ライトモードとダークモードを切り替える',
		light: 'ライト',
		dark: 'ダーク',
		language: '言語',
		blog: 'ブログ'
	},
	form: {
		date: '日付',
		dateFormatHint: 'YYYY.MM.DD',
		datePlaceholder: 'YYYY.MM.DD',
		noSuchDate: 'その日付は存在しません',
		badDay: '日は 01〜31',
		badMonth: '月は 01〜12',
		calendar: 'カレンダーから日付を選ぶ',
		calendarTitle: 'カレンダーから選ぶ',
		time: '時刻',
		unknownTime: '出生時刻がわからない',
		future: '未来の日付です。今日までの生年月日を入力してください。',
		tooEarly: '1900年以降に生まれた方のチャートを計算できます。',
		offsetLabel: 'UTCとの時差',
		offsetSave: '保存',
		offsetCancel: 'キャンセル',
		offsetEdit: '編集',
		offsetReset: 'リセット',
		offsetFormatError: '+04:00 や -05:30 のような形式で入力してください。',
		offsetSetByYou: '手動で設定',
		offsetLmt: '地方平均時',
		offsetDst: '夏時間',
		pre1970: '1970年より前に生まれた場合は、UTCとの時差を確認してください',
		lmtNote: '標準時が定められる前、時計は太陽に合わせていました。この場所では地方平均時を使います。',
		limitedTesting: 'この年は十分にテストされていませんが、天体の位置は正確なはずです。',
		overlap: (tz: string) => `${tz}では時計が戻されたため、この時刻は2回ありました。どちらですか？`,
		overlapFirst: (offset: string) => `1回目（${offset}）`,
		overlapSecond: (offset: string) => `2回目（${offset}）`,
		gap: 'この地域では時計が進められたため、この時刻は存在しませんでした。',
		gapUse: (time: string) => `${time}を使う`,
		outOfRange: '1900年1月1日から今日までの生年月日を入力してください。',
		settings: '設定',
		advanced: '詳細設定',
		resetAdvanced: 'リセット',
		orbs: 'アスペクトとオーブ',
		orbHint: 'オーブは正確な角度からの許容範囲です。自動では天体の組み合わせごとに標準値を使います。',
		autoOrb: '自動',
		asteroids: '小惑星',
		customAdvanced: '変更済み',
		zodiac: '黄道帯',
		tropical: 'トロピカル',
		sidereal: 'サイデリアル（ラヒリ）',
		houses: 'ハウス',
		houseSystems: {
			placidus: 'プラシーダス',
			'whole-sign': 'ホールサイン',
			koch: 'コッホ',
			equal: 'イコール',
			porphyry: 'ポルフィリー',
			regiomontanus: 'レギオモンタナス',
			campanus: 'キャンパナス'
		},
		node: '月のノード',
		meanNode: 'ミーンノード',
		trueNode: 'トゥルーノード',
		cast: 'チャートを作成'
	},
	place: {
		label: '出生地',
		placeholder: '例：東京、大阪',
		formerly: (name: string) => `旧称：${name}`,
		also: (name: string) => `別名：${name}`,
		noMatch: '見つかりませんでした。別の表記を試すか、座標を入力してください。',
		useCoordinates: '座標で入力する',
		useCity: '都市名で検索する',
		latitude: '緯度',
		latitudePlaceholder: '緯度（例：35.68）',
		longitude: '経度',
		longitudePlaceholder: '経度（例：139.69）',
		timeZone: 'タイムゾーン',
		useThese: 'この座標を使う',
		loadError: '地名を読み込めませんでした。接続を確認するか、座標を入力してください。',
		rangeError: '緯度は −90 から 90、経度は −180 から 180 の範囲で入力してください。'
	},
	blocker: {
		date: '生年月日を入力してください。',
		time: '出生時刻を入力するか、「出生時刻がわからない」にチェックを入れてください。',
		place: '候補の中から出生地を選んでください。'
	},
	errors: {
		engine: '計算エンジンを読み込めませんでした。ページを再読み込みしてください。',
		linkPlace: 'このリンクから場所を見つけられませんでした。下に詳細を入力してください。',
		timeZone: 'この場所のタイムゾーンを特定できませんでした。UTCとの時差を手動で入力してみてください。',
		calculation: 'チャートの計算中に問題が発生しました。もう一度お試しください。'
	},
	result: {
		sun: '太陽',
		moon: '月',
		rising: 'アセンダント',
		sharedChart: '共有されたチャート',
		mismatch: 'この計算結果には問題があるようです',
		polarHouses:
			'赤道からこれほど離れた場所ではプラシーダス方式が使えないため、ポルフィリー方式のハウスを表示しています。',
		unknownTime: '出生時刻が不明です。月の位置は最大7°ずれる可能性があり、ハウスとアセンダントは表示されません。',
		// \u200b (zero width) marks where a narrow phone may wrap: Japanese has no spaces, and a word must stay whole.
		readingFocus: 'リーディングの\u200bテーマ',
		imageError: '画像を作成できませんでした。テキストファイルをお試しください。'
	},
	buttons: {
		download: 'ダウンロード',
		preparingImage: '画像を準備中…',
		share: '共有',
		copyLink: 'リンクをコピー',
		copied: 'コピーしました',
		deep: '詳しいリーディング・年運',
		makeOwn: '自分のチャートを作る',
		editDetails: '入力内容を編集',
		gotIt: 'OK'
	},
	download: {
		image: '画像',
		imageSub: 'PNG · ホイールと表',
		text: 'AI用テキスト',
		textSub: '.txt · チャートとプロンプト'
	},
	share: {
		on: (network: string) => `${network}で共有`,
		moreApps: 'その他のアプリ',
		privacy: 'リンクを知っている人は誰でも、この出生データを見ることができます。',
		saved: '画像を保存しました',
		savedDrop: '画像を保存しました。投稿にドラッグしてください',
		pasteNote: (keys: string) => `画像をコピーしました。投稿画面で ${keys} を押してください`,
		sheetHint: 'スマホの共有メニューが開きます。そこでアプリを選んでください',
		desktopHint: (keys: string) => `画像がコピーされます。投稿画面で ${keys} を押してください`,
		formatLabel: '画像の形式',
		formatTall: '標準',
		formatInstagram: 'Instagram用 4:5',
		downloadImage: '画像をダウンロード',
		nativeTitle: '私のホロスコープ',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: '出生情報を隠す',
		incognitoHint: 'リンク、出生日時、出生地なし',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: '出生情報は非表示です'
	},
	deep: {
		title: '詳しいリーディング',
		body: '近日公開予定です。ニーズがあるかどうかを確かめているところです。料金は一切発生していません。',
		hint: 'それまでは「リーディングを受け取る」で、ここで無料のリーディングをお届けします。'
	},
	question: {
		button: 'ホロスコープに質問する',
		buttonOf: (name: string) => `${name}さんのホロスコープについて質問する`,
		left: (n: number) => `あと ${n} 回、無料で質問できます`,
		noneLeft: '現在、無料の質問枠はありません',
		title: 'ホロスコープに質問',
		titleOf: (name: string) => `${name}さんのホロスコープに質問`,
		label: 'ご質問',
		placeholder: '例：なぜペースを落とすのが苦手なのでしょう？',
		placeholderOther: '例：この方が安心できるのはどんなときでしょう？',
		examplesLabel: 'または、こちらから：',
		examples: ['私に向いている仕事は？', '恋愛で私に必要なものは？', '私に合ったリフレッシュ法は？'],
		examplesOther: [
			'この方に向いている仕事は？',
			'恋愛でこの方に必要なものは？',
			'この方に合ったリフレッシュ法は？'
		],
		ask: '質問する',
		privacy: {
			claude: 'ご質問とホロスコープ（惑星の位置のみ、お名前は含みません）は、回答作成のために Claude に送信されます。NatalView では保存しません。送りたくない内容は書かないでください。',
			deepseek:
				'ご質問とホロスコープ（惑星の位置のみ、お名前は含みません）は、回答作成のために DeepSeek に送信されます。DeepSeek は中国でこれらのデータを処理する場合があります。NatalView では保存しません。送りたくない内容は書かないでください。'
		},
		notice: '回答は保存されません。残したい場合はコピーしてください。',
		asked: 'ご質問',
		short: 'ひとことで言うと',
		writing: '回答を作成中…',
		limit: '無料の質問を3回すべて使いました。各回答の24時間後に1回分が回復します。その間も、Telegramボットには引き続き質問できます。',
		limitBot: 'Telegram で質問する'
	},
	bot: {
		title: 'Telegram でホロスコープを',
		sub: 'ボットに保存して、質問できます',
		pairTitle: 'Telegram で相性を',
		pairSub: 'ボットで詳しい相性リーディングを受け取れます'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: '鑑定',
		year: '年運',
		free: '無料鑑定を受ける',
		privacy: { claude: 'Claudeによるチャートの利用方法', deepseek: 'DeepSeekによるチャートの利用方法' },
		compatibility: '相性を見る',
		add: 'もう一人追加する',
		telegram: 'Telegramで開く',
		edit: '出生情報を編集'
	},
	reading: {
		get: 'リーディングを受け取る',
		open: 'リーディングを開く',
		getPair: '相性リーディングを\u200b受け取る',
		openPair: '相性リーディングを\u200b開く',
		sub: (topic: string) => `あなただけのために、ここで書き下ろします：${topic}`,
		privacy: {
			claude: 'ホロスコープ（惑星の位置のみ、お名前は含みません）は、リーディング作成のために Claude に送信されます。NatalView では保存しません。',
			deepseek:
				'ホロスコープ（惑星の位置のみ、お名前は含みません）は、リーディング作成のために DeepSeek に送信されます。DeepSeek は中国でこれらのデータを処理する場合があります。NatalView では保存しません。'
		},
		title: (topic: string) => `リーディング · ${topic}`,
		titlePair: (topic: string) => `相性 · ${topic}`,
		close: '閉じる',
		notice: 'リーディングは保存されません。ページを離れたり再読み込みしたりすると消えてしまうので、その前に保存してください。',
		writing: 'リーディングを作成中…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'太陽、月、惑星を見ています…',
			'惑星どうしのアスペクトを読んでいます…',
			'惑星どうしがどう支え合っているかを見ています…',
			'ぶつかり合っているところを見つけています…',
			'いちばん強いテーマを探しています…'
		],
		strengths: '強み',
		watchOut: '気をつけたいこと',
		summary: 'ひとことでまとめると',
		disclaimer: 'ホロスコープは運命を決めるものではなく、自分を見つめるための象徴の言葉です。',
		keep: 'ページを離れる前に、リーディングを保存してください。',
		copy: 'テキストをコピー',
		copied: 'コピーしました',
		save: '.txt で保存',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'コピー',
		saveShort: '保存',
		more: 'ホロスコープの別の面を読む',
		morePair: 'おふたりの別の面',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'ここでのリーディングは無料です。お役に立てたなら：',
		busy: '短い間にたくさんのリーディングをご利用いただきました。時間をおいて、またお越しください。',
		unavailable: 'ただいまリーディングはお休み中です。後ほどお試しください。',
		stopped: 'リーディングが途中で止まりました。',
		retry: 'もう一度試す',
		orb: (orb: string) => `オーブ ${orb}`,
		house: (n: number) => `第${n}ハウス`
	},
	patterns: {
		title: '複合アスペクト',
		empty: 'この設定では該当するパターンがありません。',
		minor: 'マイナーアスペクトのオーブ',
		off: 'オフ',
		method: '太陽から冥王星までが対象です。メジャーアスペクトにはチャートの設定を使用します。追加の角度は72°、135°、144°、150°です。',
		orb: 'オーブ',
		aspect: 'アスペクト',
		grandTrine: 'グランドトライン',
		tSquare: 'Tスクエア',
		grandCross: 'グランドクロス',
		yod: 'ヨッド',
		kite: 'カイト',
		mysticRectangle: 'ミスティックレクタングル',
		pentagram: 'ペンタグラム',
		hexagram: 'ヘキサグラム',
		minorTrine: '小三角',
		cradle: 'クレイドル',
		hammer: 'トールハンマー',
		boomerang: 'ブーメラン',
		wedge: 'ウェッジ'
	},
	returns: {
		title: '惑星回帰',
		planet: '惑星',
		anchor: '検索の基準日',
		earlier: '以前の回帰',
		later: '以降の回帰',
		searching: '回帰を検索中…',
		empty: 'この期間に回帰は見つかりませんでした。',
		failure: '回帰を計算できませんでした。別の日付をお試しください。',
		approximate: '出生時刻が不明なため、回帰の時刻はおおよその値です。ハウスとアングルは非表示です。',
		method: '各通過は、出生時の黄経への回帰を示します。チャートは出生地で計算しています。時刻はUTCです。',
		direct: '順行',
		retrograde: '逆行',
		natal: '出生図',
		both: '両方',
		returned: '回帰図'
	},
	releasing: {
		earlier: '前の期間',
		later: '次の期間',
		title: 'ゾディアカル・リリーシング',
		spirit: 'スピリットのロット',
		fortune: 'フォーチュンのロット',
		level: 'レベル',
		bond: '結び目の解放',
		year: '1年の長さ',
		days: '日',
		method: '各行は、上の行で選択した期間を分割します。サインを選ぶと、その期間の最初の1分に移動します。',
		chart: '選択した時刻の天空図',
		outside: '選択した時刻は天体暦の範囲外です。',
		unknown: '出生時刻を入力すると、タイミングの期間と選択した時刻の天空図が表示されます。'
	},
	firdaria: {
		title: 'フィルダリア',
		day: '昼生まれ',
		night: '夜生まれ',
		order: '夜生まれの順序',
		early: '火星の後にノード',
		late: '水星の後にノード',
		major: '主要期間',
		minor: '副期間',
		method: '周期は75年ごとに繰り返されます。各惑星の期間は7等分されます。月のノードには副期間がありません。',
		north: 'ノースノード',
		south: 'サウスノード'
	},
	dayDashboard: {
		calendar: {
			title: '暦',
			maya: 'マヤ暦',
			more: 'その他の暦',
			personal: 'パーソナルデー',
			method: '計算方法',
			explain: '生まれた月と日の各桁の数字を、選択した日付の各桁の数字に足します。1桁になるまで繰り返します。',
			numerology: '数秘術',
			civil: '日付は午前0時に切り替え · イスラム暦（公民暦）'
		},
		patterns: {
			rose: '惑星のバラ',
			threads: '時の糸',
			earth: '地球',
			sun: '太陽',
			projection: '視点',
			rotation: '回転',
			tilt: '傾き',
			approaches: '最接近',
			reset: '表示をリセット',
			roseHelp: '8年間の動きです。最接近を選ぶと、時計がその日時に移動します。',
			threadHelp: '横にドラッグすると回転し、縦にドラッグすると時間を移動します。',
			threadsDate: '選択した日付',
			distance: '地球からの距離（天文単位）'
		},
		differentHouse: 'ハウスが変わる天体',
		birthDate: '生年月日',
		title: 'この日のダッシュボード',
		active: '有効なアスペクト',
		upcoming: '正確なトランジット · 木星から冥王星まで',
		empty: '今後365日間に正確なトランジットはありません。',
		life: '生まれてからの日数',
		illuminated: '輝面比',
		balance: 'アスペクトのバランス',
		none: 'なし',
		nextYear: '今後365日間',
		stations: '順行・逆行の切り替わり',
		houses: '出生図のハウスにある動きの遅い天体',
		direct: '順行',
		retrograde: '逆行',
		unknownHouses: '出生図のハウスを表示するには出生時刻が必要です。',
		noChanges: 'この期間に変化はありません',
		eclipses: {
			title: '日食・月食',
			note: '地球全体での食の最大 · 見え方は場所によって異なります',
			solar: '日食',
			lunar: '月食',
			total: '皆既',
			partial: '部分',
			annular: '金環',
			hybrid: '金環皆既',
			penumbral: '半影',
			empty: 'この期間に日食・月食はありません'
		},
		observer: {
			sky: '現地の空',
			place: 'チャートの場所',
			hour: '惑星時間',
			rise: '日の出',
			set: '日の入り',
			day: '昼',
			night: '夜',
			above: '地平線上',
			below: '地平線下',
			altitude: '高度',
			azimuth: '方位角',
			north: '北',
			south: '南',
			east: '東',
			west: '西',
			unavailable: '惑星時間の計算には、1日の周期の中に日の出と日の入りが必要です。',
			note: '幾何学的地平線 · 大気差と地形は含みません'
		}
	},
	wheelView: {
		zoomIn: '拡大',
		zoomOut: '縮小',
		fit: '表示をリセット',
		pan: 'ドラッグまたは矢印キーで移動できます。',
		inward: '内側へ移動',
		outward: '外側へ移動',
		order: 'レイヤーの順序',
		appearance: '外観',
		classic: 'クラシック',
		luminous: '発光',
		contrast: 'コントラスト'
	},
	wheelLayers: {
		title: 'ホイールのレイヤー',
		gates: 'ヒューマンデザイン',
		numerology: '数秘術',
		chinese: '十二支',
		hebrew: 'ヘブライ暦の月',
		vedic: 'ナクシャトラ',
		tarot: 'タロットのデーカン',
		reset: 'レイヤーを消去',
		unavailable: '利用できません',
		animals: ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'],
		suits: ['ワンド', 'ペンタクル', 'ソード', 'カップ']
	},
	timingTools: {
		pin: '固定する',
		pinned: '固定済み',
		pinPanel: 'パネルを固定',
		unpinPanel: 'パネルの固定を解除',
		iconsOnly: 'アイコンのみ',
		paneWidth: 'メイン領域の幅',
		paneHeight: '上部プレビューの高さ',
		paneReset: 'ドラッグまたは矢印キーでサイズを変更します。ダブルクリックするかEnterキーを押すと元に戻ります。',
		showLabels: 'ラベルを表示',
		tools: '時期ツール',
		settings: 'チャート設定',
		periods: '期間',
		explore: '探索',
		display: '表示',
		planet: '選択中の惑星'
	},
	timingFocus: {
		title: 'メイン表示',
		all: '全体',
		bands: 'タイムライン',
		tunnel: 'トンネル',
		wheel: 'ホイール'
	},
	tunnel: {
		title: 'トランジットトンネル',
		rotate: 'トンネルを回転',
		reset: '回転をリセット',
		span: '表示期間',
		help: 'ドラッグで回転します。リングを選ぶと日付が変わります。',
		unavailable: 'この日付ではトンネルを表示できません。'
	},
	angleTracks: {
		title: '出生地のアングル',
		earlier: '前のサイン移動',
		later: '次のサイン移動',
		back: '1分戻る',
		forward: '1分進む',
		span: '表示期間',
		local: '現地時間',
		zoomIn: '拡大',
		zoomOut: '縮小',
		play: '再生',
		pause: '一時停止',
		hide: 'タイムラインを隠す',
		show: 'タイムラインを表示',
		speed: '1秒あたりの分数'
	},
	election: {
		title: '日時を探す',
		help: '出生地ですべての条件が同時に成立する時刻を探します。時刻はUTCです。結果には、条件に合う最初と最後の分が表示されます。',
		sign: '星座',
		aspect: 'アスペクト',
		motion: '運行',
		phase: '月相',
		horizon: '地平線',
		house: 'ホールサインハウス',
		above: '地平線上',
		below: '地平線下',
		retro: '逆行',
		direct: '順行',
		waxing: '満ちる月',
		waning: '欠ける月',
		body: '天体',
		other: '2つ目の天体',
		orb: 'オーブ',
		condition: '条件',
		remove: '削除',
		add: '条件を追加',
		search: '検索',
		cancel: 'キャンセル',
		empty: '条件に合う時刻はありません。',
		failure: '条件を確認して、もう一度お試しください。',
		more: 'さらに表示',
		days: '日数',
		start: '開始',
		limit: 'ホールサインハウスの検索は緯度60°まで利用できます。',
		results: '条件に合う時刻',
		open: '空を表示'
	},
	directions: {
		sky: '空',
		progressed: '二次進行',
		arc: 'ソーラーアーク',
		method: 'チャートの計算法',
		progressedInfo: '出生後の1日を人生の365.2422日に対応させます。アングルは出生地での進行時刻から計算します。',
		arcInfo: '出生図のすべての天体・感受点とハウスカスプを、進行期間中の太陽黄経の変化分だけ動かします。',
		epoch: '進行時刻',
		amount: 'ソーラーアーク',
		unknown:
			'出生時刻が不明なため、位置は推定時刻で計算しています。月の星座は変わる可能性があります。アングルとハウスは省略しています。'
	},
	profections: {
		overview: '時期の概要',
		zoom: '時間スケール',
		title: '年プロフェクション',
		age: '年齢',
		ruler: '年の支配星',
		months: '月プロフェクション',
		cycle: '12年周期',
		previous: '前の年',
		next: '次の年',
		current: '現在の年',
		unknown: '年プロフェクションを計算するには出生時刻を入力してください。',
		method: '誕生日ごとに、アセンダントから1サインずつ進みます。1年はUTCでの出生時刻に始まります。月の期間は1年を12等分したものです。',
		leap: '2月29日がない年は、期間が2月28日に始まります。',
		monthRuler: '月の支配星',
		before: 'プロフェクションは出生時から始まります。'
	},
	workspace: {
		invalidLink: 'リンクからチャートを開けませんでした。出生データをもう一度入力してください。',
		title: '時期分析ワークスペース',
		sample: 'サンプルチャート',
		edit: '出生情報を編集',
		open: '時期分析ワークスペースを開く',
		explorer: 'タイムエクスプローラー',
		openExplorer: 'タイムエクスプローラーを開く',
		frameError: 'エクスプローラーを読み込めませんでした。再読み込みするか、時期分析ワークスペースを開いてください。'
	},
	headings: {
		chartData: 'チャートデータ',
		toTable: 'チャートデータの表へ移動'
	},
	table: {
		calculating: '計算中…',
		retrograde: '逆行',
		counts: (points: number, aspects: number) => `ポイント ${points} · アスペクト ${aspects}`,
		hint: '天体名やアスペクトをタップすると、短い解説が表示されます。',
		inSign: (body: string, sign: string) => `${sign}の${body}`,
		house: (n: number) => `第${n}ハウス`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}、オーブ ${orb}°、${applying ? 'アプライ（接近中）' : 'セパレート（分離中）'}`,
		applyingShort: '近',
		separatingShort: '離',
		elementsLabel: 'エレメントとクオリティ',
		elements: { fire: '火', air: '風', earth: '地', water: '水' },
		modes: { cardinal: '活動', fixed: '不動', mutable: '柔軟' }
	},
	wheel: {
		label: 'ホロスコープのホイール',
		skipLabel: 'ホロスコープのホイール。押すとアニメーションをスキップします。'
	},
	image: {
		title: 'ホロスコープ',
		chartData: 'チャートデータ',
		timeUnknown: '時刻不明',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: '作成元',
		footer: '計算エンジン  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'オープンソース（AGPL-3.0）',
		places: '地名データ：GeoNames（CC BY 4.0）',
		engine: '天体計算に使用',
		siteBy: 'サイト制作：',
		bot: 'Telegramボット'
	},
	ai: {
		intro: [
			'あなたは思慮深く経験豊かな占星術師です。以下のネイタルチャートを読み解き、',
			'占星術の知識がまったくない人にも分かるよう、平易で温かい言葉で説明してください。'
		],
		focus: (topic: string) => `テーマ：${topic}。`,
		guidelinesTitle: 'ガイドライン：',
		guidelines: [
			'- 占星術は運命の予言ではなく、自分を見つめるための道具として扱ってください。',
			'- 医療・法律・金銭に関する助言はしないでください。死や病気、災害の予言もしないでください。',
			'- まず全体像（太陽、月、アセンダント）から始め、次に最も強く表れているテーマを取り上げてください。',
			'- それぞれの指摘について、根拠となる具体的な配置を挙げてください。',
			'- 最後に、追加の質問をするよう私に促してください。'
		],
		unknownTime: '出生時刻は不明です。ハウス、アセンダント、MCは無視し、月は概算として扱ってください。',
		answerIn: '日本語で回答してください。'
	},
	topics: {
		personality: '性格',
		love: '恋愛と人間関係',
		work: '仕事と使命',
		year: 'これからの1年'
	},
	signs: [
		'牡羊座',
		'牡牛座',
		'双子座',
		'蟹座',
		'獅子座',
		'乙女座',
		'天秤座',
		'蠍座',
		'射手座',
		'山羊座',
		'水瓶座',
		'魚座'
	],
	bodies: {
		sun: '太陽',
		moon: '月',
		mercury: '水星',
		venus: '金星',
		mars: '火星',
		jupiter: '木星',
		saturn: '土星',
		uranus: '天王星',
		neptune: '海王星',
		pluto: '冥王星',
		node: 'ノード',
		lilith: 'リリス',
		chiron: 'キロン',
		ceres: 'セレス',
		pallas: 'パラス',
		juno: 'ジュノー',
		vesta: 'ベスタ',
		fortune: 'フォーチュン',
		vertex: 'バーテックス',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'コンジャンクション',
		sextile: 'セクスタイル',
		square: 'スクエア',
		trine: 'トライン',
		opposition: 'オポジション'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: '大切な人と自分の出生図を並べて、無料でシナストリー（相性図）を作成。二人の太陽や月、金星などが結ぶアスペクトを確認し、恋愛、友情、仕事の関係ごとに、惹かれ合う点やすれ違いやすい点を読み解けます。',
			title: '無料の相性占い｜シナストリーで二人の出生図を比較し、恋愛・友情・仕事の相性を読む | NatalView',
			description:
				'二人の出生情報を入力して、無料でシナストリー（相性図）を作成。お互いの天体がどんな角度をなすかを確認し、恋愛、友情、仕事など、二人の関係に合わせた相性の解説を読めます。二人の出生図を並べて、気になるアスペクトを選ぶと、その組み合わせの意味がわかります。登録は不要です。'
		},
		add: '相性：2人目を追加',
		firstPerson: '1人目',
		samePerson: '1人目と出生情報が同じです。別の人を選んでください。',
		secondTitle: '2人目',
		next: '次へ：2人目',
		edit: '編集',
		secondLocal: '相手のチャートもこのブラウザ内で計算され、サーバーには何も保存されません。',
		sameSettings: (s: string) => `1つ目のチャートと同じ設定：${s}`,
		show: '相性を見る',
		cancel: 'キャンセル',
		blocker: {
			date: '相手の生年月日を入力してください。',
			time: '相手の出生時刻を入力するか、「出生時刻がわからない」にチェックを入れてください。',
			place: '候補の中から相手の出生地を選んでください。'
		},
		and: (a: string, b: string) => `${a}と${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign}（${name}）`,
		shared: '共有された相性',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`2つのチャートの間に${total}個のアスペクト：調和 ${harmonious}、緊張 ${tense}、コンジャンクション ${conjunctions}。`,
		closestHead: 'オーブが最も狭いアスペクト',
		angles: { asc: 'アセンダント', mc: 'MC' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aLabel ?? 'あなた'}の${aBody}と${bLabel ?? 'あなた'}の${bBody}の${aspect}`,
		noContacts: 'この2つのチャートの間には、オーブ内のアスペクトがありません。',
		unknownTime: (label: string) =>
			`${label}：出生時刻が不明のため、月は概算で、アセンダントとハウスは省略しています。`,
		timeUnknownCell: '時刻不明',
		change: '2人目を変更',
		back: '1つのチャートに戻る',
		privacy: 'このリンクには2人分の出生データが含まれています。',
		crossTitle: 'チャート間のアスペクト',
		crossCount: (n: number) => `アスペクト${n}個`,
		aspect: 'アスペクト',
		orb: 'オーブ',
		chartDataOf: (label: string) => `チャートデータ · ${label}`,
		linkPartial: 'このリンクから2つ目のチャートを開けませんでした。',
		imageTitle: '相性',
		nativeTitle: '私たちの相性'
	},
	pairTopics: {
		love: '恋愛・ロマンス',
		friendship: '友情',
		work: '一緒に働く'
	},
	aiPair: {
		intro: [
			'あなたは思慮深く経験豊かな占星術師です。',
			'以下に、2つのネイタルチャート（Person A と Person B）と、その間のアスペクトがあります。この2人がどのように調和するのかを、平易で温かい言葉で説明してください。'
		],
		focus: (topic: string) => `テーマ：${topic}。`,
		guidelinesTitle: 'ガイドライン：',
		guidelines: [
			'- 占星術は運命ではなく、振り返りのための道具として扱ってください。関係が破滅する、あるいは運命づけられていると決して言わないでください。',
			'- 医療・法律・金銭に関する助言はしないでください。',
			'- まず2人それぞれの全体像（太陽、月、アセンダント）から始め、次にチャート間で最も強いアスペクトを取り上げてください。',
			'- それぞれの指摘について、根拠となる具体的なアスペクトを挙げてください。',
			'- 強みと摩擦の両方を挙げ、摩擦とどう付き合うかも示してください。',
			'- 最後に、追加の質問を促してください。'
		],
		unknownTime: (who: string) =>
			`${who} の出生時刻は不明です。${who} のハウス、アセンダント、MCは無視し、${who} の月は概算として扱ってください。`
	},
	people: {
		title: '保存した人',
		header: '保存した人',
		edit: '編集',
		done: '完了',
		close: '閉じる',
		save: '保存した人に追加',
		saveAs: '保存する名前',
		defaultMe: '自分',
		you: 'あなた',
		thisIsMe: 'これは自分',
		notMe: '自分ではない',
		meTag: '自分',
		local: 'このリストは、このブラウザにだけ保存されています。',
		cancel: 'キャンセル',
		saveButton: '保存',
		savedAs: (name: string) => `「${name}」として保存しました`,
		getReading: (name: string) => `${name}\u200bさんの\u200bリーディングを\u200b受け取る`,
		openReading: (name: string) => `${name}\u200bさんの\u200bリーディングを\u200b開く`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `${name}さんのリーディング · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `${name}さんのホロスコープの別の面を読む`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `${pair}の別の面`,
		rename: '名前を変更',
		forget: '削除',
		forgetAsk: (name: string) => `「${name}」を削除しますか？`,
		forgetAll: 'すべて削除',
		forgetAllAsk: 'このブラウザに保存したすべての人を削除しますか？',
		storage: 'この端末のこのブラウザにだけ保存されます。ブラウザのサイトデータを消去すると、これも消えます。',
		failed: 'このブラウザでは保存できませんでした。プライベートウィンドウではよくブロックされます。',
		orSomeoneNew: 'または新しい人',
		newChart: '新しいホロスコープ',
		timeUnknown: '時刻不明'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'インド占星術（ジョーティシュ）の出生図を無料で作成。生まれた瞬間に月がどのナクシャトラにあったのか、惑星がどの星座に位置していたのかを確認できます。今のダシャーと、その時期を支配する惑星の意味も解説します。',
			title: 'インド占星術の無料ホロスコープ作成｜月のナクシャトラと現在のダシャーを調べる | NatalView',
			description:
				'インド占星術（ジョーティシュ）の出生図を無料で作成。サイデリアル方式で計算した惑星の位置や、誕生時の月のナクシャトラを確認し、今のダシャーを支配する惑星を調べられます。四角いチャートで各惑星の星座やハウスを確認しながら、日本語の解説を読めます。登録は不要です。'
		},
		titleBefore: 'あなたのチャートを、',
		titleAccent: 'インド占星術で。',
		lede: '無料でインド占星術（ジョーティシュ）のホロスコープを作成。サイデリアル方式の黄道、四角いチャート、ナクシャトラ、人生の大周期がわかります。',
		style: { label: 'チャートの形式', north: '北インド式', south: '南インド式' },
		d1: '出生チャート',
		d9: 'ナヴァムシャ（D9）',
		d9Note: '9分割のチャートです。出生チャートと並べて読み、各惑星の内面を見ます。',
		table: {
			graha: '惑星',
			sign: '星座',
			degree: '度数',
			house: 'ハウス',
			nakshatra: 'ナクシャトラ',
			approx: '約',
			pada: (n: number) => `パダ${n}`,
			hint: '天体名をタップすると、短い解説が表示されます。',
			or: (a: string, b: string) => `${a}または${b}`
		},
		lagna: 'ラグナ',
		lagnaPlain: 'アセンダント',
		sanskrit: {
			sun: 'スーリヤ',
			moon: 'チャンドラ',
			mars: 'マンガラ',
			mercury: 'ブダ',
			jupiter: 'グル',
			venus: 'シュクラ',
			saturn: 'シャニ',
			rahu: 'ラーフ',
			ketu: 'ケートゥ'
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
			'アシュヴィニー',
			'バラニー',
			'クリッティカー',
			'ローヒニー',
			'ムリガシラー',
			'アールドラー',
			'プナルヴァス',
			'プシュヤ',
			'アーシュレーシャー',
			'マガー',
			'プールヴァ・パールグニー',
			'ウッタラ・パールグニー',
			'ハスタ',
			'チトラー',
			'スヴァーティー',
			'ヴィシャーカー',
			'アヌラーダー',
			'ジェーシュター',
			'ムーラ',
			'プールヴァ・アーシャーダー',
			'ウッタラ・アーシャーダー',
			'シュラヴァナ',
			'ダニシュター',
			'シャタビシャー',
			'プールヴァ・バードラパダー',
			'ウッタラ・バードラパダー',
			'レーヴァティー'
		],
		period: {
			now: 'いまの大周期',
			terms: '大周期 = マハーダシャー、小周期 = アンタルダシャー',
			timeline: '人生の大周期',
			current: 'いま',
			subPeriods: '小周期',
			none: '進行中の大周期はありません。この出生から数えた120年の周期は終わっています。',
			line: (maha: string, antar: string) => `${maha}の大周期、${antar}の小周期`,
			until: (name: string, date: string) => `${name}：${date}まで`
		},
		unknown: {
			chandra: '出生時刻が不明なため、ハウスは月のある星座から数えています（チャンドラ・ラグナ）。',
			noHouses: 'この日は月が星座を移るため、出生時刻がないとチャートにハウスがありません。',
			southOnly: '南インド式で表示しています。北インド式には第1ハウスが必要です。',
			noDasha:
				'大周期とナヴァムシャには出生時刻が必要です。1時間違うだけで日付が数か月ずれます。出生時刻を入力すると表示されます。'
		},
		skipLabel: 'インド占星術のチャート。押すとアニメーションをスキップします。',
		sharedChart: '共有されたインド占星術のチャート',
		basis: {
			aspects: (a: string, b: string) => `${a}から${b}へのアスペクト`,
			period: (maha: string, antar: string) => `${maha}／${antar}の周期`
		},
		download: { imageSub: 'PNG · 四角いチャートと表', textSub: '.txt · チャート、大周期、プロンプト' },
		share: { nativeTitle: '私のインド占星術チャート' },
		image: { title: 'インド占星術チャート' },
		ai: {
			intro: [
				'あなたは思慮深く経験豊かなインド占星術（ジョーティシュ）の占星術師です。以下のチャートを読み解き、',
				'占星術の知識がまったくない人にも分かるよう、平易で温かい言葉で説明してください。'
			],
			guidelines: [
				'- 占星術は運命の予言ではなく、自分を見つめるための道具として扱ってください。',
				'- 医療・法律・金銭に関する助言はしないでください。死や病気、災害の予言もしないでください。',
				'- まず全体像（ラグナ、月の星座、月のナクシャトラ）から始め、次に最も強く表れているテーマといまの大周期を取り上げてください。',
				'- それぞれの指摘について、根拠となる具体的な配置を挙げてください。',
				'- 最後に、追加の質問をするよう私に促してください。'
			],
			unknownTime: '出生時刻は不明です。ラグナと大周期はありません。ハウスがある場合は月から数えています。'
		}
	},
	sky: {
		birthChart: '出生チャート',
		withSky: '今日の空を重ねる',
		date: '日付',
		prevDay: '前の日',
		nextDay: '次の日',
		play: '再生',
		pause: '一時停止',
		today: '今日',
		yourSky: 'あなたの空',
		strongest: 'この日にいちばん強いもの',
		quiet: 'この日は大きなトランジットはありません。穏やかな時期です。',
		next12: 'これからの12か月',
		moon: (sign: string) => `月は${sign}`,
		moonHouse: (sign: string, house: number) => `月は${sign}、第${house}ハウス`,
		span: (start: string, end: string) => `${start}〜${end}`,
		exact: (day: string) => `${day}に正確な角度`,
		wasExact: (day: string) => `${day}に正確な角度でした`,
		name: {
			conjunction: (t: string, n: string) => `${t}が${n}にコンジャンクション`,
			sextile: (t: string, n: string) => `${t}が${n}とセクスタイル`,
			square: (t: string, n: string) => `${t}が${n}とスクエア`,
			trine: (t: string, n: string) => `${t}が${n}とトライン`,
			opposition: (t: string, n: string) => `${t}が${n}とオポジション`
		},
		natal: {
			sun: '出生の太陽',
			moon: '出生の月',
			mercury: '出生の水星',
			venus: '出生の金星',
			mars: '出生の火星',
			jupiter: '出生の木星',
			saturn: '出生の土星',
			asc: 'アセンダント',
			mc: 'MC'
		},
		theme: {
			jupiter: '成長と幸運',
			saturn: '試練と秩序',
			uranus: '突然の変化',
			neptune: '夢と霧',
			pluto: '深い変容'
		},
		area: {
			sun: '自分らしさ',
			moon: '気持ち',
			mercury: '考え方と話し方',
			venus: '恋愛とお金',
			mars: '行動力と怒り',
			jupiter: '希望や信念',
			saturn: '責任',
			asc: '周りからの印象',
			mc: '仕事と評判'
		},
		meaning: (theme: string, area: string) => `${area}に${theme}`,
		overall: '全体',
		readingToday: '今日の空のリーディング',
		readingOn: (date: string) => `${date}の空のリーディング`,
		viewTitle: (date: string) => `あなたの空 · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: '無料のアストロカートグラフィーで、あなたの惑星ラインを世界地図に表示。住んでいる街や旅先、引っ越しを考えている都市を検索し、近くを通るラインが恋愛、仕事、家庭とどう結びつくとされるのかを読み比べられます。',
			title: '無料アストロカートグラフィー｜世界地図で気になる都市の近くを通る惑星ラインを調べる | NatalView',
			description:
				'生年月日、出生時刻、出生地から無料でアストロカートグラフィーの地図を作成。気になる都市を検索して、近くを通る惑星のラインが恋愛や仕事、家庭生活にどんな意味を持つのかを調べられます。移住先や旅先を探すときには、テーマごとに候補の都市を見比べることもできます。登録は不要です。'
		},
		titleBefore: 'あなたの惑星を、',
		titleAccent: '世界地図の上に。',
		lede: '無料のアストロカートグラフィーで、恋愛、仕事、家庭などのテーマごとに、惑星のラインに近く、あなたに最も合う都市を見つけましょう。',
		timeNote: 'この地図には出生時刻が必要です。時刻が4分ずれるごとに、ラインは約100kmずれます。',
		needTime:
			'この地図には出生時刻が必要です。地球は4分で1度自転するため、時刻がないとラインがどこを通ってもおかしくありません。おおよそでもよいので時刻を入力するか、時刻なしでホロスコープをご覧ください。',
		seeChart: '時刻なしでホロスコープを見る',
		showMap: '私に合う都市を見る',
		/** The four kinds of line, before the planet in `line`: "昇る金星", "足元の土星". */
		kinds: { asc: '昇る', dsc: '沈む', mc: 'MCの', ic: 'ICの' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${kind}${planet}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: '総合',
			love: '恋愛',
			career: 'キャリア',
			home: '家庭・安らぎ',
			luck: '幸運・成長',
			creative: '創造性'
		},
		themesLabel: '場所を選ぶテーマ',
		map: {
			label: 'あなたの惑星のラインと、あなたに合う場所を描いた世界地図',
			zoomIn: '拡大',
			zoomOut: '縮小',
			credit: '地図データ',
			/** The button that turns the flat map into a globe, and back. */
			globe: '地球儀',
			flat: '平面地図'
		},
		places: {
			title: 'あなたに合う場所',
			sub: 'いちばん合う都市の順に国を並べています。このテーマのラインが近いほど上位です。',
			onLine: 'ライン上',
			km: (km: string) => `${km}km`,
			back: 'すべての場所',
			why: (city: string) => `${city}が合う理由`,
			/** "頭上の金星（モスクワの東60km）". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}、${cityDistance(km, side)}`,
			through: (line: string) => `${line}（街を通る）`,
			also: (list: string) => `ほかに近くにあるライン：${list}。`
		},
		city: {
			label: '都市を調べる',
			placeholder: '都市名（例：リスボン）',
			near: 'この近くのライン',
			none: 'ここから700km以内にラインはありません。',
			/** One line near the city: "西へ180km". */
			distance: cityDistance,
			strong: 'ここで強く働く',
			felt: 'ここでも感じられる',
			angles: (rising: string, mc: string) => `ここでは、アセンダントは${rising}、MCは${mc}になります。`
		},
		download: {
			text: '場所をテキストで',
			imageSub: 'PNG · 地図とあなたに合う場所',
			textSub: '.txt · テーマごとのあなたに合う場所'
		},
		share: { nativeTitle: '私のアストロカートグラフィー' },
		image: { brand: 'アストロカートグラフィー' },
		reading: {
			more: 'この都市を別のテーマで',
			get: '都市のリーディングを受け取る',
			open: '都市のリーディングを開く',
			privacy: {
				claude: 'ホロスコープ（惑星の位置のみ、お名前や出生データは含みません）と都市名、国名（分かる場合）、近くのラインは、リーディング作成のために Claude に送信されます。NatalView では保存しません。',
				deepseek:
					'ホロスコープ（惑星の位置のみ、お名前や出生データは含みません）と都市名、国名（分かる場合）、近くのラインは、リーディング作成のために DeepSeek に送信されます。DeepSeek は中国でこれらのデータを処理する場合があります。NatalView では保存しません。'
			}
		},
		pair: {
			show: 'ふたりに合う場所を見る',
			title: 'ふたりに合う場所',
			sub: 'ふたりにとって最も良い都市で国を並べています。それぞれのラインの近くです。',
			back: '自分の地図に戻る'
		},
		reflect:
			'自分を見つめるためのものです。ラインは占星術師が場所に見いだす傾向を表すもので、引っ越しや旅行をすすめるものではありません。'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'よくある質問',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'ホロスコープで*わかること*',
				body: [
					'ホロスコープ（出生チャート）は、あなたが生まれた時刻と場所の空を写したものです。**太陽、月、惑星**が12星座のどこにあったか、そしてそれぞれが、人生の分野を表す**12のハウス**のどれに入っているかを示します。',
					'**アセンダント**は、その時刻に東の地平線から昇ってくる星座です。およそ2時間ごとに変わるため、出生時刻が大切になります。円の内側の線は**アスペクト**で、惑星どうしの角度から、惑星がどう働き合うかを示します。'
				],
				facts: [
					{ value: '12', label: '黄道の星座' },
					{ value: '12', label: 'ハウス。人生の分野ごとに1つ' },
					{ value: '~2', label: '時間：1つのアセンダントが続く長さ' }
				]
			},
			pair: {
				title: '*シナストリー*のしくみ',
				body: [
					'シナストリーは、2つの出生チャートを並べて見る方法です。大切なのは、**一方の惑星**が**もう一方の惑星**とどう出会うか。その間の角度を、アスペクトと呼びます。',
					'トラインとセクスタイルは**すんなり流れる**ところ、スクエアとオポジションは**ぶつかりながら成長する**ところ、コンジャンクションは**溶け合う**ところを示します。リーディングでは、恋愛、友情、一緒に働くことの観点からそれらを読み解きます。'
				],
				facts: [
					{ value: '5', label: 'チャート間のアスペクトの種類' },
					{ value: '3', label: 'リーディングの視点：恋愛、友情、仕事' },
					{ value: '0', label: 'サーバーに保存される、ふたりの情報' }
				]
			},
			vedic: {
				title: '星座が*ずれる*理由',
				body: [
					'西洋の黄道帯は、春分の日に太陽がある位置から始まります。この点は星々に対してゆっくり後ろへずれていき、その速さは**72年で約1度**です。インド占星術の黄道帯は星に結びついたままなので、2000年たった今では両者が**約24°ずれて**います。',
					'そのため、**西洋の星座の最初の24°にある惑星**は、インド占星術のチャートでは1つ前の星座に入ります。残りの約6°にある惑星はそのままです。あなたの星座の一部だけがずれるのも、ずれるときは必ず1つ前の星座になるのも、このためです。'
				],
				facts: [
					{ value: '24°', label: '現在の2つの黄道帯のずれ' },
					{ value: '1°', label: '72年ごとに広がるずれ' },
					{ value: '~80%', label: 'の太陽が1つ前の星座に入る' }
				]
			},
			astro: {
				title: '*ライン*の描き方',
				body: [
					'あなたが生まれた瞬間、それぞれの惑星は地球上のある場所では**昇り**、別の場所では**沈んで**いました。また、ある子午線に沿って、1日の動きの中で最も高い位置である**MC（上方通過）**にあり、その反対側の子午線に沿って、最も低い位置である**IC（下方通過）**にありました。それらの場所を結ぶと、1つの惑星につき4本のラインになります。',
					'占星術師は、**ラインの近く**の場所では、その惑星のテーマが表に出やすいと読みます。地球は4分で1度自転するため、ラインがどこを通るかは**出生時刻**で決まります。'
				],
				facts: [
					{ value: '40', label: '本のライン：10個の惑星に4本ずつ' },
					{ value: '~100 km', label: '4分の時刻のずれでラインが動く距離' },
					{ value: '0', label: 'どこを見ているかを知る地図サービス' }
				]
			}
		},
		natal: [
			{
				q: 'NatalViewは無料ですか？',
				a: 'はい。このページのチャート、天体位置の一覧表、リーディングはすべて無料で、登録も必要ありません。'
			},
			{
				q: '正確な出生時刻は必要ですか？',
				a: 'アセンダントとハウスには必要です。アセンダントはおよそ2時間ごとに星座が変わるためです。時刻がなくても、すべての惑星がどの星座にあるかはわかります。「出生時刻がわからない」にチェックを入れるだけです。'
			},
			{
				q: 'どの黄道帯とハウスシステムを使っていますか？',
				a: '多くの西洋占星術師と同じく、トロピカル方式の黄道帯とプラシーダス・ハウスです。「設定」で、サイデリアル方式の黄道帯や、ホールサイン、コッホ、イコールなど別のハウスシステムに切り替えられます。'
			},
			{
				q: 'チャートはどのくらい正確ですか？',
				a: '天体の位置とハウスの計算には Sizuste Ephemeris を使用します。出生時刻と出生地に加え、当時のタイムゾーンと夏時間も考慮します。'
			},
			{
				q: '出生データは保存されますか？',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'ここでの相性はどのように見ますか？',
				a: 'ふたりの出生チャートを計算して並べます。一方の惑星ともう一方の惑星の間にできるアスペクトから、ふたりがすんなり通じ合うところと、ぶつかりやすいところがわかります。占星術師がシナストリーを読むのと同じ方法です。'
			},
			{
				q: 'ふたりとも正確な出生時刻が必要ですか？',
				a: 'あると役立ちますが、必須ではありません。時刻がない人はアセンダントとハウスが省かれますが、惑星どうしの比較はできます。'
			},
			{
				q: '無料ですか？',
				a: 'はい。2つのチャート、ふたりの間のアスペクト表、このページのリーディングはすべて無料で、登録も不要です。'
			},
			{
				q: '何か保存されますか？',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'どちらが正しいのですか？',
				a: 'どちらも、それぞれが測るものにとっては正しいのです。西洋の黄道帯は季節に、インド占星術の黄道帯は星に従います。西洋占星術は前者を、ジョーティシュは昔から後者を読んできました。'
			},
			{
				q: '出生時刻は必要ですか？',
				a: 'はい、アセンダント、ナヴァムシャ、ダシャーには出生時刻が必要です。時刻がない場合、その日に星座を移る惑星については、可能性のある星座を示します。出生時刻が不明な場合にハウスを月のある星座から数える（チャンドラ・ラグナ）のは、月がその日ずっと同じ星座にとどまる場合だけです。'
			},
			{
				q: 'なぜ太陽はずれるのに、アセンダントはずれないのですか？',
				a: 'それぞれの点は、西洋の星座の最初の24°にある場合にだけずれます。点ごとに度数が違うので、ずれ方も違ってくるのです。'
			},
			{
				q: '何か保存されますか？',
				a: chartPrivacy
			},
			{
				q: 'アヤナムシャとハウスは何を使っていますか？',
				a: 'インドで最も広く使われているラヒリのアヤナムシャと、古典的なジョーティシュと同じホールサイン・ハウスです。'
			},
			{
				q: '大周期（ダシャー）とは何ですか？',
				a: 'ヴィムショッタリ・ダシャーは、人生をいくつかの周期に分け、それぞれを1つの惑星が支配すると考える方式です。このページでは、いまの大周期とその小周期、そしてその小周期がいつ終わるかを表示します。'
			}
		],
		astro: [
			{
				q: 'アストロカートグラフィーとは何ですか？',
				a: 'あなたの出生チャートを世界地図に描いたものです。生まれた瞬間に、それぞれの惑星が昇っていた場所、沈んでいた場所、MC（上方通過）にあった場所、その反対側の子午線でIC（下方通過）にあった場所をラインで示します。占星術師は、住む場所や働く場所、旅先を考えるときに使います。'
			},
			{
				q: '正確な出生時刻は必要ですか？',
				a: 'はい。地球は4分で1度自転するため、4分のずれで、赤道上ではすべてのラインが約100km動きます。時刻がなければ地図は作れません。'
			},
			{
				q: 'ラインにどのくらい近ければ影響がありますか？',
				a: 'およそ300km以内なら強く、およそ700kmまではまだ感じられると読むのが一般的です。それより遠いラインは、都市の結果には表示されません。'
			},
			{
				q: 'ラインを理由に引っ越すべきですか？',
				a: 'いいえ。ラインは占星術師が場所に見いだす傾向を表すもので、自分を見つめるためのものです。引っ越しは、地図よりもずっと多くのことで決まります。'
			},
			{
				q: '何かがどこかに送信されますか？',
				a: 'Claude が利用できる地域では Claude を、それ以外の地域では DeepSeek を使用します。都市のリーディングでは、選択した都市、国名（分かる場合）、近くのライン、計算済みのチャートの天体位置を、名前や出生情報を含めずにAIサービスへ送信します。地図はお使いのブラウザで描画されます。共有された地図のリンクを知っている人は誰でも、そこに含まれる出生情報を見ることができます。'
			}
		]
	}
};

export default ja;
