// Plain-language wording for one natal placement in Time Explorer.
// It has no dependencies and reads no page state, so build.mjs can inline it inside a function.
// Every text is plain text for textContent and offers a symbolic idea, not a fact about the reader.

// Each manner follows "by", "through" or "in".
const SIGNS = [
	['Aries', 'starting quickly and adjusting along the way'],
	['Taurus', 'taking time and keeping a steady pace'],
	['Gemini', 'asking questions and comparing several options'],
	['Cancer', 'noticing how people feel and returning to what is familiar'],
	['Leo', 'sharing ideas openly and adding a personal touch'],
	['Virgo', 'sorting out details and making small improvements'],
	['Libra', 'hearing different sides and looking for a fair balance'],
	['Scorpio', 'focusing closely and looking beneath the surface'],
	['Sagittarius', 'looking at the bigger picture and trying something unfamiliar'],
	['Capricorn', 'setting a clear goal and building toward it in stages'],
	['Aquarius', 'questioning the usual method and testing an original one'],
	['Pisces', 'using imagination and leaving some questions open']
];

// Topic is a noun phrase, example follows "when" or "while", and action follows "you" or "to".
const HOUSES = [
	{
		place: 'the first house',
		topic: 'first impressions and personal style',
		example: 'meeting someone or choosing what to wear',
		action: 'introduce yourself to someone new'
	},
	{
		place: 'the second house',
		topic: 'money and belongings',
		example: 'setting a budget or sorting through a cupboard',
		action: 'decide what to buy or keep'
	},
	{
		place: 'the third house',
		topic: 'everyday conversations and nearby places',
		example: 'answering a message or exploring a local street',
		action: 'keep in touch with people nearby'
	},
	{
		place: 'the fourth house',
		topic: 'home and a sense of belonging',
		example: 'arranging a room or cooking a familiar meal',
		action: 'make a place feel like home'
	},
	{
		place: 'the fifth house',
		topic: 'creativity and play',
		example: 'drawing, dancing or playing a game',
		action: 'make time for creative fun'
	},
	{
		place: 'the sixth house',
		topic: 'daily routines and practical tasks',
		example: 'planning a week or tidying a workspace',
		action: 'organize an ordinary day'
	},
	{
		place: 'the seventh house',
		topic: 'partnership and cooperation',
		example: 'sharing a task or settling a disagreement',
		action: 'make an agreement with another person'
	},
	{
		place: 'the eighth house',
		topic: 'trust and shared resources',
		example: 'splitting a bill or confiding in someone',
		action: 'share costs or private thoughts'
	},
	{
		place: 'the ninth house',
		topic: 'learning and wider horizons',
		example: 'studying a language or planning a journey',
		action: 'explore an unfamiliar subject'
	},
	{
		place: 'the tenth house',
		topic: 'public roles and long-term goals',
		example: 'leading a project or presenting finished work',
		action: 'work toward a long-term goal'
	},
	{
		place: 'the eleventh house',
		topic: 'friendship and community',
		example: 'joining a club or helping at a local event',
		action: 'take part in a group'
	},
	{
		place: 'the twelfth house',
		topic: 'rest and private reflection',
		example: 'writing in a journal or spending a quiet hour alone',
		action: 'take time to rest alone'
	}
];

