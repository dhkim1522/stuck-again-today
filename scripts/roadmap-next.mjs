import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const run = promisify(execFile);
const repository = 'dhkim1522/stuck-again-today';
const github = `https://github.com/${repository}`;
const repo = 'repository(owner: "dhkim1522", name: "stuck-again-today")';
const pagination = 'first: 100, after: $endCursor';
const pageInfo = 'pageInfo { hasNextPage endCursor }';

const queries = {
  issues: `query($endCursor: String) {
    ${repo} { issues(states: OPEN, ${pagination}) {
      ${pageInfo}
      nodes {
        number title body parent { number repository { nameWithOwner } }
        milestone { title state }
        labels(first: 50) { nodes { name } }
        issueDependenciesSummary { blockedBy }
      }
    } }
  }`,
  pulls: `query($endCursor: String) {
    ${repo} { pullRequests(states: OPEN, ${pagination}, orderBy: {field: UPDATED_AT, direction: DESC}) {
      ${pageInfo}
      nodes {
        number title isDraft headRefName body labels(first: 50) { nodes { name } }
        closingIssuesReferences(first: 50) { nodes { number repository { nameWithOwner } } }
      }
    } }
  }`,
  project: `query($endCursor: String) {
    user(login: "dhkim1522") { projectV2(number: 2) { items(${pagination}) {
      ${pageInfo}
      nodes {
        isArchived
        content { ... on Issue {
          number title state repository { nameWithOwner } parent { number repository { nameWithOwner } }
        } }
        order: fieldValueByName(name: "작업 순서") { ... on ProjectV2ItemFieldNumberValue { number } }
        status: fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
      }
    } } }
  }`,
  recent: `query($endCursor: String) {
    ${repo} { ref(qualifiedName: "refs/heads/main") { target { ... on Commit {
      oid
      associatedPullRequests(${pagination}) {
        ${pageInfo}
        nodes { number title baseRefName repository { nameWithOwner } mergeCommit { oid } }
      }
    } } } }
  }`,
};

async function githubPages(query, readNodes) {
  try {
    const { stdout } = await run('gh', ['api', 'graphql', '--paginate', '--slurp', '-f', `query=${query}`], {
      cwd,
      timeout: 8000,
      maxBuffer: 8 * 1024 * 1024,
    });
    const pages = JSON.parse(stdout).map(page => page.errors?.length ? null : readNodes(page.data));
    if (!pages.length || pages.some(nodes => !Array.isArray(nodes))) {
      return null;
    }
    return pages.flat();
  } catch {
    return null;
  }
}

function mainMergePulls(data) {
  const commit = data?.repository?.ref?.target;
  return commit?.associatedPullRequests?.nodes?.filter(pull =>
    pull.repository?.nameWithOwner === repository &&
    pull.baseRefName === 'main' &&
    pull.mergeCommit?.oid === commit.oid);
}

async function readRoadmap() {
  try {
    const { stdout } = await run('git', ['show', 'origin/main:ROADMAP.md'], { cwd });
    return { source: 'origin/main ROADMAP.md', markdown: stdout };
  } catch {
    const markdown = await readFile(new URL('../ROADMAP.md', import.meta.url), 'utf8').catch(() => '');
    return { source: '작업 폴더 ROADMAP.md', markdown };
  }
}

