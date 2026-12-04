import {type ActionD, type YTError} from '../../../types';
import {mergeStateOnClusterChange} from '../utils';
import {CLIQUE_OPTIONS} from '../../../constants/clique-page';
import {type StrawberryDescribeOptionsType} from '../../../utils/strawberryControllerApi';

export type CliqueOptionsState = {
    loaded: boolean;
    loading: boolean;
    error: YTError | undefined;

    dataAlias: string;
    data: StrawberryDescribeOptionsType | undefined;
};

const initialState: CliqueOptionsState = {
    loaded: false,
    loading: false,
    error: undefined,
    dataAlias: '',
    data: undefined,
};

function reducer(state = initialState, action: CliqueOptionsAction) {
    switch (action.type) {
        case CLIQUE_OPTIONS.REQUEST:
            return {
                ...(state.dataAlias !== action.data.dataAlias ? initialState : state),
                ...action.data,
                error: undefined,
                loading: true,
            };
        case CLIQUE_OPTIONS.SUCCESS:
            return {...state, ...action.data, loading: false, loaded: true, error: undefined};
        case CLIQUE_OPTIONS.FAILURE:
            return {...state, ...action.data, loading: false};
        default:
            return state;
    }
}

export type CliqueOptionsAction =
    | ActionD<typeof CLIQUE_OPTIONS.REQUEST, Pick<CliqueOptionsState, 'dataAlias'>>
    | ActionD<typeof CLIQUE_OPTIONS.SUCCESS, Pick<CliqueOptionsState, 'data' | 'dataAlias'>>
    | ActionD<typeof CLIQUE_OPTIONS.FAILURE, Pick<CliqueOptionsState, 'error'>>;

export default mergeStateOnClusterChange(initialState, {}, reducer);
