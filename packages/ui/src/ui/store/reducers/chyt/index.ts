import {combineReducers} from 'redux';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';

import list from './list';
import listFilters from './list-filters';
import clique from './clique';
import options from './options';
import speclet from './speclet';

const reducer = combineReducers({list, listFilters, clique, options, speclet});

function forFamily(family: CliqueFamily) {
    return (
        state: ReturnType<typeof reducer> | undefined,
        action: Parameters<typeof reducer>[1] & {cliqueFamily?: CliqueFamily},
    ) => {
        if (
            state &&
            action.type.startsWith('CHYT_') &&
            (action.cliqueFamily ?? 'chyt') !== family
        ) {
            return state;
        }
        return reducer(state, action);
    };
}

export const chyt = forFamily('chyt');
export const dq = forFamily('dq');
