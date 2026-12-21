import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectCliqueData = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).clique.data;
export const selectCliqueError = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).clique.error;

export const selectCliqueInitialLoading = (state: RootState, family: CliqueFamily) => {
    const {loaded, loading} = selectCliqueState(state, family).clique;
    return !loaded && loading;
};

export const selectCliqueStartError = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).clique.data?.error;
