import React from 'react';
import {useDispatch} from '../../../store/redux-hooks';
import {type NumberInputWithErrorProps} from '../../../components/NumberInput/NumberInput';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {cliqueListAction} from '../../../store/actions/cliques/list';
import {
    type CliqueCreationValues,
    CreateCliqueButton,
    getDefaultCreationValues,
} from '../../cliques/CreateCliqueButton/CreateCliqueButton';
import {makeDqCreateParams} from './creation-options';
import i18n from './i18n';

export type DqCreationValues = CliqueCreationValues & {
    worker_capacity?: NumberInputWithErrorProps['value'];
};

export function CreateDqCliqueButton() {
    const dispatch = useDispatch();
    const cluster = useClusterFromLocation();
    return (
        <CreateCliqueButton<DqCreationValues>
            family="dq"
            initialValues={getDefaultCreationValues}
            fields={[
                {
                    name: 'worker_capacity',
                    type: 'number',
                    caption: i18n('field_worker-capacity'),
                    tooltip: i18n('context_worker-capacity'),
                    extras: {min: 1, integerOnly: true, hidePrettyValue: true},
                },
            ]}
            onCreate={(values) =>
                dispatch(
                    cliqueListAction(cluster, 'create', makeDqCreateParams(values), {family: 'dq'}),
                )
            }
        />
    );
}
