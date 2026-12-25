import React, {useMemo} from 'react';
import {Button, Flex} from '@gravity-ui/uikit';
import {QueryComparison} from '@gravity-ui/querieskit/modules/QueryComparison';

import {YTErrorBlock} from '../../../../containers/Block/Block';
import {useGetQueryForComparisonQuery} from '../../../../store/api/yt/queryComparison';
import {useSelector} from '../../../../store/redux-hooks';
import {selectCluster} from '../../../../store/selectors/global';
import {selectQueryTrackerRequestOptions} from '../../../../store/selectors/query-tracker/query';
import historyI18n from '../HistoryTab/i18n';
import {useHistoryItems} from '../HistoryTab/useHistoryList';
import {type ComparisonTab} from '../../../../store/reducers/query-tracker/queryWorkspaceSlice';
import {prepareComparisonItems} from './adapters';
import i18n from './i18n';

type Props = {
    tab: ComparisonTab;
    onChange: (tab: ComparisonTab) => void;
};

export const QueryComparisonTab = ({tab, onChange}: Props) => {
    const cluster = useSelector(selectCluster);
    const {stage} = useSelector(selectQueryTrackerRequestOptions);
    const history = useHistoryItems();
    const left = useGetQueryForComparisonQuery({cluster, stage, queryId: tab.baseline.id});
    const right = useGetQueryForComparisonQuery({cluster, stage, queryId: tab.competitor.id});

    const queries = useMemo(() => {
        const options = new Map(
            history.map(({id, title}) => [String(id), {id: String(id), title}]),
        );

        for (const query of [tab.baseline, tab.competitor]) {
            if (!options.has(query.id)) {
                options.set(query.id, {
                    ...query,
                    title: query.title || historyI18n('field_no-name'),
                });
            }
        }

        return options;
    }, [history, tab.baseline, tab.competitor]);

    const baseline = left.currentData;
    const competitor = right.currentData;
    const items = useMemo(() => {
        if (!baseline || !competitor) {
            return [];
        }

        return prepareComparisonItems({
            baseline,
            competitor,
            titles: {configuration: i18n('title_configuration'), query: i18n('title_query')},
        });
    }, [baseline, competitor]);

    const sides = [{query: tab.baseline, result: left}];
    if (tab.competitor.id !== tab.baseline.id) {
        sides.push({query: tab.competitor, result: right});
    }

    const failedSides = sides.filter(({result}) => result.isError);
    const error =
        failedSides.length > 0 &&
        failedSides.map(({query, result}) => (
            <Flex key={query.id} alignItems="center" gap={2} className="g-spacing-p-4">
                <YTErrorBlock
                    error={result.error}
                    header={i18n('alert_load-error', {
                        name: query.title || historyI18n('field_no-name'),
                    })}
                    view="compact"
                />
                <Button onClick={() => result.refetch()} loading={result.isFetching}>
                    {i18n('action_retry')}
                </Button>
            </Flex>
        ));

    return (
        <QueryComparison
            actions={false}
            loading={!error && (!baseline || !competitor)}
            error={error}
            readOnly
            items={items}
            mode={tab.mode}
            onModeChange={(mode) => onChange({...tab, mode})}
            versionSelection={{
                originalId: tab.baseline.id,
                modifiedId: tab.competitor.id,
                options: Array.from(queries.values(), ({id, title}) => ({
                    id,
                    title: `${title} · ${id}`,
                })),
                onChange: ({originalId, modifiedId}) => {
                    const original = queries.get(originalId);
                    const modified = queries.get(modifiedId);

                    if (original && modified) {
                        onChange({...tab, baseline: original, competitor: modified});
                    }
                },
            }}
        />
    );
};
