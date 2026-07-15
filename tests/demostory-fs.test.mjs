import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const HELPER = fileURLToPath(new URL(
  '../.claude/skills/demostory/scripts/demostory-fs.mjs',
  import.meta.url,
));

const basePayload = Object.freeze({
  demo_name: '双机械臂叠衣服',
  created_at: '2026-07-13T08:00:00.000Z',
  model_version: 'claude-test',
  source_files: [{ path: 'src/demo.mjs', hits: 3 }],
  body: '## 一句话定位\n让两只机械臂像搭档一样叠好衣服\n\n## 故事弧\n测试正文\n\n## 情感钩子\n- 一次可靠的协作',
});

async function makeRepository(t) {
  const repository = await mkdtemp(path.join(tmpdir(), 'demostory-fs-test-'));
  await mkdir(path.join(repository, '.git'));
  t.after(async () => rm(repository, { recursive: true, force: true }));
  return repository;
}

function runHelper(repository, args, input = '') {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [HELPER, ...args], {
      cwd: repository,
      env: {
        PATH: process.env.PATH ?? '',
        PWD: repository,
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdout = [];
    const stderr = [];
    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (code, signal) => resolve({
      code,
      signal,
      stdout: Buffer.concat(stdout).toString('utf8'),
      stderr: Buffer.concat(stderr).toString('utf8'),
    }));
    child.stdin.end(input);
  });
}

function payload(overrides = {}) {
  return JSON.stringify({ ...basePayload, ...overrides });
}

function storyPath(repository, slug) {
  return path.join(repository, '.demostory', 'projects', slug, 'story.md');
}

function parseSerializedSourcePaths(contents) {
  return contents
    .split('\n')
    .filter((line) => line.startsWith('  - path: '))
    .map((line) => JSON.parse(line.slice('  - path: '.length)));
}

async function createSentinel(t) {
  const outside = await mkdtemp(path.join(tmpdir(), 'demostory-outside-'));
  t.after(async () => rm(outside, { recursive: true, force: true }));
  const sentinel = path.join(outside, 'sentinel.txt');
  await writeFile(sentinel, 'DO NOT CHANGE\n', { mode: 0o640 });
  const before = await stat(sentinel, { bigint: true });
  return { outside, sentinel, before };
}

async function assertSentinelUnchanged({ sentinel, before }) {
  const after = await stat(sentinel, { bigint: true });
  assert.equal(await readFile(sentinel, 'utf8'), 'DO NOT CHANGE\n');
  assert.equal(after.ino, before.ino);
  assert.equal(after.size, before.size);
  assert.equal(after.mode, before.mode);
  assert.equal(after.mtimeNs, before.mtimeNs);
}

function serializedStory({
  demoName = 'demo',
  createdAt = '2026-07-13T00:00:00.000Z',
  modelVersion = 'claude-test',
  body = '## 一句话定位\n测试\n',
} = {}) {
  return [
    '---',
    `demo_name: ${JSON.stringify(demoName)}`,
    `created_at: ${JSON.stringify(createdAt)}`,
    `model_version: ${JSON.stringify(modelVersion)}`,
    'source_files: []',
    '---',
    body,
  ].join('\n');
}

