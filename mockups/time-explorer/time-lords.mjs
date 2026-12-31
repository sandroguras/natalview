// time-lords.mjs
const RULERS = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5]; // Aries..Pisces, as Swiss planet numbers
const UNIX_DAY = 2440588; // Julian day number of 1970-01-01
const norm = (x) => ((x % 360) + 360) % 360;
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function civil(jd) {
	const d = new Date((Math.floor(jd + 0.5) - UNIX_DAY) * 864e5);
	return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() };
}
function dayNumber(y, m, d) {
	const last = new Date(0);
	last.setUTCFullYear(y, m + 1, 0);
	const date = new Date(0);
	date.setUTCFullYear(y, m, Math.min(d, last.getUTCDate())); // Feb 29 clamps to Feb 28
	return date.getTime() / 864e5 + UNIX_DAY;
}
// Adding whole days keeps the birth time exact, so boundaries need no rounding.
export function birthday(birth, age) {
	const b = civil(birth);
	return birth + (dayNumber(b.y + age, b.m, b.d) - dayNumber(b.y, b.m, b.d));
}
export function ageAt(birth, moment) {
	const age = civil(moment).y - civil(birth).y;
	return moment < birthday(birth, age) ? age - 1 : age;
}
const shell = (body, data = '') => `<section class="lord17"${data} aria-label="Annual profections">${body}</section>`;
const empty = (text) => shell(`<h3 class="lord17-title">Time lords</h3><p class="lord17-note">${text}</p>`);

export function lords17({ birth, moment, asc, natal = [], names, glyph, signs, stamp, selected }) {
	if (!Number.isFinite(birth) || !Number.isFinite(moment)) return empty('A birth time and a moment are needed.');
	if (moment < birth) return empty('This moment is before birth. Profections begin at birth.');
	const age = ageAt(birth, moment);
	if (!Number.isFinite(asc)) {
		return empty(`Age ${age}. Add a birth location to find the Ascendant and its time lords.`);
	}
	const rising = Math.floor(norm(asc) / 30);
	const house = age % 12;
	const sign = (rising + house) % 12;
	const ruler = RULERS[sign];
	const start = birthday(birth, age);
	const end = birthday(birth, age + 1);
	const bounds = Array.from({ length: 13 }, (_, k) => start + ((end - start) * k) / 12);
	let month = 0;
	while (month < 11 && moment >= bounds[month + 1]) month++;
	const monthSign = (sign + month) % 12;
	const houseOf = (lon) => (Math.floor(norm(lon) / 30) - rising + 12) % 12;
	const planet = (
		i
	) => `<button type="button" class="lord17-planet" data-index="${i}" aria-pressed="${selected === i}">
    <span aria-hidden="true">${esc(glyph[i])}</span> ${esc(names[i])}</button>`;
	const place = (i) => {
		if (!Number.isFinite(natal[i])) return '';
		const lon = norm(natal[i]);
		const s = Math.floor(lon / 30);
		return `Natal ${esc(names[i])} · ${Math.floor(lon - s * 30)}° ${esc(signs[s])}, house ${houseOf(lon) + 1}`;
	};
	const cycle = Array.from({ length: 12 }, (_, i) => {
		const s = (rising + i) % 12;
		const years = age - house + i;
		const angle = ((195 + i * 30) * Math.PI) / 180; // house 1 below the left horizon, then counterclockwise
		const at = `left:${(50 + 41 * Math.cos(angle)).toFixed(2)}%;top:${(50 - 41 * Math.sin(angle)).toFixed(2)}%`;
		const label = `House ${i + 1}, ${signs[s]}, age ${years}, ruler ${names[RULERS[s]]}`;
		return `<button type="button" class="lord17-house${i === house ? ' is-active' : ''}" data-time="${birthday(birth, years)}"
      style="${at}" title="${esc(label)}" aria-label="${esc(label)}"${i === house ? ' aria-current="true"' : ''}>
      <b>${i + 1}</b><small>${esc([...String(signs[s])].slice(0, 3).join(''))}</small></button>`;
	}).join('');
	const months = Array.from({ length: 12 }, (_, k) => {
		const s = (sign + k) % 12;
		const now = k === month;
		return `<li><button type="button" class="lord17-month${now ? ' is-active' : ''}" data-time="${bounds[k]}"${now ? ' aria-current="true"' : ''}>
      <b>${k + 1}</b><span>${esc(signs[s])}<small>${esc(stamp(bounds[k]))}</small></span>
      <em>${esc(glyph[RULERS[s]])} ${esc(names[RULERS[s]])}</em></button></li>`;
	}).join('');
	const guests = natal
		.slice(0, 10)
		.map((_, i) => i)
		.filter((i) => Number.isFinite(natal[i]) && houseOf(natal[i]) === house);
	const step = (years, text) =>
		`<button type="button" class="lord17-step" data-time="${birthday(birth, years)}">${text}</button>`;
	return shell(
		`<div class="lord17-head"><h3 class="lord17-title">Time lords</h3>
    <div class="lord17-nav" role="group" aria-label="Profection year">${age > 0 ? step(age - 1, '← Previous year') : ''}${step(age + 1, 'Next year →')}</div></div>
  <div class="lord17-main"><div class="lord17-wheel" role="group" aria-label="Twelve-year house cycle">${cycle}
    <div class="lord17-core"><small>Age</small><strong>${age}</strong><span>House ${house + 1}</span></div></div>
  <div class="lord17-facts"><p class="lord17-kicker">Lord of the year</p>${planet(ruler)}
    <p>${esc(signs[sign])} is profected to house ${house + 1}. ${place(ruler)}</p>
    <p class="lord17-note">${esc(stamp(start))} to ${esc(stamp(end))}</p>
    <p class="lord17-kicker">Lord of month ${month + 1}</p>${planet(RULERS[monthSign])}
    <p>${esc(signs[monthSign])}, until ${esc(stamp(bounds[month + 1]))}</p>
    <p class="lord17-kicker">Natal planets in the active house</p>
    <div class="lord17-guests">${guests.map(planet).join('') || '<span class="lord17-note">None</span>'}</div></div></div>
  <h4 class="lord17-kicker">Twelve equal months</h4><ol class="lord17-months">${months}</ol>`,
		` data-lord-age="${age}" data-lord-house="${house + 1}" data-lord-sign="${sign}" data-lord-ruler="${ruler}" data-lord-month="${month + 1}"`
	);
}

