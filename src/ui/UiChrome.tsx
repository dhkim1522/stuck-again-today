import { createElement, type ComponentPropsWithRef, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './art.tsx';

function withClassName(base: string, className?: string) {
  return className ? `${base} ${className}` : base;
}

const actionText = { small: 't9', regular: 't11', strong: 't11b', inherit: '' };
type ActionText = keyof typeof actionText;

const actionVariants = {
  secondary: { style: 'btn', text: 'regular' },
  primary: { style: 'btn main', text: 'strong' },
  start: { style: 'btn main go', text: 'strong' },
  go: { style: 'go', text: 'strong' },
  buy: { style: 'act buy', text: 'strong' },
  sell: { style: 'act sell', text: 'strong' },
  trade: { style: 'act', text: 'strong' },
  tradeConfirm: { style: 'act ok', text: 'strong' },
  bare: { style: '', text: 'inherit' },
  listRow: { style: '', text: 'inherit' },
  stockRow: { style: '', text: 'inherit' },
} as const;

type ActionVariant = keyof typeof actionVariants;
type ButtonProps = ComponentPropsWithRef<'button'>;

function actionClass(variant: ActionVariant, textSize?: ActionText, className?: string) {
  const { style, text } = actionVariants[variant];
  const size = actionText[textSize ?? text];
  return [style, 'ui-action', size, className].filter(Boolean).join(' ');
}

/** size="scene"은 장면 위에 바로 놓인 버튼의 높이(56)다. 창 안의 버튼은 기본 높이(52)를 쓴다. */
type ActionButtonProps = ButtonProps & { variant?: ActionVariant; textSize?: ActionText; size?: 'scene' };

export function ActionButton({ variant = 'secondary', textSize, size, className, style, type = 'button', ...button }: ActionButtonProps) {
  const listTone = variant === 'listRow' ? 'list-row' : variant === 'stockRow' ? 'stock-row' : undefined;
  const sized = size === 'scene' ? { minHeight: 'var(--ui-scene-action-size)', ...style } : style;
  return <button data-tone={listTone} {...button} style={sized} type={type} className={actionClass(variant, textSize, className)} />;
}

type ActionLinkProps = ComponentPropsWithRef<'a'> & { textSize?: ActionText };

export function ActionLink({ textSize = 'small', className, ...link }: ActionLinkProps) {
  return <a {...link} className={actionClass('bare', textSize, className)} />;
}

export function TextButton({ type = 'button', className, ...button }: ButtonProps) {
  return <button {...button} type={type} className={withClassName('ui-text-button t9', className)} />;
}

export function SceneActionButton({ type = 'button', className, ...button }: ButtonProps) {
  return <button {...button} type={type} className={withClassName('sleep px6 t11b', className)} />;
}

export function ActionRow({ className, ...row }: ComponentPropsWithRef<'div'>) {
  return <div {...row} className={withClassName('btns', className)} />;
}

type PanelProps = (
  | (ComponentPropsWithRef<'div'> & { as?: 'div' })
  | (ComponentPropsWithRef<'form'> & { as: 'form' })
  | (ComponentPropsWithRef<'main'> & { as: 'main' })
) & { framed?: boolean; modal?: boolean };

export function Panel({ as = 'div', framed = true, modal = false, className, ...panel }: PanelProps) {
  const classes = modal ? withClassName('modal', className) : className;
  return createElement(as, { ...panel, className: framed ? withClassName('ui-panel', classes) : classes });
}

type ConfirmationAction = {
  label: string;
  onClick: () => void;
  ref?: ButtonProps['ref'];
};

type ConfirmationPanelProps = Omit<ComponentPropsWithRef<'div'>,
  'role' | 'aria-modal' | 'aria-labelledby' | 'aria-describedby' | 'aria-busy' | 'children' | 'title'
> & {
  idPrefix: string;
  title: string;
  description?: ReactNode;
  legacy?: boolean;
  feedback?: ReactNode;
  busy?: boolean;
  cancel: ConfirmationAction;
  confirm: ConfirmationAction;
};

export function ConfirmationPanel({
  idPrefix, title, description, legacy = false, feedback, busy, cancel, confirm, className, ...panel
}: ConfirmationPanelProps) {
  const Title = legacy ? 'span' : 'h2';
  const Description = legacy ? 'span' : 'p';
  const titleId = legacy ? idPrefix : `${idPrefix}-title`;
  const descriptionId = description && !legacy ? `${idPrefix}-description` : undefined;
  return (
    <Panel {...panel} modal className={withClassName('set-confirm', className)} role="dialog" aria-modal="true"
      aria-labelledby={titleId} aria-describedby={descriptionId} aria-busy={busy}>
      <Title className="t14 title" id={titleId}>{title}</Title>
      {(legacy || !!description) && <Description className="t9 sub txt" id={descriptionId}>{description}</Description>}
      {feedback}
      <ActionRow>
        <ActionButton ref={cancel.ref} disabled={busy} onClick={cancel.onClick}>{cancel.label}</ActionButton>
        <ActionButton variant="primary" ref={confirm.ref} disabled={busy} onClick={confirm.onClick}>{confirm.label}</ActionButton>
      </ActionRow>
    </Panel>
  );
}

type TabBarProps = (
  | (Omit<ComponentPropsWithRef<'div'>, 'role'> & { mode?: 'tabs' })
  | (Omit<ComponentPropsWithRef<'nav'>, 'role'> & { mode: 'navigation' })
);

function moveTab(event: KeyboardEvent<HTMLElement>) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;

  const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > [role="tab"]:enabled')];
  const current = tabs.findIndex(tab => tab === event.target);
  if (current < 0) return;

  event.preventDefault();
  const last = tabs.length - 1;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? last
    : event.key === 'ArrowLeft' ? (current + last) % tabs.length : (current + 1) % tabs.length;
  if (next === current) return;
  const tab = tabs[next]!;
  tab.focus({ preventScroll: true });
  tab.click();
}

