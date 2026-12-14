const sharedClasses = new Set([
  'ui-action', 'ui-icon-button', 'ui-panel', 'ui-tabs', 'ui-filter-button', 'ui-text-button',
  'ui-header', 'ui-header-title', 'ui-header-actions', 'ui-status-badge', 'ui-empty-state',
  'btn', 'btns', 'act', 'go', 'sleep', 'hbtn', 'set-confirm',
]);

const sharedComponents = new Set([
  'ActionButton', 'ActionLink', 'TextButton', 'SceneActionButton', 'ActionRow', 'Panel',
  'ConfirmationPanel', 'TabBar', 'TabButton', 'IconButton', 'CompactFilterButton',
  'PanelHeader', 'StatusBadge', 'EmptyState',
]);

const chrome = 'src/ui/UiChrome.tsx';
const sharedStyles = new Set(['src/ui/console-ui.css', 'src/ui/style.css']);
const voidTags = /^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/;
const colorProperty = /^(?:--[\w-]+|background(?:-image)?|border(?:-[\w-]+)?|outline(?:-[\w-]+)?|(?:box|text)-shadow|filter|fill|stroke|text-decoration|[\w-]*color)$/;
const literalColor = /#[0-9a-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*(?:[-+.\d]|[\w-]+\s+[-+.\d])/i;
const colorKeyword = /^(?:transparent|currentcolor|inherit|initial|unset|revert(?:-layer)?|none|context-fill|context-stroke|center|top|bottom|left|right|repeat|space|round|fixed|scroll|local|cover|contain)$/i;
const literalSize = /(?:\d*\.)?\d+(?:px|r?em|%|[sld]?v(?:w|h|min|max|i|b)|cq(?:w|h|i|b|min|max)|ch|ex|cap|lh|rlh|pt|pc|cm|mm|in|q)(?![\w-])/i;
const appearance = /^(?:all|font(?:-.+)?|line-height|letter-spacing|white-space|color|fill|stroke|text-.+|background(?:-.+)?|border(?:-.+)?|outline(?:-.+)?|(?:box|text)-shadow|padding(?:-.+)?|opacity|filter|clip-path|appearance|pointer-events|visibility|cursor|content|--.+)$/;
const skipSource = /\/\*[^]*?\*\/|<!--[\s\S]*?-->|(^|[^:\\])\/\/[^\r\n]*/gm;
const blank = match => match.replace(/[^\r\n]/g, ' ');
const compact = value => value.trim().replace(/\s+/g, ' ');
const classesFrom = text => [...text.matchAll(/[\w-]+/g)].map(([name]) => name);
const propName = value => value.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

