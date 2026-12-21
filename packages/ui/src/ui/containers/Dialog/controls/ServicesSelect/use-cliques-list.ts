import {useSelector} from '../../../../store/redux-hooks';

import map_ from 'lodash/map';

import ypath from '../../../../common/thor/ypath';

import {useChytFetchQuery} from '../../../../store/api/chyt';
import {selectCluster} from '../../../../store/selectors/global';
import {selectIsAdmin} from '../../../../store/selectors/global/is-developer';

import {defaultColumns} from '../../../../constants/cliques';

export function useCliquesList() {
    const cluster = useSelector(selectCluster);
    const isAdmin = useSelector(selectIsAdmin);
    const attributesSet = new Set([
        'yt_operation_id' as const,
        'creator' as const,
        'state' as const,
        'health' as const,
        'health_reason' as const,
        ...defaultColumns,
    ]);

    const {cliques, isCliquesLoading} = useChytFetchQuery(
        ['list', cluster, {attributes: [...attributesSet]}, {}, isAdmin],
        {
            selectFromResult: (state) => ({
                cliques:
                    state?.data && 'result' in state.data && state.data.result
                        ? map_(state.data.result, (item) => ypath.getValue(item))
                        : [],
                isCliquesLoading: state.isLoading,
            }),
        },
    );

    return {cliques, isCliquesLoading};
}
