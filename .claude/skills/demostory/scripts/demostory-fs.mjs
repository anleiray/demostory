#!/usr/bin/env node

import {
  constants,
  lstat,
  mkdir,
  open,
  readdir,
  realpath,
  rename,
  rm,
} from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const EXIT = Object.freeze({
  INTERNAL: 1,
  INVALID_INPUT: 2,
  UNSAFE_PATH: 3,
  MISSING_PROJECT: 4,
  MALFORMED_PAYLOAD: 5,
  NO_NOFOLLOW: 6,
});

const MAX_SOURCE_FILES = 7;
const MAX_LIST_ROWS = 50;
const MAX_SHOW_LINES = 200;
const PAYLOAD_FIELDS = ['body', 'created_at', 'demo_name', 'model_version', 'source_files'];

class CliError extends Error {
  constructor(message, exitCode) {
    super(message);
    this.exitCode = exitCode;
  }
}

function fail(message, exitCode) {
  throw new CliError(message, exitCode);
}

function requireNoFollow() {
  if (typeof constants.O_NOFOLLOW !== 'number') {
    fail('unsupported platform: O_NOFOLLOW is unavailable', EXIT.NO_NOFOLLOW);
  }
  return constants.O_NOFOLLOW;
}

async function lstatOrNull(target) {
  try {
    return await lstat(target);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

function pathComponents(absolutePath) {
  const parsed = path.parse(absolutePath);
  const relative = absolutePath.slice(parsed.root.length);
  const parts = relative.split(path.sep).filter(Boolean);
  const result = [];
  let current = parsed.root;
  for (const part of parts) {
    current = path.join(current, part);
    result.push(current);
  }
  return result;
}

async function rejectSymlinkComponents(absolutePath, { allowMissingTail = false } = {}) {
  let missing = false;
  for (const component of pathComponents(path.resolve(absolutePath))) {
    if (missing) continue;
    const stat = await lstatOrNull(component);
    if (!stat) {
      if (allowMissingTail) {
        missing = true;
        continue;
      }
      fail(`unsafe path: missing component ${component}`, EXIT.UNSAFE_PATH);
    }
    if (stat.isSymbolicLink()) {
      fail(`unsafe path: symbolic link component ${component}`, EXIT.UNSAFE_PATH);
    }
    if (!stat.isDirectory() && component !== path.resolve(absolutePath)) {
      fail(`unsafe path: non-directory component ${component}`, EXIT.UNSAFE_PATH);
    }
  }
}

async function findRepositoryRoot() {
  const cwd = process.cwd();
  let current = cwd;
  while (true) {
    const marker = path.join(current, '.git');
    const stat = await lstatOrNull(marker);
    if (stat) {
      if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) {
        fail('unsafe repository marker: .git must be a regular file or directory', EXIT.UNSAFE_PATH);
      }
      const physicalRoot = await realpath(current);
      const relativeCwd = path.relative(physicalRoot, cwd);
      if (relativeCwd === '..' || relativeCwd.startsWith(`..${path.sep}`)) {
        fail('unsafe workspace: current directory is outside the repository root', EXIT.UNSAFE_PATH);
      }
      await rejectSymlinkComponents(cwd);
      return physicalRoot;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      fail('invalid workspace: no .git repository found', EXIT.INVALID_INPUT);
    }
    current = parent;
  }
}

function assertInside(root, candidate) {
  const relative = path.relative(root, candidate);
  if (relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))) {
    return;
  }
  fail(`unsafe path: ${candidate} is outside ${root}`, EXIT.UNSAFE_PATH);
}

