import {useCliquePageDefinition} from '../../clique-context';
import React, {useEffect, useState} from 'react';
import {Redirect, Route, Switch, useRouteMatch} from 'react-router';
import {useSelector} from '../../../../store/redux-hooks';

import {CliquePageTab} from '../../../../constants/clique-page';
import Tabs from '../../../../components/Tabs/Tabs';
import {selectCluster} from '../../../../store/selectors/global';
import {selectCliqueCurrentAlias} from '../../../../store/selectors/cliques';
import {makeTabProps} from '../../../../utils';

import {ytApiV4} from '../../../../rum/rum-wrap-api';

import {CliqueAcl} from '../CliqueAcl/CliqueAcl';
import {CliqueSpeclet} from '../CliqueSpeclet/CliqueSpeclet';
import {CliqueMonitoring} from '../CliqueMonitoring/CliqueMonitoring';
import i18n from '../i18n';

export function CliqueTabs({className}: {className?: string}) {
    const {family} = useCliquePageDefinition();
    const {getMonitoring, getQueryLogsPath} = useCliquePageDefinition();
    const match = useRouteMatch();

    const ytCluster = useSelector(selectCluster);
    const cliqueAlias = useSelector((state) => selectCliqueCurrentAlias(state, family));
    const [logsExist, setLogsExist] = useState(false);

    const cliqueMonitoring = getMonitoring({cluster: ytCluster, alias: cliqueAlias});
    const logsPath = getQueryLogsPath?.(cliqueAlias);

    useEffect(() => {
        const checkLogsExist = async (path: string) => {
            try {
                const {value} = await ytApiV4.exists({path});
                setLogsExist(value);
            } catch {
                setLogsExist(false);
            }
        };

        if (cliqueAlias && logsPath) {
            checkLogsExist(logsPath);
        }
    }, [cliqueAlias]);

    const tabProps = React.useMemo(() => {
        const {component, url, title} = cliqueMonitoring ?? {};
        const useTemplate = url && !component;
        return makeTabProps(
            match.url,
            CliquePageTab,
            {
                [CliquePageTab.MONITORING]: useTemplate
                    ? {
                          show: true,
                          external: true,
                          url,
                          title,
                      }
                    : {show: Boolean(component)},
                [CliquePageTab.QUERY_LOGS]: {
                    show: Boolean(logsPath) && logsExist,
                    external: true,
                    url: `/${ytCluster}/navigation?path=${logsPath}`,
                    routed: false,
                },
            },
            undefined,
            {
                [CliquePageTab.ACL]: i18n('tab-name_acl'),
                [CliquePageTab.SPECLET]: i18n('tab-name_speclet'),
                [CliquePageTab.MONITORING]: i18n('tab-name_monitoring'),
                [CliquePageTab.QUERY_LOGS]: i18n('tab-name_query-logs'),
            },
        );
    }, [ytCluster, cliqueAlias, match.url, cliqueMonitoring]);

    const allowMonitoring = Boolean(cliqueMonitoring?.component);
    return (
        <React.Fragment>
            <Tabs className={className} {...tabProps} routed />
            <Switch>
                {allowMonitoring && (
                    <Route
                        path={`${match.url}/${CliquePageTab.MONITORING}`}
                        component={CliqueMonitoring}
                    />
                )}
                <Route path={`${match.url}/${CliquePageTab.SPECLET}`} component={CliqueSpeclet} />
                <Route path={`${match.url}/${CliquePageTab.ACL}`} component={CliqueAcl} />
                <Redirect
                    to={`${match.url}/${
                        allowMonitoring ? CliquePageTab.MONITORING : CliquePageTab.SPECLET
                    }`}
                />
            </Switch>
        </React.Fragment>
    );
}
