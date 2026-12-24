import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  entryPoints: ['src/miniKeyboard.ts'], bundle: true, platform: 'node', format: 'esm', write: false,
});
const { keyboardGeometry, keyAtPoint } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

for (const layout of ['65', '108']) {
  test('miniature hit testing reaches every key in layout ' + layout, () => {
    const board = keyboardGeometry(layout);
    assert.equal(board.cells.size, board.layout.keys.length);
    assert.equal(keyAtPoint(board, 0, 0), '');
    assert.equal(keyAtPoint(board, board.width, board.height), '');
    for (const key of board.layout.keys) {
      const { x, y, w, h } = board.cells.get(key.id);
      assert.ok(x >= 0 && x + w <= board.width && y >= 0 && y + h <= board.height);
      assert.equal(keyAtPoint(board, x + w / 2, y + h / 2), key.id);
      if (key.rowSpan === 2) {
        assert.equal(keyAtPoint(board, x + w / 2, y + h / 4), key.id);
        assert.equal(keyAtPoint(board, x + w / 2, y + h * 3 / 4), key.id);
      }
    }
  });
}

test('full keyboard keeps number pad Enter separate from the main Enter key', () => {
  const compact = keyboardGeometry('65');
  const full = keyboardGeometry('108');
  assert.ok(!compact.cells.has('np_ent'));
  assert.equal(keyAtPoint(full, full.width * .96, full.height * .8), 'np_ent');
  assert.equal(keyAtPoint(compact, compact.width * .48, compact.height * .515), 'h');
});
