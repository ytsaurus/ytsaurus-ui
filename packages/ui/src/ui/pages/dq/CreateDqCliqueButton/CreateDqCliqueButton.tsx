import React from 'react';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {selectClusterUiConfig} from '../../../store/selectors/global';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {cliqueListAction} from '../../../store/actions/cliques/list';
import UIFactory from '../../../UIFactory';
import {YT} from '../../../config/yt-config';
import {type DialogField} from '../../../containers/Dialog/Dialog';
import {
    type CliqueCreationValues,
    CreateCliqueButton,
} from '../../cliques/CreateCliqueButton/CreateCliqueButton';
import {
    isOptionsMap,
    makeDqCreateParams,
    mergeDqOptions,
    validateDqOptions,
} from './creation-options';
import i18n from './i18n';

type DqCreationValues = CliqueCreationValues & {
    user: string;
    token: string;
    additionalOptions: string;
};

export function CreateDqCliqueButton() {
    const dispatch = useDispatch();
    const cluster = useClusterFromLocation();
    const defaults = useSelector(selectClusterUiConfig).dq_clique_speclet_defaults ?? {};
    const fields: DialogField<DqCreationValues>[] = [
        {
            section: i18n('section_yt-access'),
            fields: [
                {
                    name: 'user',
                    type: 'text',
                    caption: i18n('field_yt-user'),
                    required: true,
                },
                {
                    name: 'token',
                    type: 'text',
                    caption: i18n('field_yt-token'),
                    required: true,
                    tooltip: i18n('context_yt-token'),
                    extras: {type: 'password', autoComplete: 'off'},
                },
            ],
        },
        ...(UIFactory.parseCliqueOptionsYson
            ? [
                  {
                      section: i18n('section_additional-options'),
                      collapsible: true,
                      initialCollapsed: true,
                      fields: [
                          {
                              name: 'additionalOptions',
                              type: 'textarea',
                              fullWidth: true,
                              caption: i18n('field_additional-options'),
                              extras: {minRows: 8, maxRows: 20},
                          },
                      ],
                  } satisfies DialogField<DqCreationValues>,
              ]
            : []),
    ];
    return (
        <CreateCliqueButton<DqCreationValues>
            family="dq"
            size="l"
            fields={fields}
            initialValues={(defaultPoolTree, resources) => ({
                instance_count:
                    typeof defaults.instance_count === 'number'
                        ? defaults.instance_count
                        : (resources?.instanceCount.default_value ?? 1),
                tree: Array.isArray(defaults.pool_trees)
                    ? defaults.pool_trees.filter((x): x is string => typeof x === 'string')
                    : [defaultPoolTree],
                pool: typeof defaults.pool === 'string' ? defaults.pool : '',
                user:
                    isOptionsMap(defaults.coordinator) &&
                    typeof defaults.coordinator.user === 'string'
                        ? defaults.coordinator.user
                        : '',
                token: YT.isLocalCluster ? 'xyz' : '',
                additionalOptions: '{}',
                instance_cpu:
                    typeof defaults.cpu_limit === 'number'
                        ? {value: defaults.cpu_limit}
                        : undefined,
                instance_total_memory:
                    typeof defaults.memory_limit === 'number'
                        ? {value: defaults.memory_limit}
                        : undefined,
                runAfterCreation: true,
            })}
            onCreate={async (values) => {
                const extra =
                    values.additionalOptions?.trim() && UIFactory.parseCliqueOptionsYson
                        ? validateDqOptions(
                              await UIFactory.parseCliqueOptionsYson(
                                  cluster,
                                  values.additionalOptions,
                              ),
                          )
                        : {};
                await dispatch(
                    cliqueListAction(
                        cluster,
                        'create',
                        makeDqCreateParams({
                            alias: values.alias,
                            options: mergeDqOptions(defaults, extra),
                            user: values.user,
                            token: values.token,
                            pool: values.pool,
                            poolTrees: values.tree,
                            start: values.runAfterCreation,
                            count: values.instance_count,
                            cpu: values.instance_cpu?.value,
                            memory: values.instance_total_memory?.value,
                        }),
                        {family: 'dq'},
                    ),
                );
            }}
        />
    );
}
