import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectCliqueSpecletLoaded = (state: RootState) =>
    selectCliqueState(state).speclet.loaded;
export const selectCliqueSpecletData = (state: RootState) => selectCliqueState(state).speclet.data;
export const selectCliqueSpecletDataAlias = (state: RootState) =>
    selectCliqueState(state).speclet.dataAlias;
export const selectCliqueSpecletError = (state: RootState) =>
    selectCliqueState(state).speclet.error;
