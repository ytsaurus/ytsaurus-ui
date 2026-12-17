import type {QueryItem} from '../../../../types/query-tracker/api';
import type {QueriesListFilter} from '../../../../types/query-tracker/queryList';

// The list API accepts one state and one engine. Apply multiple choices and execution modes locally.
export function matchesHistoryFilters(
    query: Pick<QueryItem, 'state' | 'engine' | 'settings'>,
    {states, engines, executionModes}: QueriesListFilter,
) {
    return (
        (!states || states.includes(query.state)) &&
        (!engines || engines.includes(query.engine)) &&
        (!executionModes || executionModes.includes(query.settings?.execution_mode ?? 'run'))
    );
}
