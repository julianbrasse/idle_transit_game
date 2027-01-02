import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { TRANSIT_COLORS } from '../../sim/catalog';
import type { ColorOption } from '../../sim/types';
import { IconClose } from '../Icons';

export type ButtonVariant = 'primary' | 'accent' | 'surface' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ToneVariant = 'default' | 'cyan' | 'emerald' | 'gold' | 'coral' | 'muted';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}

export function Button({
  variant = 'surface',
  size = 'md',
  fullWidth = false,
  icon,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`it-btn it-btn--${variant} it-btn--${size} ${fullWidth ? 'it-btn--full' : ''} ${className}`.trim()}
      {...rest}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md';
  active?: boolean;
  children: ReactNode;
}

export function IconButton({
  size = 'md',
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={`it-icon-btn it-icon-btn--${size} ${active ? 'is-active' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

interface ModalProps {
  id?: string;
  title: string;
  icon?: ReactNode;
  headerRight?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  children: ReactNode;
}

export function Modal({
  id,
  title,
  icon,
  headerRight,
  onClose,
  closeLabel = 'Close',
  children,
}: ModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        id={id}
        className="modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <div className="modal-header">
          <div className="modal-title">
            {icon}
            {title}
          </div>
          <div className="it-modal-right">
            {headerRight}
            <IconButton onClick={onClose} aria-label={closeLabel}>
              <IconClose size={16} />
            </IconButton>
          </div>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

interface CardProps {
  tone?: 'default' | 'highlight' | 'emerald' | 'gold' | 'danger';
  className?: string;
  id?: string;
  children: ReactNode;
}

export function Card({ tone = 'default', className = '', id, children }: CardProps) {
  return (
    <div id={id} className={`it-card it-card--${tone} ${className}`.trim()}>
      {children}
    </div>
  );
}

interface BadgeProps {
  tone?: 'cyan' | 'emerald' | 'gold' | 'coral' | 'muted';
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'cyan', className = '', children }: BadgeProps) {
  return <span className={`it-badge it-badge--${tone} mono ${className}`.trim()}>{children}</span>;
}

interface LayoutBoxProps {
  gap?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
  children: ReactNode;
}

export function Stack({ gap = 2, className = '', children }: LayoutBoxProps) {
  return <div className={`it-stack it-gap-${gap} ${className}`.trim()}>{children}</div>;
}

export function Cluster({ gap = 2, className = '', children }: LayoutBoxProps) {
  return <div className={`it-cluster it-gap-${gap} ${className}`.trim()}>{children}</div>;
}

interface SegmentedTabsProps<T extends string> {
  options: Array<{ id: T; label: string; icon?: ReactNode; badge?: string | number }>;
  value: T;
  onChange: (id: T) => void;
  idPrefix?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  idPrefix,
}: SegmentedTabsProps<T>) {
  return (
    <div className="it-tabs" role="tablist">
      {options.map((opt) => (
        <button
          key={opt.id}
          id={idPrefix ? `${idPrefix}-${opt.id}` : undefined}
          type="button"
          role="tab"
          aria-selected={value === opt.id}
          className={`it-tab ${value === opt.id ? 'is-active' : ''}`}
          onClick={() => onChange(opt.id)}
        >
          {opt.icon}
          <span>{opt.label}</span>
          {opt.badge !== undefined && <span className="it-tab-badge mono">{opt.badge}</span>}
        </button>
      ))}
    </div>
  );
}

interface ColorSwatchPickerProps {
  colors?: ColorOption[];
  value: string;
  onChange: (hex: string) => void;
  idPrefix?: string;
  compact?: boolean;
}

export function ColorSwatchPicker({
  colors = TRANSIT_COLORS,
  value,
  onChange,
  idPrefix,
  compact = false,
}: ColorSwatchPickerProps) {
  const norm = value.toUpperCase();
  return (
    <div className={`it-swatches ${compact ? 'is-compact' : ''}`} role="radiogroup" aria-label="Color palette">
      {colors.map((c) => {
        const selected = c.hex.toUpperCase() === norm;
        return (
          <button
            key={c.id}
            id={idPrefix ? `${idPrefix}-${c.id}` : undefined}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={c.label}
            title={c.label}
            className={`it-swatch ${selected ? 'is-active' : ''}`}
            onClick={() => onChange(c.hex)}
          >
            <span style={{ background: c.hex }} />
          </button>
        );
      })}
    </div>
  );
}

interface StatBarProps {
  pct: number;
  color?: string;
  height?: number;
}

export function StatBar({ pct, color = 'var(--signal-cyan)', height = 6 }: StatBarProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="it-bar" style={{ height }}>
      <div className="it-bar-fill" style={{ width: `${clamped}%`, background: color }} />
    </div>
  );
}

interface UpgradeRowProps {
  id?: string;
  title: string;
  subtitle?: string;
  level: number;
  maxLevel?: number;
  levelLabel?: string;
  deltaText?: string;
  costText?: string;
  canAfford?: boolean;
  disabled?: boolean;
  maxed?: boolean;
  lockedText?: string;
  accentColor?: string;
  onUpgrade: () => void;
}

export function UpgradeRow({
  id,
  title,
  subtitle,
  level,
  maxLevel,
  levelLabel,
  deltaText,
  costText,
  canAfford = true,
  disabled = false,
  maxed = false,
  lockedText,
  accentColor = 'var(--signal-cyan)',
  onUpgrade,
}: UpgradeRowProps) {
  const pct = maxLevel && maxLevel > 0 ? Math.min(100, (level / maxLevel) * 100) : 0;
  return (
    <div id={id} className={`it-upgrade-row ${maxed ? 'is-maxed' : ''} ${lockedText ? 'is-locked' : ''}`}>
      <div className="it-upgrade-main">
        <div className="it-upgrade-head">
          <span className="it-upgrade-title">{title}</span>
          <span className="it-upgrade-lvl mono">
            {levelLabel ?? (maxLevel ? `Lv ${level}/${maxLevel}` : `Lv ${level}`)}
          </span>
        </div>
        {deltaText && <div className="it-upgrade-delta mono">{deltaText}</div>}
        {subtitle && <div className="it-upgrade-sub">{subtitle}</div>}
        {maxLevel && maxLevel > 0 && (
          <div className="it-upgrade-bar">
            <StatBar pct={pct} color={maxed ? 'var(--signal-emerald)' : accentColor} height={4} />
          </div>
        )}
      </div>
      <Button
        variant={maxed ? 'surface' : lockedText ? 'surface' : canAfford ? 'primary' : 'surface'}
        size="sm"
        className="it-upgrade-btn"
        disabled={disabled || maxed || Boolean(lockedText) || !canAfford}
        onClick={onUpgrade}
      >
        {maxed ? 'Maxed' : lockedText ?? costText ?? 'Upgrade'}
      </Button>
    </div>
  );
}

interface SectionHeaderProps {
  title: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  icon,
  badge,
  right,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={`it-section-head ${className}`.trim()}>
      <div className="it-section-head-left">
        {icon && <span className="it-section-head-icon">{icon}</span>}
        <span className="it-section-head-title">{title}</span>
        {badge}
      </div>
      {right && <div className="it-section-head-right">{right}</div>}
    </div>
  );
}

interface KpiGridProps {
  columns?: 2 | 3 | 4;
  className?: string;
  children: ReactNode;
}

export function KpiGrid({ columns = 4, className = '', children }: KpiGridProps) {
  return (
    <div className={`it-kpi-grid it-kpi-grid--${columns} ${className}`.trim()}>
      {children}
    </div>
  );
}

interface KpiTileProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: ToneVariant;
  className?: string;
}

export function KpiTile({
  label,
  value,
  sub,
  tone = 'default',
  className = '',
}: KpiTileProps) {
  return (
    <div className={`it-kpi-tile ${className}`.trim()}>
      <span className="it-kpi-label">{label}</span>
      <span className={`it-kpi-val it-tone--${tone} mono`}>{value}</span>
      {sub !== undefined && <span className="it-kpi-sub">{sub}</span>}
    </div>
  );
}

interface PillChoiceGroupProps<T extends string | number> {
  id?: string;
  options: Array<{ value: T; label: string; id?: string; disabled?: boolean }>;
  value: T;
  onChange: (val: T) => void;
  idPrefix?: string;
  compact?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function PillChoiceGroup<T extends string | number>({
  id,
  options,
  value,
  onChange,
  idPrefix,
  compact = false,
  ariaLabel,
  className = '',
}: PillChoiceGroupProps<T>) {
  return (
    <div
      id={id}
      className={`it-pill-group ${compact ? 'is-compact' : ''} ${className}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const optId = opt.id ?? (idPrefix ? `${idPrefix}-${opt.value}` : undefined);
        return (
          <button
            key={String(opt.value)}
            id={optId}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            className={`it-pill-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface ConfirmButtonProps {
  id?: string;
  confirmId?: string;
  label: string;
  confirmLabel: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
  timeoutMs?: number;
  onConfirm: () => void;
  className?: string;
}

export function ConfirmButton({
  id,
  confirmId,
  label,
  confirmLabel,
  variant = 'surface',
  size = 'sm',
  icon,
  disabled = false,
  ariaLabel,
  timeoutMs = 4000,
  onConfirm,
  className = '',
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), timeoutMs);
    return () => window.clearTimeout(timer);
  }, [armed, timeoutMs]);

  useEffect(() => {
    if (disabled && armed) setArmed(false);
  }, [disabled, armed]);

  return (
    <Button
      id={armed ? confirmId ?? id : id}
      variant={armed ? 'danger' : variant}
      size={size}
      icon={armed ? undefined : icon}
      disabled={disabled}
      aria-label={armed ? `${confirmLabel}` : ariaLabel}
      className={className}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        onConfirm();
      }}
    >
      {armed ? confirmLabel : label}
    </Button>
  );
}

interface KeyValueRowProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  tone?: ToneVariant;
  mono?: boolean;
  className?: string;
}

export function KeyValueRow({
  label,
  value,
  sub,
  tone = 'default',
  mono = true,
  className = '',
}: KeyValueRowProps) {
  return (
    <div className={`it-kv-row ${className}`.trim()}>
      <div className="it-kv-left">
        <span className="it-kv-label">{label}</span>
        {sub !== undefined && <span className="it-kv-sub">{sub}</span>}
      </div>
      <span className={`it-kv-val it-tone--${tone} ${mono ? 'mono' : ''}`.trim()}>{value}</span>
    </div>
  );
}

interface EmptyStateProps {
  id?: string;
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  id,
  icon,
  title,
  description,
  action,
  compact = false,
  className = '',
}: EmptyStateProps) {
  return (
    <div id={id} className={`it-empty ${compact ? 'is-compact' : ''} ${className}`.trim()}>
      {icon && <div className="it-empty-icon">{icon}</div>}
      <div className="it-empty-title">{title}</div>
      {description && <div className="it-empty-desc">{description}</div>}
      {action && <div className="it-empty-action">{action}</div>}
    </div>
  );
}
