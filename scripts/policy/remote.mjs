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

function successfulRun(api, run, jobNames, label, workflow = '정책') {
  requirePolicy(run?.status === 'completed' && run.conclusion === 'success', `${label}의 최신 ${workflow} Actions가 성공해야 합니다.`);
  const jobs = api.pages(`actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`).flatMap(page => page.jobs ?? []);
  const required = jobNames.map(name => jobs.filter(job => job.name === name));
  requirePolicy(required.every(matches => matches.length === 1 && matches[0].conclusion === 'success'),
    `${label}에서 필요한 ${workflow} 작업의 성공 기록이 없습니다.`);
  return required.map(([job]) => job);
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
  if (contract !== 'ci-v4') return;
  const tests = jobs.find(job => job.name === testsJob);
  requirePolicy(stepConcluded(tests, 'Require successful scoped tests', 'success'),
    `${label}에서 검사 범위와 작업 결과를 확인한 기록이 없습니다.`);
}

function stepConcluded(job, name, conclusion) {
  const matches = (job.steps ?? []).filter(step => step.name === name);
  return matches.length === 1 && matches[0].conclusion === conclusion;
}

function validateDesignRun(api, run, jobName, label, contract, { allowRecordOnly = false, allowMaintenance = false } = {}) {
  const [job] = successfulRun(api, run, [jobName], label, '디자인');
  if (contract !== 'ci-v3' && contract !== 'ci-v4') return;
  const concluded = (name, conclusion) => stepConcluded(job, name, conclusion);
  const compare = 'Compare the player interface with the baseline';
  const recordOnly = 'Confirm record-only design scope';
  const maintenance = 'Confirm maintenance design scope';
  const maintenanceSkipped = contract === 'ci-v3' || concluded(maintenance, 'skipped');
  const compared = concluded(compare, 'success') && concluded(recordOnly, 'skipped') && maintenanceSkipped;
  const verifiedRecord = allowRecordOnly && concluded(compare, 'skipped') && concluded(recordOnly, 'success') && maintenanceSkipped;
  const verifiedMaintenance = contract === 'ci-v4' && allowMaintenance &&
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
  const jobs = successfulRun(api, run, [policyJob(pr.number, base, head), testsJob], label);
  validateRepositoryTests(jobs, label, contract);
  validateReviewRun(run, review, label);
  if (contract === 'ci-v3' || contract === 'ci-v4') {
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
      (approval.verification === undefined || (approval.contract === 'ci-v3' && approval.verification === 'ci-v4')), error);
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

function validatePrFiles(api, pr, source) {
  const files = api.pages(`pulls/${pr.number}/files?per_page=100`);
  requirePolicy(files.length === pr.changed_files, `PR #${pr.number}의 전체 변경 경로를 확인할 수 없습니다.`);
  validatePrEvidence(pr.body, files.filter(file => file.status !== 'removed').map(file => file.filename), api.repo);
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
  const verification = validatePrFiles(api, pr, source);
  validatePrRun(api, pr, base, verification);
  return verification;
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
  const tested = api.get(`git/commits/${prHead}`);
  requirePolicy(commit.commit.tree.sha === tested.tree.sha,
    'main의 병합 결과 트리가 실제 검수한 PR 트리와 일치하지 않습니다.');
  const source = installedWorkflows(api, base);
  const verification = validatePrHead(api, pr, base, source);
  return { source, verification };
}

function validateMainRun(api, head, verification) {
  const label = `main ${head.slice(0, 12)}`;
  const runs = workflowRuns(api, 'push', head);
  const onMain = candidate => candidate.head_branch === main;
  const run = workflowRun(runs, policyWorkflow, onMain);
  const jobs = successfulRun(api, run, [provenanceJob, testsJob], label);
  validateRepositoryTests(jobs, label, verification.contract);
  if (verification.requireDesign) {
    const design = workflowRun(runs, designWorkflow, onMain);
    validateDesignRun(api, design, designMainJob(head), label, verification.contract,
      { allowMaintenance: !verification.transition });
  }
}

export function mergePullRequest(api, number) {
  const base = latestMain(api);
  const pr = pullRequest(api, number);
  requirePolicy(pr.state === 'open' && !pr.draft && pr.mergeable === true,
    `PR #${number}는 공개 검수 중이고 병합 가능한 상태여야 합니다.`);
  const source = installedWorkflows(api, base);
  if (source.installed.has(policyWorkflow)) {
    const { verification } = validateMerged(api, base);
    validateMainRun(api, base, verification);
  }
  validatePrHead(api, pr, base, source);
  const current = pullRequest(api, number);
  requirePolicy(current.state === 'open' && !current.draft && current.mergeable === true && current.head.sha === pr.head.sha && current.body === pr.body && latestMain(api) === base,
    '검수 중 main이나 PR이 변경됐습니다. 정책 검사를 다시 실행하세요.');
  const result = api.merge(number, pr.head.sha);
  requirePolicy(result.merged, `GitHub가 PR #${number} 병합을 승인하지 않았습니다. ${result.message ?? ''}`);
  const commit = api.get(`commits/${checkSha(result.sha)}`);
  requirePolicy(commit.parents.length === 2 && commit.parents[0].sha === base && commit.parents[1].sha === pr.head.sha,
    'GitHub가 다른 기준 커밋에 병합했습니다. main 검수와 배포가 차단됩니다.');
  return result.sha;
}

export function verifyMainPush(api, before, after) {
  const base = checkSha(before);
  const { source } = validateMerged(api, checkSha(after), base);
  if (source.installed.has(policyWorkflow)) {
    validateMainRun(api, base, { contract: source.contract, requireDesign: source.installed.has(designWorkflow) });
  }
}

export function verifyDeployment(api) {
  requirePolicy(api.git('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none') === '',
    '배포는 작업 파일과 스테이징이 깨끗한 Git 작업 트리에서만 가능합니다.');
  const head = checkSha(api.git('rev-parse', 'HEAD'));
  requirePolicy(head === latestMain(api), '공개·테스트 배포는 최신 원격 main 커밋에서만 가능합니다.');
  requirePolicy(!/^[a-zS] /m.test(api.git('ls-files', '-v')),
    '변경 감지가 꺼진 Git 파일이 있습니다. 일반 체크아웃에서 배포하세요.');
  const { verification } = validateMerged(api, head);
  validateMainRun(api, head, verification);
  requirePolicy(latestMain(api) === head, '배포 검수 중 main이 변경됐습니다. 다시 검수하세요.');
  return head;
}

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
    console.log(`PR #${args[0]} 병합 완료 · ${mergePullRequest(liveDependencies(), args[0])}`);
    return;
  }
  if (command === 'deploy' && args.length === 0) {
    console.log(`배포 사전 검수 통과 · ${verifyDeployment(liveDependencies())}`);
    return;
  }
  if (command === 'main-push' && args.length === 2) {
    verifyMainPush(liveDependencies(), ...args);
    return;
  }
  throw new Error('사용법  node scripts/policy/remote.mjs merge <PR번호> | deploy');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    mainCommand(process.argv.slice(2));
  } catch (error) {
    console.error(`저장소 정책 · ${error.message}`);
    process.exitCode = 1;
  }
}
