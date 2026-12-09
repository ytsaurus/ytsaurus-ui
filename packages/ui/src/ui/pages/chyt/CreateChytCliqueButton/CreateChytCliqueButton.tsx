import React from 'react';
import {useDispatch} from '../../../store/redux-hooks';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {chytCliqueCreate} from '../../../store/actions/chyt/create';
import {
    type CliqueCreationValues,
    CreateCliqueButton,
    getDefaultCreationValues,
} from '../../../containers/cliques/CreateCliqueButton/CreateCliqueButton';

export function CreateChytCliqueButton() {
    const dispatch = useDispatch();
    const cluster = useClusterFromLocation();
    return (
        <CreateCliqueButton<CliqueCreationValues>
            family="chyt"
            initialValues={getDefaultCreationValues}
            onCreate={(values) =>
                dispatch(
                    chytCliqueCreate({
                        cluster,
                        alias: values.alias,
                        pool: values.pool,
                        runAfterCreation: values.runAfterCreation,
                        instance_count: values.instance_count,
                        instance_cpu: values.instance_cpu?.value,
                        instance_total_memory: values.instance_total_memory?.value,
                    }),
                )
            }
        />
    );
}
