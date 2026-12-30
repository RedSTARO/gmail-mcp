import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Only read this repository's fixed, public bundle resources. Never execute
// the patch, expand loader expressions or follow paths taken from config.
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('configuration only: no Host/Client entry or plugin dependencies', () => {
  assert.equal(pkg.name, '@local/gmail-mcp');
  assert.equal(pkg.engines?.dsh, undefined, 'DSH admission depends on its MCP client, not a release number');
  assert.deepEqual(pkg.dsh, { bundle: { patch: './cordis.patch.yml' } });
  assert.deepEqual(pkg.exports, { './locale/*.json': './locale/*.json', './icon': './icon.svg' });
  for (const field of ['main', 'bin', 'dependencies', 'optionalDependencies', 'peerDependencies']) {
    assert.ok(!(field in pkg), `Unexpected manifest field: ${field}`);
  }
  assert.deepEqual(pkg.scripts, { test: 'node --test' });
});

test('the single stdio row has only the approved server and arguments', () => {
  // A strict fixture is intentional: review any change to the command or
  // fields explicitly. Do not print unexpected patch content on failure.
  const expected = `- insert:
    - id: gmail-mcp
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: gmail
        transport: stdio
        command: npx
        args: ['-y', '@mcp-z/mcp-gmail']`;
  const patch = read('cordis.patch.yml').replaceAll('\r\n', '\n').trimEnd();
  assert.ok(patch === expected, 'Unexpected Gmail MCP patch; review offline before enabling.');
});

test('only configuration, display resources and documentation are distributed', () => {
  assert.deepEqual(pkg.files, ['cordis.patch.yml', 'locale/*.json', 'icon.svg', 'README.md']);
  assert.match(read('icon.svg'), /<svg\b/);
  for (const lang of ['en', 'zh']) {
    const { meta } = JSON.parse(read(`locale/${lang}.json`));
    assert.ok(meta.title && meta.description);
  }
  assert.ok(read('README.md').includes('node --test'));
});
