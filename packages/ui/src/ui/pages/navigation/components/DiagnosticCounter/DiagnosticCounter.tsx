import React from 'react';
import {Spin} from '@gravity-ui/uikit';

import format from '../../../../common/hammer/format';
import {ClickableText} from '../../../../components/ClickableText/ClickableText';
import {type YTError} from '../../../../types';
import {showErrorPopup} from '../../../../utils/utils';
import i18n from './i18n';

type Props = {
    type: 'alert' | 'error';
    errors: YTError[];
    loading?: boolean;
};

export function DiagnosticCounter({type, errors, loading}: Props) {
    if (loading) {
        return <Spin size="xs" />;
    }
    if (!errors.length) {
        return <>{format.NO_VALUE}</>;
    }
    const message = i18n(type === 'alert' ? 'value_warnings-count' : 'value_errors-count', {
        count: errors.length,
    });
    return (
        <ClickableText onClick={() => showErrorPopup({message, inner_errors: errors}, {type})}>
            {message}
        </ClickableText>
    );
}
