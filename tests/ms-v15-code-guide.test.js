'use strict';
// ms-template-v15: course.config.js code.walkthrough 'guide' (dark highlighted code + line-by-line guide dialog) and
// code.examplesPage (a "Code examples" page). Off by default: the 'list' layout from ms-template-v3 stays the default.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'content', 'study-spa', 'index.html'), 'utf8');
function fnSource(name) {
  const start = html.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' missing');
  let i = html.indexOf('{', start), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(start, i + 1);
}
const constLine = (name) => { const m = html.match(new RegExp('const ' + name + ' = [^\\n]*')); assert.ok(m, name); return m[0]; };
const ctx = vm.createContext({});
vm.runInContext([fnSource('sbEscHtml'), fnSource('sbInlineCode'), fnSource('codeExplainItems'), constLine('CW_PY_KEYWORDS'), constLine('CW_PY_BUILTINS'),
  fnSource('cwHighlightPython'), fnSource('cwExplainByLine'), 'this.api = { cwHighlightPython, cwExplainByLine };'].join('\n'), ctx);
const { cwHighlightPython, cwExplainByLine } = ctx.api;

test('Python highlighter colours tokens and escapes HTML', () => {
  const out = cwHighlightPython('from x import y  # note <b>\nprint("a<b>", 42)');
  assert.match(out, /<span class="py-k">from<\/span>/);
  assert.match(out, /<span class="py-c"># note &lt;b&gt;<\/span>/);
  assert.match(out, /<span class="py-s">&quot;a&lt;b&gt;&quot;<\/span>/);
  assert.match(out, /<span class="py-b">print<\/span>/);
  assert.match(out, /<span class="py-n">42<\/span>/);
  assert.doesNotMatch(out, /<b>/);
  // An unterminated string stops at the end of its line instead of swallowing the rest of the sample.
  assert.match(cwHighlightPython('x = "open\ny = 1'), /<span class="py-n">1<\/span>/);
});

test('explanations map to lines: strings in order, {line, text} by number', () => {
  assert.deepEqual([...cwExplainByLine({ codeExplain: ['a', 'b'] }, 3)], ['a', 'b', '']);
  assert.deepEqual([...cwExplainByLine({ codeExplain: [{ line: 3, text: 'c' }, { line: 1, text: 'a' }] }, 3)], ['a', '', 'c']);
});

test('guide dialog and examples page are wired and accessible', () => {
  assert.match(html, /<div id="cw-dialog" class="cw-dialog" hidden>/);
  assert.match(html, /role="dialog" aria-modal="true" aria-labelledby="cw-title"/);
  assert.match(html, /aria-label="Close the line-by-line guide"/);
  assert.match(html, /id="cw-explain" aria-live="polite"/);
  assert.match(html, /<a href="#" id="nav-codeExamples" hidden /);
  assert.match(html, /<div id="page-codeExamples" class="page">/);
  assert.match(fnSource('topicCodeHtml'), /cwGuideMode\(\)\) return cwTopicCodeHtml\(t, id, label\);/);
  assert.match(fnSource('cwSetup'), /link\.hidden = !on/);
  assert.match(fnSource('cwSetup'), /pg\.remove\(\)/, 'the page is removed when the course does not turn it on');
  assert.match(html, /if \(id === 'codeExamples'\) ceInit\(\);/);
  assert.match(fnSource('cwClose'), /returnFocus/, 'focus goes back to the button that opened the guide');
});

test('build exposes only the two code settings, with safe defaults', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'build-content.js'), 'utf8');
  assert.match(src, /code: codePublic\(\),/);
  assert.match(src, /walkthrough: c\.walkthrough === 'guide' \? 'guide' : 'list', examplesPage: !!c\.examplesPage/);
});
