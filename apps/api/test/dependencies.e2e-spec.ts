import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const API_FOLDER = new URL('../', import.meta.url);

it('loads every dependency on a server that cannot require ES modules, such as Vercel', async () => {
  const manifest = JSON.parse(await readFile(new URL('package.json', API_FOLDER), 'utf8')) as {
    dependencies: Record<string, string>;
  };
  const imports = Object.keys(manifest.dependencies).map((name) => `import '${name}';`);
  await promisify(execFile)(
    process.execPath,
    ['--no-experimental-require-module', '--input-type=module', '--eval', imports.join('\n')],
    { cwd: API_FOLDER },
  );
});
