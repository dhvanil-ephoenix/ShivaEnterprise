const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');
const en = require('../src/messages/en.json');
const es = require('../src/messages/es.json');
const i18nPath = path.join(sourceRoot, 'lib/i18n.ts');
const compiled = ts.transpileModule(fs.readFileSync(i18nPath, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const translationModule = { exports: {} };
vm.runInNewContext(compiled, {
  module: translationModule,
  exports: translationModule.exports,
  require: createRequire(i18nPath),
});
const { translate, translateRaw } = translationModule.exports;

function filesIn(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(file) : [file];
  });
}

function stringKeys(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return typeof child === 'string' ? [fullKey] : stringKeys(child, fullKey);
  });
}

function configValues(file, name) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const values = [];
  function visit(node) {
    if (ts.isPropertyAssignment(node) && node.name.getText(source) === name && ts.isStringLiteral(node.initializer)) {
      values.push(node.initializer.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return values;
}

// Check the actual source references as well as titles built from config data.
function referencedKeys() {
  const keys = new Set();
  for (const file of filesIn(sourceRoot).filter((name) => /\.tsx?$/.test(name))) {
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    function visit(node) {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't') {
        const argument = node.arguments[0];
        if (argument && (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument))) {
          keys.add(argument.text);
        } else if (argument && ts.isConditionalExpression(argument)) {
          for (const branch of [argument.whenTrue, argument.whenFalse]) {
            if (ts.isStringLiteral(branch)) keys.add(branch.text);
          }
        } else if (argument && ts.isTemplateExpression(argument)) {
          const expression = argument.getText(source);
          let values = [];
          if (expression.includes('slide.slideKey')) {
            values = configValues(path.join(sourceRoot, 'config', file.endsWith('hero-section.tsx') ? 'hero.ts' : 'about.ts'), 'slideKey');
          } else if (expression.includes('legal.${kind}') || expression.includes('legal.${policy}')) {
            values = ['privacy', 'terms'];
          } else if (expression.includes('categories.items.')) {
            values = Object.keys(en.categories.items);
          } else {
            assert.fail(`Uncovered translation template: ${file}: ${expression}`);
          }
          for (const value of values) {
            const key = expression.slice(1, -1).replace(/\$\{[^}]+\}/, value);
            if (key.includes('${index + 1}')) {
              for (let section = 1; section <= 5; section++) keys.add(key.replace('${index + 1}', String(section)));
            } else keys.add(key);
          }
        }
      }
      if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.initializer)) {
        const name = node.name.getText(source);
        if (/^(labelKey|titleKey|descKey|nameKey|addressKey|tagKey)$/.test(name)
          || (name === 'key' && node.initializer.text.startsWith('home.'))) {
          keys.add(node.initializer.text);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  return keys;
}

test('All supported dictionaries have the same translation keys', () => {
  const dynamicKeys = /^(categories\.(items|descriptions)\.|home\.reviews\.card[1-6]_(text|author|location)$)/;
  const expectedKeys = stringKeys(en).filter(key => !dynamicKeys.test(key)).sort();
  for (const locale of ['es', 'gu']) {
    const dictionary = require('../src/messages/' + locale + '.json');
    assert.deepEqual(stringKeys(dictionary).sort(), expectedKeys);
  }
  for (const key of stringKeys(en)) {
    const parameters = locale => translate(locale, key).match(/\{\w+\}/g)?.sort() ?? [];
    assert.deepEqual(parameters('es'), parameters('en'), key);
  }
});

test('page, shared navigation and configured titles resolve in all languages', () => {
  const keys = referencedKeys();
  const missing = [];
  for (const locale of ['en', 'gu', 'es']) {
    for (const key of keys) {
      if (translate(locale, key) === key) missing.push(`${locale}: ${key}`);
    }
  }
  assert.deepEqual(missing, [], 'UI copy must resolve instead of exposing translation keys');
  assert.equal(translate('en', 'home.hero.instant_inquiry'), 'Instant Inquiry');
  assert.notEqual(translate('es', 'home.hero.instant_inquiry'), 'Instant Inquiry');
});

test('named parameters are interpolated, including zero values', () => {
  assert.equal(translate('en', 'home.exportProcess.step_counter', { num: 0 }), 'STEP 0 / 04');
  assert.equal(translate('en', 'inquiry.whatsapp_client_message', { name: 'Asha', product: 'Tractor' }),
    'Hello Asha, contacting you from Shiva Enterprise regarding your inquiry about Tractor.');
});

test('unknown copy uses the supplied fallback and raw translation keeps objects', () => {
  assert.equal(translate('es', 'missing.key', { count: 2 }, '{count} machines'), '2 machines');
  assert.equal(translate('en', 'missing.key'), 'missing.key');
  assert.equal(translateRaw('en', 'home.hero').instant_inquiry, 'Instant Inquiry');
  assert.equal(translateRaw('es', 'missing.key', 'fallback'), 'fallback');
});

test('new catalog categories retain saved names when no translation is configured', () => {
  for (const locale of ['en', 'gu', 'es']) {
    assert.equal(translate(locale, 'categories.items.new-category.name', undefined, 'New catalog category'),
      'New catalog category');
  }
});
