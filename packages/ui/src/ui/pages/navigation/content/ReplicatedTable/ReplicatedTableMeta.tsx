import React from 'react';
import cn from 'bem-cn-lite';
import {updateEnableReplicatedTableTracker} from '../../../../store/actions/navigation/content/replicated-table-tracker';

import './ReplicatedTable.scss';
import TableMeta from '../Table/TableMeta/TableMeta';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectPath} from '../../../../store/selectors/navigation';
import {selectNavigationPathAttributes} from '../../../../store/selectors/navigation/navigation';

const block = cn('navigation-replicated-table');

export default function ReplicatedTableMeta() {
    const path = useSelector(selectPath);
    const {type} = useSelector(selectNavigationPathAttributes);
    const dispatch = useDispatch();

    const onEdit = (value?: boolean) => {
        return dispatch(
            updateEnableReplicatedTableTracker({path, value, type}),
        ) as unknown as Promise<void>;
    };

    return (
        <div className={block()}>
            <TableMeta onEditEnableReplicatedTableTracker={onEdit} />
        </div>
    );
}
