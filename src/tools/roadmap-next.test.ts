import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const script = fileURLToPath(new URL('../../scripts/roadmap-next.mjs', import.meta.url));
const repository = { nameWithOwner: 'dhkim1522/stuck-again-today' };
const github = `https://github.com/${repository.nameWithOwner}`;
const mainOid = 'main-merge';
const link = (order: number, number: number) => `${order}. [#${number} 문서 제목 ${number}](${github}/issues/${number})`;

const markdown = [
  '## 기능 로드맵 · 확인용',
  `| [01 · 시장](${github}/milestone/1) | ${link(1, 284)}<br>${link(2, 287)}<br>${link(3, 283)} |`,
  `| [02 · 직업](${github}/milestone/2) | ${link(22, 282)} |`,
  `| [03 · 앨범](${github}/milestone/5) | ${link(21, 302)} |`,
  `| [04 · 공동 시장](${github}/milestone/6) | ${link(23, 303)}<br>${link(24, 304)} |`,
  '## 다른 계획',
  `| ${link(1, 150)} |`,
].join('\n');

const issue = (number: number, fields: Record<string, unknown> = {}) => ({
  number,
  title: `이슈 제목 ${number}`,
  body: `## 로드맵 범위\n\n검수용 목표 ${number}\n공개하지 않을 후속 문장`,
  labels: { nodes: [] },
  ...fields,
});

const projectItem = (number: number, order: number, name = 'Todo', fields: Record<string, unknown> = {}) => ({
  content: { number, title: `프로젝트 제목 ${number}`, state: 'OPEN', repository },
  order: { number: order },
  status: { name },
  ...fields,
});

const pull = (number: number, isDraft: boolean, fields: Record<string, unknown> = {}) => ({
  number, title: `PR 제목 ${number}`, body: '', isDraft, closingIssuesReferences: { nodes: [] }, ...fields,
});

