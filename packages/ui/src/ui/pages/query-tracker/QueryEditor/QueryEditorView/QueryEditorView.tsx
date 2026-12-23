import React, {memo, useCallback, useEffect, useId, useRef, useState} from 'react';
import type * as monaco from 'monaco-editor';
import {useMonaco} from '../../hooks/useMonaco';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectCurrentQuery,
    selectIsQueryButtonActive,
    selectQueryDraftCluster,
    selectQueryEngine,
    selectQueryId,
    selectQuerySessionRevision,
    selectShouldPollCliqueWhenInactive,
} from '../../../../store/selectors/query-tracker/query';
import {selectIsSupportedQtACO} from '../../../../store/selectors/query-tracker/queryAco';
import {
    abortCurrentQuery,
    loadCliqueByCluster,
    runQuery,
} from '../../../../store/actions/query-tracker/query';
import {Flex, Icon} from '@gravity-ui/uikit';
import Button from '../../../../components/Button/Button';
import FlexSplitPane from '../../../../components/FlexSplitPane/FlexSplitPane';
import playIcon from '../../../../assets/img/svg/play.svg';
import {QueryEngine} from '../../../../../shared/constants/engines';
import {QueryACOSelect} from '../../QueryACO/QueryACOSelect';
import cn from 'bem-cn-lite';
import '../QueryEditorView.scss';
import {QueryEditorMonaco} from '../QueryEditorMonaco';
import i18n from './i18n';
import {type EditorPanel, QueryEditorToolbar} from './QueryEditorToolbar';
import {isAbortable} from '../../utils/query';
import NotRenderUntilFirstVisible from '../../NotRenderUntilFirstVisible/NotRenderUntilFirstVisible';
import {EDITOR_TAB_ID} from '../../../../store/reducers/query-tracker/queryWorkspaceSlice';
import {selectActiveWorkspaceTabId} from '../../../../store/selectors/query-tracker/queryWorkspace';
import {QuerySidePanel} from '../../querieskit/QuerySidePanel/QuerySidePanel';
import filesI18n from '../../QueryFilesButton/QueryFilesButton/i18n';
import {QueryAttachments} from '../../querieskit/QueryAttachments/QueryAttachments';
import {QuerySettings} from '../../querieskit/QuerySettings/QuerySettings';
import settingsI18n from '../../QuerySettingsButton/QuerySettingsButton/i18n';
import {CliqueDisabledBlock} from './CliqueDisabledBlock';

const b = cn('yt-qt-query-editor-view');

type Props = {
    showToolbar?: boolean;
    onStartQuery?: (queryId: string) => boolean | void;
    pathNavigation?: boolean;
    hideAco?: boolean;
};

const INACTIVE_CLIQUE_REFRESH_INTERVAL = 5000;

