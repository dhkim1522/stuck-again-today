import postcss from 'postcss';
import { parseSync, Visitor } from 'vite';
import { isSharedComponentSource, sharedClasses } from '../../scripts/policy/ui-registry.mjs';
import { scanUI } from '../../scripts/policy/ui-scan.mjs';

export const uiCopyFiles = ['src/data/guide.ts', 'src/data/notices.ts', 'src/data/recoveryCopy.ts'];

const colorProperty = /^(?:--[\w-]+|background(?:-image)?|border(?:-[\w-]+)?|outline|(?:box|text)-shadow|filter|fill|stroke|text-decoration|[\w-]*\bcolor)$/;
const colorLiteral = /#[0-9a-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*(?:[-+.\d]|[\w-]+\s+[-+.\d])/i;
const colorKeyword = /^(?:transparent|currentcolor|inherit|initial|unset|revert(?:-layer)?|none|context-fill|context-stroke|center|top|bottom|left|right|repeat|space|round|fixed|scroll|local|cover|contain)$/i;
const sizeLiteral = /(?:\d*\.)?\d+(?:px|r?em|%|[sld]?v(?:w|h|min|max|i|b)|cq(?:w|h|i|b|min|max)|ch|ex|cap|lh|rlh|pt|pc|cm|mm|in|q)(?![\w-])/i;
const colorUrl = /url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\s*\)/gi;
const copyTag = /^(?:p|small|span|div|section)$/;
const copyClass = /(?:^|-)(?:description|desc|subtitle|hint|help-text|blurb|intro)(?:-|$)/i;
const copyProp = /^(?:description|subtitle|hint|helpText)$/;
const copyExcludedClass = /^(?:sr-only|visually-hidden|screen-reader-only|a11y-only)$/;

function styleRule(property, value) {
  if (/^font(?:-size)?$/.test(property) && (typeof value === 'number' || sizeLiteral.test(value))) {
    return ['글자 크기', '공통 글자 크기 적용 여부'];
  }
  if (typeof value !== 'string' || !colorProperty.test(property)) return;
  const color = value.replace(colorUrl, '');
  const namedColor = /(?:^|-)color$|^(?:background|fill|stroke)$/.test(property) &&
    /^[a-z]+$/i.test(color) && !colorKeyword.test(color);
  if (colorLiteral.test(color) || namedColor) return ['색', '공통 색 토큰 적용 여부'];
}

function cssFindings(source, path) {
  const findings = [];
  postcss.parse(source, { from: path }).walkDecls(decl => {
    const finding = styleRule(decl.prop.toLowerCase(), decl.value);
    if (!finding) return;
    const [kind, instruction] = finding;
    const context = [];
    for (let node = decl.parent; node.type !== 'root'; node = node.parent) {
      context.unshift((node.selector ?? `@${node.name} ${node.params}`).replace(/\s+/g, ' '));
    }
    const text = `${decl.prop}: ${decl.value}`;
    findings.push({
      level: '검토', key: `CSS ${context.join(' / ')} ${text}`, line: decl.source.start.line,
      message: `${kind} 직접 지정 (${text}) · ${instruction}`,
    });
  });
  return findings;
}

// 분기와 템플릿의 정적 부분만 읽는다. 식별자나 함수의 반환값까지 추적하지 않는다.
function* staticValues(node) {
  switch (node?.type) {
    case 'JSXExpressionContainer':
      yield* staticValues(node.expression);
      break;
    case 'JSXText':
    case 'Literal':
      if (typeof node.value === 'string' || typeof node.value === 'number') {
        yield { value: node.value, start: node.start };
      }
      break;
    case 'TemplateLiteral':
      yield { value: node.quasis.map(part => part.value.cooked ?? part.value.raw).join('…'), start: node.start };
      break;
    case 'BinaryExpression': {
      if (node.operator !== '+') break;
      const left = [...staticValues(node.left)];
      const right = [...staticValues(node.right)];
      if (!left.length && !right.length) break;
      for (const a of left.length ? left : [{ value: '…' }]) {
        for (const b of right.length ? right : [{ value: '…' }]) {
          yield { value: a.value + b.value, start: node.start };
        }
      }
      break;
    }
    case 'ConditionalExpression':
      yield* staticValues(node.consequent);
      yield* staticValues(node.alternate);
      break;
    case 'LogicalExpression':
      if (node.operator !== '&&') yield* staticValues(node.left);
      yield* staticValues(node.right);
      break;
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      yield* staticValues(node.expression);
      break;
  }
}

function inspectCopy(node, report, { explicit, korean = false }) {
  for (const { value, start } of staticValues(node)) {
    const text = String(value).replace(/\s+/g, ' ').trim();
    if (text.split(' ').length < (explicit ? 3 : 4) || (korean && !/[가-힣]/.test(text))) continue;
    if ((!explicit || korean) && !/(?:[.!?。]|(?:요|니다))$/.test(text)) continue;
    const excerpt = text.length > 76 ? `${text.slice(0, 75)}…` : text;
    report('검토', `문구 ${text}`, start, `설명 문구 후보 “${excerpt}” · 진행에 필요한지 확인`);
  }
}