// Uranus, Neptune and Pluto stay in a sign for years, so their sign wording speaks about a generation.
const PLANETS = [
	{
		name: 'Sun',
		theme: 'The Sun is a symbol of purpose and self-expression, like the satisfaction of making something your own.',
		expression: (sign, manner) =>
			`With the Sun in ${sign}, confidence may grow through ${manner}, for example during a personal project.`,
		area: ({ place, topic, example }) =>
			`The Sun in ${place} may bring a sense of purpose to ${topic}, for example when ${example}.`,
		question: (action) => `What feels most true to you when you ${action}?`,
		alone: 'Which recent activity felt most like your own choice?'
	},
	{
		name: 'Moon',
		theme: 'The Moon is associated with feelings and comfort, such as the small habits that help a day feel settled.',
		expression: (sign, manner) =>
			`The Moon in ${sign} can suggest finding comfort in ${manner}, perhaps at the end of a busy day.`,
		area: ({ place, topic, example }) =>
			`With the Moon in ${place}, feelings can be closely tied to ${topic}, perhaps while ${example}.`,
		question: (action) => `What helps you feel at ease when you ${action}?`,
		alone: 'Which small habit helps you feel settled after a long day?'
	},
	{
		name: 'Mercury',
		theme: 'Mercury represents thinking and communication, from writing a message to working out a route.',
		expression: (sign, manner) =>
			`Mercury in ${sign} is often linked with learning by ${manner}, as when planning a trip or reading a recipe.`,
		area: ({ place, topic, example }) =>
			`Mercury in ${place} can direct curiosity toward ${topic}, as when ${example}.`,
		question: (action) => `What would you like to understand better about how you ${action}?`,
		alone: 'What helps you explain an idea clearly?'
	},
	{
		name: 'Venus',
		theme: 'Venus is linked with affection, taste and values, including the people and things that bring enjoyment.',
		expression: (sign, manner) =>
			`With Venus in ${sign}, affection might be shown by ${manner}, such as when making plans with a friend.`,
		area: ({ place, topic, example }) =>
			`With Venus in ${place}, enjoyment may be found in ${topic}, especially when ${example}.`,
		question: (action) => `What do you enjoy most when you ${action}?`,
		alone: 'Which simple pleasure would you like to make more room for?'
	},
	{
		name: 'Mars',
		theme: 'Mars symbolizes drive and assertiveness, like the energy to begin a task or speak up about a need.',
		expression: (sign, manner) =>
			`Mars in ${sign} can describe tackling a task by ${manner}, whether it is a repair or a difficult phone call.`,
		area: ({ place, topic, example }) =>
			`Mars in ${place} might put energy into ${topic}, for instance when ${example}.`,
		question: (action) => `What small step could make it easier to ${action}?`,
		alone: 'What helps you begin a task you have been putting off?'
	},
	{
		name: 'Jupiter',
		theme: 'Jupiter stands for growth and optimism, as in the curiosity that leads to a new class or destination.',
		expression: (sign, manner) =>
			`Jupiter in ${sign} may point to growing by ${manner}, for instance when taking a class or visiting a new place.`,
		area: ({ place, topic, example }) =>
			`Jupiter in ${place} is often linked with openness around ${topic}, including when ${example}.`,
		question: (action) => `What new possibility would you like to explore when you ${action}?`,
		alone: 'What would you be curious to learn next?'
	},
	{
		name: 'Saturn',
		theme: 'Saturn is a symbol of patience and responsibility, like practicing a skill or keeping a promise.',
		expression: (sign, manner) =>
			`With Saturn in ${sign}, patience could develop through ${manner}, particularly over a project that takes months.`,
		area: ({ place, topic, example }) =>
			`With Saturn in ${place}, ${topic} may benefit from patience, for example when ${example}.`,
		question: (action) => `Which limits are useful to you when you ${action}?`,
		alone: 'Which commitment feels worth your time at the moment?'
	},
	{
		name: 'Uranus',
		theme: 'Uranus is associated with change and independence, such as finding a new way to do a familiar task.',
		expression: (sign, manner) =>
			`Uranus in ${sign} is shared by people born within a few years and can suggest meeting change by ${manner}.`,
		area: ({ place, topic, example }) =>
			`Uranus in ${place} can suggest a fresh approach to ${topic}, perhaps when ${example}.`,
		question: (action) => `What might you try differently the next time you ${action}?`,
		alone: 'Which familiar routine would be interesting to do another way?'
	},
	{
		name: 'Neptune',
		theme: 'Neptune represents imagination and ideals, like being moved by a song or picturing a kinder world.',
		expression: (sign, manner) =>
			`Many people of a similar age share Neptune in ${sign}, which may symbolize pursuing ideals by ${manner}.`,
		area: ({ place, topic, example }) =>
			`With Neptune in ${place}, imagination might shape ${topic}, as when ${example}.`,
		question: (action) => `If you pictured an ideal version, how would you ${action}?`,
		alone: 'Which song, story or place sparks your imagination?'
	},
	{
		name: 'Pluto',
		theme: 'Pluto symbolizes deep change and renewal, such as letting go of an old habit to make space for another.',
		expression: (sign, manner) =>
			`Shared by much of a generation, Pluto in ${sign} might represent working through major change by ${manner}.`,
		area: ({ place, topic, example }) =>
			`Pluto in ${place} may symbolize gradual change around ${topic}, for instance when ${example}.`,
		question: (action) => `Is there an old habit you would like to change when you ${action}?`,
		alone: 'What have you outgrown, and what would you like in its place?'
	}
];

/**
 * Symbolic wording for a natal planet. Sign texts are empty unless the sign is certain, and house texts
 * are empty unless the birth time is known. An unknown planet index gives six empty strings.
 * @param {{ planet: number, longitude: number, house: number | null, timeKnown: boolean, stableSign: boolean }} placement
 */
export function natalGuide({ planet, longitude, house, timeKnown, stableSign }) {
	const body = PLANETS[planet];
	if (!body) return { planetName: '', signName: '', theme: '', expression: '', area: '', question: '' };
	const sign =
		stableSign === true && Number.isFinite(longitude)
			? SIGNS[Math.floor((((longitude % 360) + 360) % 360) / 30)]
			: undefined;
	const room = timeKnown === true && Number.isInteger(house) ? HOUSES[house - 1] : undefined;
	return {
		planetName: body.name,
		signName: sign ? sign[0] : '',
		theme: body.theme,
		expression: sign ? body.expression(...sign) : '',
		area: room ? body.area(room) : '',
		question: room ? body.question(room.action) : body.alone
	};
}
