import {CLIQUE_DETAILS} from '../../../constants/clique-page';
import {type StrawberryStatusResponse} from '../../../utils/strawberryControllerApi';
import {type ActionD, type YTError} from '../../../types';

import {mergeStateOnClusterChange} from '../utils';

export type CliqueState = {
    loading: boolean;
    loaded: boolean;
    error: YTError | undefined;

    currentClique: string;
    data: StrawberryStatusResponse | undefined;
};

const persitentState: Pick<CliqueState, 'currentClique'> = {
    currentClique: '',
};

const ephemeralState: Omit<CliqueState, keyof typeof persitentState> = {
    loading: false,
    loaded: false,
    error: undefined,
    data: undefined,
};

const initialState: CliqueState = {
    ...ephemeralState,
    ...persitentState,
};

function reducer(state = initialState, action: CliqueAction): CliqueState {
    switch (action.type) {
        case CLIQUE_DETAILS.REQUEST: {
            return {
                ...(state.currentClique !== action.data.currentClique ? initialState : state),
                ...action.data,
                error: undefined,
                loading: true,
            };
        }
        case CLIQUE_DETAILS.SUCCESS: {
            return {...state, ...action.data, error: undefined, loaded: true, loading: false};
        }
        case CLIQUE_DETAILS.FAILURE: {
            return {...state, ...action.data, loading: false};
        }
        case CLIQUE_DETAILS.PARTITION: {
            return {...state, ...action.data};
        }
        default:
            return state;
    }
}

export type CliqueAction =
    | ActionD<typeof CLIQUE_DETAILS.REQUEST, Pick<CliqueState, 'currentClique'>>
    | ActionD<typeof CLIQUE_DETAILS.SUCCESS, Pick<CliqueState, 'data'>>
    | ActionD<typeof CLIQUE_DETAILS.FAILURE, Pick<CliqueState, 'error'>>
    | ActionD<typeof CLIQUE_DETAILS.PARTITION, Pick<CliqueState, 'currentClique'>>;

export default mergeStateOnClusterChange(ephemeralState, persitentState, reducer);
