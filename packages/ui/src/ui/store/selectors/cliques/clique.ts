import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectCliqueData = (state: RootState) => selectCliqueState(state).clique.data;
export const selectCliqueError = (state: RootState) => selectCliqueState(state).clique.error;

export const selectCliqueInitialLoading = (state: RootState) => {
    const {loaded, loading} = selectCliqueState(state).clique;
    return !loaded && loading;
};

export const selectCliqueStartError = (state: RootState) =>
    selectCliqueState(state).clique.data?.error;