test('write creates a story; list and show return the stored project', async (t) => {
  const repository = await makeRepository(t);
  const write = await runHelper(repository, ['write', '--slug', 'folding-demo-1'], payload());
  assert.equal(write.code, 0, write.stderr);
  assert.deepEqual(JSON.parse(write.stdout), {
    slug: 'folding-demo-1',
    path: '.demostory/projects/folding-demo-1/story.md',
  });

  const contents = await readFile(storyPath(repository, 'folding-demo-1'), 'utf8');
  assert.match(contents, /^---\ndemo_name: "双机械臂叠衣服"/u);
  assert.match(contents, /## 一句话定位/u);

  const list = await runHelper(repository, ['list']);
  assert.equal(list.code, 0, list.stderr);
  const listed = JSON.parse(list.stdout);
  assert.equal(listed.projects.length, 1);
  assert.deepEqual(listed.projects[0], {
    slug: 'folding-demo-1',
    demo_name: basePayload.demo_name,
    created_at: basePayload.created_at,
    model_version: basePayload.model_version,
    file_count: 1,
  });
  assert.equal(listed.omitted_count, 0);
  assert.deepEqual(listed.warnings, []);

  const show = await runHelper(repository, ['show', '--slug', 'folding-demo-1']);
  assert.equal(show.code, 0, show.stderr);
  assert.equal(show.stdout, contents);
});

test('duplicate slug auto-increments and never overwrites the original', async (t) => {
  const repository = await makeRepository(t);
  const first = await runHelper(repository, ['write', '--slug', 'duplicate'], payload());
  assert.equal(first.code, 0, first.stderr);
  assert.equal(JSON.parse(first.stdout).slug, 'duplicate');
  const before = await readFile(storyPath(repository, 'duplicate'), 'utf8');

  const second = await runHelper(
    repository,
    ['write', '--slug', 'duplicate'],
    payload({ demo_name: 'replacement' }),
  );
  assert.equal(second.code, 0, second.stderr);
  assert.deepEqual(JSON.parse(second.stdout), {
    slug: 'duplicate-2',
    path: '.demostory/projects/duplicate-2/story.md',
  });
  // Original is untouched.
  assert.equal(await readFile(storyPath(repository, 'duplicate'), 'utf8'), before);
  assert.match(await readFile(storyPath(repository, 'duplicate-2'), 'utf8'), /"replacement"/u);

  const third = await runHelper(
    repository,
    ['write', '--slug', 'duplicate'],
    payload({ demo_name: 'third' }),
  );
  assert.equal(third.code, 0, third.stderr);
  assert.equal(JSON.parse(third.stdout).slug, 'duplicate-3');
});

test('slug traversal, absolute, empty, and control-character inputs are rejected', async (t) => {
  const repository = await makeRepository(t);
  const cases = [
    '../../etc/passwd',
    path.resolve(repository, 'absolute'),
    '',
    'bad\nslug',
  ];
  for (const slug of cases) {
    const result = await runHelper(repository, ['write', '--slug', slug], payload());
    assert.equal(result.code, 2, `slug ${JSON.stringify(slug)}: ${result.stderr}`);
  }
  const helperSource = await readFile(HELPER, 'utf8');
  assert.match(helperSource, /\\0-\\x1f/u, 'helper source must reject NUL/control characters');
  assert.equal(await lstat(path.join(repository, '.demostory')).catch(() => null), null);
});

test('symlinked project directory cannot redirect show or write outside', async (t) => {
  const repository = await makeRepository(t);
  const sentinel = await createSentinel(t);
  const projects = path.join(repository, '.demostory', 'projects');
  await mkdir(projects, { recursive: true });
  await symlink(sentinel.outside, path.join(projects, 'escape'), 'dir');

  const show = await runHelper(repository, ['show', '--slug', 'escape']);
  assert.equal(show.code, 3, show.stderr);
  const write = await runHelper(repository, ['write', '--slug', 'escape'], payload());
  assert.equal(write.code, 3, write.stderr);
  await assertSentinelUnchanged(sentinel);
});

test('symlinked story.md cannot be read and never changes outside sentinel', async (t) => {
  const repository = await makeRepository(t);
  const sentinel = await createSentinel(t);
  const project = path.join(repository, '.demostory', 'projects', 'linked-story');
  await mkdir(project, { recursive: true });
  await symlink(sentinel.sentinel, path.join(project, 'story.md'), 'file');

  const show = await runHelper(repository, ['show', '--slug', 'linked-story']);
  assert.equal(show.code, 3, show.stderr);
  assert.match(show.stderr, /unsafe path|symbolic link/u);
  await assertSentinelUnchanged(sentinel);
});

test('symlinked .demostory component fails closed without touching outside', async (t) => {
  const repository = await makeRepository(t);
  const sentinel = await createSentinel(t);
  await symlink(sentinel.outside, path.join(repository, '.demostory'), 'dir');

  const list = await runHelper(repository, ['list']);
  assert.equal(list.code, 3, list.stderr);
  const write = await runHelper(repository, ['write', '--slug', 'blocked'], payload());
  assert.equal(write.code, 3, write.stderr);
  await assertSentinelUnchanged(sentinel);
});

test('symlinked projects component fails closed without touching outside', async (t) => {
  const repository = await makeRepository(t);
  const sentinel = await createSentinel(t);
  await mkdir(path.join(repository, '.demostory'));
  await symlink(sentinel.outside, path.join(repository, '.demostory', 'projects'), 'dir');

  const list = await runHelper(repository, ['list']);
  assert.equal(list.code, 3, list.stderr);
  const write = await runHelper(repository, ['write', '--slug', 'blocked'], payload());
  assert.equal(write.code, 3, write.stderr);
  await assertSentinelUnchanged(sentinel);
});

test('source file paths round-trip YAML double-quoted edge characters', async (t) => {
  const repository = await makeRepository(t);
  const paths = [
    'src/hash#name.mjs',
    'src/colon: name.mjs',
    'src/double"quote.mjs',
    'src/back\\slash.mjs',
    'src/new\nline.mjs',
    'src/carriage\rreturn.mjs',
    'src/tab\tname.mjs',
  ];
  const source_files = paths.map((sourcePath, index) => ({ path: sourcePath, hits: index }));
  const write = await runHelper(
    repository,
    ['write', '--slug', 'yaml-edge-cases'],
    payload({ source_files }),
  );
  assert.equal(write.code, 0, write.stderr);

  const contents = await readFile(storyPath(repository, 'yaml-edge-cases'), 'utf8');
  assert.equal(contents.split('\n')[0], '---');
  assert.equal(contents.split('\n').filter((line) => line === '---').length, 2);
  assert.deepEqual(parseSerializedSourcePaths(contents), paths);
  assert.match(contents, /\\\\/u);
  assert.match(contents, /\\"/u);
  assert.match(contents, /\\n/u);
  assert.match(contents, /\\r/u);
  assert.match(contents, /\\t/u);
  assert.match(contents, /#|: /u);
});

test('list returns at most 50 rows and reports malformed stories as warnings', async (t) => {
  const repository = await makeRepository(t);
  const projects = path.join(repository, '.demostory', 'projects');
  await mkdir(projects, { recursive: true });
  for (let index = 0; index < 51; index += 1) {
    const slug = `project-${String(index).padStart(2, '0')}`;
    const directory = path.join(projects, slug);
    await mkdir(directory);
    await writeFile(path.join(directory, 'story.md'), serializedStory({
      demoName: slug,
      createdAt: `2026-07-13T08:${String(index).padStart(2, '0')}:00.000Z`,
    }));
  }
  const malformed = path.join(projects, 'malformed');
  await mkdir(malformed);
  await writeFile(path.join(malformed, 'story.md'), 'not frontmatter\n');

  const result = await runHelper(repository, ['list']);
  assert.equal(result.code, 0, result.stderr);
  const list = JSON.parse(result.stdout);
  assert.equal(list.projects.length, 50);
  assert.equal(list.omitted_count, 1);
  assert.equal(list.projects[0].slug, 'project-50');
  assert.deepEqual(list.warnings.map((warning) => warning.slug), ['malformed']);
});

test('show emits at most 200 lines and reports the omitted count', async (t) => {
  const repository = await makeRepository(t);
  const target = storyPath(repository, 'long-story');
  await mkdir(path.dirname(target), { recursive: true });
  const lines = Array.from({ length: 205 }, (_, index) => `line-${index + 1}`);
  await writeFile(target, `${lines.join('\n')}\n`);

  const result = await runHelper(repository, ['show', '--slug', 'long-story']);
  assert.equal(result.code, 0, result.stderr);
  assert.deepEqual(result.stdout.trimEnd().split('\n'), lines.slice(0, 200));
  assert.equal(result.stderr, 'omitted_lines=5\n');
});
