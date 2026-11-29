import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectChytOptionsData = (state: RootState) => selectCliqueState(state).options.data;
export const selectChytOptionsDataAlias = (state: RootState) =>
    selectCliqueState(state).options.dataAlias;
export const selectChytOptionsError = (state: RootState) => selectCliqueState(state).options.error;
