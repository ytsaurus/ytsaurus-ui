import {useState} from 'react';
import {type QueriesHistoryProps} from '@gravity-ui/querieskit';

import {useDispatch} from '../../../../store/redux-hooks';
import {setQueryName} from '../../../../store/actions/query-tracker/queryAnnotations';
import {type HistoryItem} from './adapters';
import i18n from '../../QueriesList/EditQueryNameModal/i18n';

export function useHistoryEditing(): Pick<
    QueriesHistoryProps<HistoryItem>,
    'editing' | 'getRowActions'
> {
    const dispatch = useDispatch();
    const [editingRowId, setEditingRowId] = useState<HistoryItem['id']>();

    const saveTitle = async (item: HistoryItem, title: string) => {
        try {
            await dispatch(setQueryName(String(item.id), title));
        } catch {
            return;
        }
        setEditingRowId((current) => (current === item.id ? undefined : current));
    };

    return {
        editing: {
            rowId: editingRowId,
            onSubmit: saveTitle,
            onCancel: () => setEditingRowId(undefined),
        },
        getRowActions: (item) => {
            if (item.status === 'running') {
                return [];
            }
            return [
                {
                    text: i18n('title_edit-query-name'),
                    onClick: () => setEditingRowId(item.id),
                },
            ];
        },
    };
}
