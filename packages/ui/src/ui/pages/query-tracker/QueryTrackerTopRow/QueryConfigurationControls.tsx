import React, {useCallback} from 'react';
import {Flex} from '@gravity-ui/uikit';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {selectQueryDraft} from '../../../store/selectors/query-tracker/query';
import {setUserLastChoice, updateQueryDraft} from '../../../store/actions/query-tracker/query';
import {QueryEngineSelector} from './QueryEngineSelector';
import {QuerySettingsButton} from '../QuerySettingsButton';
import {QueryFilesButton} from '../QueryFilesButton';
import {QuerySelectorsByEngine} from './QuerySelectorsByEngine';
import {type QueryEngine} from '../../../../shared/constants/engines';
import {setSettingByKey} from '../../../store/actions/settings';
import {QueryClusterSelector} from './QueryClusterSelector';
import {LazyQueryTokenButton} from '../QueryToken/lazy';
import {type DraftQuery} from '../../../store/actions/query-tracker/api';

type Props = {
    isDesktop?: boolean;
};

export const useQueryConfiguration = () => {
    const dispatch = useDispatch();
    const {settings, engine} = useSelector(selectQueryDraft);

    const handleChangeEngine = useCallback(
        (newEngine: QueryEngine) => {
            dispatch(setSettingByKey(`global::queryTracker::lastEngine`, newEngine));
            dispatch(setUserLastChoice());
        },
        [dispatch],
    );

    const handleSettingsChange = useCallback(
        (newSettings: DraftQuery['settings']) =>
            dispatch(updateQueryDraft({settings: newSettings})),
        [dispatch],
    );

    return {engine, settings, handleChangeEngine, handleSettingsChange};
};

export const QueryConfigurationControls = ({isDesktop}: Props) => {
    const {engine, settings, handleChangeEngine, handleSettingsChange} = useQueryConfiguration();

    return (
        <>
            <QueryClusterSelector />
            <QueryEngineSelector isDesktop={isDesktop} onChange={handleChangeEngine} />
            <QuerySelectorsByEngine />
            <Flex gap={2}>
                <QuerySettingsButton
                    settings={settings}
                    engine={engine}
                    onChange={handleSettingsChange}
                />
                <QueryFilesButton />
                <LazyQueryTokenButton />
            </Flex>
        </>
    );
};
