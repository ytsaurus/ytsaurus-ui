import {type RootState} from '../../reducers';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {selectGetSetting} from '../settings';

export const selectCliqueState = (state: RootState, family: CliqueFamily) => state[family];
export const getCliqueColumnsSetting = (family: CliqueFamily) =>
    `global::${family}::list_columns` as const;

export const selectCliqueGetSetting = (state: RootState, _family: CliqueFamily) =>
    selectGetSetting(state);
