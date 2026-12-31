import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { mainReuse, mergePullRequest, recoverCi, validatePrEvidence, verifyDeployment, verifyMainPush } from '../scripts/policy/remote.mjs';

const base = 'a'.repeat(40);
const head = 'b'.repeat(40);
const merged = 'c'.repeat(40);
const handoff = 'handoff/features/example.md';
const repo = 'owner/game';
const evidence = `## 검수 결과\n\n- npm test 통과\n\n## 인수인계\n\n[기능 인수인계](${handoff})\n`;
const workflow = '.github/workflows/policy.yml';
const designWorkflow = '.github/workflows/design.yml';
const manifestPath = '.github/workflow-transitions.json';
const older = 'd'.repeat(40);
const priorHead = 'e'.repeat(40);
const originalBlobs = { policy: '1'.repeat(40), design: '2'.repeat(40) };
const nextBlobs = { policy: '3'.repeat(40), design: '4'.repeat(40) };

const jobs = (...names) => [{ jobs: names.map(name => ({ name, conclusion: 'success' })) }];
const runsPath = (event, sha) => `actions/runs?event=${event}&head_sha=${sha}&per_page=100`;
const jobsPath = (id, attempt = 1) => `actions/runs/${id}/attempts/${attempt}/jobs?per_page=100`;

function recordWorkflows(api, sha, ...filenames) {
  const githubTree = '1'.repeat(39) + sha[0];
  const workflowsTree = '2'.repeat(39) + sha[0];
  api.routes.set(`git/trees/${sha}`, { tree: [{ path: '.github', type: 'tree', sha: githubTree }] });
  api.routes.set(`git/trees/${githubTree}`, { tree: [{ path: 'workflows', type: 'tree', sha: workflowsTree }] });
  const entries = filenames.map(file => {
    const { path, sha: blob, mode = '100644' } = typeof file === 'string'
      ? { path: file, sha: originalBlobs[file.split('.')[0]] }
      : file;
    return { path, sha: blob, mode, type: 'blob' };
  });
  api.routes.set(`git/trees/${workflowsTree}`, { tree: entries });
}

function manifestContent(transitions) {
  transitions = transitions.map(approval => ['ci-v4', 'ci-v5'].includes(approval.contract)
    ? { ...approval, contract: 'ci-v3', verification: approval.contract } : approval);
  return JSON.stringify({ version: 1, transitions });
}

function recordManifestAt(api, tree, sha, content) {
  const githubEntries = api.routes.get(`git/trees/${"1".repeat(39) + tree[0]}`).tree;
  githubEntries.push({ path: 'workflow-transitions.json', type: 'blob', mode: '100644', sha });
  api.routes.set(`git/blobs/${sha}`, { encoding: 'base64', content: Buffer.from(content).toString('base64') });
}

function recordManifest(api, tree, ...transitions) {
  const content = manifestContent(transitions);
  recordManifestAt(api, tree, createHash('sha1').update(content).digest('hex'), content);
}

function fixture({ deployed = false } = {}) {
  const api = { repo, calls: [], routes: new Map(), main: deployed ? merged : base, parents: [base, head], status: '' };
  const pr = { number: 10, state: deployed ? 'closed' : 'open', draft: false,
    mergeable: true, merged: deployed, merged_at: deployed ? '2026-12-15T00:00:00Z' : null,
    merge_commit_sha: deployed ? merged : null, changed_files: 2, body: evidence,
    head: { sha: head }, base: { ref: 'main', repo: { full_name: repo } } };
  const prRun = { id: 10, run_attempt: 1, head_sha: head, event: 'pull_request', path: `${workflow}@refs/pull/10/merge`,
    repository: { full_name: repo }, display_title: 'Policy PR #10', status: 'completed', conclusion: 'success' };
  const pushRun = { id: 20, run_attempt: 1, head_sha: merged, event: 'push', path: `${workflow}@refs/heads/main`,
    repository: { full_name: repo }, head_branch: 'main', status: 'completed', conclusion: 'success' };
  const commit = () => ({ sha: merged, parents: api.parents.map(sha => ({ sha })), commit: { tree: { sha: merged } } });
  api.routes.set('git/ref/heads/main', () => ({ object: { sha: api.main } }));
  api.routes.set(`git/commits/${base}`, { tree: { sha: base } });
  api.routes.set(`git/commits/${head}`, { tree: { sha: merged } });
  api.routes.set(`git/trees/${base}`, { tree: [] });
  recordWorkflows(api, merged, 'policy.yml');
  api.routes.set('pulls/10', pr);
  api.routes.set('pulls/10/files?per_page=100', [{ filename: workflow, status: 'added' }, { filename: handoff, status: 'added' }]);
  api.routes.set(`compare/${base}...${head}?per_page=1`, { status: 'ahead', merge_base_commit: { sha: base } });
  api.routes.set(`actions/runs?event=pull_request&head_sha=${head}&per_page=100`, [{ workflow_runs: [prRun] }]);
  api.routes.set('actions/runs/10/attempts/1/jobs?per_page=100', jobs(`Policy #10 ${base} ${head}`, 'Repository tests'));
  api.routes.set(`commits/${merged}`, commit);
  api.routes.set(`commits/${merged}/pulls?per_page=100`, deployed ? [pr] : []);
  api.routes.set(`actions/runs?event=push&head_sha=${merged}&per_page=100`, [{ workflow_runs: [pushRun] }]);
  api.routes.set('actions/runs/20/attempts/1/jobs?per_page=100', jobs('Main merge provenance', 'Repository tests'));
  api.get = api.pages = path => {
    assert.ok(api.routes.has(path), path);
    const value = api.routes.get(path);
    return typeof value === 'function' ? value() : value;
  };
  api.merge = (number, sha) => {
    api.calls.push([number, sha]);
    return { merged: true, sha: merged };
  };
  api.git = name => ({ status: api.status, 'rev-parse': merged, 'ls-files': 'H package.json' })[name];
  return { api, pr, prRun, pushRun };
}

