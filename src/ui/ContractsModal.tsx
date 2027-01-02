import { DAILY_SWEEP_BONUS } from '../sim/catalog';
import { formatMoney, getLocalDateKey } from '../sim/engine';
import type { CityState, CompanyState } from '../sim/types';
import { IconCheck, IconContracts, IconPrestige } from './Icons';
import { Badge, Button, Card, Modal, SectionHeader, StatBar } from './kit';

interface ContractsModalProps {
  company: CompanyState;
  city: CityState;
  onClose: () => void;
  onClaim: (contractId: string) => void;
  onClaimAll: () => void;
  onClaimSweep: () => void;
}

const TIER_LABEL: Record<string, { label: string; tone: 'emerald' | 'cyan' | 'gold' }> = {
  easy: { label: 'Easy', tone: 'emerald' },
  standard: { label: 'Standard', tone: 'cyan' },
  hard: { label: 'Hard', tone: 'gold' },
  major: { label: 'Major', tone: 'gold' },
};

export function ContractsModal({
  company,
  city,
  onClose,
  onClaim,
  onClaimAll,
  onClaimSweep,
}: ContractsModalProps) {
  const todayKey = getLocalDateKey();
  const readyCount = city.contracts.filter((c) => c.completed && !c.claimed).length;
  const claimedCount = city.contracts.filter((c) => c.claimed).length;
  const totalCount = Math.max(4, city.contracts.length);
  const sweepAlreadyClaimed = company.dailySweepClaimedDate === todayKey;
  const canClaimSweep =
    city.contracts.length >= 4 &&
    city.contracts.every((c) => c.claimed) &&
    !sweepAlreadyClaimed;

  const totalReadyCash = city.contracts
    .filter((c) => c.completed && !c.claimed)
    .reduce((sum, c) => sum + c.rewardCash, 0);
  const totalReadyBp = city.contracts
    .filter((c) => c.completed && !c.claimed)
    .reduce((sum, c) => sum + c.rewardBlueprints, 0);

  return (
    <Modal
      id="contracts-modal"
      title="Daily Contracts"
      icon={<IconContracts size={18} />}
      onClose={onClose}
      closeLabel="Close Daily Contracts"
    >
      <div className="panel-row" style={{ gap: 8, alignItems: 'center' }}>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>
          4 contracts refresh each calendar day — no infinite respawn. Complete all 4 for the Daily Sweep Bonus.
        </div>
        <Badge tone="cyan">{claimedCount}/{totalCount} today</Badge>
      </div>

      <Card
        id="daily-sweep-banner"
        tone={canClaimSweep ? 'gold' : sweepAlreadyClaimed ? 'emerald' : 'default'}
      >
        <div className="panel-row">
          <div>
            <SectionHeader
              title="Daily Sweep Bonus"
              icon={<IconPrestige size={14} />}
            />
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {sweepAlreadyClaimed
                ? 'Collected for today. New contracts arrive tomorrow.'
                : `Claim all 4 Daily Contracts (${claimedCount}/4) to unlock bonus cash & Blueprints.`}
            </div>
          </div>
          <div className="mono" style={{ textAlign: 'right', fontSize: 12, whiteSpace: 'nowrap' }}>
            <div style={{ color: 'var(--signal-emerald)', fontWeight: 800 }}>
              +{formatMoney(DAILY_SWEEP_BONUS.cash)}
            </div>
            <div style={{ color: 'var(--signal-gold)', fontWeight: 800 }}>
              +{DAILY_SWEEP_BONUS.bp} BP
            </div>
          </div>
        </div>
        <Button
          id="claim-daily-sweep-btn"
          variant={canClaimSweep ? 'accent' : 'surface'}
          size="sm"
          icon={sweepAlreadyClaimed ? <IconCheck size={14} /> : canClaimSweep ? <IconPrestige size={14} /> : undefined}
          disabled={!canClaimSweep}
          onClick={onClaimSweep}
        >
          {sweepAlreadyClaimed
            ? 'Sweep Claimed'
            : canClaimSweep
              ? 'Claim Daily Sweep'
              : `${claimedCount}/4 Contracts Claimed`}
        </Button>
      </Card>

      {readyCount >= 2 && (
        <Button
          id="claim-all-contracts-btn"
          variant="accent"
          size="sm"
          icon={<IconCheck size={14} />}
          onClick={onClaimAll}
        >
          Claim All {readyCount} (+{formatMoney(totalReadyCash)} · +{totalReadyBp} BP)
        </Button>
      )}

      {city.contracts.map((ct) => {
        const pct = Math.min(100, Math.round((ct.progress / Math.max(1, ct.target)) * 100));
        const tierMeta = TIER_LABEL[ct.tier ?? 'standard'] ?? TIER_LABEL.standard;
        return (
          <Card
            key={ct.id}
            tone={ct.completed && !ct.claimed ? 'gold' : 'default'}
            className={ct.claimed ? 'contract-card--claimed' : ''}
          >
            <div className="panel-row" style={ct.claimed ? { opacity: 0.7 } : undefined}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Badge tone={tierMeta.tone}>{tierMeta.label}</Badge>
                  <span style={{ fontWeight: 800, fontSize: 13 }}>{ct.title}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {ct.description}
                </div>
              </div>
              <div className="mono" style={{ textAlign: 'right', fontSize: 12, whiteSpace: 'nowrap' }}>
                <div style={{ color: 'var(--signal-emerald)', fontWeight: 800 }}>
                  +{formatMoney(ct.rewardCash)}
                </div>
                <div style={{ color: 'var(--signal-gold)', fontWeight: 800 }}>
                  +{ct.rewardBlueprints} BP
                </div>
              </div>
            </div>

            <div className="panel-row" style={{ fontSize: 12 }}>
              <div style={{ flex: 1 }}>
                <StatBar
                  pct={ct.claimed ? 100 : pct}
                  height={6}
                  color={
                    ct.claimed
                      ? 'var(--signal-emerald)'
                      : ct.completed
                        ? 'var(--signal-gold)'
                        : 'var(--signal-cyan)'
                  }
                />
              </div>
              <span className="mono" style={{ fontWeight: 800 }}>
                {ct.claimed ? 'DONE' : `${Math.min(ct.target, ct.progress)}/${ct.target}`}
              </span>
            </div>

            <Button
              variant={ct.completed && !ct.claimed ? 'accent' : 'surface'}
              size="sm"
              icon={ct.completed || ct.claimed ? <IconCheck size={14} /> : undefined}
              disabled={!ct.completed || ct.claimed}
              onClick={() => onClaim(ct.id)}
            >
              {ct.claimed ? 'Claimed Today' : ct.completed ? 'Claim Reward' : `${pct}% Complete`}
            </Button>
          </Card>
        );
      })}
    </Modal>
  );
}