function validateSlug(slug) {
  if (typeof slug !== 'string' || slug.length === 0) {
    fail('invalid slug: expected a non-empty string', EXIT.INVALID_INPUT);
  }
  if (
    path.isAbsolute(slug)
    || slug.includes('/')
    || slug.includes('\\')
    || slug.includes('..')
    || /[\0-\x1f\x7f]/u.test(slug)
  ) {
    fail('invalid slug: path separators, traversal, NUL, and control characters are forbidden', EXIT.INVALID_INPUT);
  }
  return slug;
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (!['write', 'list', 'show'].includes(command)) {
    fail('usage: demostory-fs.mjs write --slug <slug> | list | show --slug <slug>', EXIT.INVALID_INPUT);
  }
  if (command === 'list') {
    if (rest.length !== 0) fail('list does not accept arguments', EXIT.INVALID_INPUT);
    return { command };
  }
  if (rest.length !== 2 || rest[0] !== '--slug') {
    fail(`${command} requires exactly --slug <slug>`, EXIT.INVALID_INPUT);
  }
  return { command, slug: validateSlug(rest[1]) };
}

async function ensureDirectoryNoFollow(directory, root) {
  assertInside(root, directory);
  await rejectSymlinkComponents(directory, { allowMissingTail: true });
  await mkdir(directory, { recursive: true, mode: 0o755 });
  await rejectSymlinkComponents(directory);
  const physical = await realpath(directory);
  assertInside(root, physical);
  const stat = await lstat(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    fail(`unsafe path: expected a real directory at ${directory}`, EXIT.UNSAFE_PATH);
  }
  return physical;
}

async function storageContext({ create = false } = {}) {
  const repoRoot = await findRepositoryRoot();
  const storageRoot = path.join(repoRoot, '.demostory', 'projects');
  if (create) {
    await ensureDirectoryNoFollow(storageRoot, repoRoot);
  } else {
    await rejectSymlinkComponents(storageRoot, { allowMissingTail: true });
    const stat = await lstatOrNull(storageRoot);
    if (!stat) return { repoRoot, storageRoot, exists: false };
    await rejectSymlinkComponents(storageRoot);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      fail('unsafe path: projects storage is not a real directory', EXIT.UNSAFE_PATH);
    }
    const physical = await realpath(storageRoot);
    assertInside(repoRoot, physical);
  }
  return { repoRoot, storageRoot, exists: true };
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

function validatePayload(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('malformed payload: expected one JSON object', EXIT.MALFORMED_PAYLOAD);
  }
  const keys = Object.keys(value).sort();
  if (keys.length !== PAYLOAD_FIELDS.length || keys.some((key, index) => key !== PAYLOAD_FIELDS[index])) {
    fail(`malformed payload: exact fields required: ${PAYLOAD_FIELDS.join(', ')}`, EXIT.MALFORMED_PAYLOAD);
  }
  for (const key of ['demo_name', 'created_at', 'model_version', 'body']) {
    if (typeof value[key] !== 'string') {
      fail(`malformed payload: ${key} must be a string`, EXIT.MALFORMED_PAYLOAD);
    }
  }
  if (!Array.isArray(value.source_files) || value.source_files.length > MAX_SOURCE_FILES) {
    fail(`malformed payload: source_files must contain at most ${MAX_SOURCE_FILES} entries`, EXIT.MALFORMED_PAYLOAD);
  }
  for (const [index, source] of value.source_files.entries()) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      fail(`malformed payload: source_files[${index}] must be an object`, EXIT.MALFORMED_PAYLOAD);
    }
    const sourceKeys = Object.keys(source).sort();
    if (sourceKeys.length !== 2 || sourceKeys[0] !== 'hits' || sourceKeys[1] !== 'path') {
      fail(`malformed payload: source_files[${index}] requires exact fields path and hits`, EXIT.MALFORMED_PAYLOAD);
    }
    if (typeof source.path !== 'string' || !Number.isSafeInteger(source.hits) || source.hits < 0) {
      fail(`malformed payload: source_files[${index}] requires string path and non-negative integer hits`, EXIT.MALFORMED_PAYLOAD);
    }
  }
  return value;
}

function yamlString(value) {
  return JSON.stringify(value);
}