function designFixture({ deployed = false, installed = false } = {}) {
  const { api, pr, prRun, pushRun } = fixture({ deployed });
  const changed = api.routes.get('pulls/10/files?per_page=100');
  changed[0] = { filename: installed ? 'src/ui/Example.tsx' : designWorkflow, status: installed ? 'modified' : 'added' };

  // 이번 PR의 기준 main은 설치 이전의 정책 병합 또는 디자인 검사 도입 병합이다.
  const priorPr = {
    ...pr, number: 9, state: 'closed', merged: true, merged_at: '2026-12-15T00:00:00Z',
    merge_commit_sha: base, head: { sha: priorHead },
  };
  const priorPrRun = { ...prRun, id: 9, head_sha: priorHead, display_title: 'Policy PR #9' };
  const priorPush = { ...pushRun, id: 19, head_sha: base };
  api.routes.set(`commits/${base}`, {
    sha: base, parents: [{ sha: older }, { sha: priorHead }], commit: { tree: { sha: base } },
  });
  api.routes.set(`git/commits/${older}`, { tree: { sha: older } });
  api.routes.set(`git/commits/${priorHead}`, { tree: { sha: base } });
  if (installed) recordWorkflows(api, older, 'policy.yml');
  else api.routes.set(`git/trees/${older}`, { tree: [] });
  recordWorkflows(api, base, ...(installed ? ['policy.yml', 'design.yml'] : ['policy.yml']));
  recordWorkflows(api, merged, 'policy.yml', 'design.yml');
  api.routes.set(`commits/${base}/pulls?per_page=100`, [priorPr]);
  api.routes.set('pulls/9', priorPr);
  api.routes.set('pulls/9/files?per_page=100', [
    { filename: installed ? designWorkflow : workflow, status: 'added' },
    { filename: handoff, status: 'added' },
  ]);
  api.routes.set(`compare/${older}...${priorHead}?per_page=1`, { status: 'ahead', merge_base_commit: { sha: older } });
  const priorPrRuns = [priorPrRun];
  const priorPushRuns = [priorPush];
  api.routes.set(runsPath('pull_request', priorHead), [{ workflow_runs: priorPrRuns }]);
  api.routes.set(jobsPath(priorPrRun.id), jobs(`Policy #9 ${older} ${priorHead}`, 'Repository tests'));
  api.routes.set(runsPath('push', base), [{ workflow_runs: priorPushRuns }]);
  api.routes.set(jobsPath(priorPush.id), jobs('Main merge provenance', 'Repository tests'));
  const previousDesignPush = { ...priorPush, id: 39, path: designWorkflow };
  if (installed) {
    priorPrRuns.push({ ...priorPrRun, id: 29, path: designWorkflow, display_title: 'Design PR #9' });
    priorPushRuns.push(previousDesignPush);
    api.routes.set(jobsPath(29), jobs(`Design #9 ${older} ${priorHead}`));
    api.routes.set(jobsPath(previousDesignPush.id), jobs(`Design main ${base}`));
  }

  const designPr = { ...prRun, id: 30, path: `${designWorkflow}@refs/pull/10/merge`, display_title: 'Design PR #10' };
  const designPush = { ...pushRun, id: 40, path: `${designWorkflow}@refs/heads/main` };
  api.routes.get(runsPath('pull_request', head))[0].workflow_runs.push(designPr);
  api.routes.get(runsPath('push', merged))[0].workflow_runs.push(designPush);
  api.routes.set(jobsPath(designPr.id), jobs(`Design #10 ${base} ${head}`));
  api.routes.set(jobsPath(designPush.id), jobs(`Design main ${merged}`));
  return { api, pr, prRun, pushRun, priorPr, changed, designPr, designPush, previousDesignPush };
}

function transitionFixture({ contract = 'ci-v2', approve = true, deployed = false } = {}) {
  const fixture = designFixture({ installed: true, deployed });
  const { api, pr, changed } = fixture;
  const approval = { from: originalBlobs, to: nextBlobs, contract };
  changed[0] = { filename: workflow, status: 'modified' };
  changed.push({ filename: designWorkflow, status: 'modified' });
  pr.changed_files++;
  recordWorkflows(api, merged, { path: 'policy.yml', sha: nextBlobs.policy }, { path: 'design.yml', sha: nextBlobs.design });
  recordManifest(api, merged, approval);
  if (approve) recordManifest(api, base, approval);
  api.routes.set('issues/10/timeline?per_page=100', []);
  return { ...fixture, approval };
}

function designSteps(compared) {
  return [
    { name: 'Evaluate trusted design scope', conclusion: 'success' },
    { name: 'Compare the player interface with the baseline', conclusion: compared ? 'success' : 'skipped' },
    { name: 'Confirm record-only design scope', conclusion: compared ? 'skipped' : 'success' },
  ];
}

function recordDesignSteps(api, run, compared) {
  api.routes.get(jobsPath(run.id, run.run_attempt))[0].jobs[0].steps = designSteps(compared);
}

function verifiedRecordFixture(contract = 'ci-v3') {
  const fixture = designFixture({ installed: true, deployed: true });
  const { api, changed, priorPr, designPr, designPush } = fixture;
  changed[0] = { filename: 'HANDOFF.md', status: 'modified' };
  const approval = { from: nextBlobs, to: originalBlobs, contract };
  recordWorkflows(api, older, 'policy.yml', 'design.yml');
  recordManifest(api, older, approval);
  recordManifest(api, base, approval);
  priorPr.changed_files = 1;
  api.routes.set('pulls/9/files?per_page=100', [{ filename: handoff, status: 'added' }]);
  api.routes.set('issues/10/timeline?per_page=100', []);
  recordDesignSteps(api, designPr, false);
  recordDesignSteps(api, designPush, true);
  return fixture;
}

const failedMain = 'd165a419637d650e6edd1663f9bc8bb61c91d629';
const recoveryHandoff = 'handoff/features/ci-main-recovery.md';
const failedRunId = 49998921571;

