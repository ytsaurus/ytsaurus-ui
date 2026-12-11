import React from 'react';
import {Flex} from '@gravity-ui/uikit';
import {QueryEditorToolbar as QueriesKitToolbar} from '@gravity-ui/querieskit/modules/QueryEditorToolbar';
import queryEditorI18n from '@gravity-ui/querieskit/build/esm/modules/QueryEditorToolbar/i18n/index.js';

import {QueryEngine} from '../../../../../shared/constants/engines';
import {QueryClusterSelector} from '../../QueryTrackerTopRow/QueryClusterSelector/QueryClusterSelector';
import {useQueryEngineSelector} from '../../QueryTrackerTopRow/QueryEngineSelector/QueryEngineSelector';
import {useQueryConfiguration} from '../../QueryTrackerTopRow/QueryConfigurationControls';
import {QuerySelectorsByEngine} from '../../QueryTrackerTopRow/QuerySelectorsByEngine';
import {QueryACOSelect} from '../../QueryACO/QueryACOSelect';
import {ShareButton} from '../../QueryResults/ShareButton';
import {QueryFilesButton} from '../../QueryFilesButton';
import {QuerySettingsButton} from '../../QuerySettingsButton';
import {LazyQueryTokenButton} from '../../QueryToken/lazy';
import {CliqueDisabledBlock} from './CliqueDisabledBlock';
import i18n from './i18n';

type Props = {
    canRun: boolean;
    showAccess: boolean;
    onRun: () => void;
    onStop?: () => void;
    onValidate: () => void;
    onExplain: () => void;
};

export const QueryEditorToolbar = ({
    canRun,
    showAccess,
    onRun,
    onStop,
    onValidate,
    onExplain,
}: Props) => {
    const {settings, engine, handleChangeEngine, handleSettingsChange} = useQueryConfiguration();
    const {options, loading, handleOnChange, confirmation} = useQueryEngineSelector({
        onChange: handleChangeEngine,
    });
    const canValidate = canRun && !onStop && engine === QueryEngine.YQL;
    const actionStates = {
        run: {disabled: !canRun, qa: 'qt-run'},
        validate: {disabled: !canValidate, qa: 'qt-validate'},
    };

    return (
        <Flex className="yt-query-editor-toolbar" alignItems="center" gap={1}>
            <QueriesKitToolbar
                onRun={onRun}
                onStop={onStop}
                onValidate={canValidate ? onValidate : undefined}
                actionStates={actionStates}
                additionalActions={
                    canValidate
                        ? [{id: 'explain', title: i18n('action_explain'), onClick: onExplain}]
                        : undefined
                }
                clusterSelector={
                    <QueryClusterSelector
                        className="yt-query-editor-toolbar__cluster"
                        toolbarLabel={queryEditorI18n('field_cluster')}
                    />
                }
                engines={options.map(({value, text}) => ({
                    id: value,
                    title: text,
                    disabled: loading,
                }))}
                engineId={engine}
                onEngineChange={handleOnChange}
                afterEngineSelector={
                    <>
                        <QuerySelectorsByEngine toolbar />
                        {showAccess && <QueryACOSelect iconOnly />}
                    </>
                }
                rightActionsSlot={
                    <>
                        <ShareButton iconOnly />
                        <QueryFilesButton toolbar />
                        <LazyQueryTokenButton toolbar />
                        <QuerySettingsButton
                            toolbar
                            engine={engine}
                            settings={settings}
                            onChange={handleSettingsChange}
                        />
                    </>
                }
            />
            {!canRun && !onStop && <CliqueDisabledBlock />}
            {confirmation}
        </Flex>
    );
};
