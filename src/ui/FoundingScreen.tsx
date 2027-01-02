import { useState } from 'react';
import {
  EMBLEM_OPTIONS,
  SCENARIO_DEFS,
  TRANSIT_COLORS,
  generateRandomIdentity,
} from '../sim/catalog';
import { getAllCities } from '../sim/cities';
import { formatMoney } from '../sim/engine';
import { getGlobalProfile } from '../sim/slots';
import type { CityId, EmblemId, FoundingConfig, GameModeId } from '../sim/types';
import { CityMapPreview } from './CityMapPreview';
import { IconCheck, IconEmblem, IconLock, IconMedal } from './Icons';
import { Badge, Button, Card, ColorSwatchPicker, SectionHeader, SegmentedTabs } from './kit';

interface FoundingScreenProps {
  onLaunch: (config: FoundingConfig) => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

const MODE_DESCRIPTIONS: Record<GameModeId, string> = {
  standard: 'Balanced classic progression with normal demand, wear, crises, and unlocks.',
  hard: 'Faster demand (1.35×), tighter crisis grace (7s), steeper fines (1.75×), wear (1.4×), and build costs (1.25×).',
  smooth: 'Zero crises, zero wear, and everything already unlocked (all 6 modes, 24 vehicles, districts, and gateways Lv 1).',
  scenario: 'Tackle handcrafted challenge charters with custom modifiers and target goals to earn permanent Charter Ribbons.',
};

export function FoundingScreen({
  onLaunch,
  onCancel,
  cancelLabel = 'Back',
}: FoundingScreenProps) {
  const [companyName, setCompanyName] = useState('Northstar Transit Co.');
  const [emblem, setEmblem] = useState<EmblemId>('compass');
  const [liveryColor, setLiveryColor] = useState(TRANSIT_COLORS[0].hex);
  const [gameMode, setGameMode] = useState<GameModeId>('standard');
  const [scenarioId, setScenarioId] = useState<string>(SCENARIO_DEFS[0].id);
  const [unlimitedCash, setUnlimitedCash] = useState(true);
  const [cityId, setCityId] = useState<CityId>('vespera-bay');

  const allCities = getAllCities();
  const completedScenarios = new Set(getGlobalProfile().completedScenarioIds ?? []);
  const selectedScenario =
    gameMode === 'scenario'
      ? SCENARIO_DEFS.find((s) => s.id === scenarioId) ?? SCENARIO_DEFS[0]
      : null;

  const effectiveCityId: CityId = selectedScenario ? selectedScenario.cityId : cityId;

  const handleSelectScenario = (sid: string) => {
    setScenarioId(sid);
    const def = SCENARIO_DEFS.find((s) => s.id === sid);
    if (def) {
      setCityId(def.cityId);
    }
  };

  const handleRandomIdentity = () => {
    const id = generateRandomIdentity();
    setCompanyName(id.name);
    setEmblem(id.emblem);
    setLiveryColor(id.liveryColor);
  };

  const startingMode = selectedScenario ? selectedScenario.startingMode : 'bus';
  const startingVariantId =
    startingMode === 'tram' ? 'stadler-tina' : 'solaris-urbino-12';

  return (
    <main className="founding-shell">
      <div className="founding-container">
        <header className="founding-header">
          <img src="./icon-192.png" alt="Idle Transit" className="founding-brand-icon" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1>Idle Transit</h1>
            <p>Found your civic transit authority — offline, ad-free, built for real networks.</p>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
            {onCancel && (
              <Button id="founding-cancel-btn" variant="surface" size="sm" onClick={onCancel}>
                {cancelLabel}
              </Button>
            )}
            <a
              id="founding-map-studio-link"
              href="./map-builder.html"
              className="it-btn it-btn--surface it-btn--sm"
              style={{ textDecoration: 'none', flexShrink: 0 }}
            >
              Map Studio
            </a>
          </div>
        </header>

        <Card>
          <SectionHeader
            title="Game Mode"
            right={
              <>
                {gameMode === 'hard' && <Badge tone="coral">1.35× Demand</Badge>}
                {gameMode === 'smooth' && <Badge tone="emerald">All Unlocked</Badge>}
                {gameMode === 'scenario' && (
                  <Badge tone="gold">
                    {completedScenarios.size}/{SCENARIO_DEFS.length} Medals
                  </Badge>
                )}
              </>
            }
          />
          <SegmentedTabs<GameModeId>
            idPrefix="founding-gamemode"
            value={gameMode}
            onChange={(next) => {
              setGameMode(next);
              if (next === 'scenario') handleSelectScenario(scenarioId);
            }}
            options={[
              { id: 'standard', label: 'Standard' },
              { id: 'hard', label: 'Hard' },
              { id: 'smooth', label: 'Smooth' },
              { id: 'scenario', label: 'Scenario' },
            ]}
          />
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            {MODE_DESCRIPTIONS[gameMode]}
          </div>

          {gameMode === 'smooth' && (
            <label className="founding-toggle-row" htmlFor="founding-unlimited-cash">
              <div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>Unlimited Cash</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  Build freely without budget limits. Toggleable anytime in Settings &amp; HQ.
                </div>
              </div>
              <input
                id="founding-unlimited-cash"
                type="checkbox"
                checked={unlimitedCash}
                onChange={(e) => setUnlimitedCash(e.target.checked)}
              />
            </label>
          )}

          {gameMode === 'scenario' && (
            <div className="scenario-grid" id="founding-scenario-grid">
              {SCENARIO_DEFS.map((sc) => {
                const isSelected = scenarioId === sc.id;
                const isDone = completedScenarios.has(sc.id);
                const scCity = allCities.find((c) => c.id === sc.cityId);
                return (
                  <button
                    key={sc.id}
                    id={`select-scenario-${sc.id}`}
                    type="button"
                    className={`scenario-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelectScenario(sc.id)}
                  >
                    <div className="panel-row" style={{ gap: 6, width: '100%' }}>
                      <span style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--text-primary)', textAlign: 'left' }}>
                        {sc.name}
                      </span>
                      {isDone ? (
                        <Badge tone="gold">
                          <IconMedal size={11} /> Earned
                        </Badge>
                      ) : (
                        <Badge tone="cyan">{sc.startingMode.toUpperCase()}</Badge>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', textAlign: 'left', lineHeight: 1.35 }}>
                      {sc.subtitle}
                    </div>
                    <div className="scenario-meta-row mono">
                      <span>{scCity?.name ?? sc.cityId}</span>
                      <span>{formatMoney(sc.startingCash)} start</span>
                      <span style={{ color: 'var(--signal-emerald)' }}>
                        {(sc.goal.objectives?.length ?? 1)} goal{(sc.goal.objectives?.length ?? 1) > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="scenario-obj-list scenario-obj-list--card">
                      {(sc.goal.objectives && sc.goal.objectives.length > 0
                        ? sc.goal.objectives
                        : [sc.goal]
                      ).map((obj, idx) => (
                        <div key={idx} className="scenario-obj-row">
                          <span className="scenario-obj-label">
                            <IconCheck size={12} />
                            <span>{obj.label}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="scenario-mod-chips">
                      {sc.modifiers.demandMult !== 1 && (
                        <Badge tone="coral">{sc.modifiers.demandMult.toFixed(2)}× Demand</Badge>
                      )}
                      {sc.modifiers.noOverdraft && <Badge tone="coral">No Overdraft</Badge>}
                      {sc.modifiers.allowedModes && <Badge tone="gold">No Bus</Badge>}
                      {sc.modifiers.fineMult > 1 && (
                        <Badge tone="gold">{sc.modifiers.fineMult.toFixed(2)}× Fines</Badge>
                      )}
                      {sc.modifiers.costMult > 1 && (
                        <Badge tone="cyan">{sc.modifiers.costMult.toFixed(2)}× Costs</Badge>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <SectionHeader
            title="Authority Identity"
            right={
              <Button id="randomize-identity-btn" variant="surface" size="sm" onClick={handleRandomIdentity}>
                Randomize
              </Button>
            }
          />
          <input
            id="company-name-input"
            className="text-input"
            type="text"
            maxLength={32}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Transit Authority Name"
            aria-label="Company Name"
          />
          <div className="panel-row" style={{ flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
            <div>
              <div className="section-label" style={{ marginBottom: 6 }}>Emblem</div>
              <div className="emblem-row">
                {EMBLEM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`emblem-btn ${emblem === opt.id ? 'selected' : ''}`}
                    onClick={() => setEmblem(opt.id)}
                    aria-label={opt.label}
                    style={emblem === opt.id ? { color: liveryColor } : undefined}
                  >
                    <IconEmblem id={opt.id} size={20} />
                  </button>
                ))}
              </div>
            </div>
            <div style={{ flex: '1 1 200px' }}>
              <div className="section-label" style={{ marginBottom: 6 }}>Livery (12 colors)</div>
              <ColorSwatchPicker
                idPrefix="founding-color"
                value={liveryColor}
                onChange={setLiveryColor}
              />
            </div>
          </div>
        </Card>

        <Card>
          <SectionHeader
            title={`Starting City (${allCities.length})`}
            right={
              selectedScenario && (
                <Badge tone="gold">
                  <IconLock size={11} /> Locked by Scenario
                </Badge>
              )
            }
          />
          <div className="city-select-grid">
            {allCities.map((city) => {
              const isSelected = effectiveCityId === city.id;
              const isDisabled = Boolean(selectedScenario && !isSelected);
              return (
                <button
                  key={city.id}
                  type="button"
                  id={`select-city-${city.id}`}
                  className={`city-card ${isSelected ? 'selected' : ''}`}
                  disabled={isDisabled}
                  onClick={() => setCityId(city.id)}
                >
                  <CityMapPreview cityId={city.id} theme="dark" compact />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>
                      {city.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--signal-cyan)', marginTop: 1 }}>
                      {city.regionLabel}{city.isCustom ? ' · Custom' : ''}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {city.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <Button
          id="launch-company-btn"
          variant="primary"
          size="lg"
          fullWidth
          className="launch-btn"
          onClick={() =>
            onLaunch({
              companyName,
              emblem,
              liveryColor,
              startingCityId: effectiveCityId,
              startingMode,
              startingVariantId,
              gameMode,
              scenarioId: gameMode === 'scenario' ? scenarioId : undefined,
              unlimitedCash: gameMode === 'smooth' ? unlimitedCash : undefined,
            })
          }
        >
          {selectedScenario
            ? `Start Scenario: ${selectedScenario.name}`
            : `Launch ${allCities.find((c) => c.id === effectiveCityId)?.name} Operations`}
        </Button>
        <div className="zero-dark-note">
          100% offline. Zero ads. Zero purchases. Zero artificial wait timers.
        </div>
      </div>
    </main>
  );
}