function serializeStory(payload) {
  const sources = payload.source_files.length === 0
    ? 'source_files: []'
    : `source_files:\n${payload.source_files
      .map((source) => `  - path: ${yamlString(source.path)}\n    hits: ${source.hits}`)
      .join('\n')}`;
  const body = payload.body.endsWith('\n') ? payload.body : `${payload.body}\n`;
  return [
    '---',
    `demo_name: ${yamlString(payload.demo_name)}`,
    `created_at: ${yamlString(payload.created_at)}`,
    `model_version: ${yamlString(payload.model_version)}`,
    sources,
    '---',
    body,
  ].join('\n');
}

async function openNoFollow(file, flags = constants.O_RDONLY) {
  const handle = await open(file, flags | requireNoFollow());
  const stat = await handle.stat();
  if (!stat.isFile()) {
    await handle.close();
    fail(`unsafe path: expected a regular file at ${file}`, EXIT.UNSAFE_PATH);
  }
  return handle;
}

const MAX_SLUG_SUFFIX = 1000;

// Never overwrite: if the requested slug is taken, pick the next free
// `<slug>-<n>` (n starts at 2) so names stay clean without timestamps.
async function resolveAvailableSlug(storageRoot, slug) {
  for (let n = 1; n <= MAX_SLUG_SUFFIX; n += 1) {
    const candidate = n === 1 ? slug : `${slug}-${n}`;
    validateSlug(candidate);
    const candidateStory = path.join(storageRoot, candidate, 'story.md');
    if (!(await lstatOrNull(candidateStory))) return candidate;
  }
  fail(`too many projects named ${slug}: exhausted ${MAX_SLUG_SUFFIX} suffixes`, EXIT.INVALID_INPUT);
}

async function commandWrite(requestedSlug) {
  const { storageRoot } = await storageContext({ create: true });
  const slug = await resolveAvailableSlug(storageRoot, requestedSlug);
  const projectDir = path.join(storageRoot, slug);
  assertInside(storageRoot, projectDir);
  await ensureDirectoryNoFollow(projectDir, storageRoot);

  const storyPath = path.join(projectDir, 'story.md');
  if (await lstatOrNull(storyPath)) {
    fail(`project already exists: ${slug}`, EXIT.INVALID_INPUT);
  }

  let payload;
  try {
    payload = validatePayload(JSON.parse(await readStdin()));
  } catch (error) {
    if (error instanceof CliError) throw error;
    fail(`malformed payload: ${error.message}`, EXIT.MALFORMED_PAYLOAD);
  }

  const physicalParent = await realpath(projectDir);
  assertInside(await realpath(storageRoot), physicalParent);
  const temporaryPath = path.join(projectDir, `.story.${process.pid}.${Date.now()}.tmp`);
  let handle;
  try {
    handle = await openNoFollow(
      temporaryPath,
      constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL,
    );
    await handle.writeFile(serializeStory(payload), { encoding: 'utf8' });
    await handle.sync();
    await handle.close();
    handle = undefined;

    await rejectSymlinkComponents(projectDir);
    assertInside(await realpath(storageRoot), await realpath(projectDir));
    if (await lstatOrNull(storyPath)) {
      fail(`project already exists: ${slug}`, EXIT.INVALID_INPUT);
    }
    await rename(temporaryPath, storyPath);
    const storyHandle = await openNoFollow(storyPath);
    await storyHandle.close();
  } finally {
    if (handle) await handle.close().catch(() => {});
    await rm(temporaryPath, { force: true }).catch(() => {});
  }
  process.stdout.write(`${JSON.stringify({ slug, path: `.demostory/projects/${slug}/story.md` })}\n`);
}

async function readStoryNoFollow(storyPath, storageRoot) {
  const projectDir = path.dirname(storyPath);
  await rejectSymlinkComponents(projectDir);
  assertInside(await realpath(storageRoot), await realpath(projectDir));
  let handle;
  try {
    handle = await openNoFollow(storyPath);
    return await handle.readFile({ encoding: 'utf8' });
  } catch (error) {
    if (error?.code === 'ELOOP') fail(`unsafe path: symbolic link story ${storyPath}`, EXIT.UNSAFE_PATH);
    throw error;
  } finally {
    if (handle) await handle.close();
  }
}

