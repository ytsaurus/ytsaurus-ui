import {validateChartDefinition} from '@gravity-ui/querieskit/helpers/chartDefinitions';
import type {ChartDefinition} from '@gravity-ui/querieskit';

export type DashboardLayout = {i: string; x: number; y: number; w: number; h: number}[];
export type DashboardConfig = {charts: ChartDefinition[]; layout: DashboardLayout};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readDashboard(value: unknown, resultIndex: number): DashboardConfig {
    if (!isRecord(value) || value.version !== 1 || !isRecord(value.results)) {
        return {charts: [], layout: []};
    }
    const result = value.results[resultIndex];
    if (!isRecord(result) || !Array.isArray(result.charts)) {
        return {charts: [], layout: []};
    }
    const ids = new Set<string>();
    const charts = result.charts.flatMap((item) => {
        const parsed = validateChartDefinition(item);
        if (!parsed.valid || ids.has(parsed.definition.id)) {
            return [];
        }
        ids.add(parsed.definition.id);
        return [parsed.definition];
    });
    const layout = Array.isArray(result.layout)
        ? result.layout.flatMap((item) => {
              if (!isRecord(item) || typeof item.i !== 'string' || !ids.has(item.i)) {
                  return [];
              }
              const {i, x, y, w, h} = item;
              if (
                  typeof x !== 'number' ||
                  typeof y !== 'number' ||
                  typeof w !== 'number' ||
                  typeof h !== 'number' ||
                  ![x, y, w, h].every(Number.isSafeInteger) ||
                  x < 0 ||
                  y < 0 ||
                  w <= 0 ||
                  h <= 0
              ) {
                  return [];
              }
              return [{i, x, y, w, h}];
          })
        : [];
    return {charts, layout};
}

export function updateDashboard(value: unknown, resultIndex: number, config: DashboardConfig) {
    if (
        value !== undefined &&
        (!isRecord(value) || value.version !== 1 || !isRecord(value.results))
    ) {
        throw new Error('Unsupported dashboard configuration');
    }
    const stored = isRecord(value) ? value : {};
    const results = isRecord(stored.results) ? stored.results : {};
    const previous = results[resultIndex];
    const unknownCharts =
        isRecord(previous) && Array.isArray(previous.charts)
            ? previous.charts.filter((chart) => !validateChartDefinition(chart).valid)
            : [];
    const unknownIds = new Set(
        unknownCharts.flatMap((chart) =>
            isRecord(chart) && typeof chart.id === 'string' ? [chart.id] : [],
        ),
    );
    if (config.charts.some(({id}) => unknownIds.has(id))) {
        throw new Error('Dashboard chart id conflict');
    }
    const unknownLayout =
        isRecord(previous) && Array.isArray(previous.layout)
            ? previous.layout.filter((item) => isRecord(item) && unknownIds.has(String(item.i)))
            : [];
    return {
        ...stored,
        version: 1,
        results: {
            ...results,
            [resultIndex]: {
                ...(isRecord(previous) ? previous : {}),
                charts: [...config.charts, ...unknownCharts],
                layout: [...config.layout, ...unknownLayout],
            },
        },
    };
}
