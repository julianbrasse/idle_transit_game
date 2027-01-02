import { useState } from 'react';
import { IconBook } from './Icons';
import { Modal } from './kit';

interface ManualModalProps {
  onClose: () => void;
}

type ManualSectionId = 'pipeline' | 'editor' | 'modes' | 'economy' | 'progression' | 'controls';

const SECTIONS: Array<{ id: ManualSectionId; label: string }> = [
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'editor', label: 'Build Editor' },
  { id: 'modes', label: 'Modes & Terrain' },
  { id: 'economy', label: 'Economy' },
  { id: 'progression', label: 'Progression' },
  { id: 'controls', label: 'Controls' },
];

export function ManualModal({ onClose }: ManualModalProps) {
  const [section, setSection] = useState<ManualSectionId>('pipeline');

  return (
    <Modal
      id="manual-modal"
      title="Transit Field Manual"
      icon={<IconBook size={18} />}
      onClose={onClose}
      closeLabel="Close Manual"
    >
      <div className="manual-tabs" role="tablist" aria-label="Manual Sections">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            id={`manual-tab-${s.id}`}
            type="button"
            role="tab"
            aria-selected={section === s.id}
            className={`manual-tab ${section === s.id ? 'is-active' : ''}`}
            onClick={() => setSection(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="manual-body">
        {section === 'pipeline' && (
          <div className="manual-section">
            <h3>1. Core Loop &amp; 3-Stage Pipeline</h3>
            <p>
              Every city runs a continuous 3-stage commuter flow. Upgrading the narrowest stage clears bottlenecks and unlocks steady cash flow — zero ads, zero IAP, zero wait timers, and $0 passive upkeep taxes.
            </p>
            <div className="manual-grid">
              <div className="manual-card">
                <strong>Platforms (Station Capacity)</strong>
                <span>+25% platform queue capacity and +10% ticket fare yield per level across the city.</span>
              </div>
              <div className="manual-card">
                <strong>Speed (Fleet Speed)</strong>
                <span>Compounding ×1.15 speed multiplier (+15%/lv) and -5% station dwell time per level (capped -40%).</span>
              </div>
              <div className="manual-card">
                <strong>Hub (Hub Clearing)</strong>
                <span>+25% Central Hub clearing throughput and +5% transfer bonus per level on 2+ line stops.</span>
              </div>
              <div className="manual-card">
                <strong>OD Flows &amp; Transfers</strong>
                <span>Riders target stations by role &amp; time of day, switching lines at interchanges or walking automatic walkways (&le; 140px) between nearby stops &amp; Ferry piers for transfer bonuses.</span>
              </div>
            </div>
            <p className="manual-tip">
              Tap any station to inspect its <strong>Role badge</strong>, clickable <strong>Walk link</strong> chips, <strong>Top Destinations</strong> demand bars, and live map OD flow arcs. Overfilled stops (95%+ for 12s) trigger a Transit Crisis — upgrade Platforms, raise Station Level (Lv 0–8), deploy a vehicle, or trigger Hold to Boost to clear the jam.
            </p>
          </div>
        )}

        {section === 'editor' && (
          <div className="manual-section">
            <h3>2. Plan &amp; Build Editor</h3>
            <p>
              The simulation keeps running while you draft so you can earn funds while previewing new corridors. Panning, zooming, and drafting all work while Paused. Changes only charge cash when you tap Apply.
            </p>
            <div className="manual-grid">
              <div className="manual-card">
                <strong>Undo/Redo &amp; Blank-City Start</strong>
                <span>Every new city starts blank. Use Build to place a Depot, stops, and lines with 30-step Undo/Redo (<code>Ctrl/Cmd+Z</code>, <code>Ctrl/Cmd+Shift+Z</code>).</span>
              </div>
              <div className="manual-card">
                <strong>Flat Station, Terrain &amp; Shared Infra</strong>
                <span>Stations use flat per-mode pricing (Bus $300 to Elevated $1,300). Corridors scale with length × mode rate plus terrain surcharges, with a -50% shared-corridor discount and gentle line/depot scaling. Vehicle units always deploy at flat prices.</span>
              </div>
              <div className="manual-card">
                <strong>Unified Depot Build Tray</strong>
                <span>Build or Move depots directly inside the unified Build Editor tray (with live district validity, mode chips, and Build/Move confirmation). Expand bays, auto-repair (Lv 2+), and auto track maintenance (Lv 3+).</span>
              </div>
              <div className="manual-card">
                <strong>Automatic Build Heatmap &amp; Undo</strong>
                <span>The live crowd &amp; demand heatmap turns on automatically inside Build Mode. Deleting a station or depot outside Build Mode shows a 5-second Undo toast.</span>
              </div>
              <div className="manual-card">
                <strong>Adjacency District Charters</strong>
                <span>All 5 built-in cities have 7 balanced, non-overlapping districts (2 starter + 5 adjacent charters). Tap locked dashed zones to inspect landmarks &amp; rules.</span>
              </div>
            </div>
            <p className="manual-tip">
              <strong>Map Studio &amp; Community Maps:</strong> Design Island or Landlocked River Valley maps in <strong>Map Studio</strong> and import them via Settings or Cities. Validated PRs in <code>community-maps/</code> bundle automatically!
            </p>
          </div>
        )}

        {section === 'modes' && (
          <div className="manual-section">
            <h3>3. Transit Modes, Priority Lanes &amp; Terrain</h3>
            <p>
              Standard and Hard cities start with Bus (Scenarios lock their own starting mode). Unlock all 6 grounded modes + 24 real-world vehicle models in the permanent <strong>Research Tree</strong> using Blueprints and Cash.
            </p>
            <div className="manual-grid">
              <div className="manual-card">
                <strong>Bus &amp; Tram (Surface)</strong>
                <span>Default fares $4 / $5. Follow real road graphs &amp; bridges. Affected by street traffic unless upgraded with Shared Priority Lanes.</span>
              </div>
              <div className="manual-card">
                <strong>Ferry &amp; Cable Car</strong>
                <span>Default fares $6 / $7. Ferry docks snap to coasts, lakes &amp; winding rivers; Cable Cars span hills &amp; water overhead — traffic-immune.</span>
              </div>
              <div className="manual-card">
                <strong>Metro &amp; Elevated Rail</strong>
                <span>Default fares $8 / $10. Grade-separated high-capacity rapid corridors with zero street traffic and premium zone yields.</span>
              </div>
            </div>
            <h4>City-Wide Surface Priority Lanes (Bus &amp; Tram)</h4>
            <ul className="manual-list">
              <li><strong>Mixed Traffic (0):</strong> Shares lanes with cars; full traffic delays apply.</li>
              <li><strong>Painted Transit Lane (1):</strong> -35% traffic delay across all surface lines.</li>
              <li><strong>Signal Priority (2):</strong> -70% traffic delay via green-wave lights.</li>
              <li><strong>Separated Transitway (3):</strong> -100% traffic-immune. Unlocks via <em>Traffic Signals &amp; Calming</em> (-15% traffic/rank) in Research. Upgrade in <strong>City Hub → Infrastructure</strong>.</li>
            </ul>
            <h4>Terrain Mode Restrictions (Outer Districts)</h4>
            <ul className="manual-list">
              <li><strong>Car-Free Historic Zone:</strong> Local roads only — no Buses allowed.</li>
              <li><strong>Steep Alpine Ridge:</strong> No Trams allowed (Cable Car &amp; Metro shine!).</li>
              <li><strong>Soft Silt / Height Limit:</strong> Used sparingly (<code>no-metro</code> / <code>no-elevated</code>) on specific districts.</li>
            </ul>
          </div>
        )}

        {section === 'economy' && (
          <div className="manual-section">
            <h3>4. Zone Tariff Models, Depots &amp; Telemetry</h3>
            <p>
              Real ticket income is collected when riders alight or clear the Central Hub. Stats compare <strong>Actual (30s)</strong> real fares against your <strong>Fleet Ceiling</strong> (max active capacity). Fares use <strong>whole-dollar pricing</strong> across all modes, and core upgrades use clean <strong>5% steps</strong>. Tap any <strong>Fare Receipt</strong> pill to inspect the exact calculation breakdown.
            </p>
            <div className="manual-grid">
              <div className="manual-card">
                <strong>Flat, Zone &amp; Distance Tariffs</strong>
                <span>Switch per city in <strong>Fares &amp; Finance</strong> with a live 3-pill <strong>Yield / Demand / Happiness</strong> trade-off preview: <strong>Flat</strong> (+5 Happiness), <strong>Zone</strong> (+20% / +35% / +50% step + 0.35× Gateway), or <strong>Distance</strong> ($0.50 / $1.00 / $1.50 per km).</span>
              </div>
              <div className="manual-card">
                <strong>OD Connectivity Bonus</strong>
                <span>Connect more origin-destination stop pairs to earn up to <strong>+30% bonus fares</strong> directly in your ticket receipts (shown in City Status → OD Connected).</span>
              </div>
              <div className="manual-card">
                <strong>Depots, Auto-Recall &amp; Maintenance</strong>
                <span>Zero passive cash upkeep taxes! Lv 2+ Depots auto-repair worn vehicles; Lv 3+ automate track maintenance. Use <strong>Recall Worn</strong> &amp; <strong>Dispatch All</strong> inside Build → Depot.</span>
              </div>
              <div className="manual-card">
                <strong>Schedules &amp; Night Surcharge</strong>
                <span>Each line has 5 presets and a 4-period fleet matrix (35% / 65% / 85% / 100%) plus Night Fare Surcharges (Off / +25% / +50% / +75%).</span>
              </div>
              <div className="manual-card">
                <strong>Interactive Dual-Axis Telemetry &amp; Vault</strong>
                <span>Hover or tap 5m / 1h / 24h charts in Stats (plus compact 5m trends in Line Details → Schedule) to compare Cash/min (emerald, left axis) against Riders/min (cyan, right axis) with Now/Avg/Peak legends. Offline progress uses monotonic UTC timestamps (2h → Unlimited via Research).</span>
              </div>
            </div>
          </div>
        )}

        {section === 'progression' && (
          <div className="manual-section">
            <h3>5. City Hub, Worlds, Gateways &amp; Prestige</h3>
            <ul className="manual-list">
              <li><strong>Game Modes, Multi-Objective Scenarios &amp; Save Safety:</strong> Play <strong>Standard</strong> ($6,000 start), <strong>Hard</strong> ($4,000 start, 1.35× demand, 7s grace), <strong>Smooth</strong> (all unlocked + optional Unlimited Cash), or 4 <strong>Scenarios</strong> with multi-objective checklists and Charter Ribbons. Manage up to 6 save slots with an explicit <strong>Overwrite Confirmation</strong> dialog before restoring files, JSON pastes, auto-backups, or Gist pulls.</li>
              <li><strong>Unified City Hub (U):</strong> Manage <strong>Surface Priority Lanes</strong>, <strong>International Gateway</strong>, <strong>Core City Operations</strong>, sorted <strong>District Charters</strong>, and all <strong>Stations &amp; Depots</strong> (+15% transfer bonus/lv on interchanges) in one streamlined modal.</li>
              <li><strong>Worlds (5 Built-In Cities + Community Maps):</strong> Vespera Bay, Aurelia Crossing, Montclair Basin, Solara Peninsula, and landlocked <strong>Valenbrook Valley</strong> (4400×3200 with 2 rivers feeding a central lake).</li>
              <li><strong>Daily Contracts (4/day):</strong> Four tiered objectives refresh each calendar day. Claim all 4 for the <strong>Daily Sweep Bonus (+$3,500 · +4 BP)</strong>.</li>
              <li><strong>International Gateways:</strong> Upgrade your Airport, Cruise Port, or Euro-Rail hub to Lv 1 to unlock multi-city switching in <strong>Worlds</strong>, population/tourism growth, and cash transfers.</li>
              <li><strong>Multi-City Civic Mastery Perks:</strong> Reach <strong>GW Lv 1 + 75% OD Connected</strong> in any built-in city to permanently unlock its network-wide Mastery Perk (viewable in <strong>Worlds</strong> and <strong>City Status</strong>).</li>
              <li><strong>Whole-Company Prestige:</strong> Track progress bars for <strong>Active Gateways</strong>, <strong>Lifetime Riders</strong> (plus next +2 BP milestone), and <strong>Lifetime Cash</strong> inside <strong>Research → Prestige</strong>. Reset cities together for permanent Blueprints and <strong>+35% global fares per Prestige</strong>.</li>
              <li><strong>Accessibility &amp; Feel:</strong> Toggle the <strong>Okabe-Ito colorblind-safe palette</strong> or replay the 6-step Starter Guide inside Settings &amp; HQ. Android includes subtle tactile haptics, and PWA adds long-press app shortcuts.</li>
            </ul>
          </div>
        )}

        {section === 'controls' && (
          <div className="manual-section">
            <h3>6. Controls &amp; Keyboard Shortcuts</h3>
            <div className="manual-shortcuts">
              <div className="shortcut-row"><kbd>Space</kbd><span>Hold-to-Boost (ramps speed &amp; income; 25% sustain floor while held)</span></div>
              <div className="shortcut-row"><kbd>P</kbd><span>Pause / Resume simulation</span></div>
              <div className="shortcut-row"><kbd>E</kbd><span>Open / Close Plan &amp; Build Editor</span></div>
              <div className="shortcut-row"><kbd>U</kbd><span>Open / Close City Hub (Infrastructure, Districts, Stations &amp; Depots)</span></div>
              <div className="shortcut-row"><kbd>Ctrl/Cmd+Z</kbd><span>Undo draft edit inside Build Editor</span></div>
              <div className="shortcut-row"><kbd>Ctrl/Cmd+Shift+Z</kbd><span>Redo draft edit inside Build Editor (or <kbd>Ctrl+Y</kbd>)</span></div>
              <div className="shortcut-row"><kbd>?</kbd><span>Open this Field Manual</span></div>
              <div className="shortcut-row"><kbd>Esc</kbd><span>Close active modal or exit Editor</span></div>
              <div className="shortcut-row"><kbd>Scroll / Pinch</kbd><span>Zoom map in &amp; out smoothly</span></div>
              <div className="shortcut-row"><kbd>Drag / WASD</kbd><span>Pan across the city &amp; harbor (works while Paused)</span></div>
            </div>
            <p className="manual-tip">
              Tap drifting Courier Drones (or Golden Drones for 2× fares!) whenever they fly overhead for instant cash bursts.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
