import {type CliqueControllerConfig} from './clique-types';
import {chytApiAction} from '../utils/strawberryControllerApi';

export const chytCliqueConfig: CliqueControllerConfig = {
    api: chytApiAction,
    creationResources: {cpu: 'instance_cpu', memory: 'instance_total_memory'},
    listResourceAttributes: {},
};