function dataCopyFindings(program, path, report) {
  const guide = path === 'src/data/guide.ts';
  const hiddenKey = /^(?:title|label|yes|no|prefix|news)$|morning/i;
  new Visitor({
    Property({ key, value }) {
      const name = key.name ?? key.value;
      if (typeof name !== 'string' || (guide ? name !== 'text' : hiddenKey.test(name))) return;
      inspectCopy(value, report, { explicit: true, korean: true });
    },
    VariableDeclarator({ init }) {
      if (guide) inspectCopy(init, report, { explicit: true, korean: true });
    },
  }).visit(program);
}

function jsxFindings(program, path, source, report) {
  const excludesCopy = [];
  const checkShared = !isSharedComponentSource(path);
  const inspectChildren = (children, explicit) => {
    for (const child of children) inspectCopy(child, report, { explicit });
  };

  new Visitor({
    JSXElement({ openingElement, children }) {
      const tag = source.slice(openingElement.name.start, openingElement.name.end);
      const native = openingElement.name.type === 'JSXIdentifier' && /^[a-z]/.test(tag);
      const attributes = new Map(openingElement.attributes
        .filter(attr => attr.type === 'JSXAttribute')
        .map(attr => [attr.name.name, attr.value]));
      const roles = [...staticValues(attributes.get('role'))].map(part => part.value);
      const type = [...staticValues(attributes.get('type'))].map(part => part.value);
      const classes = new Map();
      for (const { value, start } of staticValues(attributes.get('className'))) {
        for (const name of String(value).split(/\s+/).filter(Boolean)) classes.set(name, start);
      }

      if (checkShared) {
        const bypass = [...classes].filter(([name]) => sharedClasses.has(name));
        for (const [name, start] of bypass) {
          report('실패', `공통 클래스 ${tag} ${name}`, start, `공통 클래스 “${name}” 직접 적용 · UiChrome 부품 사용`);
        }

        const rawControl = tag === 'button' ||
          (tag === 'input' && type.some(name => ['button', 'submit', 'reset', 'image'].includes(name))) ||
          (native && roles.some(role => ['button', 'tab', 'tablist'].includes(role)));
        const rawDialog = tag === 'dialog' || (native &&
          (classes.has('modal') || attributes.has('aria-modal') || roles.some(role => ['dialog', 'alertdialog'].includes(role))));
        if (!bypass.length && (rawControl || rawDialog)) {
          const kind = rawDialog ? '창' : '조작부';
          const identity = [...classes.keys(), ...roles, ...type].sort().join(' ');
          report('검토', `직접 구현 ${kind} ${tag} ${identity}`, openingElement.start,
            `${kind} <${tag}> 직접 구현 · 공통 부품을 쓸 수 있는지 확인`);
        }
      }

      const style = attributes.get('style')?.expression;
      if (style?.type === 'ObjectExpression') {
        for (const prop of style.properties) {
          if (prop.type !== 'Property') continue;
          const name = prop.key.name ?? prop.key.value;
          if (typeof name !== 'string') continue;
          const property = name.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`);
          for (const { value, start } of staticValues(prop.value)) {
            const finding = styleRule(property, value);
            if (!finding) continue;
            const [kind, instruction] = finding;
            report('검토', `JSX 스타일 ${tag} ${property} ${value}`, start,
              `${kind} 직접 지정 (${name}: ${value}) · ${instruction}`);
          }
        }
      }

      const skipCopy = Boolean(excludesCopy.at(-1) || /^(?:button|a|label|svg|style|script)$/.test(tag) ||
        roles.some(role => ['status', 'alert', 'button', 'tab'].includes(role)) || attributes.has('aria-live') ||
        [...classes.keys()].some(name => copyExcludedClass.test(name)));
      excludesCopy.push(skipCopy);
      if (skipCopy) return;

      const explicit = tag === 'p' || tag === 'small' || [...classes.keys()].some(name => copyClass.test(name));
      if (explicit || copyTag.test(tag)) inspectChildren(children, explicit);

      if (!native) {
        for (const [name, value] of attributes) {
          if (copyProp.test(name) || (tag === 'EmptyState' && name === 'text')) inspectCopy(value, report, { explicit: true });
        }
      }
    },
    'JSXElement:exit'() {
      excludesCopy.pop();
    },
    JSXFragment({ children }) {
      if (!excludesCopy.at(-1)) inspectChildren(children, false);
    },
  }).visit(program);
}

export function findUiStandards(source, path) {
  const overrides = scanUI(source, path).findings.filter(({ rule }) => rule === 'override')
    .map(({ detail, line, message }) => ({
      level: '실패', key: `공통 부품 재정의 ${detail}`, line, message: `${message} ${detail}`,
    }));
  if (path.endsWith('.css')) return [...cssFindings(source, path), ...overrides];

  const { program, errors } = parseSync(path, source);
  if (errors.length) throw new Error(`${path} · ${errors[0].message}`);
  const findings = [];
  const report = (level, key, start, message) => {
    const line = source.slice(0, start).split('\n').length;
    findings.push({ level, key, line, message });
  };
  if (uiCopyFiles.includes(path)) dataCopyFindings(program, path, report);
  else jsxFindings(program, path, source, report);
  return [...findings, ...overrides];
}
