// Runs core.js + our home.js against a fake home menu. Usage: node home_test.js
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const core = fs.readFileSync(path.join(__dirname, '../third_party/nexHEN/source/shellui/folders/scripts/core.js'), 'utf8');
const home = fs.readFileSync(path.join(__dirname, 'home.js'), 'utf8');

function run(listId, jotaiId) {
  const logs = [], tiles = ['NPXS40047', 'PPSA00001', 'PPSA00002', 'NPXS40071'].map((t, i) => ({id: 'e' + i, titleId: t, experienceName: 'n' + i}));
  const base = {game: {init: [], write() {}, value: tiles}, media: {init: [], write() {}, value: []}, other: {init: [], write() {}, value: tiles}};
  const family = s => base[s]; family.remove = () => {}; family.setShouldRemove = () => {};
  const mods = {[listId]: {default: family}, [jotaiId]: {atom: (r, w) => ({read: r, write: w}), Provider: {}}, 91: {default: () => { throw new Error('x'); }}};
  const c = {}; for (const k in mods) c[k] = {l: true, exports: mods[k]};
  const req = id => { if (!c[id]) throw new Error('no module'); return c[id].exports; }; req.c = c; req.m = {};
  const box = {console: {log: t => logs.push(t)}, __nexhenRequire: req, HermesInternal: {}};
  vm.createContext(box); vm.runInContext(core, box); vm.runInContext(home, box);
  const get = a => a.value;
  return {logs, mods, tiles, get, base, listId};
}
for (const [l, j] of [[46, 7], [200, 201]]) {
  const t = run(l, j), fam = t.mods[l].default;
  assert(t.logs.some(x => x.includes('tile list patched in module ' + l)), t.logs.join('\n'));
  const shown = fam('game').read(t.get);
  assert.deepStrictEqual([...shown].map(x => x.titleId), ['PPSA00001', 'PPSA00002', 'NPXS40071']);
  assert.strictEqual(fam('game'), fam('game'));                       // one atom per row, or the menu redraws forever
  assert.strictEqual(fam('other'), t.base.other);                     // other lists untouched
  assert.strictEqual([...fam('media').read(t.get)].length, 0);
}
const miss = run(300, 301); assert(miss); console.log('home.js ok');
