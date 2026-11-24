import {type QueryListVisibleFieldsConfig} from '@gravity-ui/querieskit';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectQueryListHistoryColumns} from '../../../../store/selectors/query-tracker/queriesList';
import {setSettingByKey} from '../../../../store/actions/settings';
import {selectQueryListColumns} from '../../QueriesList/QueriesHistoryList/Columns/selectQueryListColumns';
import {type HistoryItem} from './adapters';
import i18n from './i18n';
import {getHistoryVisibleFields, mergeHistoryColumnSettings} from './historyColumnSettings';

export function useHistoryVisibleFields(): QueryListVisibleFieldsConfig<HistoryItem> {
    const dispatch = useDispatch();
    const storedColumns = useSelector(selectQueryListHistoryColumns);
    const {allowedColumns} = useSelector(selectQueryListColumns);

    const fields = [
        {id: 'engine', title: i18n('field_engine')},
        {id: 'duration', title: i18n('field_duration')},
        {id: 'startTime', title: i18n('field_started')},
        {id: 'mode', title: i18n('field_mode')},
        {id: 'isPrivate', title: i18n('field_sharing')},
    ] satisfies QueryListVisibleFieldsConfig<HistoryItem>['fields'];

    return {
        fields,
        value: getHistoryVisibleFields(storedColumns, allowedColumns),
        onChange: (value) => {
            dispatch(
                setSettingByKey(
                    'global::queryTracker::history::Columns',
                    mergeHistoryColumnSettings(storedColumns, allowedColumns, value),
                ),
            );
        },
    };
}
