import {useCliquePageDefinition} from '../clique-context';
import React from 'react';
import {useDispatch} from '../../../store/redux-hooks';

import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {useUpdater} from '../../../hooks/use-updater';

import WithStickyToolbar from '../../../components/WithStickyToolbar/WithStickyToolbar';

import {cliqueLoadList} from '../../../store/actions/cliques/list';

import CliqueListToolbar from './CliqueListToolbar/CliqueListToolbar';
import CliqueListTable from './CliqueListTable/CliqueListTable';

export function CliqueList() {
    const {family} = useCliquePageDefinition();
    const dispatch = useDispatch();
    const cluster = useClusterFromLocation();
    const update = React.useCallback(() => {
        dispatch(cliqueLoadList(family, cluster));
    }, [cluster, dispatch, family]);

    useUpdater(update);

    return (
        <WithStickyToolbar
            hideToolbarShadow
            toolbar={<CliqueListToolbar />}
            content={<CliqueListTable />}
        />
    );
}
