import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectCliqueOptionsData = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).options.data;
export const selectCliqueOptionsDataAlias = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).options.dataAlias;
export const selectCliqueOptionsError = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).options.error;
