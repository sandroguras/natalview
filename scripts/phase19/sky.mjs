// The pinned Phase 19 package exposes its Node API through index.mjs.
// Import only its pure modules here so esbuild never pulls in node:fs.
export { semiArcSector, localOverlap } from '../../node_modules/sizuste-ephemeris/geometry.mjs';
export { visualMagnitude } from '../../node_modules/sizuste-ephemeris/photometry.mjs';
