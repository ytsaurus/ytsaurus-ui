import React from 'react';
import {useSelector} from '../../../../store/redux-hooks';

import {selectChytCurrentAlias} from '../../../../store/selectors/cliques';
import {AccessContentAcl} from '../../../../containers/ACL';

export function ChytPageCliqueAcl() {
    const alias = useSelector(selectChytCurrentAlias);
    return (
        Boolean(alias) && (
            <AccessContentAcl path={`//sys/access_control_object_namespaces/chyt/${alias}`} />
        )
    );
}
