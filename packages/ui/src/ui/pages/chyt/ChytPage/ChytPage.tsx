import React from 'react';
import UIFactory from '../../../UIFactory';
import CliquePage from '../../../containers/cliques/CliquePage/CliquePage';
import {CliqueTopRow} from '../../../containers/cliques/CliqueTopRow/CliqueTopRow';
import {
    CliquePageContext,
    type CliquePageDefinition,
} from '../../../containers/cliques/clique-context';
import {CreateChytCliqueButton} from '../CreateChytCliqueButton/CreateChytCliqueButton';
import {useChytSqlAction} from '../hooks/useChytSqlAction';
import {formatByParams} from '../../../../shared/utils/format';
import i18n from './i18n';

const definition: CliquePageDefinition = {
    family: 'chyt',
    get title() {
        return i18n('title_cliques');
    },
    get cliqueTitle() {
        return i18n('title_clique');
    },
    CreateButton: CreateChytCliqueButton,
    useOnSqlAction: useChytSqlAction,
    getMonitoring({cluster, alias}) {
        const monitoring = UIFactory.getMonitoringComponentForChyt();
        if (!monitoring) {
            return undefined;
        }
        const {component, urlTemplate, title} = monitoring;
        return {
            component,
            title,
            url: urlTemplate
                ? formatByParams(urlTemplate, {ytCluster: cluster, chytAlias: alias})
                : undefined,
        };
    },
    getQueryLogsPath: (alias) =>
        `//sys/strawberry/chyt/${alias}/artifacts/system_log_tables/query_log/latest`,
};

export function ChytPage() {
    return (
        <CliquePageContext.Provider value={definition}>
            <CliquePage />
        </CliquePageContext.Provider>
    );
}

export function ChytPageTopRow() {
    return (
        <CliquePageContext.Provider value={definition}>
            <CliqueTopRow />
        </CliquePageContext.Provider>
    );
}
