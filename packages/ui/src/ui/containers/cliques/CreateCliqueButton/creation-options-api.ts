import {type CancelToken} from 'axios';

import {type CliqueFamily, getCliqueApi} from '../../../utils/strawberryControllerApi';
import {
    type CreationOptions,
    type CreationResourceNames,
    parseCreationOptions,
} from './creation-options';

const creationResources: Record<CliqueFamily, CreationResourceNames> = {
    chyt: {cpu: 'instance_cpu', memory: 'instance_total_memory'},
    dq: {cpu: 'cpu_limit', memory: 'memory_limit'},
};

export async function loadCreationOptions(
    cluster: string,
    isAdmin: boolean,
    cancelToken: CancelToken,
    family: CliqueFamily,
): Promise<CreationOptions> {
    const api = getCliqueApi(family);
    const requestOptions = {isAdmin, cancelToken, skipErrorToast: true};
    const {commands} = await api('describe', cluster, {}, requestOptions);
    if (!commands.some(({name}) => name === 'describe_default_options')) {
        return {};
    }
    const {result} = await api('describe_default_options', cluster, {}, requestOptions);
    return {resources: parseCreationOptions(result, creationResources[family])};
}
