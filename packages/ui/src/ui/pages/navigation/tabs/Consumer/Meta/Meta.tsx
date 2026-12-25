import React from 'react';
import cn from 'bem-cn-lite';
import {useSelector} from '../../../../../store/redux-hooks';

import format from '../../../../../common/hammer/format';
import ErrorBoundary from '../../../../../containers/ErrorBoundary/ErrorBoundary';
import Label from '../../../../../components/Label';
import {ClipboardButton, MetaTable, type MetaTableItem} from '@ytsaurus/components';
import {DiagnosticCounter} from '../../../components/DiagnosticCounter/DiagnosticCounter';
import {type YTError} from '../../../../../types';
import {QueueError} from '../../Queue/QueueError';
import Multimeter from '../../../../../components/Multimeter/Multimeter';
import {SubjectCard} from '../../../../../components/SubjectLink/SubjectLink';

import {type TPerformanceCounters} from '../../../../../store/reducers/navigation/tabs/queue/types';
import {isNullable} from '../../../../../../shared/utils/toolkit/type/isNullable';
import {selectTargetQueue} from '../../../../../store/selectors/navigation/tabs/consumer';

import i18n from './i18n';
import './Meta.scss';

const block = cn('consumer-meta');

interface Props {
    error?: YTError;
    errors: YTError[];
    warnings: YTError[];
    loading: boolean;
    targetQueue?: string;
    owner?: string;
    partitionCount?: number;
    queueAgentHost?: string;
    readDataWeightRate?: TPerformanceCounters;
    readRowCountRate?: TPerformanceCounters;
}

const Meta: React.FC<Props> = ({
    error,
    errors,
    warnings,
    loading,
    owner,
    partitionCount,
    queueAgentHost,
    readDataWeightRate,
    readRowCountRate,
}) => {
    const {vital} = useSelector(selectTargetQueue) ?? {};

    const items: MetaTableItem[][] = [];
    if (!errors.length && !loading) {
        items.push(
            [
                {
                    key: 'owner',
                    label: i18n('field_owner'),
                    value: owner && <SubjectCard name={owner} />,
                    visible: !isNullable(owner),
                },
            ],
            [
                {
                    key: 'vital',
                    label: i18n('field_vital'),
                    value: (
                        <Label
                            theme="default"
                            text={vital ? i18n('value_true') : i18n('value_false')}
                        />
                    ),
                    visible: !isNullable(vital),
                },
                {
                    key: 'partition-count',
                    label: i18n('field_partition-count'),
                    value: partitionCount,
                    visible: !isNullable(partitionCount),
                },
                {
                    key: 'queue-agent-host',
                    label: i18n('field_queue-agent-host'),
                    value: (
                        <span className={block('queue-agent-host')}>
                            {queueAgentHost}
                            <ClipboardButton
                                text={queueAgentHost}
                                view="flat-secondary"
                                inlineMargins
                            />
                        </span>
                    ),
                    visible: !isNullable(queueAgentHost),
                },
            ],
            [
                {
                    key: 'read-data-weight-rate',
                    label: i18n('field_data-weight-read-rate'),
                    value: (
                        <Multimeter
                            {...readDataWeightRate}
                            show="1m"
                            format={format.BytesPerSecond}
                        />
                    ),
                    visible: !isNullable(readDataWeightRate),
                },
                {
                    key: 'read-row-count-rate',
                    label: i18n('field_rows-read-rate'),
                    value: (
                        <Multimeter {...readRowCountRate} show="1m" format={format.RowsPerSecond} />
                    ),
                    visible: !isNullable(readRowCountRate),
                },
            ],
        );
    }
    const errorCounter = <DiagnosticCounter type="error" errors={errors} loading={loading} />;
    items.push([
        {
            key: 'errors',
            label: i18n('field_errors'),
            value: error ? <QueueError error={error}>{errorCounter}</QueueError> : errorCounter,
        },
        {
            key: 'warnings',
            label: i18n('field_warnings'),
            value: <DiagnosticCounter type="alert" errors={warnings} loading={loading} />,
        },
    ]);

    return (
        <ErrorBoundary>
            <div className={block('header')}>
                <div className={block('header-title', 'elements-heading elements-heading_size_xs')}>
                    {i18n('title_meta')}
                </div>
            </div>
            <MetaTable legacyGroupSpacing className={block()} items={items} />
        </ErrorBoundary>
    );
};

export default React.memo(Meta);