function roadmapIssues(markdown) {
  const section = markdown.split(/^## /m).find(heading => heading.startsWith('기능 로드맵')) ?? '';
  return section.split('\n').filter(line => line.startsWith('|')).flatMap(line => {
    const milestone = line.match(/\[\d+ · ([^\]]+)\]\([^)]*\/milestone\/\d+\)/)?.[1];
    const entries = line.matchAll(/(?:\|\s*|<br>\s*)(\d+)\.\s*\[#(\d+) ([^\]]+)\]\([^)]*\/issues\/\2\)/g);
    return [...entries].map(([, order, number, title]) => ({
      order: Number(order), number: Number(number), title, milestone,
    }));
  });
}

const inactive = /^(blocked|on hold|hold|paused|deferred|wontfix|won't fix|done|complete[d]?|cancel[l]?ed|보류|일시 중단|막힘|차단|완료|취소)$/i;
const inProgress = /^(in[ -]progress|doing|wip|진행\s*중)$/i;

function matchesStatus(pattern, value, labels) {
  const names = [value, ...(labels?.nodes ?? []).map(label => label.name)];
  return names.some(name => pattern.test(name?.replace(/^status\s*[:/]\s*/i, '').trim()));
}

function singleLine(value) {
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').trim();
}

function issueLine(item) {
  const goal = item.body?.match(/^#{1,6}\s+(?:로드맵 범위|목표)[ \t]*\r?\n(?:[ \t]*\r?\n)*([^#\r\n][^\r\n]*)/m)?.[1];
  const milestone = item.milestone?.title ?? item.milestone;
  const link = `- [#${item.number} ${singleLine(item.title)}](${github}/issues/${item.number})`;
  return [link, milestone && singleLine(milestone), goal && singleLine(goal)].filter(Boolean).join(' · ');
}

function pullLine(pull) {
  return `- [#${pull.number} ${singleLine(pull.title)}](${github}/pull/${pull.number})`;
}

function pullDetails(pull) {
  const handoff = pull.body.match(/\bhandoff\/features\/[\w-]+\.md\b/)?.[0];
  return [pull.headRefName && `브랜치 ${singleLine(pull.headRefName)}`, handoff].filter(Boolean);
}

const [roadmap, issueList, pullList, projectList, mainMerges] = await Promise.all([
  readRoadmap(),
  githubPages(queries.issues, data => data?.repository?.issues?.nodes),
  githubPages(queries.pulls, data => data?.repository?.pullRequests?.nodes),
  githubPages(queries.project, data => data?.user?.projectV2?.items?.nodes),
  githubPages(queries.recent, mainMergePulls),
]);
const recentMerge = mainMerges?.[0];

const issues = new Map(issueList?.map(issue => [issue.number, issue]));
const project = new Map(projectList?.filter(item => item.content?.repository?.nameWithOwner === repository)
  .map(item => [item.content.number, item]));
const roadmapByNumber = new Map(roadmapIssues(roadmap.markdown).map(issue => [issue.number, issue]));
let projectOrders = 0;

for (const [number, item] of project) {
  const order = item.order?.number;
  if (!Number.isFinite(order) || order <= 0 || item.content.parent) continue;
  projectOrders++;
  roadmapByNumber.set(number, { ...roadmapByNumber.get(number), ...item.content, order });
}

const activePulls = pullList?.filter(pull => !pull.isDraft && !matchesStatus(inactive, null, pull.labels)) ?? [];
const drafts = pullList?.filter(pull => pull.isDraft) ?? [];
const linkedIssues = new Set();
for (const pull of activePulls) {
  const references = pull.closingIssuesReferences.nodes.filter(issue => issue.repository.nameWithOwner === repository)
    .map(issue => issue.number);
  const refs = [...pull.body.matchAll(/^\s*(?:[-*]\s+)?Refs\s+#(\d+)\b/gim)].map(match => Number(match[1]));
  for (const number of [...references, ...refs]) linkedIssues.add(number);
}

function isCurrent(issue, item) {
  return (!issueList || issue) && !item?.isArchived && item?.content.state !== 'CLOSED' &&
    issue?.milestone?.state !== 'CLOSED' &&
    !matchesStatus(inactive, item?.status?.name, issue?.labels);
}

function isWaitingForDependency(issue) {
  return issue?.issueDependenciesSummary?.blockedBy > 0;
}

function isInProgress(number, issue, item) {
  return linkedIssues.has(number) || matchesStatus(inProgress, item?.status?.name, issue?.labels);
}

const activeChildren = new Map();
for (const number of new Set([...issues.keys(), ...project.keys()])) {
  const issue = issues.get(number);
  const item = project.get(number);
  const parent = issue?.parent ?? item?.content.parent;
  if (parent?.repository.nameWithOwner !== repository || !isCurrent(issue, item) || !isInProgress(number, issue, item)) continue;
  const siblings = activeChildren.get(parent.number) ?? [];
  activeChildren.set(parent.number, [...siblings, number]);
}

const activeIssues = [];
const nextIssues = [];
for (const entry of [...roadmapByNumber.values()].sort((a, b) => a.order - b.order || a.number - b.number)) {
  const issue = issues.get(entry.number);
  const item = project.get(entry.number);
  if (issue?.parent || item?.content.parent || !isCurrent(issue, item)) continue;
  const hasProgress = isInProgress(entry.number, issue, item) || activeChildren.has(entry.number);
  if (!hasProgress && isWaitingForDependency(issue)) continue;
  const target = hasProgress ? activeIssues : nextIssues;
  target.push({ ...entry, ...issue, milestone: issue?.milestone ?? entry.milestone });
}

const ordering = !projectOrders ? roadmap.source : projectOrders === roadmapByNumber.size
  ? 'GitHub Project #2'
  : `GitHub Project #2 · 작업 순서 없는 항목은 ${roadmap.source}`;
const unverified = [
  !projectList ? 'Project 상태' : !projectOrders ? 'Project 작업 순서' : '',
  !issueList ? 'GitHub 이슈·마일스톤' : '',
  !pullList ? 'GitHub PR' : '',
].filter(Boolean);

console.log(`로드맵 기준 · ${ordering}${unverified.length ? ` (${unverified.join(', ')} 미확인)` : ''}`);
console.log('\n먼저 확인할 진행 항목');
if (!activePulls.length && !activeIssues.length) {
  console.log(pullList && issueList && projectList ? '- 확인된 진행 항목 없음' : '- 조회된 자료에서 확인된 진행 항목 없음');
}
for (const pull of activePulls) console.log([pullLine(pull), '열린 PR', ...pullDetails(pull)].join(' · '));
for (const issue of activeIssues) {
  const children = activeChildren.get(issue.number);
  const childLinks = children?.map(number => {
    const waiting = isWaitingForDependency(issues.get(number)) ? ' (선행 작업 대기)' : '';
    return `[#${number}](${github}/issues/${number})${waiting}`;
  }).join(', ');
  console.log([
    issueLine(issue),
    isWaitingForDependency(issue) && '선행 작업 대기',
    childLinks && `진행 중인 하위 이슈 ${childLinks}`,
  ].filter(Boolean).join(' · '));
}

console.log(`\n다음 착수 후보${issueList ? '' : ' · 이슈 상태 미확인'}`);
if (!nextIssues.length) console.log(roadmapByNumber.size ? '- 현재 후보 없음' : '- 로드맵의 작업 번호를 확인하지 못했습니다.');
for (const issue of nextIssues.slice(0, 3)) console.log(issueLine(issue));

if (drafts.length) {
  console.log('\n열린 초안 PR · 참고용, 다른 PR 반영 여부 확인');
  for (const pull of drafts) console.log([pullLine(pull), ...pullDetails(pull)].join(' · '));
}

if (recentMerge) {
  console.log('\n최근 병합 PR');
  console.log(pullLine(recentMerge));
}
