import React, {useMemo} from 'react';
import {ErrorTree} from '@gravity-ui/querieskit/components/ErrorTree';

import unipika from '../../../../../common/thor/unipika';
import {Yson} from '../../../../../components/Yson/Yson';
import type {ErrorPosition, QueryError} from '../../../../../types/query-tracker/api';

import {adaptQueryError} from './adapters';

type Props = {
    error: QueryError;
    onErrorClick: (position: ErrorPosition) => void;
};

export const ErrorTab = ({error, onErrorClick}: Props) => {
    const roots = useMemo(() => [adaptQueryError(error)], [error]);

    return (
        <ErrorTree
            roots={roots}
            messagePreviewLength={200}
            renderAttributes={(attributes) => (
                <Yson value={attributes} settings={unipika.prepareSettings({})} />
            )}
            onPositionClick={(_, position) => onErrorClick(position)}
        />
    );
};
