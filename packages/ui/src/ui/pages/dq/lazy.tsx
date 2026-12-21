import React from 'react';

import withLazyLoading from '../../hocs/withLazyLoading';
import {withDisableMaxContentWidth} from '../../containers/MaxContentWidth';

function importPage() {
    return import(/* webpackChunkName: "dq" */ './index');
}

export const DqPageLazy = withDisableMaxContentWidth(
    withLazyLoading(
        React.lazy(async () => {
            return {default: (await importPage()).DqPage};
        }),
    ),
);

export const DqPageTopRowLazy = withLazyLoading(
    React.lazy(async () => {
        return {default: (await importPage()).DqPageTopRow};
    }),
    '',
);
