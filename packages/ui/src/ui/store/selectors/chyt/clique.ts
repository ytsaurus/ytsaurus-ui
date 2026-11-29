import {selectCliqueState} from './family';
import {type RootState} from '../../../store/reducers';

export const selectChytCliqueData = (state: RootState) => selectCliqueState(state).clique.data;
export const selectChytCliqueError = (state: RootState) => selectCliqueState(state).clique.error;

export const selectChytCliqueInitialLoading = (state: RootState) => {
    const {loaded, loading} = selectCliqueState(state).clique;
    return !loaded && loading;
};

export const selectChytCliqueStartError = (state: RootState) =>
    selectCliqueState(state).clique.data?.error;
