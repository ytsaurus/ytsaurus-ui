import {type RootState} from '../../reducers';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';

export const selectCliqueFamily = (_state: RootState): CliqueFamily => 'chyt';

export const selectCliqueState = (state: RootState) => state[selectCliqueFamily(state)];
export const selectCliqueColumnsSetting = (state: RootState) =>
    `global::${selectCliqueFamily(state)}::list_columns` as const;
