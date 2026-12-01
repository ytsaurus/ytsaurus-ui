import {lazy} from 'react';
import withLazyLoading from '../../../../../hocs/withLazyLoading';

export const ChartsTabLazy = withLazyLoading(
    lazy(() =>
        import(/* webpackChunkName: "query-results-charts" */ './ChartsTab').then(
            ({ChartsTab}) => ({default: ChartsTab}),
        ),
    ),
);
