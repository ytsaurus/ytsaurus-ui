import {type Action, type Dispatch} from 'redux';

import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {cliqueConfigs} from '../../../config/cliques';

export function cliqueDispatch<A extends Action>(dispatch: Dispatch<A>, family: CliqueFamily) {
    return (action: A) => dispatch(Object.assign({}, action, {cliqueFamily: family}));
}

export function getCliqueApi(family: CliqueFamily) {
    return cliqueConfigs[family].api;
}
