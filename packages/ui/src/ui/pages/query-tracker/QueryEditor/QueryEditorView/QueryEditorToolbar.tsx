import React, {type ReactNode, cloneElement, isValidElement} from 'react';
import cn from 'bem-cn-lite';
import GearDotIcon from '@gravity-ui/icons/svgs/gear-dot.svg';
import BulbIcon from '@gravity-ui/icons/svgs/bulb.svg';
import ShareIcon from '@gravity-ui/icons/svgs/arrow-shape-turn-up-right.svg';
import isEqual_ from 'lodash/isEqual';
import {type ButtonProps, Flex} from '@gravity-ui/uikit';
import {QueryEditorToolbar as QueriesKitToolbar} from '@gravity-ui/querieskit/modules/QueryEditorToolbar';

import {useSelector} from '../../../../store/redux-hooks';
import {selectCluster} from '../../../../store/selectors/global';
import {
    selectDefaultYqlVersion,
    selectSpytDefaultSettings,
} from '../../../../store/selectors/query-tracker/queryTrackerEnginesInfo';
import {QueryEngine} from '../../../../../shared/constants/engines';
import {QueryClusterSelector} from '../../QueryTrackerTopRow/QueryClusterSelector/QueryClusterSelector';
import {useQueryEngineSelector} from '../../QueryTrackerTopRow/QueryEngineSelector/QueryEngineSelector';
import {useQueryConfiguration} from '../../QueryTrackerTopRow/QueryConfigurationControls';
import {QuerySelectorsByEngine} from '../../QueryTrackerTopRow/QuerySelectorsByEngine';
import {ShareButtonControl, useQueryShare} from '../../QueryResults/ShareButton';
import shareI18n from '../../QueryResults/ShareButton/i18n';

import {CliqueDisabledBlock} from './CliqueDisabledBlock';
import i18n from './i18n';

const b = cn('yt-query-editor-toolbar');

export type EditorPanel = 'settings' | 'attachments';

function withQa(qa: string) {
    return (button: ReactNode) =>
        isValidElement<ButtonProps>(button) ? cloneElement(button, {qa}) : button;
}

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
    const defaultCluster = useSelector(selectCluster);
    const defaultYqlVersion = useSelector(selectDefaultYqlVersion);
    const spytDefaults = useSelector(selectSpytDefaultSettings);
    const {options, loading, handleOnChange, confirmation} = useQueryEngineSelector({
        onChange: handleChangeEngine,
    });
    const share = useQueryShare();
    const shareDisabled = !share.queryId || share.sending;
    // The built-in Share action does not support a disabled state in More.
    const disabledShare = {
        id: 'share',
        title: share.label,
        icon: ShareIcon,
        disabled: true,
        loading: share.sending,
        onClick: share.handleToggleShareQuery,
    };

    const {execution_mode: _executionMode, ...editableSettings} = settings ?? {};
    const defaultSettings: Record<string, unknown> = {
        ...(engine === QueryEngine.SPYT ? spytDefaults : {}),
        cluster: defaultCluster,
        yql_version: engine === QueryEngine.YQL ? defaultYqlVersion : undefined,
    };
    const hasSettings = Object.entries(editableSettings).some(
        ([key, value]) => value !== undefined && !isEqual_(value, defaultSettings[key]),
    );
    const canValidate = canRun && !onStop && engine === QueryEngine.YQL;
    const explain = {
        id: 'explain',
        title: i18n('action_explain'),
        icon: BulbIcon,
        onClick: onExplain,
    };
    const unpublish = {
        id: 'unpublish',
        title: shareI18n('action_unpublish-query'),
        onClick: share.handleToggleQuery,
        disabled: share.sending,
    };

    return (
        <Flex className={b()} alignItems="center" gap={1}>
            <QueriesKitToolbar
                responsive
                onRun={onRun}
                onStop={onStop}
                onValidate={canValidate ? onValidate : undefined}
                actionStates={{run: {disabled: !canRun}}}
                extraPrimaryActions={canValidate ? [explain] : undefined}
                additionalActions={
                    share.showShareButton && share.isShared ? [unpublish] : undefined
                }
                rightActionsView="icons"
                onShareClick={
                    share.showShareButton && !shareDisabled
                        ? share.handleToggleShareQuery
                        : undefined
                }
                rightActions={share.showShareButton && shareDisabled ? [disabledShare] : undefined}
                actionOverrides={{
                    run: {renderButton: withQa('qt-run')},
                    validate: {renderButton: withQa('qt-validate')},
                    share: {
                        title: share.label,
                        renderButton: () => <ShareButtonControl share={share} toolbar />,
                    },
                    settings: hasSettings ? {icon: GearDotIcon} : undefined,
                }}
                hiddenPanels={['parameters']}
                panels={{
                    activePanel,
                    attachmentsId: panelId,
                    settingsId: panelId,
                    parametersId: panelId,
                    onPanelToggle: (panel) => {
                        if (panel !== 'parameters') {
                            onTogglePanel(panel);
                        }
                    },
                }}
                clusterSelector={
                    <QueryClusterSelector
                        className={b('cluster')}
                        toolbarLabel={i18n('field_cluster')}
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
            />
            {!canRun && !onStop && <CliqueDisabledBlock />}
            {confirmation}
        </Flex>
    );
};
