import * as primary from 'sizuste-ephemeris/browser';
import { toTT } from 'sizuste-ephemeris/motion';
import { Model } from './model.mjs';
let model;
export function initEphemeris(meta, data, minor) {
	primary.initEphemeris(meta, data);
	model = new Model(minor, { ...primary, julianTT: (jd) => toTT(meta, jd) });
}
export const bodyPosition = (...args) => model.bodyPosition(...args);
export const houseData = (jd, lat, lon, system, zodiac, chartEpoch = jd) =>
	model.use(chartEpoch) && Math.abs(lat) < 90
		? primary.houseData(jd, lat, lon, system, zodiac)
		: model.houseData(jd, lat, lon, system, zodiac);
