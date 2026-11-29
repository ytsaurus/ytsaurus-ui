import {Page} from '../../../../shared/constants/settings';
import {type RootState} from '../../reducers';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';

export const selectCliqueFamily = (state: RootState): CliqueFamily =>
    state.global.pageId === Page.DQ ? 'dq' : 'chyt';

export const selectCliqueState = (state: RootState) => state[selectCliqueFamily(state)];
export const selectCliqueColumnsSetting = (state: RootState) =>
    selectCliqueFamily(state) === 'dq' ? 'global::dq::list_columns' : 'global::chyt::list_columns';
