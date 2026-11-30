import {type CancelToken} from 'axios';

import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {cliqueConfigs} from '../../../config/cliques';
import {type CreationOptions, parseCreationOptions} from './creation-options';

export async function loadCreationOptions(
    cluster: string,
    isAdmin: boolean,
    cancelToken: CancelToken,
    family: CliqueFamily,
): Promise<CreationOptions> {
    const {api, creationResources} = cliqueConfigs[family];
    const requestOptions = {isAdmin, cancelToken, skipErrorToast: true};
    const {commands} = await api('describe', cluster, {}, requestOptions);
    if (!commands.some(({name}) => name === 'describe_default_options')) {
        return {};
    }
    const {result} = await api('describe_default_options', cluster, {}, requestOptions);
    return {resources: parseCreationOptions(result, creationResources)};
}