function parseQuotedYamlScalar(line, key) {
  const prefix = `${key}: `;
  if (!line.startsWith(prefix)) throw new Error(`missing ${key}`);
  const value = JSON.parse(line.slice(prefix.length));
  if (typeof value !== 'string') throw new Error(`${key} is not a string`);
  return value;
}

function parseStoryMetadata(contents) {
  const lines = contents.split(/\r?\n/u);
  if (lines[0] !== '---') throw new Error('frontmatter does not start with ---');
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error('frontmatter does not end with ---');
  const frontmatter = lines.slice(1, end);
  return {
    demo_name: parseQuotedYamlScalar(frontmatter[0] ?? '', 'demo_name'),
    created_at: parseQuotedYamlScalar(frontmatter[1] ?? '', 'created_at'),
    model_version: parseQuotedYamlScalar(frontmatter[2] ?? '', 'model_version'),
  };
}

async function countRegularFiles(directory) {
  let count = 0;
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const child = path.join(directory, entry.name);
    const stat = await lstat(child);
    if (stat.isSymbolicLink()) continue;
    if (stat.isFile()) count += 1;
    if (stat.isDirectory()) count += await countRegularFiles(child);
  }
  return count;
}

async function commandList() {
  const { storageRoot, exists } = await storageContext();
  if (!exists) {
    process.stdout.write(`${JSON.stringify({ projects: [], omitted_count: 0, warnings: [] })}\n`);
    return;
  }
  const projects = [];
  const warnings = [];
  for (const entry of await readdir(storageRoot, { withFileTypes: true })) {
    const projectDir = path.join(storageRoot, entry.name);
    const projectStat = await lstat(projectDir);
    if (!entry.isDirectory() || projectStat.isSymbolicLink()) continue;
    const storyPath = path.join(projectDir, 'story.md');
    try {
      const contents = await readStoryNoFollow(storyPath, storageRoot);
      const metadata = parseStoryMetadata(contents);
      projects.push({
        slug: entry.name,
        ...metadata,
        file_count: await countRegularFiles(projectDir),
      });
    } catch (error) {
      warnings.push({ slug: entry.name, message: error.message });
    }
  }
  projects.sort((left, right) => right.created_at.localeCompare(left.created_at));
  const visible = projects.slice(0, MAX_LIST_ROWS);
  process.stdout.write(`${JSON.stringify({
    projects: visible,
    omitted_count: projects.length - visible.length,
    warnings,
  })}\n`);
}

async function commandShow(slug) {
  const { storageRoot, exists } = await storageContext();
  if (!exists) fail(`project not found: ${slug}`, EXIT.MISSING_PROJECT);
  const projectDir = path.join(storageRoot, slug);
  const projectStat = await lstatOrNull(projectDir);
  if (!projectStat) fail(`project not found: ${slug}`, EXIT.MISSING_PROJECT);
  if (projectStat.isSymbolicLink() || !projectStat.isDirectory()) {
    fail(`unsafe path: project is not a real directory: ${slug}`, EXIT.UNSAFE_PATH);
  }
  const storyPath = path.join(projectDir, 'story.md');
  if (!(await lstatOrNull(storyPath))) fail(`project not found: ${slug}`, EXIT.MISSING_PROJECT);
  const contents = await readStoryNoFollow(storyPath, storageRoot);
  const lines = contents.match(/[^\n]*\n|[^\n]+$/gu) ?? [];
  process.stdout.write(lines.slice(0, MAX_SHOW_LINES).join(''));
  const omitted = Math.max(0, lines.length - MAX_SHOW_LINES);
  if (omitted > 0) process.stderr.write(`omitted_lines=${omitted}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  requireNoFollow();
  if (args.command === 'write') await commandWrite(args.slug);
  if (args.command === 'list') await commandList();
  if (args.command === 'show') await commandShow(args.slug);
}

main().catch((error) => {
  const exitCode = error instanceof CliError ? error.exitCode : EXIT.INTERNAL;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = exitCode;
});
