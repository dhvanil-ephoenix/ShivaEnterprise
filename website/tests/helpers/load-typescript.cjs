const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');

/** Load real source with explicit service mocks; never contact the user's DB. */
module.exports = function loadTypeScript(entry, { mocks = {}, globals = {}, compilerOptions = {} } = {}) {
  const modules = new Map();
  function load(file) {
    if (modules.has(file)) return modules.get(file).exports;
    const loaded = { exports: {} };
    modules.set(file, loaded);
    const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        ...compilerOptions,
      },
    }).outputText;
    vm.runInNewContext(source, {
      console, process, URL, URLSearchParams, AbortSignal, Request, Response, Headers, TextDecoder,
      setTimeout, clearTimeout,
      ...globals,
      module: loaded,
      exports: loaded.exports,
      require: (id) => {
        if (Object.hasOwn(mocks, id)) return mocks[id];
        const target = id.startsWith('@/') ? path.join(root, 'src', id.slice(2))
          : id.startsWith('.') ? path.resolve(path.dirname(file), id) : null;
        if (target) {
          if (target.endsWith('.json')) return JSON.parse(fs.readFileSync(target, 'utf8'));
          if (target.endsWith('.css')) return new Proxy({}, { get: (_, key) => key === '__esModule' ? false : String(key) });
          const candidate = [target, `${target}.ts`, `${target}.tsx`].find((name) => fs.existsSync(name) && fs.statSync(name).isFile());
          if (candidate) return load(candidate);
        }
        return createRequire(file)(id);
      },
    }, { filename: file });
    return loaded.exports;
  }
  return load(path.resolve(root, entry));
};
