const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the renderer's actual JSON actions without booting Wails.
const app = fs.readFileSync(path.join(__dirname, '../frontend/dist/app.js'), 'utf8');
const start = app.indexOf('function jsonParseInput()');
const end = app.indexOf('\n}', app.indexOf('function jsonRun(action)')) + 2;
assert.ok(start >= 0 && end > start);
function run(action, raw, { indent = '2', sort = false } = {}) {
  const elements = { 'json-in': { value: raw }, 'json-out': { value: 'previous' } };
  const context = vm.createContext({
    document: {
      getElementById: id => elements[id],
      querySelector: selector => selector.includes('button')
        ? { textContent: indent }
        : { classList: { contains: () => sort } },
    },
    toast() {},
    updatePaneMeta() {},
  });
  vm.runInContext(app.slice(start, end), context);
  context.jsonRun(action);
  return elements['json-out'].value;
}

const numbers = '{"b":9007199254740993,"a":9007199254740992,"q":"9007199254740993","arr":[9223372036854775807,-0,1.2300,1e400]}';
test('minify keeps exact number and string tokens', () => {
  assert.equal(run('minify', '  \n' + numbers + '\t'), numbers);
});
test('format keeps exact tokens at all supported indentation widths', () => {
  for (const [label, whitespace] of [['2', '  '], ['4', '    '], ['Tab', '\t']]) {
    const formatted = run('format', numbers, { indent: label });
    assert.ok(formatted.startsWith('{\n' + whitespace + '"b": '));
    assert.equal(run('minify', formatted), numbers);
  }
});
test('sorting preserves duplicate keys, prototype-like keys, numbers and raw escapes', () => {
  const raw = "{\"z\":{\"b\":2,\"a\":1},\"__proto__\":9007199254740993,\"\\u0061\":1,\"a\":2,\"msg\":\"a : , [ ] \\\" \\\\\"}";
  const sorted = run('minify', run('format', raw, { sort: true }));
  assert.equal(sorted, "{\"__proto__\":9007199254740993,\"\\u0061\":1,\"a\":2,\"msg\":\"a : , [ ] \\\" \\\\\",\"z\":{\"a\":1,\"b\":2}}");
});
test('scalar, empty containers, nested arrays and invalid syntax', () => {
  assert.equal(run('format', '  9007199254740993  '), '9007199254740993');
  assert.equal(run('minify', ' [ { }, [ ], [ true, false, null ] ] '), '[{},[],[true,false,null]]');
  for (const action of ['format', 'minify']) {
    assert.equal(run(action, '{"bad":01}'), 'previous');
    assert.equal(run(action, '{"bad":1,}'), 'previous');
  }
});
