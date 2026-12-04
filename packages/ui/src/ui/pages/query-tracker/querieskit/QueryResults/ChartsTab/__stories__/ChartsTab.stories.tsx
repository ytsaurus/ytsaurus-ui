import React, {useLayoutEffect, useState} from 'react';
import type {Meta} from '@storybook/react';
import type {ChartDefinition} from '@gravity-ui/querieskit';
// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {QueryEngine} from '../../../../../../../shared/constants/engines';
import {YTApiId} from '../../../../../../../shared/constants/yt-api-id';
import {mockYTApi} from '../../../../../../playwright-components/core/mockYTApi';
import {GLOBAL_PARTIAL} from '../../../../../../constants/global';
import {useDispatch, useSelector} from '../../../../../../store/redux-hooks';
import {selectQueryItem} from '../../../../../../store/selectors/query-tracker/query';
import {
    SET_QUERY_RESULTS,
    UPDATE_QUERY_ITEM,
} from '../../../../../../store/reducers/query-tracker/query-tracker-contants';
import {QueryStatus} from '../../../../../../types/query-tracker';
import type {QueryItem} from '../../../../../../types/query-tracker/api';
import {ChartsTab} from '../ChartsTab';

yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');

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
    supportedEngines: {yql: true, chyt: true, spyt: true, ql: true},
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

export function Lifecycle() {
    const dispatch = useDispatch();
    const query = useSelector(selectQueryItem);
    const [opened, setOpened] = useState(true);
    const [ready, setReady] = useState(false);

    useLayoutEffect(() => {
        dispatch({type: GLOBAL_PARTIAL, data: {login: dashboardQuery.user}});
        dispatch({type: UPDATE_QUERY_ITEM, data: dashboardQuery});
        dispatch({
            type: SET_QUERY_RESULTS,
            data: {
                queryId: dashboardQuery.id,
                index: 0,
                columns: [],
                results: [],
                meta: {
                    is_truncated: false,
                    data_statistics: {row_count: 0},
                },
            },
        });
        setReady(true);
    }, [dispatch]);

    return (
        <div style={{width: 1000, height: 800}}>
            <button onClick={() => setOpened(!opened)}>
                {opened ? 'Close charts' : 'Open charts'}
            </button>
            {ready && opened && query && <ChartsTab query={query} resultIndex={0} active />}
        </div>
    );
}

export default {
    title: 'Pages/QueryTracker/ChartsTab',
    component: Lifecycle,
    excludeStories: ['dashboardQuery'],
    parameters: {
        msw: {
            handlers: [
                mockYTApi(YTApiId.getQuery, {data: dashboardQuery}),
                mockYTApi(YTApiId.alterQuery, {data: {}}),
            ],
        },
    },
} satisfies Meta<typeof Lifecycle>;
