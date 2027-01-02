// Regenerate with node scripts/check-cases.mjs from play/.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const root = new URL('../', import.meta.url);
const read = async file => JSON.parse(await readFile(new URL(file, root), 'utf8'));

export async function cases() {
  const rows = [];
  for (const [name, value] of Object.entries(await read('tests/lab-cases.json'))) {
    rows.push([name, String(value), '']);
  }
  for (const [name, entry] of Object.entries(await read('tests/program-cases.json'))) {
    rows.push([name, String(entry.return), entry.stdout]);
  }
  for (const group of (await read('pattern-catalog.json')).groups) {
    for (const entry of group.patterns) rows.push(['patterns/' + entry.id, String(entry.expected), entry.stdout]);
  }
  for (const entry of (await read('example-backend-profile.json')).preview) {
    if (entry.expect === 'exec') rows.push(['preview/' + entry.name, String(entry.return), entry.stdout]);
  }
  return rows;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const rows = await cases();
  await writeFile(new URL('src/check-cases.json', root), '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n');
  console.log('Indexed', rows.length, 'execution checks');
}
