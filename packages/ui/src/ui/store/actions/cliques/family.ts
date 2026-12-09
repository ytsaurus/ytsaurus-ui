import {type Action, type Dispatch} from 'redux';

import {type CliqueFamily} from '../../../utils/strawberryControllerApi';

export function cliqueDispatch<A extends Action>(dispatch: Dispatch<A>, family: CliqueFamily) {
    return (action: A) => dispatch(Object.assign({}, action, {cliqueFamily: family}));
}
