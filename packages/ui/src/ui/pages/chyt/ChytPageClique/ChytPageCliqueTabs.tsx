import {selectCliqueFamily} from '../../../store/selectors/chyt/family';
import React, {useEffect, useState} from 'react';
import {Redirect, Route, Switch, useRouteMatch} from 'react-router';
import {useSelector} from '../../../store/redux-hooks';

import {formatByParams} from '../../../../shared/utils/format';

import {ChytCliquePageTab} from '../../../constants/chyt-page';
import Tabs from '../../../components/Tabs/Tabs';
import {selectCluster} from '../../../store/selectors/global';
import {selectChytCurrentAlias} from '../../../store/selectors/chyt';
import {makeTabProps} from '../../../utils';
import UIFactory from '../../../UIFactory';
import {ytApiV4} from '../../../rum/rum-wrap-api';

import {ChytPageCliqueAcl} from './ChytPageCliqueAcl';
import {ChytPageCliqueSpeclet} from './ChytPageCliqueSpeclet';
import {ChytPageCliqueMonitoring} from './ChytPageCliqueMonitoring';
import i18n from './i18n';

export function ChytPageCliqueTabs({className}: {className?: string}) {
    const family = useSelector(selectCliqueFamily);
    const match = useRouteMatch();

    const ytCluster = useSelector(selectCluster);
    const chytAlias = useSelector(selectChytCurrentAlias);
    const [logsExist, setLogsExist] = useState(false);

    const chytMonitoring: ReturnType<typeof UIFactory.getMonitoringComponentForChyt> =
        family === 'dq'
            ? UIFactory.getMonitoringComponentForDq()
            : UIFactory.getMonitoringComponentForChyt();

    const logsPath = `//sys/strawberry/chyt/${chytAlias}/artifacts/system_log_tables/query_log/latest`;

    useEffect(() => {
        let active = true;
        setLogsExist(false);
        const checkLogsExist = async () => {
            try {
                const {value} = await ytApiV4.exists({path: logsPath});
                if (active) {
                    setLogsExist(value);
                }
            } catch {
                if (active) {
                    setLogsExist(false);
                }
            }
        };

        if (family === 'chyt' && chytAlias) {
            checkLogsExist();
        }
        return () => {
            active = false;
        };
    }, [chytAlias, family, logsPath]);

    const tabProps = React.useMemo(() => {
        const {component, urlTemplate, title} = chytMonitoring ?? {};
        const useTemplate = urlTemplate && !component;
        return makeTabProps(
            match.url,
            ChytCliquePageTab,
            {
                [ChytCliquePageTab.MONITORING]: useTemplate
                    ? {
                          show: true,
                          external: true,
                          url: formatByParams(urlTemplate, {ytCluster, chytAlias}),
                          title,
                      }
                    : {show: Boolean(component)},
                [ChytCliquePageTab.QUERY_LOGS]: {
                    show: family === 'chyt' && logsExist,
                    external: true,
                    url: `/${ytCluster}/navigation?path=${logsPath}`,
                    routed: false,
                },
            },
            undefined,
            {
                [ChytCliquePageTab.ACL]: i18n('tab-name_acl'),
                [ChytCliquePageTab.SPECLET]: i18n('tab-name_speclet'),
                [ChytCliquePageTab.MONITORING]: i18n('tab-name_monitoring'),
                [ChytCliquePageTab.QUERY_LOGS]: i18n('tab-name_query-logs'),
            },
        );
    }, [ytCluster, chytAlias, match.url, chytMonitoring, family, logsExist, logsPath]);

    const allowMonitoring = Boolean(chytMonitoring?.component);
    return (
        <React.Fragment>
            <Tabs className={className} {...tabProps} routed />
            <Switch>
                {allowMonitoring && (
                    <Route
                        path={`${match.url}/${ChytCliquePageTab.MONITORING}`}
                        component={ChytPageCliqueMonitoring}
                    />
                )}
                <Route
                    path={`${match.url}/${ChytCliquePageTab.SPECLET}`}
                    component={ChytPageCliqueSpeclet}
                />
                <Route
                    path={`${match.url}/${ChytCliquePageTab.ACL}`}
                    component={ChytPageCliqueAcl}
                />
                <Redirect
                    to={`${match.url}/${
                        allowMonitoring ? ChytCliquePageTab.MONITORING : ChytCliquePageTab.SPECLET
                    }`}
                />
            </Switch>
        </React.Fragment>
    );
}
