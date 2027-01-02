import { IconClock } from './Icons';
import { formatMoney } from '../sim/engine';
import type { OfflineReport } from '../sim/types';
import { Badge, Button, Card, KeyValueRow, Modal } from './kit';

interface OfflineModalProps {
  report: OfflineReport;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

function formatCapLabel(capSec: number | null): string {
  if (capSec === null) return 'Cap: Unlimited';
  const hrs = Math.round(capSec / 3600);
  return `Cap: ${hrs}h`;
}

export function OfflineModal({ report, onClose }: OfflineModalProps) {
  const totalRiders = report.cityEarnings.reduce((sum, e) => sum + e.ridersServed, 0);

  return (
    <Modal
      id="offline-modal"
      title="Offline Summary"
      icon={<IconClock size={18} />}
      onClose={onClose}
      closeLabel="Close Offline Summary"
    >
      <div className="panel-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <Badge tone="cyan">{formatDuration(report.elapsedSec)} credited</Badge>
        <Badge tone="muted">{formatCapLabel(report.capSec)}</Badge>
        <Badge tone="emerald">Zero Offline Losses</Badge>
      </div>
      {report.wasCapped && (
        <div style={{ fontSize: 12, color: 'var(--signal-amber)', fontWeight: 700 }}>
          Reached your offline cap — upgrade or remove it under Research (Offline Vault Cap).
        </div>
      )}
      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        Automated night-shift operations kept every corridor running smoothly — zero fines, zero debt, and zero breakdowns while offline.
      </div>
      <Card>
        {report.cityEarnings.map((entry) => (
          <KeyValueRow
            key={entry.cityId}
            label={entry.cityName}
            sub={`${entry.ridersServed.toLocaleString()} riders served`}
            value={`+${formatMoney(entry.cashEarned)}`}
            tone="emerald"
          />
        ))}
        <KeyValueRow
          className="is-total"
          label="Total Ridership"
          value={`${totalRiders.toLocaleString()} riders`}
        />
      </Card>
      <Button variant="primary" size="md" fullWidth onClick={onClose}>
        Claim (+{formatMoney(report.totalCashEarned)})
      </Button>
    </Modal>
  );
}
