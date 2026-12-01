import React, {useEffect, useRef, useState} from 'react';
import {DashboardCharts} from '@gravity-ui/querieskit/widgets/DashboardCharts';
import {Button, Flex, Loader, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {QueryItem} from '../../../../../types/query-tracker/api';
import {useDispatch, useSelector} from '../../../../../store/redux-hooks';
import {loadQueryResult} from '../../../../../store/actions/query-tracker/queryResult';
import {saveQueryDashboardConfig} from '../../../../../store/actions/query-tracker/queryDashboard';
import {YTErrorBlock} from '../../../../../containers/Block/Block';
import ErrorBoundary from '../../../../../containers/ErrorBoundary/ErrorBoundary';
import type {DashboardConfig} from '../../../../../utils/query-tracker/dashboardConfig';
import CancelHelper, {isCancelled} from '../../../../../utils/cancel-helper';
import {selectChartsTabData} from './selectors';
import i18n from './i18n';
import './ChartsTab.scss';

const b = cn('yt-querieskit-charts-tab');
type Props = {query: QueryItem; resultIndex: number; active: boolean};

export function ChartsTab({query, resultIndex, active}: Props) {
    const dispatch = useDispatch();
    const {loading, error, canSave, partialData, savedConfig, chartFields} = useSelector((state) =>
        selectChartsTabData(state, query, resultIndex),
    );
    const [config, setConfig] = useState(savedConfig);
    const configRef = useRef(config);
    const edited = useRef(false);
    const [saveCancelHelper] = useState(() => new CancelHelper());
    const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');

    useEffect(() => {
        dispatch(loadQueryResult(query.id, resultIndex));
    }, [dispatch, query.id, resultIndex]);

    useEffect(() => {
        if (edited.current) {
            return;
        }
        configRef.current = savedConfig;
        setConfig(savedConfig);
    }, [savedConfig]);

    useEffect(() => {
        return () => saveCancelHelper.removeAllRequests();
    }, [saveCancelHelper]);

    const save = async (nextConfig: DashboardConfig) => {
        if (!canSave) {
            return;
        }

        saveCancelHelper.removeAllRequests();
        setSaveState('saving');

        try {
            await saveCancelHelper.wrap(
                dispatch(
                    saveQueryDashboardConfig({queryId: query.id, resultIndex, config: nextConfig}),
                ),
            );
            setSaveState('saved');
        } catch (saveError) {
            if (!isCancelled(saveError)) {
                setSaveState('error');
            }
        }
    };

    const change = (patch: Partial<DashboardConfig>) => {
        const next = {...configRef.current, ...patch};
        if (JSON.stringify(next) === JSON.stringify(configRef.current)) {
            return;
        }
        edited.current = true;
        configRef.current = next;
        setConfig(next);
        save(next);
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
                    <Button onClick={() => save(configRef.current)}>{i18n('action_retry')}</Button>
                </Flex>
            )}
            <ErrorBoundary>
                <DashboardCharts
                    active={active}
                    editorMode="fields"
                    chartFieldsEditorProps={chartFields}
                    chartDefinitions={config.charts}
                    layout={config.layout}
                    onDefinitionsChange={(charts) => {
                        const ids = new Set(charts.map(({id}) => id));
                        change({
                            charts,
                            layout: configRef.current.layout.filter(({i}) => ids.has(i)),
                        });
                    }}
                    onLayoutChange={(layout) =>
                        change({layout: layout.map(({i, x, y, w, h}) => ({i, x, y, w, h}))})
                    }
                />
            </ErrorBoundary>
        </Flex>
    );
}
