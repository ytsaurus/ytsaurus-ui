import {type CliqueControllerConfig} from './clique-types';
import {dqApiAction} from '../utils/strawberryControllerApi';

export const dqCliqueConfig: CliqueControllerConfig = {
    api: dqApiAction,
    async prepareOptions(groups, speclet) {
        const {makeDqOptionGroups} = await import(
            /* webpackChunkName: 'dq-options' */ '../pages/dq/options/options'
        );
        return makeDqOptionGroups(groups, speclet);
    },
    creationResources: {cpu: 'cpu_limit', memory: 'memory_limit'},
    listResourceAttributes: {
        total_cpu: ['instance_count', 'cpu_limit'],
        total_memory: ['instance_count', 'memory_limit'],
    },
};
