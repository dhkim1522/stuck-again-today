import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';

const shaPattern = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const featureRecord = /^handoff\/features\/[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const visualApprovals = 'docs/design-system/visual-approvals.json';
const uiEvidence = 'handoff/ui-evidence/';
const uiExceptions = `${uiEvidence}approved-exceptions.json`;
const utf8 = new TextDecoder('utf-8', { fatal: true });

function git(...args) {
  return execFileSync('git', ['--no-replace-objects', ...args], { maxBuffer: 16 * 1024 * 1024 });
}

function readCommit(sha) {
  if (!shaPattern.test(sha ?? '') || git('rev-parse', '--verify', `${sha}^{commit}`).toString().trim() !== sha) {
    throw new Error('CI scope requires exact base and head commit IDs.');
  }
  return sha;
}

function changedEntries(base, head) {
  const fields = utf8.decode(git('diff', '--no-ext-diff', '--no-textconv', '--raw', '--no-abbrev', '-z',
    '--find-renames', '--find-copies', base, head, '--')).split('\0');
  fields.pop();
  const entries = [];
  for (let i = 0; i < fields.length;) {
    const metadata = /^:([0-7]{6}) ([0-7]{6}) ([0-9a-f]+) ([0-9a-f]+) ([ACDMRT]\d*)$/.exec(fields[i++]);
    if (!metadata || !fields[i]) throw new Error('Cannot classify the Git diff.');
    const [, oldMode, newMode, oldId, newId, status] = metadata;
    const oldPath = fields[i++];
    const newPath = /^[RC]/.test(status) ? fields[i++] : oldPath;
    if (!newPath) throw new Error('Cannot classify both paths of a Git rename or copy.');
    if (oldMode !== '000000') entries.push({ path: oldPath, mode: oldMode, id: oldId });
    if (newMode !== '000000') entries.push({ path: newPath, mode: newMode, id: newId });
  }
  return entries;
}

const isRecordPath = path => path === 'HANDOFF.md' || path.match(featureRecord)?.[0] === path;

function isMarkdownRecord({ path, mode, id }) {
  if (!isRecordPath(path) || mode !== '100644') return false;
  return !utf8.decode(git('cat-file', 'blob', id)).includes('\0');
}

const artProvenance = 'tests/fixtures/art/provenance.json';

function referencesRecord(commit, records) {
  const paths = utf8.decode(git('ls-tree', '-r', '--name-only', '-z', commit, '--', visualApprovals, uiEvidence, artProvenance))
    .split('\0').filter(path => path === visualApprovals || path === artProvenance ||
      path.startsWith(uiEvidence) && path.endsWith('.json'));
  return paths.some(path => {
    const data = JSON.parse(utf8.decode(git('show', `${commit}:${path}`)));
    const items = path === visualApprovals ? data?.approvals : path === uiExceptions || path === artProvenance ? data
      : data?.actions;
    if (!Array.isArray(items)) throw new Error(`Cannot classify references in ${path}.`);
    // Treat bare filenames and relative paths as references too. This covers notes inside free-form approval reasons.
    const values = JSON.stringify(data).replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .toLowerCase();
    return records.some(record => values.includes(record));
  });
}

const sharedConfig = [
  /^\.(?:github|githooks)\//,
  /^scripts\/policy\//,
  /^src\/edition(?:\.test)?\.ts$/,
  /^[^/]+(?:\.config\.[^/]+|config\.json)$/,
  /^wrangler[^/]*\.(?:toml|jsonc?)$/,
  /^(?:package(?:-lock)?\.json|npm-shrinkwrap\.json|\.npmrc|\.node-version|\.nvmrc|\.gitattributes)$/,
];
const accountAndDataClients = /^src\/ui\/(?:(?:Account|SaveRecords|ChapterRanking)\.tsx|(?:chapterAccount|chapterPlay|chapterRanking|chapterStore|cloud|push|socialServer)\.ts)$/;
const serverInputs = [/^(?:server\/|src\/(?:net|engine|data)\/)/, accountAndDataClients];
const databaseInputs = [
  accountAndDataClients,
  /^src\/(?:net\/|data\/time\.ts$)/,
  /^server\/(?:migrations|src\/routes)\//,
  /^server\/src\/(?:auth|crypto|http|index|push|rules|verifiedLife|webauthn)\.ts$/,
  /^server\/(?:package(?:-lock)?\.json|\.npmrc|[^/]+(?:\.config\.[^/]+|config\.json))$/,
  /^server\/wrangler[^/]*\.(?:toml|jsonc?)$/,
  /^server\/test\/(?:accountSaveMigration|recovery|verifiedLifeClaim)\.test\.ts$/,
];
const browserOrDocs = [
  /^(?:assets|public|android|ios|docs|handoff|tests|src\/(?:assets|ui))\//,
  /^(?:index\.html|src\/main\.tsx|[A-Z_]+\.md)$/,
];
const matchesAny = (path, patterns) => patterns.some(pattern => pattern.test(path));
const roadmapTool = 'scripts/roadmap-next.mjs';
const roadmapTests = 'src/tools/roadmap-next.test.ts';
// Only the roadmap tool and the policy scripts read this plan. Its tests use fixtures, and the policy tests always run.
const roadmapPlan = 'ROADMAP.md';
// Notes and their pictures that no test, build or check reads. Tests that read docs keep their folders out of this list;
// tests/policy-ci-scope.test.mjs fails when a test or app file starts reading a light document.
const testedDocs = /^(?:docs\/(?:design-system|pixel|art|screens)\/|handoff\/ui-evidence\/|ROADMAP\.md$)/;
export const isLightDoc = path => !testedDocs.test(path) &&
  (/^(?:docs|handoff)\/(?:[^/]+\/)*[^/]+\.(?:md|png|webp|jpe?g|svg|gif)$/.test(path) || /^[A-Z_]+\.md$/.test(path));
// Player interface files that neither the server nor the game rules import.
const interfaceOnly = [/^(?:assets|public|src\/assets)\//, /^src\/ui\//, /^tests\/ui-[^/]+$/, /^(?:index\.html|src\/main\.tsx)$/];
const isInterfaceOnly = path => !accountAndDataClients.test(path) && matchesAny(path, interfaceOnly);

// Wider runs for the newer workflow. Older workflows ignore these values and keep using the flags above.
function testPlan(entries, light) {
  if (light) return { app_tests: 'none', design: 'none', server_checks: false };
  const paths = entries.map(entry => entry.path);
  const regularFiles = entries.every(({ mode }) => mode === '100644' || mode === '100755');
  if (!paths.length || !regularFiles ||
    paths.some(path => path !== visualApprovals && !isInterfaceOnly(path) && !isLightDoc(path))) {
    return { app_tests: 'full', design: 'full', server_checks: true };
  }
  return paths.some(isInterfaceOnly)
    ? { app_tests: 'related', design: 'full', server_checks: false }
    : { app_tests: 'related', design: 'tests', server_checks: false };
}

export function classifyChanges(baseSha, headSha, { maintenance = false } = {}) {
  const base = readCommit(baseSha);
  const head = readCommit(headSha);
  git('merge-base', '--is-ancestor', base, head);
  const entries = changedEntries(base, head);
  const paths = [...new Set(entries.map(entry => entry.path))];
  const scope = (flags, maintenanceOnly = false, roadmap = false) => maintenance
    ? { ...flags, maintenance: maintenanceOnly, roadmap_tests: roadmap,
      ...testPlan(entries, !flags.code) }
    : flags;
  const minimal = { browser: false, code: false, server_flow: false, db_permissions: false };
  if (entries.length && entries.every(isMarkdownRecord)) {
    const names = paths.map(path => basename(path).toLowerCase());
    if (!referencesRecord(base, names) && !referencesRecord(head, names)) {
      return scope(minimal);
    }
  }
  if (maintenance && entries.length && entries.every(entry =>
    entry.mode === '100644' && (isLightDoc(entry.path) || isRecordPath(entry.path) ||
      [roadmapTool, roadmapTests, roadmapPlan].includes(entry.path)))) {
    const markdown = entries.filter(entry => entry.path.endsWith('.md'));
    const documents = entries.filter(entry => isLightDoc(entry.path) || isRecordPath(entry.path));
    const names = [...new Set(documents.flatMap(entry => [entry.path.toLowerCase(), basename(entry.path).toLowerCase()]))];
    const roadmap = [roadmapTool, roadmapTests, roadmapPlan].some(path => paths.includes(path));
    const toolingPresent = !roadmap || [roadmapTool, roadmapTests].every(path =>
      git('ls-tree', head, '--', path).toString().startsWith('100644 blob '));
    if (toolingPresent && markdown.every(entry => !utf8.decode(git('cat-file', 'blob', entry.id)).includes('\0')) &&
      (!names.length || (!referencesRecord(base, names) && !referencesRecord(head, names)))) {
      return scope(minimal, true, roadmap);
    }
  }

  // A path outside known surfaces may affect any check. In particular, new config cannot reduce coverage.
  const requiresAll = !paths.length || paths.some(path =>
    matchesAny(path, sharedConfig) || (!matchesAny(path, serverInputs) && !matchesAny(path, browserOrDocs)));
  return scope({
    browser: true,
    code: true,
    server_flow: requiresAll || paths.some(path => matchesAny(path, serverInputs)),
    db_permissions: requiresAll || paths.some(path => matchesAny(path, databaseInputs)),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const scope = classifyChanges(process.argv[2] ?? process.env.BASE_SHA, process.argv[3] ?? process.env.HEAD_SHA,
      { maintenance: process.argv[4] === '--maintenance' });
    for (const [name, runs] of Object.entries(scope)) console.log(`${name}=${runs}`);
    console.error(
      scope.db_permissions
        ? 'Server tests must cover DB migrations and account isolation for this change.'
        : 'No targeted DB or account isolation change was detected.',
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
