import {type ActionD, type YTError} from '../../../types';
import {mergeStateOnClusterChange} from '../utils';
import {CLIQUE_SPECLET} from '../../../constants/clique-page';

export type CliqueSpecletState = {
    loaded: boolean;
    loading: boolean;
    error: YTError | undefined;

    dataAlias: string;
    data: unknown;
};

const initialState: CliqueSpecletState = {
    loaded: false,
    loading: false,
    error: undefined,
    dataAlias: '',
    data: undefined,
};

function reducer(state = initialState, action: CliqueSpecletAction) {
    switch (action.type) {
        case CLIQUE_SPECLET.REQUEST:
            return {
                ...(state.dataAlias !== action.data.dataAlias ? initialState : state),
                ...action.data,
                error: undefined,
                loading: true,
            };
        case CLIQUE_SPECLET.SUCCESS:
            return {...state, ...action.data, loading: false, loaded: true, error: undefined};
        case CLIQUE_SPECLET.FAILURE:
            return {...state, ...action.data, loading: false};
        default:
            return state;
    }
}

export type CliqueSpecletAction =
    | ActionD<typeof CLIQUE_SPECLET.REQUEST, Pick<CliqueSpecletState, 'dataAlias'>>
    | ActionD<typeof CLIQUE_SPECLET.SUCCESS, Pick<CliqueSpecletState, 'data' | 'dataAlias'>>
    | ActionD<typeof CLIQUE_SPECLET.FAILURE, Pick<CliqueSpecletState, 'error'>>;

export default mergeStateOnClusterChange(initialState, {}, reducer);
