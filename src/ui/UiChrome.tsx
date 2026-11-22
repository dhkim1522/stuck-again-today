import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icon, type IconName } from './art.tsx';

type IconButtonProps = Omit<ComponentPropsWithRef<'button'>, 'aria-label' | 'children'> & {
  icon: IconName;
  label: string;
  iconSize?: number;
  children?: ReactNode;
};

export function IconButton({ icon, label, iconSize = 20, className, children, type = 'button', ...button }: IconButtonProps) {
  return (
    <button {...button} type={type} className={className ? `ui-icon-button ${className}` : 'ui-icon-button'} aria-label={label}>
      <Icon name={icon} size={iconSize} />
      {children}
    </button>
  );
}

type CompactFilterButtonProps = Omit<ComponentPropsWithRef<'button'>, 'type' | 'aria-pressed'> & {
  selected: boolean;
};

export function CompactFilterButton({ selected, className, ...button }: CompactFilterButtonProps) {
  return <button {...button} type="button" className={className ? `ui-filter-button ${className}` : 'ui-filter-button'} aria-pressed={selected} />;
}

type PanelHeaderProps = {
  title: ReactNode;
  icon?: IconName;
  className?: string;
  closeLabel?: string;
  closeClassName?: string;
  onClose?: () => void;
  leading?: ReactNode;
  actions?: ReactNode;
};

export function PanelHeader({ title, icon, className, closeLabel = '닫기', closeClassName, onClose, leading, actions }: PanelHeaderProps) {
  return (
    <header className={className ? `ui-header ${className}` : 'ui-header'}>
      <div className="ui-header-title">
        {leading}
        {icon && <Icon name={icon} size={22} />}
        <span>{title}</span>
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
