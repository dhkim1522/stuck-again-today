import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const workflowDirectory = '.github/workflows/';
const policyWorkflow = `${workflowDirectory}policy.yml`;
const designWorkflow = `${workflowDirectory}design.yml`;
const transitionManifest = '.github/workflow-transitions.json';
const workflowPaths = { policy: policyWorkflow, design: designWorkflow };
const legacyContract = 'ci-v1';
const main = 'main';
const shaPattern = /^[a-f\d]{40}$/;
const handoffPattern = /(?:^|\/)handoff\/features\/[\w.-]+\.md$/u;
const testsJob = 'Repository tests';
const policyJob = (number, base, head) => `Policy #${number} ${base} ${head}`;
const provenanceJob = 'Main merge provenance';
const designPrJob = (number, base, head) => `Design #${number} ${base} ${head}`;
const designMainJob = head => `Design main ${head}`;
const scopeJob = 'Repository test scope';
const applicationJob = 'Application checks';
const serverJob = 'Server checks';
const scopedTestsStep = 'Require successful scoped tests';
const applicationShardJobs = [1, 2, 3, 4].map(index => `Application tests ${index}/4`);
const applicationShardStep = 'Run application test shard';
const completeApplicationStep = 'Run the complete application test suite';
const serverUnitStep = 'Run server type and unit checks';
const serverFlowStep = 'Run the server flow for server and shared game code changes';
const compareStep = 'Compare the player interface with the baseline';
const reuseContract = 'ci-v5';
const scopedContract = contract => contract === 'ci-v4' || contract === reuseContract;
const recovery = {
  repo: 'dhkim1522/stuck-again-today',
  base: 'd165a419637d650e6edd1663f9bc8bb61c91d629',
  previousPr: 312,
  failedRun: 49998921571,
  pr: 314,
  contract: 'ci-v4',
  from: { policy: '02073c190a549dc0ad9d9d6378d36ecf80929028', design: '262d08c81f72d4bc65135eb11a901349019a4d25' },
  to: { policy: '9f2b5107e90906a461688bfe68b8f56a0d6dfa40', design: '262d08c81f72d4bc65135eb11a901349019a4d25' },
  previousManifest: '6e515452d8e932fcb11e2a9abb909cd0799cc5e2',
  manifest: '9a75fac53b5f849f47be035d292cea0d5afad239',
  changedPaths: new Map([
    [policyWorkflow, 'modified'],
    [transitionManifest, 'modified'],
    ['scripts/policy/remote.mjs', 'modified'],
    ['tests/policy-remote.test.mjs', 'modified'],
    ['handoff/features/ci-main-recovery.md', 'added'],
  ]),
};

function requirePolicy(condition, message) {
  if (!condition) throw new Error(message);
}

function checkSha(sha) {
  requirePolicy(shaPattern.test(sha), 'GitHub에서 유효한 40자리 커밋 SHA를 받지 못했습니다.');
  return sha;
}

function shell(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  requirePolicy(result.status === 0, result.error?.message || result.stderr?.trim() || `${command} 명령 실패`);
  return result.stdout;
}

