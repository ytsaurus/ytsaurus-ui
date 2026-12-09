import React from 'react';
import {useSelector} from '../../../../store/redux-hooks';

import UIFactory from '../../../../UIFactory';
import {selectCluster} from '../../../../store/selectors/global';
import {selectChytCurrentAlias} from '../../../../store/selectors/cliques';
import {NoContent} from '../../../../components/NoContent';

export function ChytPageCliqueMonitoring() {
    const cluster = useSelector(selectCluster);
    const alias = useSelector(selectChytCurrentAlias);

    const {component: MonitoginComponnet} = UIFactory.getMonitoringComponentForChyt() ?? {};
    if (!MonitoginComponnet) {
        return <NoContent />;
    }

    return <MonitoginComponnet cluster={cluster} alias={alias} />;
}
