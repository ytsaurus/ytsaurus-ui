import React from 'react';
import PaperclipIcon from '@gravity-ui/icons/svgs/paperclip.svg';
import GearIcon from '@gravity-ui/icons/svgs/gear.svg';
import GearDotIcon from '@gravity-ui/icons/svgs/gear-dot.svg';
import {Button, Flex, Icon} from '@gravity-ui/uikit';
import {QueryEditorToolbar as QueriesKitToolbar} from '@gravity-ui/querieskit/modules/QueryEditorToolbar';
import queryEditorI18n from '@gravity-ui/querieskit/build/esm/modules/QueryEditorToolbar/i18n/index.js';

import {QueryEngine} from '../../../../../shared/constants/engines';
import {QueryClusterSelector} from '../../QueryTrackerTopRow/QueryClusterSelector/QueryClusterSelector';
import {useQueryEngineSelector} from '../../QueryTrackerTopRow/QueryEngineSelector/QueryEngineSelector';
import {useQueryConfiguration} from '../../QueryTrackerTopRow/QueryConfigurationControls';
import {QuerySelectorsByEngine} from '../../QueryTrackerTopRow/QuerySelectorsByEngine';
import settingsI18n from '../../QuerySettingsButton/QuerySettingsButton/i18n';
import {ShareButton} from '../../QueryResults/ShareButton';
import filesI18n from '../../QueryFilesButton/QueryFilesButton/i18n';
import {LazyQueryTokenButton} from '../../QueryToken/lazy';
import {CliqueDisabledBlock} from './CliqueDisabledBlock';
import i18n from './i18n';

export type EditorPanel = 'settings' | 'attachments';

type Props = {
    canRun: boolean;
    panelId: string;
    activePanel: EditorPanel | null;
    onTogglePanel: (panel: EditorPanel) => void;
    onRun: () => void;
    onStop?: () => void;
    onValidate: () => void;
    onExplain: () => void;
};

export const QueryEditorToolbar = ({
    canRun,
    panelId,
    activePanel,
    onTogglePanel,
    onRun,
    onStop,
    onValidate,
    onExplain,
}: Props) => {
    const {settings, engine, handleChangeEngine} = useQueryConfiguration();
    const {options, loading, handleOnChange, confirmation} = useQueryEngineSelector({
        onChange: handleChangeEngine,
    });
    const settingsTitle = settingsI18n('title_settings');
    const attachmentsTitle = filesI18n('title_attachments');
    const hasSettings = Boolean(settings && Object.keys(settings).length);
    const settingsOpen = activePanel === 'settings';
    const attachmentsOpen = activePanel === 'attachments';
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
                    engine !== QueryEngine.YQL && <QuerySelectorsByEngine toolbar />
                }
                rightActionsSlot={
                    <>
                        <ShareButton iconOnly />
                        <Button
                            view="flat"
                            selected={attachmentsOpen}
                            aria-expanded={attachmentsOpen}
                            aria-controls={panelId}
                            aria-label={attachmentsTitle}
                            title={attachmentsTitle}
                            onClick={() => onTogglePanel('attachments')}
                        >
                            <Icon data={PaperclipIcon} size={16} />
                        </Button>
                        <LazyQueryTokenButton toolbar />
                        <Button
                            view="flat"
                            selected={settingsOpen}
                            aria-expanded={settingsOpen}
                            aria-controls={panelId}
                            aria-label={settingsTitle}
                            title={settingsTitle}
                            onClick={() => onTogglePanel('settings')}
                        >
                            <Icon data={hasSettings ? GearDotIcon : GearIcon} size={16} />
                        </Button>
                    </>
                }
            />
            {!canRun && !onStop && <CliqueDisabledBlock />}
            {confirmation}
        </Flex>
    );
};
