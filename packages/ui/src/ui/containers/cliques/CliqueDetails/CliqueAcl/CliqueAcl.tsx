import {useCliquePageDefinition} from '../../clique-context';
import React from 'react';
import {useSelector} from '../../../../store/redux-hooks';

import {selectCliqueCurrentAlias} from '../../../../store/selectors/cliques';
import {AccessContentAcl} from '../../../../containers/ACL';

export function CliqueAcl() {
    const {family} = useCliquePageDefinition();
    const alias = useSelector((state) => selectCliqueCurrentAlias(state, family));
    return (
        Boolean(alias) && (
            <AccessContentAcl path={`//sys/access_control_object_namespaces/${family}/${alias}`} />
        )
    );
}