function recoveryFixture({ deployed = false } = {}) {
  const { api } = fixture({ deployed });
  api.repo = 'dhkim1522/stuck-again-today';
  api.main = deployed ? merged : failedMain;
  api.parents = [failedMain, head];
  const oldBlobs = { policy: '02073c190a549dc0ad9d9d6378d36ecf80929028', design: '262d08c81f72d4bc65135eb11a901349019a4d25' };
  const fixedBlobs = { ...oldBlobs, policy: '9f2b5107e90906a461688bfe68b8f56a0d6dfa40' };
  const priorApproval = { from: originalBlobs, to: oldBlobs, contract: 'ci-v4' };
  const priorManifest = '6e515452d8e932fcb11e2a9abb909cd0799cc5e2';
  for (const [sha, blobs] of [[base, originalBlobs], [failedMain, oldBlobs], [merged, fixedBlobs]]) {
    api.routes.set(`git/commits/${sha}`, { tree: { sha } });
    recordWorkflows(api, sha, { path: 'policy.yml', sha: blobs.policy }, { path: 'design.yml', sha: blobs.design });
  }
  recordManifestAt(api, base, priorManifest, manifestContent([priorApproval]));
  recordManifestAt(api, failedMain, priorManifest, manifestContent([priorApproval]));
  recordManifestAt(api, merged, '9a75fac53b5f849f47be035d292cea0d5afad239',
    manifestContent([priorApproval, { from: oldBlobs, to: fixedBlobs, contract: 'ci-v4' }]));

  const changed = [
    workflow, manifestPath, 'scripts/policy/remote.mjs', 'tests/policy-remote.test.mjs', recoveryHandoff,
  ].map(filename => ({ filename, status: filename === recoveryHandoff ? 'added' : 'modified' }));
  const previousChanges = [workflow, designWorkflow, handoff].map(filename => ({ filename, status: 'modified' }));
  const fullApp = [
    'Run application type and static checks', 'Run repository policy tests', 'Run the complete application test suite',
  ];
  const fullServer = ['Run server type and unit checks', 'Run the server flow for server and shared game code changes'];
  const successfulSteps = names => names.map(name => ({ name, conclusion: 'success' }));
  const fullChecks = [
    { name: 'Application checks', conclusion: 'success', steps: successfulSteps(fullApp) },
    { name: 'Server checks', conclusion: 'success', steps: successfulSteps(fullServer) },
  ];
  const scopedTests = (conclusion = 'success') => ({ name: 'Repository tests', conclusion,
    steps: [{ name: 'Require successful scoped tests', conclusion }] });
  const recordRuns = (event, sha, id, verificationJob, designJob, policyJobs, number) => {
    const run = { id, run_attempt: 1, head_sha: sha, event, path: workflow, head_branch: 'main',
      repository: { full_name: api.repo }, display_title: `Policy PR #${number}`, status: 'completed', conclusion: 'success' };
    const design = { ...run, id: id + 1, path: designWorkflow, display_title: `Design PR #${number}` };
    const records = [...jobs(verificationJob)[0].jobs, ...policyJobs];
    api.routes.set(runsPath(event, sha), [{ workflow_runs: [run, design] }]);
    api.routes.set(jobsPath(run.id), [{ jobs: records }]);
    api.routes.set(jobsPath(design.id), jobs(designJob));
    recordDesignSteps(api, design, true);
    api.routes.get(jobsPath(design.id))[0].jobs[0].steps.push({ name: 'Confirm maintenance design scope', conclusion: 'skipped' });
    return { run, design, records };
  };
  const recordPr = (number, prBase, prHead, merge, files, body) => {
    const isMerged = number === 312 || deployed;
    const pr = { number, state: isMerged ? 'closed' : 'open', draft: false, mergeable: true, merged: isMerged,
      merged_at: isMerged ? '2026-12-17T00:00:00Z' : null, merge_commit_sha: isMerged ? merge : null,
      changed_files: files.length, body, head: { sha: prHead, repo: { full_name: api.repo } },
      base: { ref: 'main', repo: { full_name: api.repo } } };
    api.routes.set(`pulls/${number}`, pr);
    api.routes.set(`pulls/${number}/files?per_page=100`, files);
    api.routes.set(`issues/${number}/timeline?per_page=100`, []);
    api.routes.set(`commits/${merge}/pulls?per_page=100`, isMerged ? [pr] : []);
    api.routes.set(`compare/${prBase}...${prHead}?per_page=1`, { status: 'ahead', merge_base_commit: { sha: prBase }, files });
    return pr;
  };
  recordPr(312, base, priorHead, failedMain, previousChanges, evidence);
  api.routes.set(`commits/${failedMain}`, {
    sha: failedMain, parents: [{ sha: base }, { sha: priorHead }], commit: { tree: { sha: failedMain } },
  });
  api.routes.set(`git/commits/${priorHead}`, { tree: { sha: failedMain } });
  recordRuns('pull_request', priorHead, 312, `Policy #312 ${base} ${priorHead}`, `Design #312 ${base} ${priorHead}`, [scopedTests()], 312);
  const pr = recordPr(314, failedMain, head, merged, changed, evidence.replace(handoff, recoveryHandoff));
  const pull = recordRuns('pull_request', head, 314, `Policy #314 ${failedMain} ${head}`, `Design #314 ${failedMain} ${head}`,
    [scopedTests(), ...structuredClone(fullChecks)], 314);
  const push = recordRuns('push', merged, 316, 'Main merge provenance', `Design main ${merged}`, [scopedTests(), ...fullChecks]);

  const previous = recordRuns('push', failedMain, failedRunId, 'Main merge provenance', `Design main ${failedMain}`, [
    { name: 'Repository test scope', conclusion: 'success', steps: successfulSteps(['Identify the test scope', 'Assert the repository plan is explicit']) },
    { name: 'Application checks', conclusion: 'skipped' },
    { name: 'Server checks', conclusion: 'skipped' },
    scopedTests('failure'),
  ]);
  previous.run.conclusion = 'failure';
  previous.run.run_attempt = 3;
  previous.records[0].steps = successfulSteps(['Confirm GitHub merged a verified PR']);
  api.routes.set(jobsPath(failedRunId, 3), [{ jobs: previous.records }]);
  return { api, changed, pr, pull, push, previous };
}

