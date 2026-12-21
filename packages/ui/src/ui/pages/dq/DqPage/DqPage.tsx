import React from 'react';
import UIFactory from '../../../UIFactory';
import CliquePage from '../../../containers/cliques/CliquePage/CliquePage';
import {CliqueTopRow} from '../../../containers/cliques/CliqueTopRow/CliqueTopRow';
import {
    CliquePageContext,
    type CliquePageDefinition,
} from '../../../containers/cliques/cliqueContext';
import {CreateDqCliqueButton} from '../CreateDqCliqueButton/CreateDqCliqueButton';
import {useDqSqlAction} from '../hooks/useDqSqlAction';
import i18n from './i18n';

const definition: CliquePageDefinition = {
    family: 'dq',
    get title() {
        return i18n('title_cliques');
    },
    get cliqueTitle() {
        return i18n('title_clique');
    },
    CreateButton: CreateDqCliqueButton,
    getOptionCaption: ({title}) => title,
    useOnSqlAction: useDqSqlAction,
    getMonitoring() {
        return UIFactory.getMonitoringComponentForDq();
    },
};

export function DqPage() {
    return (
        <CliquePageContext.Provider value={definition}>
            <CliquePage />
        </CliquePageContext.Provider>
    );
}

export function DqPageTopRow() {
    return (
        <CliquePageContext.Provider value={definition}>
            <CliqueTopRow />
        </CliquePageContext.Provider>
    );
}