export function TabBar({ mode = 'tabs', className, onKeyDown, ...bar }: TabBarProps) {
  const navigation = mode === 'navigation';
  return createElement(navigation ? 'nav' : 'div', {
    ...bar,
    className: withClassName('ui-tabs', className),
    role: navigation ? undefined : 'tablist',
    onKeyDown: navigation ? onKeyDown : (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      moveTab(event);
    },
  });
}

type TabButtonProps = Omit<ButtonProps, 'aria-pressed' | 'aria-selected' | 'aria-current' | 'role' | 'tabIndex'> & {
  selected: boolean;
  mode?: 'tab' | 'page';
};

export function TabButton({ mode = 'tab', selected, type = 'button', ...button }: TabButtonProps) {
  if (mode === 'page') return <button {...button} type={type} aria-current={selected ? 'page' : undefined} />;
  return <button {...button} type={type} role="tab" aria-selected={selected} tabIndex={selected ? 0 : -1} />;
}

type DisclosureButtonProps = Omit<ButtonProps, 'aria-expanded' | 'type'> & {
  expanded: boolean;
};

export function DisclosureButton({ expanded, className, ...button }: DisclosureButtonProps) {
  return <button {...button} type="button" className={withClassName('ui-disclosure-button', className)} aria-expanded={expanded} />;
}

type IconButtonProps = Omit<ButtonProps, 'aria-label' | 'children'> & {
  icon: IconName;
  label: string;
  iconSize?: number;
  iconOn?: boolean;
  placement?: 'panel' | 'hud';
  children?: ReactNode;
};

export function IconButton({ icon, label, iconSize, iconOn, placement = 'panel', className, children, type = 'button', ...button }: IconButtonProps) {
  const hud = placement === 'hud';
  return (
    <button {...button} type={type} className={withClassName(hud ? 'hbtn' : 'ui-icon-button', className)} aria-label={label}>
      <Icon name={icon} size={iconSize ?? (hud ? 26 : 20)} on={iconOn} />
      {children}
    </button>
  );
}

type CompactFilterButtonProps = Omit<ButtonProps, 'type' | 'aria-pressed'> & {
  selected: boolean;
};

export function CompactFilterButton({ selected, className, ...button }: CompactFilterButtonProps) {
  return <button {...button} type="button" className={withClassName('ui-filter-button', className)} aria-pressed={selected} />;
}

type PanelHeaderProps = {
  title: ReactNode;
  density?: 'compact';
  heading?: Pick<ComponentPropsWithRef<'h1'>, 'id' | 'ref' | 'tabIndex'>;
  icon?: IconName;
  className?: string;
  closeLabel?: string;
  closeClassName?: string;
  onClose?: () => void;
  leading?: ReactNode;
  actions?: ReactNode;
};

export function PanelHeader({ title, density, heading, icon, className, closeLabel = '닫기', closeClassName, onClose, leading, actions }: PanelHeaderProps) {
  return (
    <header className={withClassName('ui-header', className)} data-density={density}>
      <div className="ui-header-title">
        {leading}
        {icon && <Icon name={icon} size={22} />}
        {heading ? <h1 {...heading}>{title}</h1> : <span>{title}</span>}
      </div>
      {(actions || onClose) && (
        <div className="ui-header-actions">
          {actions}
          {onClose && <IconButton icon="x" label={closeLabel} className={closeClassName} onClick={onClose} />}
        </div>
      )}
    </header>
  );
}

type StatusTone = 'rumor' | 'official' | 'life' | 'warning' | 'friend' | 'up' | 'down' | 'neutral';

const statusTones: Partial<Record<string, StatusTone>> = {
  소문: 'rumor',
  '공식 발표': 'official',
  생활: 'life',
  신용: 'warning',
  친구: 'friend',
};

export function StatusBadge({ label, tone = statusTones[label] ?? 'neutral' }: { label: string; tone?: StatusTone }) {
  return <span className="ui-status-badge" data-tone={tone}>{label}</span>;
}

type EmptyStateProps = {
  icon: IconName;
  title: string;
  text?: string;
  action?: { label: string; onClick: () => void };
};

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="empty ui-empty-state">
      <Icon name={icon} size={48} className="dimmed" />
      <span className="t11">{title}</span>
      {text && <span className="t9 sub">{text}</span>}
      {action && <ActionButton variant="go" onClick={action.onClick}>{action.label}</ActionButton>}
    </div>
  );
}
