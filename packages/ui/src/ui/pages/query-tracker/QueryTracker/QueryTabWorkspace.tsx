import React, {type PropsWithChildren, useId} from 'react';
import cn from 'bem-cn-lite';
import noop_ from 'lodash/noop';
import {Flex} from '@gravity-ui/uikit';
import {QueryTabs} from '@gravity-ui/querieskit/modules/QueryTabs';

import {YT} from '../../../config/yt-config';
import {ChatToggleButton} from '../../../containers/AiChat/ChatToggleButton';
import {selectAiChatConfigured} from '../../../store/selectors/ai/chat';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {resetQueryTracker} from '../../../store/actions/query-tracker/query';
import {
    selectCurrentQuery,
    selectIsQueryTextDirty,
    selectQueryDraft,
} from '../../../store/selectors/query-tracker/query';
import {QueryStatus} from '../../../types/query-tracker';
import {QueriesListSidebarToggleButton} from '../QueriesListSidebarToggleButton/QueriesListSidebarToggleButton';
import {NewQueryPromt} from '../NewQueryButton/NewQueryButton';
import {useNewQueryPrompt} from '../NewQueryButton/useNewQueryPrompt';
import {QUERY_STATUS_MAP} from '../querieskit/queryStatus';
import i18n from '../QueryTrackerTopRow/i18n';

import './QueryTabWorkspace.scss';

const block = cn('query-tab-workspace');
const TAB_ID = 'current-query';

export const QueryTabWorkspace = ({children}: PropsWithChildren) => {
    const dispatch = useDispatch();
    const panelId = useId();
    const showChat = useSelector(selectAiChatConfigured) && !YT.isLocalCluster;
    const title =
        useSelector((state) => selectQueryDraft(state).annotations?.title) || i18n('field_no-name');
    const status = useSelector((state) => selectCurrentQuery(state)?.state);
    const isModified = useSelector(selectIsQueryTextDirty);
    const {requestNewQuery, promptProps} = useNewQueryPrompt(() => dispatch(resetQueryTracker()));

    return (
        <Flex direction="column" grow={1} className={block()}>
            <QueryTabs
                startActions={
                    <QueriesListSidebarToggleButton
                        size="m"
                        view="flat-secondary"
                        highlightWhenOpen
                    />
                }
                actions={showChat ? <ChatToggleButton compact /> : null}
                items={[
                    {
                        type: 'query',
                        id: TAB_ID,
                        panelId,
                        title,
                        status: QUERY_STATUS_MAP[status ?? QueryStatus.DRAFT],
                        isModified,
                    },
                ]}
                activeTab={TAB_ID}
                onAddTab={requestNewQuery}
                onCloseTab={noop_}
                onActiveTabChange={noop_}
                hideCloseOnLastTab
            />
            <Flex
                id={panelId}
                role="tabpanel"
                aria-label={title}
                className={block('panel')}
                grow={1}
            >
                {children}
            </Flex>
            <NewQueryPromt {...promptProps} />
        </Flex>
    );
};