describe('PR 근거', () => {
  it('변경된 인수인계의 상대 링크와 같은 저장소의 절대 링크를 확인한다', () => {
    assert.doesNotThrow(() => validatePrEvidence(evidence, [handoff], repo));
    assert.doesNotThrow(() => validatePrEvidence(evidence.replace(`(${handoff})`, `(https://github.com/${repo}/blob/codex/example/${handoff})`), [handoff], repo));
  });

  it('주석뿐인 검수 결과와 다른 PR의 인수인계를 막는다', () => {
    assert.throws(() => validatePrEvidence(evidence.replace('- npm test 통과', '<!-- 결과 작성 예정 -->'), [handoff], repo), /검수 결과/);
    assert.throws(() => validatePrEvidence(evidence, ['handoff/features/other.md'], repo), /Markdown 링크/);
  });
});

describe('병합 가드', () => {
  it('첫 설치도 확인한 PR 머리 SHA를 지정해 병합한다', () => {
    const { api } = fixture();
    assert.equal(mergePullRequest(api, 10), merged);
    assert.deepEqual(api.calls, [[10, head]]);
  });

  it('다른 머리 SHA 및 다른 main 기준으로 통과한 실행을 막는다', () => {
    const { api, prRun } = fixture();
    prRun.head_sha = merged;
    assert.throws(() => mergePullRequest(api, 10), /Actions가 성공/);
    prRun.head_sha = head;
    api.routes.set('actions/runs/10/attempts/1/jobs?per_page=100', [{ jobs: [{ name: `Policy #10 ${merged} ${head}`, conclusion: 'success' }] }]);
    assert.throws(() => mergePullRequest(api, 10), /성공 기록/);
    assert.deepEqual(api.calls, []);
  });

  it('머리 커밋이 최종 조회에서 바뀌면 병합 요청을 보내지 않는다', () => {
    const { api, pr } = fixture();
    let reads = 0;
    api.routes.set('pulls/10', () => reads++ ? { ...pr, head: { sha: merged } } : pr);
    assert.throws(() => mergePullRequest(api, 10), /변경됐습니다/);
    assert.deepEqual(api.calls, []);
  });
});

describe('main 푸시와 배포 가드', () => {
  it('깨끗한 최신 main에서 PR 병합의 푸시와 테스트를 확인한다', () => {
    const { api } = fixture({ deployed: true });
    assert.doesNotThrow(() => verifyMainPush(api, base, merged));
    assert.equal(verifyDeployment(api), merged);
  });

  it('변경된 작업 트리와 최신 main이 아닌 커밋의 배포를 차단한다', () => {
    const { api } = fixture({ deployed: true });
    api.status = '?? local.txt';
    assert.throws(() => verifyDeployment(api), /깨끗한 Git 작업 트리/);
    api.status = '';
    api.main = head;
    assert.throws(() => verifyDeployment(api), /최신 원격 main/);
  });

  it('직접 푸시, 다중 커밋 푸시, 관련 PR 없는 병합 커밋을 차단한다', () => {
    const { api } = fixture({ deployed: true });
    api.parents = [base];
    assert.throws(() => verifyDeployment(api), /직접 푸시/);
    api.parents = [base, head];
    assert.throws(() => verifyMainPush(api, head, merged), /한 번의 PR 병합/);
    api.routes.set(`commits/${merged}/pulls?per_page=100`, []);
    assert.throws(() => verifyDeployment(api), /일치하는 병합 PR/);
  });

  it('검수한 PR 트리와 실제 main 트리가 다르면 배포를 차단한다', () => {
    const { api } = fixture({ deployed: true });
    api.routes.set(`git/commits/${head}`, { tree: { sha: base } });
    assert.throws(() => verifyDeployment(api), /PR 트리와 일치하지 않습니다/);
  });

  it('main push가 대기 또는 실패한 상태에서는 배포를 차단한다', () => {
    const { api, pushRun } = fixture({ deployed: true });
    pushRun.status = 'in_progress';
    assert.throws(() => verifyDeployment(api), /Actions가 성공/);
    pushRun.status = 'completed';
    pushRun.conclusion = 'failure';
    assert.throws(() => verifyDeployment(api), /Actions가 성공/);
  });
});