function runRoadmap(fixture: Record<string, unknown>) {
  const folder = mkdtempSync(join(tmpdir(), 'roadmap-next-'));
  const fakeCli = `#!/usr/bin/env node
    const fs = require('node:fs');
    const path = require('node:path');
    const fixture = JSON.parse(fs.readFileSync(process.env.ROADMAP_TEST_FIXTURE, 'utf8'));
    if (path.basename(process.argv[1]) === 'git') {
      if (process.argv.slice(2).join(' ') !== 'show origin/main:ROADMAP.md') throw Error('Unexpected git command');
      process.stdout.write(fixture.markdown);
    } else {
      const args = process.argv.slice(2);
      const query = args.at(-1);
      if (!query.startsWith('query=query')) throw Error('Expected a read-only GraphQL query');
      const key = query.includes('associatedPullRequests') ? 'recent' : query.includes('projectV2') ? 'project' : query.includes('pullRequests') ? 'pulls' : 'issues';
      if (!args.includes('--paginate') || !args.includes('--slurp')) {
        throw Error('Expected a paginated GraphQL query');
      }
      if (key === 'project' && !query.includes('fieldValueByName(name: "작업 순서")')) throw Error('Missing order field');
      if (key === 'recent' && !query.includes('ref(qualifiedName: "refs/heads/main")')) throw Error('Expected the main branch');
      const rows = fixture[key];
      if (!rows) {
        process.stderr.write('Failed with a simulated private response and secret');
        process.exit(1);
      }
      const pages = [rows.slice(0, 2), rows.slice(2)].map(nodes => ({ data: {
        repository: {
          issues: { nodes },
          pullRequests: { nodes },
          ref: { target: { oid: fixture.mainOid, associatedPullRequests: { nodes } } },
        },
        user: { projectV2: { items: { nodes } } },
      } }));
      process.stdout.write(JSON.stringify(pages));
    }
  `;
  const fixturePath = join(folder, 'fixture.json');
  try {
    writeFileSync(fixturePath, JSON.stringify({ markdown, mainOid, ...fixture }));
    for (const name of ['git', 'gh']) writeFileSync(join(folder, name), fakeCli, { mode: 0o755 });
    return execFileSync(process.execPath, [script], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${folder}${delimiter}${process.env.PATH}`, ROADMAP_TEST_FIXTURE: fixturePath },
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const numbers = (section: string) => [...section.matchAll(/\[#(\d+) /g)].map(match => Number(match[1]));

describe('roadmap:next', () => {
  it('resumes active PRs and issues, skips blocked and completed work, and respects Project order', () => {
    const output = runRoadmap({
      issues: [
        issue(284), issue(287), issue(283), issue(282, { issueDependenciesSummary: { blockedBy: 1 } }),
        issue(302, { labels: { nodes: [{ name: 'status: 보류' }] } }), issue(303), issue(304),
        issue(305), issue(306, { milestone: { state: 'OPEN', title: '추가 시장 목표' } }),
        issue(271, { parent: { number: 287, repository } }),
        issue(190, { milestone: { title: '종료된 목표', state: 'CLOSED' } }), issue(200),
      ],
      project: [
        projectItem(283, 1, 'Done'), projectItem(287, 2), projectItem(284, 3, 'In Progress'),
        projectItem(304, 10), projectItem(305, 11, 'Todo', { isArchived: true }), projectItem(303, 23),
        projectItem(306, 9), projectItem(190, 6), projectItem(200, 7, 'Blocked'),
        projectItem(271, 0.5, 'Todo', { content: { number: 271, title: '하위 이슈', parent: { number: 287, repository }, repository } }),
      ],
      pulls: [pull(307, false, { body: 'Refs #271\n[인수인계](handoff/features/role.md)', headRefName: 'codex/role' }), pull(156, true)],
    });
    const [active, next, drafts] = output.split(/다음 착수 후보|열린 초안 PR/);
    expect(active).toContain('GitHub Project #2');
    expect(numbers(active!)).toEqual([307, 287, 284]);
    expect(active).toContain('브랜치 codex/role · handoff/features/role.md');
    expect(active).toContain(`진행 중인 하위 이슈 [#271](${github}/issues/271)`);
    expect(numbers(next!)).toEqual([306, 304, 303]);
    expect(next).toContain(`](${github}/issues/306) · 추가 시장 목표 · 검수용 목표 306`);
    expect(numbers(drafts!)).toEqual([156]);
    expect(output).toContain('열린 초안 PR · 참고용, 다른 PR 반영 여부 확인');
    expect(output).not.toContain('공개하지 않을 후속 문장');
  });

  it('resumes a parent with an in-progress child and reports the PR that merged into the tip of main', () => {
    const parent = { number: 284, repository };
    const mainMerge = { baseRefName: 'main', repository, mergeCommit: { oid: mainOid } };
    const output = runRoadmap({
      issues: [issue(284), issue(287), issue(283), issue(302), issue(271, { parent })],
      project: [projectItem(271, 0.5, 'In Progress', { content: { number: 271, parent, repository } })],
      pulls: [],
      recent: [
        pull(309, false, { ...mainMerge, mergeCommit: { oid: 'earlier-merge' } }),
        pull(310, false, { ...mainMerge, baseRefName: 'feature' }),
        pull(311, false, { ...mainMerge, repository: { nameWithOwner: 'fork/stuck-again-today' } }),
        pull(308, false, mainMerge),
      ],
    });
    const [active, next, recent] = output.split(/다음 착수 후보|최근 병합 PR/);
    expect(numbers(active!)).toEqual([284]);
    expect(active).toContain(`진행 중인 하위 이슈 [#271](${github}/issues/271)`);
    expect(numbers(next!)).toEqual([287, 283, 302]);
    expect(numbers(recent!)).toEqual([308]);
    expect(output).not.toContain('배포');
  });

  it('omits the latest merge when main has no associated PR with a matching merge commit', () => {
    const output = runRoadmap({
      issues: [issue(284)],
      project: [],
      pulls: [],
      recent: [pull(308, false, { baseRefName: 'main', repository, mergeCommit: null })],
    });
    expect(output).not.toContain('최근 병합 PR');
    expect(numbers(output)).toEqual([284]);
  });

  it('shows dependency waits for active work and excludes unstarted or held work from recommendations', () => {
    const blocked = { issueDependenciesSummary: { blockedBy: 1 } };
    const progressing = { labels: { nodes: [{ name: 'In Progress' }] } };
    const output = runRoadmap({
      issues: [
        issue(284, blocked), issue(287, blocked), issue(283), issue(282, blocked), issue(302),
        issue(303, { ...blocked, labels: { nodes: [{ name: '보류' }] } }),
        issue(271, { ...progressing, parent: { number: 287, repository } }),
        issue(272, { ...progressing, ...blocked, parent: { number: 283, repository } }),
      ],
      project: [projectItem(284, 1, 'In Progress'), projectItem(303, 23, 'In Progress')],
      pulls: [],
    });
    const [active, next] = output.split('다음 착수 후보');
    expect(numbers(active!)).toEqual([284, 287, 283]);
    expect(active).toContain('검수용 목표 284 · 선행 작업 대기');
    expect(active).toContain('검수용 목표 287 · 선행 작업 대기 · 진행 중인 하위 이슈');
    expect(active).toContain(`진행 중인 하위 이슈 [#272](${github}/issues/272) (선행 작업 대기)`);
    expect(numbers(next!)).toEqual([302]);
  });

  it('falls back to the document numbers and caps the candidates when Project is unavailable', () => {
    const output = runRoadmap({ issues: [304, 282, 150, 271, 303, 302].map(number => issue(number)), pulls: [] });
    expect(output).toContain('origin/main ROADMAP.md (Project 상태 미확인)');
    expect(numbers(output)).toEqual([302, 282, 303]);
    expect(output).not.toContain('simulated private response');
  });

  it('marks unverified states and keeps the document candidates if GitHub cannot be reached', () => {
    const output = runRoadmap({});
    expect(output).toContain('Project 상태, GitHub 이슈·마일스톤, GitHub PR 미확인');
    expect(output).toContain('다음 착수 후보 · 이슈 상태 미확인');
    expect(numbers(output)).toEqual([284, 287, 283]);
    expect(output).toContain(`](${github}/issues/284) · 시장`);
    expect(output).not.toContain('최근 병합 PR');
    expect(output).not.toContain('secret');
  });
});
