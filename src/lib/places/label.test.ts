import { describe, expect, it } from 'vitest';
import { placeLabel, regionRepeatsCity, shownRegion } from './label';

describe('regionRepeatsCity', () => {
	it.each([
		['Chisinau', 'Chișinău Municipality'],
		['Chisinau', 'Municipiul Chișinău'],
		['Kyiv', 'Kyiv City'],
		['Berlin', 'Land Berlin'],
		['Berlin', 'State of Berlin'],
		['Riga', 'Rīga'],
		['Monaco', 'Municipality of Monaco'],
		['Maribor', 'Urban Municipality of Maribor'],
		['Novosibirsk', 'Novosibirsk Oblast'],
		['Perm', 'Perm Krai'],
		['Nairobi', 'Nairobi County'],
		['İzmir', 'İzmir Province'],
		['Riyadh', 'Riyadh Region'],
		['Damascus', 'Damascus Governorate'],
		['Kano', 'Kano State'],
		['Dhaka', 'Dhaka Division'],
		['Sofia', 'Sofia-Capital'],
		['Brussels', 'Brussels Capital'],
		['Bogotá', 'Bogota D.C.'],
		['Buenos Aires', 'Buenos Aires F.D.'],
		['Abidjan', 'Abidjan Autonomous District'],
		['Santiago', 'Santiago Metropolitan'],
		['Vientiane', 'Vientiane Prefecture'],
		['Łódź', 'Łódź Voivodeship'],
		['Skopje', 'Grad Skopje'],
		['Francistown', 'City of Francistown'],
		['Ho Chi Minh City', 'Ho Chi Minh City (HCMC)'],
		['Mosta', 'Il-Mosta']
	])('%s in %s', (city, region) => {
		expect(regionRepeatsCity(region, city)).toBe(true);
	});

	it('matches the region against the city’s other spellings', () => {
		expect(regionRepeatsCity('București', 'Bucharest')).toBe(false);
		expect(regionRepeatsCity('București', 'Bucharest', ['Bukarest', 'București'])).toBe(true);
		expect(regionRepeatsCity('Baki', 'Baku', ['Baki'])).toBe(true);
	});

	it('keeps a region that GeoNames also lists as one of the city’s names', () => {
		expect(regionRepeatsCity('Bahia', 'Salvador', ['Bahia', 'São Salvador da Bahia'])).toBe(false);
		expect(regionRepeatsCity('Pernambuco', 'Recife', ['Pernambuco'])).toBe(false);
		expect(regionRepeatsCity('Johor', 'Johor Bahru', ['Johor'])).toBe(false);
		expect(regionRepeatsCity('Maryland', 'Maryland City', ['Maryland'])).toBe(false);
		expect(regionRepeatsCity('Santiago Rodríguez', 'San Ignacio de Sabaneta', ['Santiago Rodríguez'])).toBe(false);
	});

	it.each([
		['Springfield', 'Illinois'],
		['Springfield', 'Missouri'],
		['Kyiv', 'Kyivska Oblast'],
		['Schleswig', 'Schleswig-Holstein'],
		['Rio Grande', 'Rio Grande do Sul'],
		['Casablanca', 'Casablanca-Settat'],
		['Settat', 'Casablanca-Settat'],
		['Gaza', 'Gaza Strip'],
		['Aosta', 'Aosta Valley'],
		['Jersey City', 'New Jersey'],
		// Kansas City is in both Kansas and Missouri: the city's own "City" is never dropped to match its state.
		['Kansas City', 'Kansas'],
		['Panama City', 'Panamá'],
		['Salah', 'North Salah'],
		['York', 'New York']
	])('%s in %s keeps the region', (city, region) => {
		expect(regionRepeatsCity(region, city)).toBe(false);
	});

	it('an empty region repeats nothing', () => {
		expect(regionRepeatsCity('', 'Chisinau')).toBe(false);
	});
});

describe('shownRegion', () => {
	it('drops a region that only repeats the city', () => {
		expect(shownRegion({ name: 'Kyiv', admin1: 'Kyiv City' })).toBe('');
	});

	it('keeps a region that tells same-named towns apart', () => {
		expect(shownRegion({ name: 'Springfield', admin1: 'Illinois' })).toBe('Illinois');
	});
});

describe('placeLabel', () => {
	it('is city and country when the region repeats the city', () => {
		expect(placeLabel({ name: 'Chisinau', admin1: 'Chișinău Municipality' }, 'Moldova')).toBe('Chisinau, Moldova');
		expect(placeLabel({ name: 'Kyiv', admin1: 'Kyiv City' }, 'Ukraine')).toBe('Kyiv, Ukraine');
		expect(placeLabel({ name: 'Berlin', admin1: 'Land Berlin' }, 'Germany')).toBe('Berlin, Germany');
		expect(placeLabel({ name: 'Bucharest', admin1: 'București', alt: ['București'] }, 'Romania')).toBe('Bucharest, Romania');
		expect(placeLabel({ name: 'Riga', admin1: 'Rīga' }, 'Latvia')).toBe('Riga, Latvia');
	});

	it('keeps a real region', () => {
		expect(placeLabel({ name: 'Springfield', admin1: 'Illinois' }, 'United States')).toBe('Springfield, Illinois, United States');
	});

	it('skips empty parts and a country that repeats the city', () => {
		expect(placeLabel({ name: 'Monaco', admin1: '' }, 'Monaco')).toBe('Monaco');
		expect(placeLabel({ name: 'Singapore', admin1: 'Central Singapore' }, 'Singapore')).toBe('Singapore, Central Singapore');
	});
});