describe('PR #314의 일회성 CI 복구', () => {
  it('일반 병합 검사는 실패한 main을 막고 지정한 복구 검사만 머리를 고정해 병합한다', () => {
    const { api } = recoveryFixture();
    assert.throws(() => mergePullRequest(api, 314), /최신 정책 Actions가 성공/);
    assert.equal(recoverCi(api, head, { checkOnly: true }), head);
    assert.deepEqual(api.calls, []);
    assert.equal(recoverCi(api, head), merged);
    assert.deepEqual(api.calls, [[314, head]]);
  });

  it('다른 저장소, 원격 main, 머리 커밋과 승인 범위 밖의 파일을 거부한다', () => {
    const { api, changed } = recoveryFixture();
    api.repo = repo;
    assert.throws(() => recoverCi(api, head), /지정한 저장소와 원격 main/);
    api.repo = 'dhkim1522/stuck-again-today';
    api.main = merged;
    assert.throws(() => recoverCi(api, head), /지정한 저장소와 원격 main/);
    api.main = failedMain;
    assert.throws(() => recoverCi(api, base), /현재 복구 PR의 머리/);
    changed[2].filename = 'src/main.tsx';
    assert.throws(() => recoverCi(api, head), /변경 경로가 승인 범위/);
    assert.deepEqual(api.calls, []);
  });

  it('복구 결과의 파일 blob 또는 승인 파일 blob이 다르면 중단한다', () => {
    const { api } = recoveryFixture();
    const workflows = api.routes.get(`git/trees/${'2'.repeat(39)}${merged[0]}`).tree;
    const previousPolicy = workflows[0].sha;
    workflows[0].sha = nextBlobs.policy;
    assert.throws(() => recoverCi(api, head), /승인된 내용과 일치하지 않습니다/);
    workflows[0].sha = previousPolicy;
    const manifest = api.routes.get(`git/trees/${'1'.repeat(39)}${merged[0]}`).tree.find(entry => entry.path === 'workflow-transitions.json');
    api.routes.set(`git/blobs/${nextBlobs.policy}`, api.routes.get(`git/blobs/${manifest.sha}`));
    manifest.sha = nextBlobs.policy;
    assert.throws(() => recoverCi(api, head), /승인된 내용과 일치하지 않습니다/);
    assert.deepEqual(api.calls, []);
  });

  it('기준 main 실패의 최신 시도와 선행 워크플로 전환 결과를 요구한다', () => {
    const { api, previous } = recoveryFixture();
    const oldRecords = structuredClone(previous.records);
    api.routes.set(jobsPath(failedRunId, 2), [{ jobs: oldRecords }]);
    const [provenance, scope, application,, aggregate] = previous.records;
    for (const [jobOrStep, wrongConclusion] of [
      [provenance.steps[0], 'failure'], [scope.steps[0], 'skipped'], [application, 'failure'], [aggregate.steps[0], 'success'],
    ]) {
      const original = jobOrStep.conclusion;
      jobOrStep.conclusion = wrongConclusion;
      assert.throws(() => recoverCi(api, head), /테스트 집계 실패 기록/);
      jobOrStep.conclusion = original;
    }
    previous.design.conclusion = 'failure';
    assert.throws(() => recoverCi(api, head), /디자인 Actions가 성공/);
    previous.design.conclusion = 'success';
    api.routes.get(`commits/${failedMain}`).commit.tree.sha = nextBlobs.policy;
    assert.throws(() => recoverCi(api, head), /PR 트리와 일치하지 않습니다/);
    assert.deepEqual(api.calls, []);
  });

  it('복구 PR의 앱 전체 검사, 서버 흐름과 디자인 비교를 검증한다', () => {
    const { api, pull } = recoveryFixture();
    const appSuite = pull.records.find(job => job.name === 'Application checks').steps.at(-1);
    const serverFlow = pull.records.find(job => job.name === 'Server checks').steps.at(-1);
    for (const step of [appSuite, serverFlow]) {
      step.conclusion = 'skipped';
      assert.throws(() => recoverCi(api, head), /전체 앱·서버 검사/);
      step.conclusion = 'success';
    }
    const designCompare = api.routes.get(jobsPath(pull.design.id))[0].jobs[0].steps[1];
    designCompare.conclusion = 'skipped';
    assert.throws(() => recoverCi(api, head), /디자인 비교 또는 순수 기록/);
    assert.deepEqual(api.calls, []);
  });

  it('복구 병합의 푸시 근거와 main의 전체 검사 성공을 배포에 요구한다', () => {
    const { api, pr, push, previous } = recoveryFixture({ deployed: true });
    assert.doesNotThrow(() => verifyMainPush(api, failedMain, merged));
    assert.equal(verifyDeployment(api), merged);

    previous.run.conclusion = 'cancelled';
    assert.throws(() => verifyMainPush(api, failedMain, merged), /기존 정책 Actions 실패/);
    previous.run.conclusion = 'failure';
    push.records.find(job => job.name === 'Server checks').conclusion = 'skipped';
    assert.throws(() => verifyDeployment(api), /정책 작업의 성공 기록/);

    pr.number = 313;
    api.routes.set('pulls/313', pr);
    api.routes.set('pulls/313/files?per_page=100', api.routes.get('pulls/314/files?per_page=100'));
    assert.throws(() => verifyMainPush(api, failedMain, merged), /별도 PR/);
  });
});

describe('디자인 검사 가드', () => {
  it('기존 정책 이력을 유지하면서 도입 PR부터 디자인 검사를 요구한다', () => {
    const { api, designPr } = designFixture();
    const correct = designPr.path;
    designPr.path = '.github/workflows/other-design.yml';
    assert.throws(() => mergePullRequest(api, 10), /디자인 Actions가 성공/);
    designPr.path = correct;
    assert.equal(mergePullRequest(api, 10), merged);
    assert.deepEqual(api.calls, [[10, head]]);
  });

  it('최신 시도의 디자인 작업이 동일한 PR, 기준 및 머리 커밋에서 성공해야 한다', () => {
    const { api, designPr } = designFixture({ installed: true });
    designPr.display_title = 'Design PR #9';
    assert.throws(() => mergePullRequest(api, 10), /디자인 Actions가 성공/);
    designPr.display_title = 'Design PR #10';
    designPr.head_sha = older;
    assert.throws(() => mergePullRequest(api, 10), /디자인 Actions가 성공/);
    designPr.head_sha = head;
    designPr.run_attempt = 2;
    api.routes.set(jobsPath(designPr.id, 2), jobs(`Design #10 ${older} ${head}`));
    assert.throws(() => mergePullRequest(api, 10), /디자인 작업의 성공 기록/);
    api.routes.set(jobsPath(designPr.id, 2), [{ jobs: [{ name: `Design #10 ${base} ${head}`, conclusion: 'skipped' }] }]);
    assert.throws(() => mergePullRequest(api, 10), /디자인 작업의 성공 기록/);
    assert.deepEqual(api.calls, []);
  });

  it('이미 설치한 검사 워크플로의 수정, 삭제 및 이름 변경을 차단한다', () => {
    const { api, changed } = designFixture({ installed: true });
    for (const file of [
      { filename: designWorkflow, status: 'modified' },
      { filename: designWorkflow, status: 'removed' },
      { filename: '.github/workflows/replacement.yml', previous_filename: designWorkflow, status: 'renamed' },
    ]) {
      changed[0] = file;
      assert.throws(() => mergePullRequest(api, 10), /design\.yml 변경/);
    }
    assert.deepEqual(api.calls, []);
  });

  it('현재 main의 디자인 실패는 다음 병합과 후속 푸시 검증을 차단한다', () => {
    const { api, previousDesignPush } = designFixture({ installed: true });
    previousDesignPush.conclusion = 'failure';
    assert.throws(() => mergePullRequest(api, 10), /main .*디자인 Actions가 성공/);
    assert.deepEqual(api.calls, []);

    const deployed = designFixture({ deployed: true, installed: true });
    deployed.previousDesignPush.conclusion = 'failure';
    assert.throws(() => verifyMainPush(deployed.api, base, merged), /main .*디자인 Actions가 성공/);
  });

  it('도입 PR을 병합한 뒤에도 검수한 main 커밋의 디자인 성공을 확인해야 배포한다', () => {
    const { api, designPush } = designFixture({ deployed: true });
    assert.doesNotThrow(() => verifyMainPush(api, base, merged));
    designPush.head_sha = base;
    assert.throws(() => verifyDeployment(api), /main .*디자인 Actions가 성공/);
    designPush.head_sha = merged;
    api.routes.set(jobsPath(designPush.id), jobs(`Design main ${base}`));
    assert.throws(() => verifyDeployment(api), /디자인 작업의 성공 기록/);
    api.routes.set(jobsPath(designPush.id), jobs(`Design main ${merged}`));
    assert.equal(verifyDeployment(api), merged);
  });
});

