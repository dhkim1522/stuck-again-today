import {
  isDesignCustomProperty, sharedClasses, sharedComponents, sharedStyles, sharedUtilities,
  sharedVariants, isSharedComponentSource, uiComponentModules,
} from './ui-registry.mjs';

const voidTags = /^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/;
const internalLayout = /^(?:display|gap|row-gap|column-gap|flex-(?:direction|wrap|flow)|grid(?:-template(?:-.+)?|-auto-.+|-gap)?|place-(?:content|items)|align-(?:content|items)|justify-(?:content|items)|(?:min-|max-)?(?:width|height|inline-size|block-size)|aspect-ratio)$/;
const colorProperty = /^(?:--[\w-]+|background(?:-image)?|border(?:-[\w-]+)?|outline(?:-[\w-]+)?|(?:box|text)-shadow|filter|fill|stroke|text-decoration|[\w-]*color)$/;
const literalColor = /#[0-9a-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*(?:[-+.\d]|[\w-]+\s+[-+.\d])/i;
const colorKeyword = /^(?:transparent|currentcolor|inherit|initial|unset|revert(?:-layer)?|none|context-fill|context-stroke|center|top|bottom|left|right|repeat|space|round|fixed|scroll|local|cover|contain)$/i;
const literalSize = /(?:\d*\.)?\d+(?:px|r?em|%|[sld]?v(?:w|h|min|max|i|b)|cq(?:w|h|i|b|min|max)|ch|ex|cap|lh|rlh|pt|pc|cm|mm|in|q)(?![\w-])/i;
const appearance = /^(?:all|font(?:-.+)?|line-height|letter-spacing|white-space|color|fill|stroke|text-.+|background(?:-.+)?|border(?:-.+)?|outline(?:-.+)?|(?:box|text)-shadow|padding(?:-.+)?|opacity|filter|clip-path|appearance|pointer-events|visibility|cursor|content|transform(?:-.+)?|translate|rotate|scale|zoom|backface-visibility|animation(?:-.+)?|transition(?:-.+)?|touch-action|user-select|word-break|overflow-wrap|--.+)$/;
const pseudoAppearance = /^(?:display|position|inset(?:-.+)?|top|right|bottom|left|(?:min-|max-)?(?:width|height|inline-size|block-size)|z-index)$/;
const skipSource = /\/\*[^]*?\*\/|<!--[\s\S]*?-->|(^|[^:\\])\/\/[^\r\n]*/gm;
const blank = match => match.replace(/[^\r\n]/g, ' ');
const compact = value => value.trim().replace(/\s+/g, ' ');
const classesFrom = text => [...text.matchAll(/[\w-]+/g)].map(([name]) => name);
const propName = value => value.startsWith('--') ? value : value.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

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

