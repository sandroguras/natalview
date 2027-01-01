import { execFileSync } from 'node:child_process';
export const core = execFileSync(
	'git',
	['show', '08b8f0a:static/sky-c8f272ceb11927c59cf17f7cbd3974b86f64a78e5b159d7ca80578fc29635059.bin'],
	{ maxBuffer: 2000000 }
);