function githubRepo(remote) {
  const match = /^(?:git@github\.com:|ssh:\/\/git@github\.com\/|https:\/\/github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(remote);
  requirePolicy(match, 'origin에 GitHub 저장소 주소가 필요합니다.');
  return match[1];
}

function liveDependencies() {
  const git = (...args) => shell('git', args).trim();
  const repo = githubRepo(git('remote', 'get-url', 'origin'));
  const gh = (path, ...args) => JSON.parse(shell('gh', ['api', '--hostname', 'github.com', `repos/${repo}/${path}`, ...args]));
  return {
    repo,
    git,
    get: gh,
    pages: path => gh(path, '--paginate', '--slurp').flat(),
    merge: (number, sha) => gh(`pulls/${number}/merge`, '--method', 'PUT', '-f', `sha=${sha}`, '-f', 'merge_method=merge'),
  };
}

export function validatePrEvidence(body, changed, repo) {
  const content = (body ?? '').replace(/<!--[\s\S]*?-->/g, '');
  const verification = /^##\s+검수 결과\s*\r?\n([\s\S]*?)(?=^##\s|$(?![\s\S]))/m.exec(content)?.[1]?.trim();
  requirePolicy(verification && verification.split('\n').some(line => /[\p{L}\p{N}]/u.test(line.replace(/^\s*(?:[-*]\s+)?(?:\[[ xX]\]\s+)?/, ''))),
    'PR 본문 ## 검수 결과에 실제 실행한 검사와 결과를 기록하세요.');
  const paths = [...content.matchAll(/\[[^\]\n]+\]\(<?([^\s)>]+)>?\)/g)].map(match => {
    const link = match[1].split(/[?#]/)[0];
    if (!link.includes('://')) return link.replace(/^(?:\.\.?\/)+|^\/+/, '');
    const absolute = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/.+?\/(handoff\/features\/.+)$/i.exec(link);
    return absolute?.[1].toLowerCase() === repo.toLowerCase() ? absolute[2] : '';
  });
  requirePolicy(paths.some(path => handoffPattern.test(path) && changed.includes(path)),
    'PR 본문에 이번 변경에 포함한 handoff/features/<기능명>.md의 Markdown 링크를 추가하세요.');
}

function latestMain(api) {
  return checkSha(api.get('git/ref/heads/main').object.sha);
}

function pullRequest(api, number) {
  requirePolicy(/^[1-9]\d*$/.test(String(number)), '양의 정수인 PR 번호가 필요합니다.');
  const pr = api.get(`pulls/${number}`);
  requirePolicy(pr.number === Number(number) && pr.base.ref === main && pr.base.repo.full_name.toLowerCase() === api.repo.toLowerCase(),
    `PR #${number}의 대상은 ${api.repo}의 main이어야 합니다.`);
  checkSha(pr.head.sha);
  return pr;
}

function workflowRuns(api, event, head) {
  return api.pages(`actions/runs?event=${event}&head_sha=${head}&per_page=100`)
    .flatMap(page => page.workflow_runs ?? [])
    .filter(run => run.event === event && run.head_sha === head && run.repository?.full_name.toLowerCase() === api.repo.toLowerCase())
    .sort((left, right) => right.id - left.id);
}

function workflowRun(runs, path, matches) {
  return runs.find(run => run.path?.split('@')[0] === path && matches(run));
}

function workflowJobs(api, run) {
  return api.pages(`actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`).flatMap(page => page.jobs ?? []);
}

function matchingJob(jobs, name, conclusion) {
  const matches = jobs.filter(job => job.name === name);
  return matches.length === 1 && matches[0].conclusion === conclusion ? matches[0] : undefined;
}

function successfulRun(api, run, jobNames, label, workflow = '정책') {
  requirePolicy(run?.status === 'completed' && run.conclusion === 'success', `${label}의 최신 ${workflow} Actions가 성공해야 합니다.`);
  const jobs = workflowJobs(api, run);
  const required = jobNames.map(name => matchingJob(jobs, name, 'success'));
  requirePolicy(required.every(Boolean),
    `${label}에서 필요한 ${workflow} 작업의 성공 기록이 없습니다.`);
  return required;
}

function reviewState(api, number) {
  return api.pages(`issues/${number}/timeline?per_page=100`)
    .filter(event => event.event === 'ready_for_review' || event.event === 'convert_to_draft')
    .map(event => {
      const timestamp = Date.parse(event.created_at);
      requirePolicy(Number.isFinite(timestamp), 'GitHub의 PR 검토 상태 변경 시각을 확인할 수 없습니다.');
      return { event: event.event, timestamp };
    })
    .sort((left, right) => left.timestamp - right.timestamp)
    .at(-1);
}

function validateReviewRun(run, review, label) {
  if (!review) return;
  requirePolicy(review.event === 'ready_for_review' && Date.parse(run?.created_at) >= review.timestamp,
    `${label}에서 검토 준비 이후 시작한 전체 Actions 실행이 필요합니다.`);
}

function validateRepositoryTests(jobs, label, contract) {
  if (!scopedContract(contract)) return;
  const tests = jobs.find(job => job.name === testsJob);
  requirePolicy(stepConcluded(tests, scopedTestsStep, 'success'),
    `${label}에서 검사 범위와 작업 결과를 확인한 기록이 없습니다.`);
}

function stepConcluded(job, name, conclusion) {
  const matches = (job?.steps ?? []).filter(step => step.name === name);
  return matches.length === 1 && matches[0].conclusion === conclusion;
}

function applicationFullScope(jobs) {
  const app = matchingJob(jobs, applicationJob, 'success');
  if (stepConcluded(app, completeApplicationStep, 'success')) return true;
  return applicationShardJobs.every(name => stepConcluded(matchingJob(jobs, name, 'success'), applicationShardStep, 'success'));
}

function fullScopeEvidence(jobs) {
  return applicationFullScope(jobs) && stepConcluded(matchingJob(jobs, serverJob, 'success'), serverUnitStep, 'success');
}

function designCompared(job) {
  return stepConcluded(job, compareStep, 'success');
}

function designMaintenance(job) {
  return stepConcluded(job, 'Evaluate trusted design scope', 'success') && stepConcluded(job, compareStep, 'skipped') &&
    stepConcluded(job, 'Confirm maintenance design scope', 'success');
}

function validateRecoveryTests(jobs, label) {
  const app = matchingJob(jobs, applicationJob, 'success');
  const server = matchingJob(jobs, serverJob, 'success');
  requirePolicy(stepConcluded(app, 'Run application type and static checks', 'success') &&
    stepConcluded(app, 'Run repository policy tests', 'success') &&
    applicationFullScope(jobs) &&
    stepConcluded(server, serverUnitStep, 'success') &&
    stepConcluded(server, serverFlowStep, 'success'),
  `${label}에서 복구에 필요한 전체 앱·서버 검사의 성공 기록이 없습니다.`);
}

function validateDesignRun(api, run, jobName, label, contract, { allowRecordOnly = false, allowMaintenance = false } = {}) {
  const [job] = successfulRun(api, run, [jobName], label, '디자인');
  if (contract !== 'ci-v3' && !scopedContract(contract)) return;
  const concluded = (name, conclusion) => stepConcluded(job, name, conclusion);
  const compare = compareStep;
  const recordOnly = 'Confirm record-only design scope';
  const maintenance = 'Confirm maintenance design scope';
  const maintenanceSkipped = contract === 'ci-v3' || concluded(maintenance, 'skipped');
  const compared = concluded(compare, 'success') && concluded(recordOnly, 'skipped') && maintenanceSkipped;
  const verifiedRecord = allowRecordOnly && concluded(compare, 'skipped') && concluded(recordOnly, 'success') && maintenanceSkipped;
  const verifiedMaintenance = scopedContract(contract) && allowMaintenance &&
    concluded(compare, 'skipped') && concluded(recordOnly, 'skipped') && concluded(maintenance, 'success');
  requirePolicy(concluded('Evaluate trusted design scope', 'success') && (compared || verifiedRecord || verifiedMaintenance),
  `${label}에서 디자인 비교 또는 순수 기록 확인 단계의 성공 기록이 없습니다.`);
}

function validatePrRun(api, pr, base, verification) {
  const { contract, requireDesign } = verification;
  const head = pr.head.sha;
  const label = `PR #${pr.number} ${head.slice(0, 12)} / main ${base.slice(0, 12)}`;
  const runs = workflowRuns(api, 'pull_request', head);
  const review = contract === legacyContract ? undefined : reviewState(api, pr.number);
  const run = workflowRun(runs, policyWorkflow, candidate => candidate.display_title === `Policy PR #${pr.number}`);
  const requiredJobs = [policyJob(pr.number, base, head), testsJob];
  if (verification.recovery) requiredJobs.push(applicationJob, serverJob);
  const jobs = successfulRun(api, run, requiredJobs, label);
  validateRepositoryTests(jobs, label, contract);
  if (verification.recovery) validateRecoveryTests(jobs, label);
  validateReviewRun(run, review, label);
  if (contract === 'ci-v3' || scopedContract(contract)) {
    const evidence = workflowRun(runs, policyWorkflow, candidate => candidate.display_title === `Policy evidence PR #${pr.number}`);
    if (evidence?.id > run.id) successfulRun(api, evidence, [policyJob(pr.number, base, head)], label);
  }
  if (requireDesign) {
    const design = workflowRun(runs, designWorkflow, candidate => candidate.display_title === `Design PR #${pr.number}`);
    validateDesignRun(api, design, designPrJob(pr.number, base, head), label, contract,
      { allowRecordOnly: !verification.transition, allowMaintenance: !verification.transition });
    validateReviewRun(design, review, label);
  }
}

function hasValidBlobs(blobs) {
  return blobs && Object.keys(blobs).length === 2 &&
    Object.keys(workflowPaths).every(name => typeof blobs[name] === 'string' && shaPattern.test(blobs[name]));
}

function sameBlobs(left, right) {
  return Object.keys(workflowPaths).every(name => left[name] === right[name]);
}

function workflowTree(api, sha) {
  // 트리 조회는 경로가 없을 때도 200을 반환하므로 인증·요청 실패와 첫 설치를 혼동하지 않는다.
  function entries(treeSha) {
    const tree = api.get(`git/trees/${checkSha(treeSha)}`);
    requirePolicy(!tree.truncated && Array.isArray(tree.tree), 'GitHub에서 검증에 필요한 전체 트리를 받지 못했습니다.');
    return tree.tree;
  }
  const { tree } = api.get(`git/commits/${sha}`);
  const github = entries(tree.sha).find(entry => entry.path === '.github' && entry.type === 'tree');
  const githubEntries = github ? entries(github.sha) : [];
  const workflows = githubEntries.find(entry => entry.path === 'workflows' && entry.type === 'tree');
  const workflowEntries = workflows ? entries(workflows.sha) : [];
  const installed = new Map(workflowEntries.map(entry => [`${workflowDirectory}${entry.path}`, entry]));
  const blobs = Object.fromEntries(Object.entries(workflowPaths).map(([name, path]) => {
    const entry = installed.get(path);
    requirePolicy(!entry || (entry.type === 'blob' && entry.mode === '100644'),
      `${path} 검증 워크플로는 일반 파일이어야 합니다.`);
    return [name, entry && checkSha(entry.sha)];
  }));
  const manifest = githubEntries.find(entry => entry.path === 'workflow-transitions.json');
  return { installed, blobs, manifest };
}

function workflowTransitions(api, entry) {
  if (!entry) return [];
  requirePolicy(entry.type === 'blob' && entry.mode === '100644', `${transitionManifest}은 일반 파일이어야 합니다.`);
  const blob = api.get(`git/blobs/${checkSha(entry.sha)}`);
  requirePolicy(blob.encoding === 'base64' && typeof blob.content === 'string', 'GitHub에서 워크플로 전환 승인 목록을 읽을 수 없습니다.');
  const manifest = JSON.parse(Buffer.from(blob.content, 'base64').toString('utf8'));
  const error = `${transitionManifest}의 워크플로 전환 승인 형식이 올바르지 않습니다.`;
  requirePolicy(manifest?.version === 1 && Array.isArray(manifest.transitions), error);
  const targets = new Set();
  for (const approval of manifest.transitions) {
    requirePolicy(hasValidBlobs(approval?.from) && hasValidBlobs(approval.to) && !sameBlobs(approval.from, approval.to) &&
      ['ci-v2', 'ci-v3'].includes(approval.contract) &&
      (approval.verification === undefined || (approval.contract === 'ci-v3' && ['ci-v4', reuseContract].includes(approval.verification))), error);
    const target = `${approval.to.policy}/${approval.to.design}`;
    requirePolicy(!targets.has(target), error);
    targets.add(target);
  }
  // Keep the installed checker able to read approvals before its replacement merges.
  return manifest.transitions.map(approval => ({ ...approval, contract: approval.verification ?? approval.contract }));
}

function installedWorkflows(api, sha) {
  const tree = workflowTree(api, sha);
  const approvals = workflowTransitions(api, tree.manifest);
  const contract = approvals.find(({ to }) => sameBlobs(to, tree.blobs))?.contract ?? legacyContract;
  return { ...tree, approvals, contract };
}

function isChanged(file, path) {
  return file.filename === path || file.previous_filename === path;
}

function isRecovery(api, number, base) {
  return api.repo.toLowerCase() === recovery.repo && number === recovery.pr && base === recovery.base;
}

function validateRecoveryFiles(api, pr, source, files) {
  requirePolicy(pr.head.repo?.full_name.toLowerCase() === recovery.repo, '복구 PR의 머리는 지정된 저장소의 브랜치여야 합니다.');
  requirePolicy(Array.isArray(files) && files.length === recovery.changedPaths.size &&
    new Set(files.map(file => file.filename)).size === files.length &&
    files.every(file => !file.previous_filename && recovery.changedPaths.get(file.filename) === file.status),
  '복구 PR의 변경 경로가 승인 범위와 일치하지 않습니다.');
  requirePolicy(source.contract === recovery.contract && sameBlobs(source.blobs, recovery.from) &&
    source.manifest?.sha === recovery.previousManifest, '복구 기준 main의 워크플로와 승인 파일이 일치하지 않습니다.');
  const target = installedWorkflows(api, pr.head.sha);
  requirePolicy(target.contract === recovery.contract && sameBlobs(target.blobs, recovery.to) &&
    target.manifest?.sha === recovery.manifest && target.approvals.some(({ from, to, contract }) =>
      sameBlobs(from, recovery.from) && sameBlobs(to, recovery.to) && contract === recovery.contract),
  '복구 PR의 워크플로와 승인 파일이 승인된 내용과 일치하지 않습니다.');
  return { contract: recovery.contract, requireDesign: true, transition: true, recovery: true };
}

function validatePrFiles(api, pr, base, source, comparison) {
  const files = api.pages(`pulls/${pr.number}/files?per_page=100`);
  requirePolicy(files.length === pr.changed_files, `PR #${pr.number}의 전체 변경 경로를 확인할 수 없습니다.`);
  validatePrEvidence(pr.body, files.filter(file => file.status !== 'removed').map(file => file.filename), api.repo);
  if (isRecovery(api, pr.number, base)) return validateRecoveryFiles(api, pr, source, comparison.files);
  const workflowChanges = files.filter(file => Object.values(workflowPaths).some(path => isChanged(file, path)));
  const manifestChanged = files.some(file => isChanged(file, transitionManifest));
  const requireDesign = source.installed.has(designWorkflow) || workflowChanges.some(file => file.filename === designWorkflow);
  if (workflowChanges.length === 0 && !manifestChanged) return { contract: source.contract, requireDesign, transition: false };
  requirePolicy(!manifestChanged || workflowChanges.length === 0, '워크플로 전환 승인과 YAML 변경은 별도 PR이어야 합니다.');

  const target = workflowTree(api, pr.head.sha);
  if (manifestChanged) {
    requirePolicy(sameBlobs(source.blobs, target.blobs), '워크플로 전환 승인과 YAML 변경은 별도 PR이어야 합니다.');
    const approvals = workflowTransitions(api, target.manifest);
    const active = approvals.find(({ to }) => sameBlobs(to, source.blobs))?.contract ?? legacyContract;
    requirePolicy(active === source.contract, '현재 설치된 워크플로의 검증 계약을 변경할 수 없습니다.');
    return { contract: source.contract, requireDesign, transition: false };
  }

  const replacements = workflowChanges.filter(file => source.installed.has(file.filename));
  for (const path of Object.values(workflowPaths)) {
    const changes = workflowChanges.filter(file => isChanged(file, path));
    const expectedStatus = source.installed.has(path) ? 'modified' : 'added';
    requirePolicy(changes.every(file => changes.length === 1 && file.filename === path && !file.previous_filename &&
      file.status === expectedStatus && target.installed.has(path)),
      `${path} 변경으로 실행 결과의 신뢰를 확인할 수 없습니다.`);
  }
  if (replacements.length === 0) return { contract: source.contract, requireDesign, transition: false };
  const approval = source.approvals.find(({ from, to }) => sameBlobs(from, source.blobs) && sameBlobs(to, target.blobs));
  requirePolicy(approval, `${replacements[0].filename} 변경의 기존·신규 blob 쌍은 기준 main의 승인이 필요합니다.`);
  requirePolicy(source.manifest?.sha === target.manifest?.sha, '워크플로 전환 승인과 YAML 변경은 별도 PR이어야 합니다.');
  return { contract: approval.contract, requireDesign, transition: true };
}

function validatePrHead(api, pr, base, source) {
  const comparison = api.get(`compare/${base}...${pr.head.sha}?per_page=1`);
  requirePolicy(comparison.status === 'ahead' && comparison.merge_base_commit.sha === base,
    'PR 브랜치에 최신 main을 반영하고 Actions를 다시 실행하세요.');
  const verification = validatePrFiles(api, pr, base, source, comparison);
  validatePrRun(api, pr, base, verification);
  return verification;
}

function validateMergedTree(api, commit, prHead) {
  const tested = api.get(`git/commits/${prHead}`);
  requirePolicy(commit.commit.tree.sha === tested.tree.sha,
    'main의 병합 결과 트리가 실제 검수한 PR 트리와 일치하지 않습니다.');
}

function validateMerged(api, head, expectedBase) {
  const commit = api.get(`commits/${checkSha(head)}`);
  requirePolicy(commit.sha === head && commit.parents.length === 2, 'main에 검증된 PR 병합 커밋이 필요합니다. 직접 푸시가 감지됐습니다.');
  const [base, prHead] = commit.parents.map(parent => checkSha(parent.sha));
  requirePolicy(!expectedBase || base === expectedBase, 'main이 검수한 기준 커밋에서 한 번의 PR 병합으로 이동하지 않았습니다.');
  const associated = api.pages(`commits/${head}/pulls?per_page=100`);
  const matching = associated.find(pr => pr.merge_commit_sha === head && pr.base.ref === main && pr.head.sha === prHead && pr.merged_at);
  requirePolicy(matching, 'main 커밋과 일치하는 병합 PR이 없습니다. 직접 푸시가 감지됐습니다.');
  const pr = pullRequest(api, matching.number);
  requirePolicy(pr.merged && pr.merge_commit_sha === head && pr.head.sha === prHead,
    `PR #${pr.number}의 병합 근거와 main 커밋이 일치하지 않습니다.`);
  validateMergedTree(api, commit, prHead);
  const source = installedWorkflows(api, base);
  const verification = validatePrHead(api, pr, base, source);
  return { pr, source, verification };
}

export function mainReuse(api, base, head) {
  try {
    checkSha(base);
    checkSha(head);
    const { pr, verification } = validateMerged(api, head, base);
    requirePolicy(verification.contract === reuseContract, `PR #${pr.number}의 검사 계약이 ${reuseContract}가 아닙니다.`);
    requirePolicy(!verification.transition, `PR #${pr.number}은 워크플로 전환 PR이라 검사 결과를 재사용할 수 없습니다.`);
    const prHead = pr.head.sha;
    const label = `PR #${pr.number} ${prHead.slice(0, 12)}`;
    const runs = workflowRuns(api, 'pull_request', prHead);
    const run = workflowRun(runs, policyWorkflow, candidate => candidate.display_title === `Policy PR #${pr.number}`);
    successfulRun(api, run, [policyJob(pr.number, base, prHead), testsJob], label);
    requirePolicy(fullScopeEvidence(workflowJobs(api, run)), `${label}의 정책 실행에 전체 범위 검사 기록이 없습니다.`);
    const design = workflowRun(runs, designWorkflow, candidate => candidate.display_title === `Design PR #${pr.number}`);
    const [job] = successfulRun(api, design, [designPrJob(pr.number, base, prHead)], label, '디자인');
    requirePolicy(designCompared(job), `${label}의 디자인 실행에 화면 비교 성공 기록이 없습니다.`);
    return { reuse: true, pr: pr.number, policyRun: run.id, designRun: design.id };
  } catch (error) {
    return { reuse: false, reason: String(error?.message ?? error).replace(/\s*\n\s*/g, ' ') };
  }
}

function validateMainRun(api, head, verification) {
  const label = `main ${head.slice(0, 12)}`;
  const runs = workflowRuns(api, 'push', head);
  const onMain = candidate => candidate.head_branch === main;
  const run = workflowRun(runs, policyWorkflow, onMain);
  const requiredJobs = [provenanceJob, testsJob];
  if (verification.recovery) requiredJobs.push(applicationJob, serverJob);
  const jobs = successfulRun(api, run, requiredJobs, label);
  validateRepositoryTests(jobs, label, verification.contract);
  if (verification.recovery) validateRecoveryTests(jobs, label);
  if (verification.contract === reuseContract && !verification.recovery) {
    const fullScope = fullScopeEvidence(workflowJobs(api, run));
    let compared = true;
    if (verification.requireDesign) {
      const design = workflowRun(runs, designWorkflow, onMain);
      const [job] = successfulRun(api, design, [designMainJob(head)], label, '디자인');
      compared = designCompared(job) || designMaintenance(job);
    }
    if (fullScope && compared) return undefined;
    const parent = api.get(`commits/${head}`).parents?.[0]?.sha;
    const reuse = mainReuse(api, parent, head);
    requirePolicy(reuse.reuse, `${label}에 전체 범위 검사나 화면 비교 기록이 없고, PR 검사 결과도 재사용할 수 없습니다. ${reuse.reason}`);
    return reuse;
  }
  if (verification.requireDesign) {
    const design = workflowRun(runs, designWorkflow, onMain);
    validateDesignRun(api, design, designMainJob(head), label, verification.contract,
      { allowMaintenance: !verification.transition });
  }
  return undefined;
}

function validateFailedRecoveryBase(api) {
  const { pr, verification } = validateMerged(api, recovery.base);
  requirePolicy(pr.number === recovery.previousPr && verification.contract === recovery.contract && verification.transition && verification.requireDesign,
    '복구 기준 main이 검수된 선행 워크플로 전환 PR과 일치하지 않습니다.');
  const label = `복구 기준 main ${recovery.base.slice(0, 12)}`;
  const runs = workflowRuns(api, 'push', recovery.base);
  const onMain = candidate => candidate.head_branch === main;
  const run = workflowRun(runs, policyWorkflow, onMain);
  requirePolicy(run?.id === recovery.failedRun && run.status === 'completed' && run.conclusion === 'failure',
    `${label}의 기존 정책 Actions 실패를 확인할 수 없습니다.`);
  const jobs = workflowJobs(api, run);
  const provenance = matchingJob(jobs, provenanceJob, 'success');
  const scope = matchingJob(jobs, scopeJob, 'success');
  const tests = matchingJob(jobs, testsJob, 'failure');
  requirePolicy(stepConcluded(provenance, 'Confirm GitHub merged a verified PR', 'success') &&
    stepConcluded(scope, 'Identify the test scope', 'success') &&
    stepConcluded(scope, 'Assert the repository plan is explicit', 'success') &&
    matchingJob(jobs, applicationJob, 'skipped') && matchingJob(jobs, serverJob, 'skipped') &&
    stepConcluded(tests, scopedTestsStep, 'failure'),
  `${label}의 병합·범위 성공, 앱·서버 건너뜀 및 테스트 집계 실패 기록이 일치하지 않습니다.`);
  validateDesignRun(api, workflowRun(runs, designWorkflow, onMain), designMainJob(recovery.base), label, recovery.contract);
}

function openPullRequest(api, number) {
  const pr = pullRequest(api, number);
  requirePolicy(pr.state === 'open' && !pr.draft && pr.mergeable === true,
    `PR #${number}는 공개 검수 중이고 병합 가능한 상태여야 합니다.`);
  return pr;
}

function mergeVerifiedPullRequest(api, pr, base) {
  const current = openPullRequest(api, pr.number);
  requirePolicy(current.head.sha === pr.head.sha && current.body === pr.body && latestMain(api) === base,
    '검수 중 main이나 PR이 변경됐습니다. 정책 검사를 다시 실행하세요.');
  const result = api.merge(pr.number, pr.head.sha);
  requirePolicy(result.merged, `GitHub가 PR #${pr.number} 병합을 승인하지 않았습니다. ${result.message ?? ''}`);
  const commit = api.get(`commits/${checkSha(result.sha)}`);
  requirePolicy(commit.parents.length === 2 && commit.parents[0].sha === base && commit.parents[1].sha === pr.head.sha,
    'GitHub가 다른 기준 커밋에 병합했습니다. main 검수와 배포가 차단됩니다.');
  validateMergedTree(api, commit, pr.head.sha);
  return result.sha;
}

export function mergePullRequest(api, number, { onReuse } = {}) {
  const base = latestMain(api);
  const pr = openPullRequest(api, number);
  const source = installedWorkflows(api, base);
  if (source.installed.has(policyWorkflow)) {
    const { verification } = validateMerged(api, base);
    const reuse = validateMainRun(api, base, verification);
    if (reuse) onReuse?.(reuse);
  }
  validatePrHead(api, pr, base, source);
  return mergeVerifiedPullRequest(api, pr, base);
}

export function recoverCi(api, head, { checkOnly = false } = {}) {
  checkSha(head);
  const base = latestMain(api);
  requirePolicy(isRecovery(api, recovery.pr, base), '지정한 저장소와 원격 main에서만 CI 복구를 실행할 수 있습니다.');
  const pr = openPullRequest(api, recovery.pr);
  requirePolicy(pr.head.sha === head, '지정한 커밋과 현재 복구 PR의 머리가 일치하지 않습니다.');
  validateFailedRecoveryBase(api);
  validatePrHead(api, pr, base, installedWorkflows(api, base));
  return checkOnly ? head : mergeVerifiedPullRequest(api, pr, base);
}

export function verifyMainPush(api, before, after) {
  const base = checkSha(before);
  const { source, verification } = validateMerged(api, checkSha(after), base);
  if (verification.recovery) {
    validateFailedRecoveryBase(api);
  } else if (source.installed.has(policyWorkflow)) {
    validateMainRun(api, base, { contract: source.contract, requireDesign: source.installed.has(designWorkflow) });
  }
}

export function verifyDeployment(api, { onReuse } = {}) {
  requirePolicy(api.git('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none') === '',
    '배포는 작업 파일과 스테이징이 깨끗한 Git 작업 트리에서만 가능합니다.');
  const head = checkSha(api.git('rev-parse', 'HEAD'));
  requirePolicy(head === latestMain(api), '공개·테스트 배포는 최신 원격 main 커밋에서만 가능합니다.');
  requirePolicy(!/^[a-zS] /m.test(api.git('ls-files', '-v')),
    '변경 감지가 꺼진 Git 파일이 있습니다. 일반 체크아웃에서 배포하세요.');
  const { verification } = validateMerged(api, head);
  const reuse = validateMainRun(api, head, verification);
  if (reuse) onReuse?.(reuse);
  requirePolicy(latestMain(api) === head, '배포 검수 중 main이 변경됐습니다. 다시 검수하세요.');
  return head;
}

const printReuse = reuse => console.log(`재사용 근거 · PR #${reuse.pr} · 정책 실행 ${reuse.policyRun} · 디자인 실행 ${reuse.designRun}`);

function mainCommand([command, ...args]) {
  if (command === 'pr-evidence' && args.length === 2) {
    const [base, head] = args.map(checkSha);
    const github = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    requirePolicy(github.pull_request.base.ref === main && github.pull_request.base.sha === base && github.pull_request.head.sha === head, '이 실행의 PR 검수 대상이 변경됐습니다.');
    const changed = shell('git', ['diff', '--name-only', '--diff-filter=ACMRT', '-z', base, head]).split('\0');
    validatePrEvidence(github.pull_request.body, changed, github.repository.full_name);
    return;
  }
  if (command === 'merge' && args.length === 1) {
    console.log(`PR #${args[0]} 병합 완료 · ${mergePullRequest(liveDependencies(), args[0], { onReuse: printReuse })}`);
    return;
  }
  if (command === 'recover-ci' && (args.length === 1 || (args.length === 2 && args[1] === '--check'))) {
    const checkOnly = args.length === 2;
    const result = recoverCi(liveDependencies(), args[0], { checkOnly });
    console.log(`PR #${recovery.pr} CI 복구 ${checkOnly ? '검수 통과' : '병합 완료'} · ${result}`);
    return;
  }
  if (command === 'deploy' && args.length === 0) {
    console.log(`배포 사전 검수 통과 · ${verifyDeployment(liveDependencies(), { onReuse: printReuse })}`);
    return;
  }
  if (command === 'main-reuse') {
    requirePolicy(args.length === 2 && args.every(sha => shaPattern.test(sha)), '사용법  node scripts/policy/remote.mjs main-reuse <BASE> <HEAD>');
    let result;
    try {
      result = mainReuse(liveDependencies(), ...args);
    } catch (error) {
      result = { reuse: false, reason: String(error?.message ?? error).replace(/\s*\n\s*/g, ' ') };
    }
    const lines = result.reuse
      ? ['reuse=true', `policy_run=${result.policyRun}`, `design_run=${result.designRun}`, `pr=${result.pr}`]
      : ['reuse=false', `reason=${result.reason}`];
    console.log(lines.join('\n'));
    return;
  }
  if (command === 'main-push' && args.length === 2) {
    verifyMainPush(liveDependencies(), ...args);
    return;
  }
  throw new Error('사용법  node scripts/policy/remote.mjs merge <PR번호> | recover-ci <커밋 SHA> [--check] | deploy | main-reuse <BASE> <HEAD>');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    mainCommand(process.argv.slice(2));
  } catch (error) {
    console.error(`저장소 정책 · ${error.message}`);
    process.exitCode = 1;
  }
}
