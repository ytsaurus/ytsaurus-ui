import React from 'react';

export const LazyCellChart = React.lazy(() =>
    import(
        /* webpackChunkName: "query-result-cell-chart" */ '@gravity-ui/querieskit/components/CellChart'
    ).then(({CellChart}) => ({default: CellChart})),
);