function codeOnly(source) {
  return source.replace(/"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|`(?:\\.|[^`\\])*`|\/\*[^]*?\*\/|^\s*\/\/[^\r\n]*/gm, blank);
}

function maskedCode(source) {
  return source.replace(/"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|`(?:\\.|[^`\\])*`|\/\*[^]*?\*\/|<!--[\s\S]*?-->|(^|[^:\\])\/\/[^\r\n]*/gm,
    (match, prefix) => prefix === undefined ? blank(match) : prefix + blank(match.slice(prefix.length)));
}

function readValue(source, offset) {
  const opening = source[offset];
  const pairs = { '{': '}', '"': '"', "'": "'", '`': '`' };
  const closing = pairs[opening];
  if (!closing) {
    const length = source.slice(offset).match(/^[^\s>]+/)?.[0].length ?? 0;
    return offset + length;
  }
  for (let i = offset + 1; i < source.length; i++) {
    if (source[i] === closing) return i + 1;
    if (opening !== '{' && source[i] === '\\') i++;
    if (opening === '{' && pairs[source[i]]) i = readValue(source, i) - 1;
  }
  return source.length;
}

function tagAttributes(source, offset) {
  const attributes = new Map();
  let end = offset;
  while (end < source.length) {
    end += source.slice(end).match(/^\s*/)[0].length;
    if (source[end] === '>' || source.slice(end, end + 2) === '/>') {
      return { attributes, selfClosing: source[end] === '/' };
    }
    if (source[end] === '{') {
      end = readValue(source, end);
      continue;
    }
    const attribute = source.slice(end).match(/^[\w:-]+/)?.[0];
    if (!attribute) return;
    end += attribute.length;
    end += source.slice(end).match(/^\s*/)[0].length;
    if (source[end] !== '=') {
      attributes.set(attribute, '');
      continue;
    }
    end++;
    end += source.slice(end).match(/^\s*/)[0].length;
    const next = readValue(source, end);
    if (next === end) return;
    attributes.set(attribute, source.slice(end, next));
    end = next;
  }
}

export function readImports(source) {
  const imports = [];
  const withoutComments = source.replace(skipSource, (match, prefix) =>
    prefix === undefined ? blank(match) : prefix + blank(match.slice(prefix.length)));
  for (const match of withoutComments.matchAll(/\bimport\s+(?!type\b)([\w$][\w$\s,]*?\{[^{}]*\}|\{[^{}]*\}|[\w$]+\s*,\s*\*\s+as\s+[\w$]+|\*\s+as\s+[\w$]+|[\w$]+)\s+from\s+(['"])([^'"\r\n]+)\2/g)) {
    const [, clause, , specifier] = match;
    const defaultName = clause.match(/^[\w$]+(?=\s*,|$)/)?.[0];
    if (defaultName) imports.push({ name: 'default', local: defaultName, specifier });
    const namespace = clause.match(/\*\s+as\s+([\w$]+)/)?.[1];
    if (namespace) imports.push({ name: '*', local: namespace, specifier });
    for (const entry of clause.match(/\{([^{}]*)\}/)?.[1].split(',') ?? []) {
      const parsed = entry.trim().match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/);
      if (parsed) imports.push({ name: parsed[1], local: parsed[2] ?? parsed[1], specifier });
    }
  }
  return imports;
}

export function readExports(source) {
  const names = new Set();
  for (const match of codeOnly(source).matchAll(/\bexport\s+(?:default\b|(?:async\s+)?(?:function|class|const|let|var)\s+([\w$]+)|\{([^{}]+)\})/g)) {
    if (match[1]) names.add(match[1]);
    else if (match[2]) {
      for (const entry of match[2].split(',')) {
        const name = entry.trim().match(/^[\w$]+(?:\s+as\s+([\w$]+))?$/);
        if (name) names.add(name[1] ?? name[0]);
      }
    } else names.add('default');
  }
  return names;
}

function classNames(value = '') {
  const literals = [...value.matchAll(/["'`]([\s\S]*?)["'`]/g)].map(([, part]) => part);
  return classesFrom(literals.length ? literals.join(' ') : value.replace(/^\{[^]*\}$/, ''));
}

function staticValue(value = '') {
  return value.replace(/^\{\s*|\s*\}$/g, '').replace(/^(['"`])([\s\S]*)\1$/, '$2').trim();
}

function actualSharedTag(tag, aliases) {
  return sharedComponents.has(aliases.get(tag) ?? tag);
}

function checkStyle(property, value, report) {
  if (/^font(?:-size)?$/.test(property) && (typeof value === 'number' || literalSize.test(value))) {
    report('text-size', `${property}: ${value}`, '공통 글자 크기 토큰을 사용하세요.');
  }
  if (typeof value !== 'string' || !colorProperty.test(property)) return;
  const color = value.replace(/url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\s*\)/gi, '');
  const named = /(?:^|-)color$|^(?:background|fill|stroke)$/.test(property) &&
    /^[a-z]+$/i.test(color) && !colorKeyword.test(color);
  if (literalColor.test(color) || named) {
    report('color', `${property}: ${value}`, '공통 색 토큰을 사용하세요.');
  }
}

function styleDeclarations(value) {
  const declarations = [];
  for (const match of value.matchAll(/(?:^|[;,{}\n])\s*(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\s*:\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`|((?:\([^()]*\)|[^,;{}\n])+))/g)) {
    const property = propName(match[1] ?? match[2] ?? match[3]);
    const text = match[4] ?? match[5] ?? match[6] ?? match[7].trim();
    declarations.push({ property, value: /^[-+]?\d+(?:\.\d+)?$/.test(text) ? Number(text) : compact(text), offset: match.index });
  }
  return declarations;
}

function findMarkup(source, isHtml) {
  const visible = isHtml ? source.replace(/<!--[\s\S]*?-->/g, blank) : maskedCode(source);
  const tags = [];
  const stack = [];
  for (const match of visible.matchAll(/<(\/?)([a-zA-Z_$][\w.$:-]*)(?=[\s/>])/g)) {
    const [full, closing, name] = match;
    if (closing) {
      const index = stack.findLastIndex(item => item.name === name);
      if (index !== -1) {
        if (index === stack.length - 1) stack[index].closed = true;
        stack.length = index;
      }
      continue;
    }
    const parsed = tagAttributes(source, match.index + full.length);
    if (!parsed) continue;
    const item = { name, ...parsed, offset: match.index, children: [] };
    const parent = stack.at(-1);
    if (parent) parent.children.push(item);
    tags.push(item);
    if (parsed.selfClosing || voidTags.test(name)) item.closed = true;
    else stack.push(item);
  }
  return tags;
}

function markupShape(item, aliases) {
  if (!item.closed) return;
  const native = /^[a-z]/.test(item.name);
  const shared = actualSharedTag(item.name, aliases);
  const interaction = ['type', 'role', 'onClick', 'aria-pressed', 'aria-modal', 'aria-selected']
    .filter(attribute => item.attributes.has(attribute)).join(',');
  const own = native ? item.name : shared ? aliases.get(item.name) ?? item.name : '@';
  const children = item.children.map(child => markupShape(child, aliases)).filter(Boolean);
  const natives = children.flatMap(child => child.natives);
  if (native || shared) natives.push(own);
  return {
    key: `${own}[${interaction}](${children.map(child => child.key).join(',')})`,
    count: 1 + children.reduce((n, child) => n + child.count, 0),
    natives,
  };
}

export function scanUI(source, path, styleAliases = new Set()) {
  const findings = [];
  const shapes = [];
  const classes = new Set();
  const tags = [];
  const reportAt = offset => (rule, detail, message) => {
    findings.push({ rule, detail: compact(detail), message, line: source.slice(0, offset).split('\n').length });
  };
  if (path.endsWith('.html') || /\.[cm]?[jt]sx?$/.test(path)) {
    const isHtml = path.endsWith('.html');
    const aliases = new Map(readImports(source).filter(({ specifier }) => /(?:^|\/)UiChrome(?:\.[jt]sx?)?$/.test(specifier))
      .map(({ local, name }) => [local, name]));
    for (const item of findMarkup(source, isHtml)) {
      tags.push(item.name);
      const report = reportAt(item.offset);
      const attrs = item.attributes;
      const name = item.name;
      const native = /^[a-z]/.test(name);
      const shared = actualSharedTag(name, aliases);
      const elementClasses = classNames(attrs.get('className') ?? attrs.get('class'));
      if (shared) elementClasses.forEach(name => classes.add(name));
      if (path !== chrome) {
        for (const name of elementClasses) {
          if (sharedClasses.has(name)) report('shared-class', `${item.name} .${name}`, '공통 부품을 직접 렌더하세요.');
        }
        const role = attrs.get('role') ?? '';
        const type = attrs.get('type') ?? '';
        const manualClick = native && (attrs.has('onClick') || attrs.has('onclick')) &&
          (name === 'a' && (!attrs.has('href') || staticValue(attrs.get('href')) === '#') ||
            /^(?:div|span|li)$/.test(name) && (attrs.has('tabIndex') || attrs.has('tabindex') || attrs.has('onKeyDown')));
        if (manualClick || name === 'button' || (name === 'input' && /\b(?:button|submit|reset|image)\b/.test(type)) ||
            (native && /\b(?:button|tab|tablist)\b/.test(role))) {
          report('raw-control', `<${name}> ${staticValue(role)} ${staticValue(type)}`, 'UiChrome의 버튼 또는 탭을 사용하세요.');
        }
        if (name === 'dialog' || (native && (attrs.has('aria-modal') || /\b(?:alert)?dialog\b/.test(role) ||
            elementClasses.includes('modal')))) {
          report('raw-dialog', `<${name}> ${staticValue(role)}`, '기존 창이나 ConfirmationPanel을 사용하세요.');
        }
        if (name === 'Panel' && (/\b(?:alert)?dialog\b/.test(role) || attrs.has('aria-modal'))) {
          const buttons = item.children.flatMap(child => [child, ...child.children])
            .filter(child => /Button$/.test(child.name) || child.name === 'button');
          if (buttons.length === 2 && item.children.some(child => /^h[1-6]$|^PanelHeader$/.test(child.name))) {
            report('manual-confirm', `<${name}> ${staticValue(role)} ${buttons.map(child => child.name).join(' ')}`,
              '두 행동의 확인 창에는 ConfirmationPanel을 사용하세요.');
          }
        }
      }
      for (const [attribute, raw] of attrs) {
        if (attribute === 'style') {
          for (const declaration of styleDeclarations(staticValue(raw))) {
            checkStyle(declaration.property, declaration.value, report);
            if (shared && path !== chrome && appearance.test(declaration.property)) {
              report('override', `<${name}> ${declaration.property}: ${declaration.value}`, '공통 부품 내부 스타일을 공통 구현에서 관리하세요.');
            }
          }
        } else if (/^(?:color|fill|stroke|font-size)$/.test(attribute)) {
          checkStyle(attribute, staticValue(raw), report);
        }
      }
      const shape = markupShape(item, aliases);
      if (shape?.count >= 5 && shape.natives.length >= 3 && new Set(shape.natives).size >= 3) {
        shapes.push({ kind: 'jsx', scope: name, key: shape.key, line: source.slice(0, item.offset).split('\n').length });
      }
    }
    if (path !== chrome && !isHtml) {
      for (const match of source.matchAll(/\b(?:createElement|jsx|jsxs)\s*\(\s*(['"])(button|dialog)\1/g)) {
        if (/\b(?:createElement|jsx|jsxs)\b/.test(maskedCode(source).slice(match.index, match.index + match[0].length))) {
          const dialog = match[2] === 'dialog';
          reportAt(match.index)(dialog ? 'raw-dialog' : 'raw-control', `<${match[2]}>`,
            dialog ? '기존 창이나 ConfirmationPanel을 사용하세요.' : 'UiChrome의 버튼을 사용하세요.');
        }
      }
    }
  }
  if (path.endsWith('.css') || path.endsWith('.html')) {
    const css = source.replace(/\/\*[^]*?\*\//g, blank);
    const rules = path.endsWith('.html') ? [...css.matchAll(/<style(?:\s[^>]*)?>([^]*?)<\/style>/gi)]
      .map(match => [match[1], match.index + match[0].indexOf('>') + 1]) : [[css, 0]];
    for (const [sheet, start] of rules) {
      for (const match of sheet.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
        const selector = compact(match[1]).replace(/^.*;\s*/s, '');
        if (!selector) continue;
        const selectedClasses = [...selector.matchAll(/\.([\w-]+)/g)].map(([, value]) => value);
        const overrides = !sharedStyles.has(path) && (
          selectedClasses.some(name => sharedClasses.has(name) || styleAliases.has(name)) ||
          /(?:^|[\s>+~,(])button(?=[\s.:[#>),+~]|$)/.test(selector)
        );
        const offset = start + match.index + match[0].indexOf('{') + 1;
        const declarations = styleDeclarations(match[2]);
        for (const { property, value, offset: declarationOffset } of declarations) {
          const report = reportAt(offset + declarationOffset);
          checkStyle(property, value, (rule, detail, message) => report(rule, `${selector} { ${detail} }`, message));
          if (overrides && (appearance.test(property) || (property === 'display' && value === 'none'))) {
            report('override', `${selector} { ${property}: ${value} }`, '공통 부품 내부 스타일을 공통 구현에서 관리하세요.');
          }
        }
        if (declarations.length >= 6 && declarations.filter(({ property }) => appearance.test(property)).length >= 3 &&
            !selector.startsWith('@')) {
          const key = declarations.map(({ property, value }) => `${property}:${value}`).sort().join(';');
          shapes.push({ kind: 'css', scope: selector, key, line: source.slice(0, offset).split('\n').length });
        }
      }
    }
  }
  return { findings, shapes, classes, tags };
}
