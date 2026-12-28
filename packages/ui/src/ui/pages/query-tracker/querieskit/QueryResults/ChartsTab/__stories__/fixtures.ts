import type {ChartDefinition} from '@gravity-ui/querieskit';

import {QueryEngine} from '../../../../../../../shared/constants/engines';
import {QueryStatus} from '../../../../../../types/query-tracker';
import type {QueryItem} from '../../../../../../types/query-tracker/api';

const charts: ChartDefinition[] = ['First', 'Second', 'Third'].map((id) => ({
    id,
    version: 1,
    fieldsFormValues: {
        chartType: 'pie',
        chartTitle: id,
        categoryFieldId: 'category',
        valueFieldId: 'value',
    },
}));

export const dashboardQuery: QueryItem = {
    id: 'dashboard-query',
    engine: QueryEngine.YQL,
    supportedEngines: {yql: true, chyt: true, spyt: true, flyt: true, ql: true},
    query: 'select 1',
    files: [],
    secrets: [],
    user: 'author',
    state: QueryStatus.COMPLETED,
    start_time: '2026-01-01T00:00:00Z',
    finish_time: '2026-01-01T00:00:01Z',
    result_count: 1,
    annotations: {
        dashboardChartsConfig: {
            version: 1,
            results: {0: {charts, layout: []}},
        },
    },
};
