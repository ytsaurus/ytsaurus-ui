import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectChytSpecletLoaded = (state: RootState) =>
    selectCliqueState(state).speclet.loaded;
export const selectChytSpecletData = (state: RootState) => selectCliqueState(state).speclet.data;
export const selectChytSpecletDataAlias = (state: RootState) =>
    selectCliqueState(state).speclet.dataAlias;
export const selectChytSpecletError = (state: RootState) => selectCliqueState(state).speclet.error;
