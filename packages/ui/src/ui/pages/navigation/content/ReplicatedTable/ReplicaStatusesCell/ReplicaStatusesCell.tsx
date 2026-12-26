import React from 'react';
import {Flex, Spin} from '@gravity-ui/uikit';

import format from '../../../../../common/hammer/format';
import {DiagnosticCounter} from '../../../components/DiagnosticCounter/DiagnosticCounter';
import {YTErrorInline} from '../../../../../containers/YTErrorInline/YTErrorInline';
import {type ReplicaDiagnostics} from '../../../../../store/api/navigation/replica-statuses';
import i18n from '../i18n';

type Props = {result?: ReplicaDiagnostics};

export function ReplicaStatusesCell({result}: Props) {
    if (result?.error) {
        return <YTErrorInline error={result.error} message={i18n('alert_failed-to-load')} />;
    }
    if (!result?.output) {
        return <Spin size="xs" />;
    }

    const {alerts, errors} = result.output;
    if (!alerts.length && !errors.length) {
        return <React.Fragment>{format.NO_VALUE}</React.Fragment>;
    }

    return (
        <Flex direction="column" gap={1}>
            {errors.length > 0 && <DiagnosticCounter type="error" errors={errors} />}
            {alerts.length > 0 && <DiagnosticCounter type="alert" errors={alerts} />}
        </Flex>
    );
}
