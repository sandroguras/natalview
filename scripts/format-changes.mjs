// Check the entire contents of each changed source file, including staged and new local files.
import { execFileSync } from 'node:child_process';
import { lstat, readFile, writeFile } from 'node:fs/promises';
import * as prettier from 'prettier';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const base = process.env.FORMAT_BASE || git('merge-base', 'HEAD', 'origin/main');
const changed = git('diff', '--name-only', '--diff-filter=ACMRT', '-z', base, '--');
const added = git('ls-files', '--others', '--exclude-standard', '-z');
const files = new Set([...changed.split('\0'), ...added.split('\0')]);
const write = process.argv.includes('--write');

for (const file of files) {
	if (!/\.(?:[cm]?[jt]s|svelte|css)$/.test(file)) continue;
	if (!(await lstat(file)).isFile()) continue;
	if ((await prettier.getFileInfo(file, { ignorePath: '.prettierignore' })).ignored) continue;
	const before = await readFile(file, 'utf8');
	const options = await prettier.resolveConfig(file);
	const after = await prettier.format(before, { ...options, filepath: file });
	if (before === after) continue;
	console.log(file);
	if (write) await writeFile(file, after);
	else process.exitCode = 1;
}
if (process.exitCode) console.error('Run npm run format to fix the files listed above.');
