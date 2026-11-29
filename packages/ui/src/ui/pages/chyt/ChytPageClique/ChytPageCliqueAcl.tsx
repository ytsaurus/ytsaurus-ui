import {selectCliqueFamily} from '../../../store/selectors/chyt/family';
import React from 'react';
import {useSelector} from '../../../store/redux-hooks';

import {selectChytCurrentAlias} from '../../../store/selectors/chyt';
import {AccessContentAcl} from '../../../containers/ACL';

export function ChytPageCliqueAcl() {
    const family = useSelector(selectCliqueFamily);
    const alias = useSelector(selectChytCurrentAlias);
    return (
        Boolean(alias) && (
            <AccessContentAcl path={`//sys/access_control_object_namespaces/${family}/${alias}`} />
        )
    );
}
