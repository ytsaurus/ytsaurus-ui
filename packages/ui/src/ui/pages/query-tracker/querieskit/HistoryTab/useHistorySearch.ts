import {type QueriesHistoryProps} from '@gravity-ui/querieskit';

import {useDebouncedCallback} from '../../../../hooks/useDebouncedCallback';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectQueriesListSearchMode} from '../../../../store/selectors/query-tracker/queriesList';
import {selectFullTextSearchSupported} from '../../../../store/selectors/query-tracker/queryAco';
import {applyFilter} from '../../../../store/actions/query-tracker/queriesList';
import {setSearchMode} from '../../../../store/reducers/query-tracker/queryListSlice';

export function useHistorySearch(search: string): QueriesHistoryProps['search'] {
    const dispatch = useDispatch();
    const searchMode = useSelector(selectQueriesListSearchMode);
    const fullSearchAvailable = useSelector(selectFullTextSearchSupported);

    const updateSearch = useDebouncedCallback(
        ({value, fullSearch}: {value: string; fullSearch: boolean}) => {
            dispatch(setSearchMode(fullSearch ? 'text' : 'name'));
            dispatch(applyFilter({filter: value}));
        },
        400,
    );

    return {
        value: search,
        fullSearch: searchMode === 'text',
        fullSearchAvailable,
        hasClear: true,
        onUpdate: updateSearch,
    };
}
