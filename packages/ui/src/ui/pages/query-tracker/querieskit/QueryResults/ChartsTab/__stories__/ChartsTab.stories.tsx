import React, {useLayoutEffect, useState} from 'react';
import type {Meta} from '@storybook/react';
// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {YTApiId} from '../../../../../../../shared/constants/yt-api-id';
import {mockYTApi} from '../../../../../../playwright-components/core/mockYTApi';
import {GLOBAL_PARTIAL} from '../../../../../../constants/global';
import {useDispatch, useSelector} from '../../../../../../store/redux-hooks';
import {selectQueryItem} from '../../../../../../store/selectors/query-tracker/query';
import {
    SET_QUERY_RESULTS,
    UPDATE_QUERY_ITEM,
} from '../../../../../../store/reducers/query-tracker/query-tracker-contants';
import {ChartsTab} from '../ChartsTab';
import {dashboardQuery} from './fixtures';

yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');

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
    parameters: {
        msw: {
            handlers: [
                mockYTApi(YTApiId.getQuery, {data: dashboardQuery}),
                mockYTApi(YTApiId.alterQuery, {data: {}}),
            ],
        },
    },
} satisfies Meta<typeof Lifecycle>;
