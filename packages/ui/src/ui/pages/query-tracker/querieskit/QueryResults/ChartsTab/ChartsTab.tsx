import React, {useEffect} from 'react';
import {DashboardCharts} from '@gravity-ui/querieskit/widgets/DashboardCharts';
import {Button, Flex, Loader, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {QueryItem} from '../../../../../types/query-tracker/api';
import {useDispatch, useSelector} from '../../../../../store/redux-hooks';
import {loadQueryResult} from '../../../../../store/actions/query-tracker/queryResult';
import {
    changeQueryDashboardConfig,
    saveQueryDashboardConfig,
} from '../../../../../store/actions/query-tracker/queryDashboard';
import {clearTemporaryDashboard} from '../../../../../store/reducers/query-tracker/queryDashboardSlice';
import {selectQueryDashboardKey} from '../../../../../store/selectors/query-tracker/queryDashboard';
import {YTErrorBlock} from '../../../../../containers/Block/Block';
import ErrorBoundary from '../../../../../containers/ErrorBoundary/ErrorBoundary';
import type {DashboardConfig} from '../../../../../utils/query-tracker/dashboardConfig';
import {selectChartsTabData} from './selectors';
import i18n from './i18n';
import './ChartsTab.scss';

const b = cn('yt-querieskit-charts-tab');
type Props = {query: QueryItem; resultIndex: number; active: boolean};

export function ChartsTab({query, resultIndex, active}: Props) {
    const dispatch = useDispatch();
    const {loading, error, canSave, partialData, config, saveState, chartFields} = useSelector(
        (state) => selectChartsTabData(state, query, resultIndex),
    );
    const key = useSelector((state) => selectQueryDashboardKey(state, query.id, resultIndex));

    useEffect(() => {
        dispatch(loadQueryResult(query.id, resultIndex));
    }, [dispatch, query.id, resultIndex]);

    useEffect(() => {
        if (!canSave) {
            return () => {
                dispatch(clearTemporaryDashboard(key));
            };
        }
        return undefined;
    }, [dispatch, canSave, key]);

    const change = (patch: Partial<DashboardConfig>) => {
        dispatch(changeQueryDashboardConfig({query, resultIndex, patch}));
    };

    if (error) {
        return <YTErrorBlock error={error} />;
    }
    if (loading) {
        return (
            <Flex className={b()} centerContent>
                <Loader />
            </Flex>
        );
    }
    return (
        <Flex className={b()} direction="column" gap={2}>
            {!canSave && <Text color="secondary">{i18n('context_author-only')}</Text>}
            {partialData && <Text color="secondary">{i18n('context_partial-data')}</Text>}
            {saveState === 'saving' && <Text color="secondary">{i18n('context_saving')}</Text>}
            {saveState === 'error' && (
                <Flex gap={2} alignItems="center">
                    <Text color="danger">{i18n('alert_save-error')}</Text>
                    <Button
                        onClick={() => dispatch(saveQueryDashboardConfig({query, resultIndex}))}
                    >
                        {i18n('action_retry')}
                    </Button>
                </Flex>
            )}
            <ErrorBoundary>
                <DashboardCharts
                    active={active}
                    editorMode="fields"
                    chartFieldsEditorProps={chartFields}
                    chartDefinitions={config.charts}
                    layout={config.layout}
                    onDefinitionsChange={(charts) => change({charts})}
                    onLayoutChange={(layout) =>
                        change({layout: layout.map(({i, x, y, w, h}) => ({i, x, y, w, h}))})
                    }
                />
            </ErrorBoundary>
        </Flex>
    );
}
