import React from 'react';
import {useSelector} from '../../../../store/redux-hooks';

import {selectCluster} from '../../../../store/selectors/global';
import {selectCliqueCurrentAlias} from '../../../../store/selectors/cliques';
import {NoContent} from '../../../../components/NoContent';
import {useCliquePageDefinition} from '../../clique-context';

export function CliqueMonitoring() {
    const {family} = useCliquePageDefinition();
    const cluster = useSelector(selectCluster);
    const alias = useSelector((state) => selectCliqueCurrentAlias(state, family));

    const {getMonitoring} = useCliquePageDefinition();
    const {component: MonitoginComponnet} = getMonitoring({cluster, alias}) ?? {};
    if (!MonitoginComponnet) {
        return <NoContent />;
    }

    return <MonitoginComponnet cluster={cluster} alias={alias} />;
}
