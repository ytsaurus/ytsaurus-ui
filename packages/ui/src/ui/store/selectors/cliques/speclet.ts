import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {selectCliqueState} from './family';
import {type RootState} from '../../reducers';

export const selectCliqueSpecletLoaded = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).speclet.loaded;
export const selectCliqueSpecletData = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).speclet.data;
export const selectCliqueSpecletDataAlias = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).speclet.dataAlias;
export const selectCliqueSpecletError = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).speclet.error;