describe('워크플로 전환', () => {
  it('main에 승인된 기존·신규 blob 쌍으로 검수한 뒤 병합과 이전 계약 검증을 이어간다', () => {
    const { api } = transitionFixture();
    assert.equal(mergePullRequest(api, 10), merged);
    assert.deepEqual(api.calls, [[10, head]]);

    const deployed = transitionFixture({ deployed: true });
    assert.doesNotThrow(() => verifyMainPush(deployed.api, base, merged));
    assert.equal(verifyDeployment(deployed.api), merged);
  });

  it('신규 및 기존 blob의 한쪽만 달라도 전환을 막는다', () => {
    const wrongNew = transitionFixture();
    recordWorkflows(wrongNew.api, merged, { path: 'policy.yml', sha: nextBlobs.policy }, 'design.yml');
    recordManifest(wrongNew.api, merged, wrongNew.approval);
    assert.throws(() => mergePullRequest(wrongNew.api, 10), /기준 main의 승인/);

    const wrongOld = transitionFixture();
    recordWorkflows(wrongOld.api, base, { path: 'policy.yml', sha: nextBlobs.policy }, 'design.yml');
    recordManifest(wrongOld.api, base, wrongOld.approval);
    assert.throws(() => mergePullRequest(wrongOld.api, 10), /기준 main의 승인/);
  });

  it('승인 파일이 PR에만 있거나 같은 PR이 승인 파일을 변경하면 전환을 막는다', () => {
    const { api, pr, changed } = transitionFixture({ approve: false });
    assert.throws(() => mergePullRequest(api, 10), /기준 main의 승인/);
    changed.push({ filename: manifestPath, status: 'added' });
    pr.changed_files++;
    assert.throws(() => mergePullRequest(api, 10), /별도 PR/);

    const approved = transitionFixture();
    approved.changed.push({ filename: manifestPath, status: 'modified' });
    approved.pr.changed_files++;
    assert.throws(() => mergePullRequest(approved.api, 10), /별도 PR/);
  });

  it('승인된 blob이 있어도 삭제, 이름 변경, 심볼릭 링크를 막는다', () => {
    const { api, changed, approval } = transitionFixture();
    changed[0] = { filename: workflow, status: 'removed' };
    assert.throws(() => mergePullRequest(api, 10), /policy\.yml 변경/);
    changed[0] = { filename: '.github/workflows/new.yml', status: 'renamed', previous_filename: workflow };
    assert.throws(() => mergePullRequest(api, 10), /policy\.yml 변경/);
    changed[0] = { filename: workflow, status: 'modified' };
    recordWorkflows(api, merged, { path: 'policy.yml', sha: nextBlobs.policy, mode: '120000' }, { path: 'design.yml', sha: nextBlobs.design });
    recordManifest(api, merged, approval);
    assert.throws(() => mergePullRequest(api, 10), /일반 파일/);
    assert.deepEqual(api.calls, []);
  });
});

