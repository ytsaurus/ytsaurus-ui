import React from 'react';
import {useSelector} from '../../../../store/redux-hooks';
import {selectCluster} from '../../../../store/selectors/global';
import {selectCliqueCurrentAlias} from '../../../../store/selectors/cliques';
import {NoContent} from '../../../../components/NoContent';
import {useCliquePageDefinition} from '../../clique-context';

export function CliqueMonitoring() {
    const cluster = useSelector(selectCluster);
    const alias = useSelector(selectCliqueCurrentAlias);
    const {getMonitoring} = useCliquePageDefinition();
    const {component: MonitoringComponent} = getMonitoring({cluster, alias}) ?? {};
    if (!MonitoringComponent) {
        return <NoContent />;
    }
    return <MonitoringComponent cluster={cluster} alias={alias} />;
}
