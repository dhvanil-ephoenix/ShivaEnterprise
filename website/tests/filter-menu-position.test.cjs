const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/features/home/components/filter-menu-position.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const positionModule = { exports: {} };
vm.runInNewContext(compiled, { module: positionModule, exports: positionModule.exports });
const { getFilterMenuPosition } = positionModule.exports;

function position(overrides = {}) {
  return getFilterMenuPosition({
    trigger: { top: 400, bottom: 456, left: 120, width: 56 },
    menu: { width: 270, height: 220 },
    viewport: { top: 88, bottom: 888, left: 12, right: 1188 },
    direction: 'down',
    ...overrides,
  });
}

test('scrolling down opens above the filter button', () => {
  const result = position();
  assert.equal(result.placement, 'top');
  assert.equal(result.top + 220, 384);
});

test('scrolling up opens below the filter button', () => {
  const result = position({ direction: 'up' });
  assert.equal(result.placement, 'bottom');
  assert.equal(result.top, 472);
});

test('falls back below instead of covering the fixed header', () => {
  const result = position({ trigger: { top: 150, bottom: 206, left: 120, width: 56 } });
  assert.equal(result.placement, 'bottom');
  assert.ok(result.top >= 88);
});

test('falls back above when there is no room below', () => {
  const result = position({ direction: 'up', trigger: { top: 780, bottom: 836, left: 120, width: 56 } });
  assert.equal(result.placement, 'top');
  assert.ok(result.top + 220 < 888);
});

test('constrains a tall menu to the available viewport space', () => {
  const result = position({ menu: { width: 270, height: 1200 } });
  assert.equal(result.placement, 'bottom');
  assert.equal(result.top + result.maxHeight, 888);
});

test('keeps a right-edge menu and its pointer within the viewport', () => {
  const result = position({ trigger: { top: 400, bottom: 456, left: 1130, width: 56 } });
  assert.equal(result.left + result.width, 1188);
  assert.ok(result.pointerLeft >= 16 && result.pointerLeft <= result.width - 28);
});

test('fits a narrow mobile visual viewport with an offset', () => {
  const result = position({ viewport: { top: 88, bottom: 700, left: 42, right: 242 } });
  assert.equal(result.width, 200);
  assert.equal(result.left, 42);
});