describe('워크플로 실행 계약', () => {
  it('초안 검사 및 검토 준비 이전 전체 검사는 통과 근거로 인정하지 않는다', () => {
    const { api, prRun, designPr } = transitionFixture();
    prRun.display_title = 'Policy draft PR #10';
    assert.throws(() => mergePullRequest(api, 10), /최신 정책 Actions가 성공/);
    prRun.display_title = 'Policy PR #10';
    designPr.display_title = 'Design draft PR #10';
    assert.throws(() => mergePullRequest(api, 10), /최신 디자인 Actions가 성공/);
    designPr.display_title = 'Design PR #10';
    const ready = '2026-12-15T00:02:00Z';
    api.routes.set('issues/10/timeline?per_page=100', [
      { event: 'convert_to_draft', created_at: '2026-12-15T00:01:00Z' },
      { event: 'ready_for_review', created_at: ready },
    ]);
    prRun.created_at = '2026-12-15T00:00:00Z';
    designPr.created_at = prRun.created_at;
    assert.throws(() => mergePullRequest(api, 10), /검토 준비 이후/);
    prRun.created_at = ready;
    assert.throws(() => mergePullRequest(api, 10), /검토 준비 이후/);
    designPr.created_at = ready;
    assert.equal(mergePullRequest(api, 10), merged);
  });

  it('최근 전체 실행의 실패를 이전 성공이나 이후 본문 검사로 대신하지 않는다', () => {
    const { api, prRun, designPr } = transitionFixture({ contract: 'ci-v3' });
    recordDesignSteps(api, designPr, true);
    const failed = { ...prRun, id: 11, conclusion: 'cancelled' };
    const edit = { ...prRun, id: 12, display_title: 'Policy evidence PR #10' };
    const runs = api.routes.get(runsPath('pull_request', head))[0].workflow_runs;
    runs.push(edit, failed);
    api.routes.set(jobsPath(edit.id), jobs(`Policy #10 ${base} ${head}`));
    assert.throws(() => mergePullRequest(api, 10), /최신 정책 Actions가 성공/);
    runs.pop();
    edit.conclusion = 'failure';
    assert.throws(() => mergePullRequest(api, 10), /최신 정책 Actions가 성공/);
    edit.conclusion = 'success';
    assert.equal(mergePullRequest(api, 10), merged);
  });

  it('순수 기록은 기준판 범위 판정과 명시적 디자인 생략 단계가 모두 성공해야 한다', () => {
    const { api, designPr, designPush } = verifiedRecordFixture();
    assert.equal(verifyDeployment(api), merged);
    const job = api.routes.get(jobsPath(designPr.id))[0].jobs[0];
    job.steps[0].conclusion = 'skipped';
    assert.throws(() => verifyDeployment(api), /디자인 비교 또는 순수 기록/);
    job.steps[0].conclusion = 'success';
    recordDesignSteps(api, designPush, false);
    assert.throws(() => verifyDeployment(api), /디자인 비교 또는 순수 기록/);
  });

  it('순수 기록 성공은 워크플로 전환의 PR 및 main 디자인 비교를 대신할 수 없다', () => {
    const { api, designPr, designPush } = transitionFixture({ contract: 'ci-v3', deployed: true });
    recordDesignSteps(api, designPr, false);
    recordDesignSteps(api, designPush, false);
    assert.throws(() => verifyMainPush(api, base, merged), /디자인 비교 또는 순수 기록/);
    recordDesignSteps(api, designPr, true);
    assert.doesNotThrow(() => verifyMainPush(api, base, merged));
    assert.throws(() => verifyDeployment(api), /디자인 비교 또는 순수 기록/);
    recordDesignSteps(api, designPush, true);
    assert.equal(verifyDeployment(api), merged);
  });

  it('새 워크플로의 전환에는 테스트 집계와 전체 디자인 비교가 필요하다', () => {
    const { api, prRun, designPr } = transitionFixture({ contract: 'ci-v4' });
    recordDesignSteps(api, designPr, true);
    const design = api.routes.get(jobsPath(designPr.id))[0].jobs[0];
    const tests = api.routes.get(jobsPath(prRun.id))[0].jobs.find(job => job.name === 'Repository tests');
    const maintenance = { name: 'Confirm maintenance design scope', conclusion: 'skipped' };
    design.steps.push(maintenance);
    assert.throws(() => mergePullRequest(api, 10), /작업 결과를 확인한 기록/);
    tests.steps = [{ name: 'Require successful scoped tests', conclusion: 'success' }];
    design.steps[1].conclusion = 'skipped';
    maintenance.conclusion = 'success';
    assert.throws(() => mergePullRequest(api, 10), /디자인 비교 또는 순수 기록/);
    design.steps[1].conclusion = 'success';
    maintenance.conclusion = 'skipped';
    assert.equal(mergePullRequest(api, 10), merged);
  });

  it('새 워크플로에서는 기준 정책으로 확인된 유지보수 디자인 범위를 인정한다', () => {
    const { api, prRun, pushRun, designPr, designPush } = verifiedRecordFixture('ci-v4');
    for (const run of [prRun, pushRun]) {
      const tests = api.routes.get(jobsPath(run.id))[0].jobs.find(job => job.name === 'Repository tests');
      tests.steps = [{ name: 'Require successful scoped tests', conclusion: 'success' }];
    }
    for (const run of [designPr, designPush]) {
      api.routes.get(jobsPath(run.id))[0].jobs[0].steps = [
        ...designSteps(false).map(step => step.name === 'Confirm record-only design scope'
          ? { ...step, conclusion: 'skipped' } : step),
        { name: 'Confirm maintenance design scope', conclusion: 'success' },
      ];
    }
    assert.equal(verifyDeployment(api), merged);
  });
});

const step = (name, conclusion = 'success') => ({ name, conclusion });
const shardJob = (index, conclusion = 'success') =>
  ({ name: `Application tests ${index}/4`, conclusion, steps: [step('Run application test shard', conclusion)] });

function scopeJobs({ shards = false } = {}) {
  return [
    { name: 'Application checks', conclusion: 'success',
      steps: [step('Run the complete application test suite', shards ? 'skipped' : 'success')] },
    ...(shards ? [1, 2, 3, 4].map(index => shardJob(index)) : []),
    { name: 'Server checks', conclusion: 'success', steps: [step('Run server type and unit checks')] },
  ];
}

function reuseFixture({ prScope = { shards: true }, mainScope = null, mainCompared = false } = {}) {
  const fixture = verifiedRecordFixture('ci-v5');
  const { api, prRun, pushRun, designPr, designPush } = fixture;
  for (const [run, scope] of [[prRun, prScope], [pushRun, mainScope]]) {
    const list = api.routes.get(jobsPath(run.id))[0].jobs;
    list.find(job => job.name === 'Repository tests').steps = [step('Require successful scoped tests')];
    if (scope) list.push(...scopeJobs(scope));
  }
  const designSteps = compared => [
    step('Evaluate trusted design scope'),
    step('Compare the player interface with the baseline', compared ? 'success' : 'skipped'),
    step('Confirm record-only design scope', compared ? 'skipped' : 'success'),
    step('Confirm maintenance design scope', 'skipped'),
  ];
  api.routes.get(jobsPath(designPr.id))[0].jobs[0].steps = designSteps(true);
  api.routes.get(jobsPath(designPush.id))[0].jobs[0].steps = designSteps(mainCompared);
  const prJobs = api.routes.get(jobsPath(prRun.id))[0].jobs;
  return { ...fixture, prJobs, designJob: api.routes.get(jobsPath(designPr.id))[0].jobs[0] };
}

