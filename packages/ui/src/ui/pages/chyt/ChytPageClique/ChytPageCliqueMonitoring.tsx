import {selectCliqueFamily} from '../../../store/selectors/chyt/family';
import React from 'react';
import {useSelector} from '../../../store/redux-hooks';

import UIFactory from '../../../UIFactory';
import {selectCluster} from '../../../store/selectors/global';
import {selectChytCurrentAlias} from '../../../store/selectors/chyt';
import {NoContent} from '../../../components/NoContent';

export function ChytPageCliqueMonitoring() {
    const family = useSelector(selectCliqueFamily);
    const cluster = useSelector(selectCluster);
    const alias = useSelector(selectChytCurrentAlias);

    const {component: MonitoginComponnet} =
        (family === 'dq'
            ? UIFactory.getMonitoringComponentForDq()
            : UIFactory.getMonitoringComponentForChyt()) ?? {};
    if (!MonitoginComponnet) {
        return <NoContent />;
    }

    return <MonitoginComponnet cluster={cluster} alias={alias} />;
}
