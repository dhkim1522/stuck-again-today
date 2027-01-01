// The policy runner can load this file from the base tree without npm dependencies.
export const uiChromePath = 'src/ui/UiChrome.tsx';

export const uiChromeComponents = Object.freeze({
  ActionButton: ['ui-action', 'btn', 'act', 'go'],
  ActionLink: ['ui-action'],
  TextButton: ['ui-text-button'],
  SceneActionButton: ['sleep'],
  ActionRow: ['btns'],
  Panel: ['ui-panel'],
  ConfirmationPanel: ['modal', 'set-confirm'],
  TabBar: ['ui-tabs'],
  TabButton: [], // TabBar owns the markup context and TabButton sets the tab state.
  DisclosureButton: ['ui-disclosure-button'],
  IconButton: ['hbtn', 'ui-icon-button'],
  CompactFilterButton: ['ui-filter-button'],
  PanelHeader: ['ui-header', 'ui-header-title', 'ui-header-actions'],
  StatusBadge: ['ui-status-badge'],
  EmptyState: ['empty', 'ui-empty-state'],
});

export const uiComponentModules = {
  UiChrome: uiChromeComponents,
  BackButton: { BackButton: ['ui-back-button-labeled'] },
  ConfirmationDialog: { ConfirmationDialog: ['exit-layer', 'exit-confirm'] },
  PlaceResult: { PlaceResult: ['place-result'] },
  LifeChoiceDialog: { LifeChoiceDialog: ['life-choice-dialog', 'fork-modal'] },
  FullVersionDialog: { FullVersionDialog: ['full-version-card'] },
};

const componentSources = new Set(Object.keys(uiComponentModules).map(name => `src/ui/${name}.tsx`));

export function isSharedComponentSource(path) {
  return componentSources.has(path);
}

export const sharedClasses = new Set(Object.values(uiComponentModules)
  .flatMap(module => Object.values(module).flat()));
export const sharedComponents = new Set(Object.values(uiComponentModules)
  .flatMap(module => Object.keys(module)));

export const sharedStyles = new Set(['src/ui/console-ui.css', 'src/ui/style.css']);
export const sharedUtilities = new Set([
  't9', 't11', 't11b', 't14', 'px6', 'icon', 'new', 'dimmed', 'title', 'sub', 'txt',
]);
export const sharedLayoutClasses = new Set(['ui-filter-group']);
export const sharedVariants = {
  'ui-action': ['main'], btn: ['main'], act: ['buy', 'sell', 'ok'],
};

export const foundationalProperties = new Set([
  '--bg', '--sheet', '--card', '--line', '--edge', '--ink', '--sub', '--dim', '--up', '--down',
  '--sun', '--sun-deep', '--hud', '--grip', '--ease-out', '--sheet-move', '--touch-size', '--badge-scale',
]);

export function isDesignCustomProperty(property) {
  return foundationalProperties.has(property) || /^--(?:ui|reading|stock-row)-[\w-]+$/.test(property);
}