export const lordStyle17 = `
.lord17{color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:var(--menu-radius);padding:8px}
.lord17 *{box-sizing:border-box}.lord17 p{margin:8px 0 14px;line-height:1.5}
.lord17-head,.lord17-nav,.lord17-guests{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.lord17-head{justify-content:space-between}
.lord17-title{margin:0;font:500 1.6rem/1.2 var(--serif)}.lord17 .lord17-kicker{margin:18px 0 8px;font-weight:600;font-size:.82rem;line-height:1.3;font-family:inherit}
.lord17-note,.lord17 small{opacity:.78}.lord17 small{font-size:.72rem}
.lord17 button{color:inherit;font:inherit;background:transparent;border:1px solid var(--line);cursor:pointer;transition:background .18s,border-color .18s}
.lord17 button:hover{border-color:var(--metal);background:color-mix(in srgb,var(--metal) 10%,transparent)}
.lord17 button:focus-visible{outline:2px solid var(--metal);outline-offset:3px}
.lord17-step,.lord17-planet{min-height:44px;padding:8px 14px;border-radius:var(--control-radius)}
.lord17 .lord17-planet[aria-pressed=true],.lord17 .is-active{border-color:var(--metal);background:color-mix(in srgb,var(--metal) 22%,transparent);box-shadow:inset 0 0 0 1px var(--metal)}
.lord17-main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:24px;align-items:center;margin-top:18px}
.lord17-wheel{position:relative;width:100%;max-width:400px;aspect-ratio:1;margin:auto}
.lord17-wheel:before{content:"";position:absolute;inset:9%;border:1px solid var(--line);border-radius:50%}
.lord17 .lord17-house{position:absolute;width:17%;min-width:44px;height:auto;min-height:44px;aspect-ratio:1;padding:0;border-radius:50%;transform:translate(-50%,-50%);display:grid;place-content:center;text-align:center;line-height:1.1;background-color:var(--panel)}
.lord17 .lord17-house.is-active{background:color-mix(in srgb,var(--metal) 26%,var(--panel))}
.lord17-core{position:absolute;inset:27%;display:grid;place-content:center;text-align:center;border:1px solid var(--metal);border-radius:50%}
.lord17-core strong{font:500 clamp(2rem,8vw,3.2rem)/1 var(--serif)}
.lord17-months{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,235px),1fr));gap:8px}
.lord17-month{width:100%;height:100%;min-height:56px;padding:9px 12px;border-radius:var(--control-radius);display:flex;gap:12px;align-items:center;text-align:left}
.lord17-month b{font-family:var(--serif)}.lord17-month span{flex:1;min-width:0}.lord17-month small{display:block}.lord17-month em{font-style:normal}
@media(min-width:701px){
 @container(min-width:400px){
 .lord17-main{grid-template-columns:minmax(178px,1fr) 1fr;align-items:start;gap:14px;margin-top:8px}
 .lord17-wheel{max-width:254px;margin:0 auto}
 .lord17 .lord17-house{min-width:30px;min-height:30px;font-size:12px}
 .lord17-house small{font-size:10px}
 .lord17 .lord17-kicker{margin-top:5px}
 .lord17-facts{font-size:13px}
 .lord17-core strong{font-size:31px}
 .lord17 .lord17-title{font-size:21px;margin:3px 0}
 .lord17-step,.lord17-planet{min-height:30px;padding:4px 8px;font-size:13px}
 }
}
@media(prefers-reduced-motion:reduce){.lord17 button{transition:none}}
`;
