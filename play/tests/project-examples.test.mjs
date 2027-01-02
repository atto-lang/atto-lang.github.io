import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCompiler } from '../src/compiler.js';
import { exampleProjects } from '../create/project-examples.js';
import { checkNewPath } from '../create/project-backup.js';
import { renameInProject } from '../create/project-paths.js';

const path = process.env.ATTO_RUST_WASM_COMPILER ?? new URL('../public/atto_compiler.wasm', import.meta.url);
const compiler = await createCompiler(await readFile(path));

async function run(files, label) {
  const built = compiler.compileProjectTransitive(files);
  assert.equal(built.ok, true, `${label}: ${JSON.stringify(built.diagnostics)}`);
  const { instance } = await WebAssembly.instantiate(built.wasm, {});
  return Number(instance.exports.main());
}

test('every kind of type import has an example project', () => {
  const text = exampleProjects.flatMap(({ files }) => files.map(([, source]) => source)).join('\n');
  for (const kind of ['class', 'type', 'enum', 'module', 'fnc']) {
    assert.match(text, new RegExp(`^import (?:.*, )?${kind} `, 'm'), kind);
  }
  assert.equal(new Set(exampleProjects.map(({ id }) => id)).size, exampleProjects.length);
});

for (const { id, files, result } of exampleProjects) {
  test(`example project ${id} runs, in any file order and after every file moves`, async () => {
    files.forEach(([path], index) => checkNewPath(path, files.slice(0, index).map(([other]) => other)));
    assert.equal(files[0][0], 'main.atto');
    assert.equal(await run(files, id), result);
    assert.equal(await run([files[0], ...files.slice(1).reverse()], id), result);

    let moved = files;
    for (const [path] of files) {
      const to = path === 'main.atto' ? 'app/main.atto' : `moved/${path.split('/').at(-1)}`;
      moved = renameInProject(moved, '', path, to).files;
      assert.equal(await run(moved, `${id}: ${path} to ${to}`), result);
    }
    assert.ok(moved.every(([path]) => /^(app|moved)\//.test(path)));
  });

  test(`example project ${id} needs each of its files, and an error names the file`, () => {
    for (let index = 1; index < files.length; index++) {
      const without = compiler.compileProjectTransitive(files.filter((_, at) => at !== index));
      assert.equal(without.ok, false, files[index][0]);
      const broken = files.map(([path, source], at) => [path, at === index ? source + '\n@' : source]);
      const failed = compiler.compileProjectTransitive(broken);
      assert.equal(failed.ok, false, files[index][0]);
      assert.equal(failed.diagnostics[0].fileIndex, index, JSON.stringify(failed.diagnostics));
    }
  });
}