function localClassNames(source) {
  const code = maskedCode(source);
  const bindings = new Map();
  for (const match of source.matchAll(/\bconst\s+([\w$]+)\s*=\s*(['"`])([\w\s-]+)\2(?=\s*(?:as const\b|[;,}]|\r?\n|$))/g)) {
    if (code.slice(match.index, match.index + 5) !== 'const') continue;
    const [, name, , value] = match;
    bindings.set(name, bindings.has(name) ? '' : value);
  }
  return bindings;
}

function classNames(value = '', bindings) {
  const name = value.match(/^\{\s*([\w$]+)\s*\}$/)?.[1];
  if (name) return classesFrom(bindings.get(name) ?? '');
  const literals = [...value.matchAll(/["'`]([\s\S]*?)["'`]/g)].map(([, part]) => part);
  return classesFrom(literals.length ? literals.join(' ') : value.replace(/^\{[^]*\}$/, ''));
}

function staticValue(value = '') {
  return value.replace(/^\{\s*|\s*\}$/g, '').replace(/^(['"`])([\s\S]*)\1$/, '$2').trim();
}

function sharedTagName(tag, aliases) {
  const [namespace, name] = tag.split('.');
  return aliases.get(namespace) === '*' ? name : aliases.get(tag) ?? tag;
}

function actualSharedTag(tag, aliases) {
  return sharedComponents.has(sharedTagName(tag, aliases));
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
    const offset = match.index + match[0].match(/^[;,{}]?\s*/)[0].length;
    declarations.push({ property, value: /^[-+]?\d+(?:\.\d+)?$/.test(text) ? Number(text) : compact(text), offset });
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
  const own = native ? item.name : shared ? sharedTagName(item.name, aliases) : '@';
  const children = item.children.map(child => markupShape(child, aliases)).filter(Boolean);
  const natives = children.flatMap(child => child.natives);
  if (native || shared) natives.push(own);
  return {
    key: `${own}[${interaction}](${children.map(child => child.key).join(',')})`,
    count: 1 + children.reduce((n, child) => n + child.count, 0),
    natives,
  };
}

// Keep strings and function arguments intact while walking declaration blocks and selector lists.
const cssTokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\[^]|[()[\]{},;+~]/g;

function selectorList(source) {
  const branches = [];
  let depth = 0;
  let start = 0;
  for (const { 0: token, index } of source.matchAll(cssTokens)) {
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (token === ',' && !depth) {
      branches.push(source.slice(start, index).trim());
      start = index + 1;
    }
  }
  return [...branches, source.slice(start).trim()].filter(Boolean);
}

function* cssRules(source, path) {
  const blocks = [{ branches: [], declarations: [] }];
  let depth = 0;
  let start = 0;
  function addDeclaration(block, end) {
    if (blocks.length > 1) block.declarations.push([start, end]);
  }
  for (const { 0: token, index } of source.matchAll(cssTokens)) {
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (depth) continue;
    const block = blocks.at(-1);
    if (token === '{') {
      const prelude = source.slice(start, index).trim();
      const own = prelude.startsWith('@') ? [] : selectorList(prelude);
      if (own.length * Math.max(1, block.branches.length) > 1024) {
        throw new Error(`${path} · CSS 선택자 분기를 1024개 이하로 줄이세요.`);
      }
      const branches = own.length && block.branches.length ? own.flatMap(selector => block.branches.map(parent => {
        const substitutions = [...selector.matchAll(/"[^"]*"|'[^']*'|\\[^]|&/g)].filter(([token]) => token === '&');
        if (parent.length * Math.max(1, substitutions.length) + selector.length > 16384) {
          throw new Error(`${path} · 중첩된 CSS 선택자를 16384자 이하로 줄이세요.`);
        }
        if (!substitutions.length) return `${parent} ${selector}`;
        let expanded = selector;
        for (const { index: at } of substitutions.reverse()) {
          expanded = expanded.slice(0, at) + parent + expanded.slice(at + 1);
        }
        return expanded;
      })) : own.length ? own : block.branches;
      const scoped = block.scoped || /^@scope\b/.test(prelude);
      blocks.push({ branches, prelude, scoped, declarations: [] });
      start = index + 1;
    } else if (token === ';') {
      addDeclaration(block, index + 1);
      start = index + 1;
    } else if (token === '}' && blocks.length > 1) {
      addDeclaration(block, index);
      blocks.pop();
      if (block.declarations.length) {
        const offset = block.declarations[0][0];
        let body = '';
        for (const [from, to] of block.declarations) {
          body += blank(source.slice(offset + body.length, from)) + source.slice(from, to);
        }
        const { branches, scoped } = block;
        yield { branches, scoped, selector: compact(branches.join(', ') || block.prelude), body, offset };
      }
      start = index + 1;
    }
  }
}

function cssDeclarations(body) {
  const declarations = [];
  let depth = 0;
  let start = 0;
  for (const { 0: token, index } of (body + ';').matchAll(cssTokens)) {
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (token !== ';' || depth) continue;
    const match = body.slice(start, index).match(/^(\s*)([\w-]+)\s*:\s*([^]*)$/);
    if (match) {
      const [, leading, property, value] = match;
      declarations.push({
        property: property.startsWith('--') ? property : property.toLowerCase(),
        value: compact(value),
        offset: start + leading.length,
      });
    }
    start = index + 1;
  }
  return declarations;
}

function targetsSharedControl(selector, aliases, direct = false) {
  // These selectors test other elements. They do not target the shared element itself.
  const positive = selector.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, '').trim();
  let depth = 0;
  let start = 0;
  const boundaries = direct ? /[+~>\s]/ : /[+~]/;
  const selectorTokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\[^]|[()[\]+~>\s]/g;
  for (const { 0: token, index } of positive.matchAll(selectorTokens)) {
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (!depth && boundaries.test(token.at(0)) && token.length === 1) start = index + 1;
  }
  const target = positive.slice(start).trimStart();
  const attributes = [];
  const elements = target.replace(/\[(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\]"'])*\]/g, match => {
    attributes.push(match);
    return '';
  });
  const classes = [...elements.matchAll(/\.([\w-]+)/g)].map(([, name]) => name);
  for (const attribute of attributes) {
    const match = attribute.match(/^\[\s*class\s*(~=|=|\^=|\$=|\*=)\s*(?:"([^"]+)"|'([^']+)'|([\w-]+))\s*\]$/i);
    if (match) classes.push(...(match[2] ?? match[3] ?? match[4]).trim().split(/\s+/));
  }
  return classes.some(name => sharedClasses.has(name) || aliases.has(name)) ||
    /(?:^|[\s>+~,(])button(?=[\s.:[#>),+~]|$)/.test(elements) ||
    attributes.some(attribute => /^\[\s*(?:aria-(?:selected|pressed)(?=[\s=\]])|(?:aria-current|role)\s*=\s*(['"]?)(?:page|tab|tablist)\1\s*\])/i.test(attribute));
}

function isSharedDefinition(selector) {
  const unscoped = selector.replace(/^#stage(?:\[(?:data-chapter-edition|data-compact)\])*\s+/, '');
  const owner = unscoped.match(/^\.([\w-]+)/)?.[1];
  if (/:(?:has|is|where)\(/.test(unscoped.replace(/:is\((?:\s*\[aria-[^\]]+\]\s*,?)+\)/g, ''))) return false;
  const states = /\[\s*(?:aria-(?:selected|pressed|current|busy|disabled|expanded)|data-(?:tone|density))(?=[\s=\]])[^\]]*\]/g;
  const structure = unscoped.replace(states, '');
  if (!owner) return /^button(?::|$)/.test(structure) && !/[\s.#>+~[\]]/.test(structure);
  return sharedClasses.has(owner) && !/[#+~[\]]/.test(structure) &&
    [...structure.matchAll(/\.([\w-]+)/g)].every(([, name], index) =>
      index === 0 || sharedUtilities.has(name) || sharedClasses.has(name) || sharedVariants[owner]?.includes(name));
}

function isSharedStyle(path, selector) {
  if (sharedStyles.has(path)) return isSharedDefinition(selector);
  // 전체 버전 창은 승인된 전용 부품이라 자기 CSS 한 곳에서만 모습을 정한다.
  if (path === 'src/ui/full-version.css') return /^\.full-version-[\w-]+(?=[:\s.]|$)/.test(selector) &&
    isSharedDefinition(selector);
  return path === 'src/ui/back-button.css' && /^\.ui-back-button-labeled(?=[:\s]|$)/.test(selector) &&
    isSharedDefinition(selector);
}

function isSharedTokenDefinition(path, branches, scoped, property) {
  if (scoped || !branches.length) return false;
  return branches.every(branch => {
    if (isSharedStyle(path, branch)) return true;
    if (!/^:root$|^#stage(?:\[data-chapter-edition\])?$/.test(branch)) return false;
    if (path === 'src/ui/style.css') return !/^--(?:ui|reading|stock-row)-/.test(property);
    if (path === 'src/ui/console-ui.css') return property.startsWith('--ui-');
    return path === 'src/ui/reading-layout.css' && property.startsWith('--reading-');
  });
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
    const aliases = new Map();
    for (const { specifier, local, name } of readImports(source)) {
      const module = specifier.match(/(?:^|\/)(UiChrome|BackButton)(?:\.[jt]sx?)?$/)?.[1];
      if (module && (name === '*' || Object.hasOwn(uiComponentModules[module], name))) aliases.set(local, name);
    }
    const bindings = isHtml ? new Map() : localClassNames(source);
    for (const item of findMarkup(source, isHtml)) {
      tags.push(item.name);
      const report = reportAt(item.offset);
      const attrs = item.attributes;
      const name = item.name;
      const native = /^[a-z]/.test(name);
      const shared = actualSharedTag(name, aliases);
      const elementClasses = classNames(attrs.get('className') ?? attrs.get('class'), bindings);
      if (shared) {
        for (const name of [...elementClasses, ...classNames(attrs.get('closeClassName'), bindings)]) classes.add(name);
      }
      if (!isSharedComponentSource(path)) {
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
            if (!isSharedComponentSource(path) && (isDesignCustomProperty(declaration.property) ||
                (shared && (appearance.test(declaration.property) || internalLayout.test(declaration.property))))) {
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
    if (!isSharedComponentSource(path) && !isHtml) {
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
      for (const { selector, branches, scoped, body, offset: bodyOffset } of cssRules(sheet, path)) {
        const overrideTargets = branches.filter(branch =>
          targetsSharedControl(branch, styleAliases) && !(!scoped && isSharedStyle(path, branch)));
        const offset = start + bodyOffset;
        const directTargets = overrideTargets.filter(branch => targetsSharedControl(branch, styleAliases, true));
        const declarations = cssDeclarations(body);
        for (const { property, value, offset: declarationOffset } of declarations) {
          const report = reportAt(offset + declarationOffset);
          checkStyle(property, value, (rule, detail, message) => report(rule, `${selector} { ${detail} }`, message));
          const scopedToken = isDesignCustomProperty(property) && !isSharedTokenDefinition(path, branches, scoped, property);
          if (scopedToken || (overrideTargets.length && (appearance.test(property) ||
              (directTargets.length && internalLayout.test(property)) ||
              (property === 'display' && /^none(?:\s*!important)?$/i.test(value)) ||
              (pseudoAppearance.test(property) && overrideTargets.some(branch => /::|:(?:before|after)\b/.test(branch)))))) {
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
