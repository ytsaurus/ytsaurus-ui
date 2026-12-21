import {useSelector} from '../../../../../../store/redux-hooks';

import {useServicesQuery} from '../../../../../../store/api/dashboard2/services';

import {type RootState} from '../../../../../../store/reducers';
import {selectCluster} from '../../../../../../store/selectors/global';
import {selectServicesTypeFilter} from '../../../../../../store/selectors/dashboard2/services';
import {
    selectFavouriteBundles,
    selectFavouriteCliques,
} from '../../../../../../store/selectors/favourites';

import {type ServicesWidgetProps} from '../types';

export function useServicesWidget(props: ServicesWidgetProps) {
    const customItems = props.data?.services;

    const cluster = useSelector(selectCluster);

    const type = useSelector((state: RootState) => selectServicesTypeFilter(state, props.id));

    const favouriteBundles = useSelector(selectFavouriteBundles);
    const favouriteCliques = useSelector((state) => selectFavouriteCliques(state, 'chyt'));

    const {data, isLoading, isFetching, error} = useServicesQuery({
        type,
        id: props.id,
        cluster,
        customItems,
        favouriteBundles,
        favouriteCliques,
    });

    return {data, isLoading: isLoading || isFetching, error};
}