export const QueryEditorView = memo<Props>(function QueryEditorView({
    showToolbar,
    onStartQuery,
    pathNavigation,
    hideAco,
}) {
    const [activePanel, setActivePanel] = useState<EditorPanel | null>(null);
    const [panelSizes, setPanelSizes] = useState([70, 30]);
    const panelId = useId();
    const session = useSelector(selectQuerySessionRevision);
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor>();
    const {setEditor} = useMonaco();
    const id = useSelector(selectQueryId);
    const engine = useSelector(selectQueryEngine);
    const queryCluster = useSelector(selectQueryDraftCluster);
    const shouldPollClique = useSelector(selectShouldPollCliqueWhenInactive);
    const isACOSupported = useSelector(selectIsSupportedQtACO);
    const isEditorActive = useSelector(selectActiveWorkspaceTabId) === EDITOR_TAB_ID;
    const isRunButtonActive = useSelector(selectIsQueryButtonActive);
    const dispatch = useDispatch();

    const query = useSelector(selectCurrentQuery);
    const showStop = Boolean(showToolbar && query && isAbortable(query));
    const runButtonDisabled = !isRunButtonActive;

    useEffect(() => {
        if (!shouldPollClique || !queryCluster) return;
        const intervalId = setInterval(() => {
            dispatch(loadCliqueByCluster(QueryEngine.CHYT, queryCluster));
        }, INACTIVE_CLIQUE_REFRESH_INTERVAL);
        return () => clearInterval(intervalId);
    }, [dispatch, shouldPollClique, queryCluster]);

    const runQueryCallback = useCallback(() => {
        dispatch(runQuery(onStartQuery));
    }, [dispatch, onStartQuery]);

    useEffect(() => {
        editorRef.current?.focus();
        editorRef.current?.setScrollTop(0);
    }, [id]);

    useEffect(() => {
        if (editorRef.current) {
            setEditor('queryEditor', editorRef.current);
        }
    }, [setEditor]);

    useEffect(() => {
        if (!isEditorActive) {
            return;
        }

        const runQueryByKey = (e: KeyboardEvent) => {
            if (!isRunButtonActive || showStop) return;
            const isCtrlOrMetaPressed = e.ctrlKey || e.metaKey;
            const isEnterOrEKeyPressed = e.key === 'Enter' || e.key === 'e';
            const isF8KeyPressed = e.key === 'F8';

            if ((isCtrlOrMetaPressed && isEnterOrEKeyPressed) || isF8KeyPressed) {
                e.preventDefault();
                e.stopPropagation();
                runQueryCallback();
            }
        };

        document.addEventListener('keydown', runQueryByKey, true);
        return () => {
            document.removeEventListener('keydown', runQueryByKey, true);
        };
    }, [isEditorActive, isRunButtonActive, runQueryCallback, showStop]);

    const validateQueryCallback = useCallback(
        function () {
            dispatch(runQuery(onStartQuery, {execution_mode: 'validate'}));
        },
        [dispatch, onStartQuery],
    );

    const explainQueryCallback = useCallback(
        function () {
            dispatch(runQuery(onStartQuery, {execution_mode: 'optimize'}));
        },
        [dispatch, onStartQuery],
    );

    const showAccess = isRunButtonActive && isACOSupported && !hideAco;
    const editor = <QueryEditorMonaco pathNavigation={pathNavigation} />;

    if (showToolbar) {
        const panelTitle =
            activePanel === 'attachments'
                ? filesI18n('title_attachments')
                : settingsI18n('title_settings');
        const togglePanel = (panel: EditorPanel) => {
            setActivePanel((current) => (current === panel ? null : panel));
        };
        const closePanel = () => setActivePanel(null);

        return (
            <FlexSplitPane
                direction={FlexSplitPane.HORIZONTAL}
                hideSecondPane={activePanel === null}
                minSize={240}
                getInitialSizes={() => panelSizes}
                onResizeEnd={setPanelSizes}
            >
                <div className={b({toolbar: true})}>
                    <QueryEditorToolbar
                        canRun={isRunButtonActive}
                        panelId={panelId}
                        activePanel={activePanel}
                        onTogglePanel={togglePanel}
                        onRun={runQueryCallback}
                        onStop={showStop ? () => dispatch(abortCurrentQuery()) : undefined}
                        onValidate={validateQueryCallback}
                        onExplain={explainQueryCallback}
                    />
                    {editor}
                </div>
                <QuerySidePanel key={session} id={panelId} title={panelTitle} onClose={closePanel}>
                    <NotRenderUntilFirstVisible hide={activePanel !== 'settings'}>
                        <QuerySettings showAccess={showAccess} onClose={closePanel} />
                    </NotRenderUntilFirstVisible>
                    <div hidden={activePanel !== 'attachments'} className={b('attachments')}>
                        <QueryAttachments onClose={closePanel} />
                    </div>
                </QuerySidePanel>
            </FlexSplitPane>
        );
    }

    return (
        <div className={b()}>
            {editor}
            <div className={b('actions')}>
                <div className="query-run-action">
                    <Flex gap={2} alignItems="center">
                        <Button
                            brand
                            qa="qt-run"
                            view="action"
                            disabled={runButtonDisabled}
                            onClick={runQueryCallback}
                        >
                            <Icon data={playIcon} />
                            {i18n('action_run')}
                        </Button>

                        {runButtonDisabled && <CliqueDisabledBlock />}
                    </Flex>
                    {isRunButtonActive && engine === QueryEngine.YQL && (
                        <>
                            <Button qa="qt-validate" view="normal" onClick={validateQueryCallback}>
                                {i18n('action_validate')}
                            </Button>
                            <Button qa="qt-explain" view="normal" onClick={explainQueryCallback}>
                                {i18n('action_explain')}
                            </Button>
                        </>
                    )}
                    {showAccess && <QueryACOSelect />}
                </div>
            </div>
        </div>
    );
});
