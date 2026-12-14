import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergePullRequest, validatePrEvidence, verifyDeployment, verifyMainPush } from '../scripts/policy/remote.mjs';

const base = 'a'.repeat(40);
const head = 'b'.repeat(40);
const merged = 'c'.repeat(40);
const handoff = 'handoff/features/example.md';
const repo = 'owner/game';
const evidence = `## 검수 결과\n\n- npm test 통과\n\n## 인수인계\n\n[기능 인수인계](${handoff})\n`;
const workflow = '.github/workflows/policy.yml';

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
  const jobs = (...names) => [{ jobs: names.map(name => ({ name, conclusion: 'success' })) }];
  const commit = () => ({ sha: merged, parents: api.parents.map(sha => ({ sha })), commit: { tree: { sha: merged } } });
  api.routes.set('git/ref/heads/main', () => ({ object: { sha: api.main } }));
  api.routes.set(`git/commits/${base}`, { tree: { sha: base } });
  api.routes.set(`git/commits/${head}`, { tree: { sha: merged } });
  api.routes.set(`git/trees/${base}`, { tree: [] });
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
