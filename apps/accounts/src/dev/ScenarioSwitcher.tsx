import { getScenario, MOCK_SCENARIO, setScenario, type MockScenario } from '@fe-platform/mock-api';
import { useState, type ChangeEvent } from 'react';

const SCENARIO_OPTIONS: { value: MockScenario; label: string }[] = [
  { value: MOCK_SCENARIO.NORMAL, label: 'Normal' },
  { value: MOCK_SCENARIO.SLOW, label: 'Lento' },
  { value: MOCK_SCENARIO.SERVER_ERROR, label: 'Error del servidor' },
  { value: MOCK_SCENARIO.NETWORK_ERROR, label: 'Error de red' },
];

function isMockScenario(value: string): value is MockScenario {
  return SCENARIO_OPTIONS.some((option) => option.value === value);
}

/**
 * Herramienta de demo: cambia cómo responde la API simulada para ver los
 * estados de carga y error sin desconectar la red. Solo se monta cuando los
 * mocks están activos; en un build contra una API real no aparece.
 */
export function ScenarioSwitcher() {
  const [scenario, setLocalScenario] = useState<MockScenario>(getScenario);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const { value } = event.target;
    if (!isMockScenario(value)) return;
    setScenario(value);
    setLocalScenario(value);
  }

  return (
    <aside
      aria-label="Herramienta de demo"
      className="border-b border-warning-700/30 bg-warning-50 text-warning-700"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm">
        <span className="font-semibold">Herramienta de demo</span>
        <label htmlFor="mock-scenario">Escenario del mock</label>
        <select
          id="mock-scenario"
          value={scenario}
          onChange={handleChange}
          className="rounded-md border border-warning-700/40 bg-surface-raised px-2 py-1 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warning-700"
        >
          {SCENARIO_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="text-xs">El cambio aplica a la siguiente petición.</span>
      </div>
    </aside>
  );
}
