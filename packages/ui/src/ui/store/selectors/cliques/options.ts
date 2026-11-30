import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectCliqueOptionsData = (state: RootState) => selectCliqueState(state).options.data;
export const selectCliqueOptionsDataAlias = (state: RootState) =>
    selectCliqueState(state).options.dataAlias;
export const selectCliqueOptionsError = (state: RootState) =>
    selectCliqueState(state).options.error;