describe('ci-v5 검사 재사용', () => {
  it('트리가 같은 PR의 전체 범위 검사와 화면 비교를 재사용한다', () => {
    for (const shards of [true, false]) {
      const { api, prRun, designPr } = reuseFixture({ prScope: { shards } });
      assert.deepEqual(mainReuse(api, base, merged), { reuse: true, pr: 10, policyRun: prRun.id, designRun: designPr.id });
    }
  });

  it('병합 트리가 PR 머리와 다르면 재사용하지 않는다', () => {
    const { api } = reuseFixture();
    api.routes.set(`git/commits/${head}`, { tree: { sha: older } });
    const result = mainReuse(api, base, merged);
    assert.equal(result.reuse, false);
    assert.match(result.reason, /트리/);
  });

  it('직접 푸시나 다른 기준에서 온 커밋은 재사용하지 않는다', () => {
    const { api } = reuseFixture();
    assert.equal(mainReuse(api, older, merged).reuse, false);
    api.parents = [base];
    const result = mainReuse(api, base, merged);
    assert.equal(result.reuse, false);
    assert.match(result.reason, /직접 푸시/);
  });

  it('일부 범위만 검사한 PR 실행은 재사용하지 않는다', () => {
    const { api, prJobs } = reuseFixture();
    prJobs.find(job => job.name === 'Application tests 3/4').conclusion = 'skipped';
    assert.match(mainReuse(api, base, merged).reason, /전체 범위 검사 기록이 없습니다/);

    const single = reuseFixture({ prScope: { shards: false } });
    single.prJobs.find(job => job.name === 'Application checks').steps[0].conclusion = 'skipped';
    assert.equal(mainReuse(single.api, base, merged).reuse, false);

    const server = reuseFixture();
    server.prJobs.find(job => job.name === 'Server checks').steps[0].conclusion = 'skipped';
    assert.equal(mainReuse(server.api, base, merged).reuse, false);
  });

  it('분할 작업 하나라도 실패·취소·진행 중이면 재사용하지 않는다', () => {
    for (const conclusion of ['failure', 'cancelled', null]) {
      const { api, prJobs } = reuseFixture();
      const index = prJobs.findIndex(job => job.name === 'Application tests 2/4');
      prJobs[index] = conclusion
        ? shardJob(2, conclusion)
        : { name: 'Application tests 2/4', status: 'in_progress', conclusion: null, steps: [step('Run application test shard', null)] };
      assert.equal(mainReuse(api, base, merged).reuse, false, String(conclusion));
    }
  });

  it('PR 디자인 실행이 화면 비교를 건너뛰었으면 재사용하지 않는다', () => {
    const { api, designJob } = reuseFixture();
    designJob.steps[1].conclusion = 'skipped';
    designJob.steps[2].conclusion = 'success';
    assert.match(mainReuse(api, base, merged).reason, /화면 비교 성공 기록이 없습니다/);
  });

  it('GitHub 조회 오류는 예외 없이 재사용 불가로 돌려준다', () => {
    const { api } = reuseFixture();
    const get = api.get;
    api.get = path => {
      if (path === `commits/${merged}`) throw new Error('GitHub API 502');
      return get(path);
    };
    assert.deepEqual(mainReuse(api, base, merged), { reuse: false, reason: 'GitHub API 502' });
    assert.equal(mainReuse(api, 'zz', merged).reuse, false);
  });

  it('워크플로 전환 PR과 ci-v4 계약은 재사용하지 않는다', () => {
    const transition = transitionFixture({ contract: 'ci-v5', deployed: true });
    transition.api.routes.get(jobsPath(transition.prRun.id))[0].jobs
      .find(job => job.name === 'Repository tests').steps = [step('Require successful scoped tests')];
    recordDesignSteps(transition.api, transition.designPr, true);
    transition.api.routes.get(jobsPath(transition.designPr.id))[0].jobs[0].steps
      .push(step('Confirm maintenance design scope', 'skipped'));
    assert.match(mainReuse(transition.api, base, merged).reason, /워크플로 전환 PR/);
    const previous = verifiedRecordFixture('ci-v4');
    previous.api.routes.get(jobsPath(previous.prRun.id))[0].jobs
      .find(job => job.name === 'Repository tests').steps = [step('Require successful scoped tests')];
    recordDesignSteps(previous.api, previous.designPr, true);
    previous.api.routes.get(jobsPath(previous.designPr.id))[0].jobs[0].steps
      .push(step('Confirm maintenance design scope', 'skipped'));
    assert.match(mainReuse(previous.api, base, merged).reason, /ci-v5가 아닙니다/);
  });

  it('main 실행 자체의 전체 범위 검사와 화면 비교로 배포를 확인한다', () => {
    const { api, prJobs } = reuseFixture({ mainScope: { shards: true }, mainCompared: true });
    prJobs.splice(prJobs.findIndex(job => job.name === 'Server checks'), 1);
    const reused = [];
    assert.equal(verifyDeployment(api, { onReuse: reuse => reused.push(reuse) }), merged);
    assert.deepEqual(reused, []);
  });

  it('문서만 바뀐 main은 전체 범위 검사와 유지보수 디자인 판정으로 배포를 확인한다', () => {
    const { api, prJobs, designPush } = reuseFixture({ mainScope: { shards: true }, mainCompared: false });
    prJobs.splice(prJobs.findIndex(job => job.name === 'Server checks'), 1);
    const steps = api.routes.get(jobsPath(designPush.id))[0].jobs[0].steps;
    steps.find(item => item.name === 'Confirm record-only design scope').conclusion = 'skipped';
    steps.find(item => item.name === 'Confirm maintenance design scope').conclusion = 'success';
    const reused = [];
    assert.equal(verifyDeployment(api, { onReuse: reuse => reused.push(reuse) }), merged);
    assert.deepEqual(reused, []);

    steps.find(item => item.name === 'Confirm maintenance design scope').conclusion = 'skipped';
    assert.throws(() => verifyDeployment(api), /PR 검사 결과도 재사용할 수 없습니다/);
  });

  it('main 실행에 근거가 없으면 같은 트리의 PR 검사 결과를 재사용한다', () => {
    const { api, prRun, designPr } = reuseFixture();
    const reused = [];
    assert.equal(verifyDeployment(api, { onReuse: reuse => reused.push(reuse) }), merged);
    assert.deepEqual(reused, [{ reuse: true, pr: 10, policyRun: prRun.id, designRun: designPr.id }]);
  });

  it('main 실행에도 PR 실행에도 근거가 없으면 배포를 막는다', () => {
    const { api, prJobs } = reuseFixture({ mainScope: { shards: false }, mainCompared: false });
    prJobs.find(job => job.name === 'Application tests 1/4').steps[0].conclusion = 'skipped';
    assert.throws(() => verifyDeployment(api), /PR 검사 결과도 재사용할 수 없습니다/);
  });

  it('승인 파일은 ci-v3 계약의 ci-v5 검증만 새로 받아들인다', () => {
    const { api } = reuseFixture();
    assert.equal(verifyDeployment(api), merged);
    const unknown = verifiedRecordFixture('ci-v6');
    assert.throws(() => verifyDeployment(unknown.api), /워크플로 전환 승인 형식이 올바르지 않습니다/);
  });
});

