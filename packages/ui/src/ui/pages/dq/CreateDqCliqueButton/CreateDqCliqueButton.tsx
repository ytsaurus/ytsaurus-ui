import React from 'react';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {selectMergedUiSettings} from '../../../store/selectors/global/cluster';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {cliqueListAction} from '../../../store/actions/cliques/list';
import {
    type CliqueCreationValues,
    CreateCliqueButton,
    getDefaultCreationValues,
} from '../../cliques/CreateCliqueButton/CreateCliqueButton';
import {makeDqCreateParams} from './creation-options';
import i18n from './i18n';

export type DqCreationValues = CliqueCreationValues & {network_project?: string};

export function CreateDqCliqueButton() {
    const dispatch = useDispatch();
    const cluster = useClusterFromLocation();
    const defaultNetworkProject = useSelector((state) => {
        const setting = selectMergedUiSettings(state).dqDefaultNetworkProject;
        return typeof setting === 'string' ? setting : setting?.[cluster];
    });
    return (
        <CreateCliqueButton<DqCreationValues>
            family="dq"
            initialValues={(defaultPoolTree, resources) => ({
                ...getDefaultCreationValues(defaultPoolTree, resources),
                network_project: defaultNetworkProject,
            })}
            fields={[
                {
                    name: 'network_project',
                    type: 'text',
                    caption: i18n('field_network-project'),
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
