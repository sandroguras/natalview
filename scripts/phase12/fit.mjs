import assert from 'node:assert/strict';
// Discrete orthogonal polynomials on a symmetric, uniformly spaced window.
// Project onto each basis vector, returning monomial coefficients in TT days.
export function fit(values, step, degree = 6) {
	const x = values.map((_, i) => (i - (values.length - 1) / 2) * step);
	const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
	let p = [1],
		q = [0],
		last = 1;
	const result = Array(degree + 1).fill(0);
	for (let i = 0; i <= degree; i++) {
		const basis = x.map((t) => p.reduceRight((a, v) => a * t + v, 0));
		const norm = dot(basis, basis);
		assert(norm > 0);
		const weight = dot(values, basis) / norm;
		p.forEach((v, j) => (result[j] += v * weight));
		const next = [0, ...p];
		if (i) q.forEach((v, j) => (next[j] -= (v * norm) / last));
		q = p;
		p = next;
		last = norm;
	}
	return result;
}
