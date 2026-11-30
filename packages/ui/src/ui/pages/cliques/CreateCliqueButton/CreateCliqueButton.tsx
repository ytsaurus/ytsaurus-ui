import React from 'react';
import {useHistory} from 'react-router';
import cn from 'bem-cn-lite';
import {Text} from '@gravity-ui/uikit';
import {useSelector} from '../../../store/redux-hooks';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {makeCliqueUrl} from '../../../utils/app-url/makeCliqueUrl';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {selectIsAdmin} from '../../../store/selectors/global/is-developer';
import {type DialogField} from '../../../containers/Dialog/Dialog';
import {YTDFDialog, makeErrorFields} from '../../../containers/Dialog';
import {descriptionToDialogField} from '../../../containers/Dialog/df-dialog-utils';
import {useErrorYsonSettings} from '../../../hooks/useErrorYsonSettings';
import {WaitForDefaultPoolTree} from '../../../hooks/global-pool-trees';
import Button from '../../../components/Button/Button';
import {type NumberInputWithErrorProps} from '../../../components/NumberInput/NumberInput';
import {type YTError} from '../../../../@types/types';
import {CliquePageTab} from '../../../constants/clique-page';
import {useCreationOptions} from './useCreationOptions';
import {type CreationOptions} from './creation-options';
import i18n from './i18n';
import './CreateCliqueButton.scss';

const block = cn('create-clique-button');

export type CliqueCreationValues = {
    alias: string;
    instance_count: number;
    instance_cpu?: NumberInputWithErrorProps['value'];
    instance_total_memory?: NumberInputWithErrorProps['value'];
    tree: string[];
    pool: string;
    runAfterCreation: boolean;
};

type CreateCliqueButtonProps<T extends CliqueCreationValues> = {
    family: CliqueFamily;
    size?: 'l';
    fields?: DialogField<T>[];
    initialValues: (defaultPoolTree: string, resources: CreationOptions['resources']) => Partial<T>;
    onCreate: (values: T) => Promise<unknown>;
};

export function getDefaultCreationValues(
    defaultPoolTree: string,
    resources: CreationOptions['resources'],
) {
    return {
        instance_count: resources?.instanceCount.default_value ?? 1,
        tree: [defaultPoolTree],
        pool: '',
        runAfterCreation: true,
    };
}

export function CreateCliqueButton<T extends CliqueCreationValues>({
    family,
    size,
    fields = [],
    initialValues,
    onCreate,
}: CreateCliqueButtonProps<T>) {
    const history = useHistory();
    const cluster = useClusterFromLocation();
    const [visible, setVisible] = React.useState(false);
    const isAdmin = useSelector(selectIsAdmin);
    const unipikaSettings = useErrorYsonSettings();
    const {load, loading, options} = useCreationOptions(cluster, isAdmin, family);
    const resources = options?.resources;
    const mounted = React.useRef(true);
    React.useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const resourceFieldSettings = {allowEdit: true, unipikaSettings};

    const [error, setError] = React.useState<YTError | undefined>();

    return (
        <div className={block('create-clique')}>
            <Button
                view="action"
                brand
                loading={loading}
                onClick={async () => {
                    if (visible && options) {
                        setVisible(false);
                    } else if (await load()) {
                        setError(undefined);
                        setVisible(true);
                    }
                }}
            >
                {i18n('action_create-clique')}
            </Button>
            {visible && options && (
                <WaitForDefaultPoolTree>
                    {({defaultPoolTree}) => (
                        <YTDFDialog<T>
                            visible
                            size={size}
                            className={block('create-dialog')}
                            headerProps={{title: i18n('action_create-clique')}}
                            onClose={() => setVisible(false)}
                            onAdd={async (form) => {
                                const {values} = form.getState();
                                try {
                                    await onCreate(values);
                                    if (mounted.current) {
                                        setError(undefined);
                                        history.push(
                                            makeCliqueUrl({
                                                cluster,
                                                family,
                                                alias: values.alias,
                                                tab: CliquePageTab.SPECLET,
                                            }),
                                        );
                                    }
                                } catch (e) {
                                    if (mounted.current) {
                                        setError(e as YTError);
                                    }
                                    throw e;
                                }
                            }}
                            fields={[
                                {
                                    name: 'alias',
                                    type: 'text',
                                    caption: i18n('field_alias-name'),
                                    required: true,
                                },
                                {
                                    name: 'instance_count',
                                    type: 'range-input-picker',
                                    caption: i18n('field_instance-count'),
                                    extras: {
                                        minValue: resources ? resources.instanceCount.min_value : 1,
                                        maxValue: resources
                                            ? resources.instanceCount.max_value
                                            : 100,
                                    },
                                    required: true,
                                },
                                ...(resources
                                    ? [
                                          {
                                              ...descriptionToDialogField<T>(
                                                  resources.instanceCpu,
                                                  {...resourceFieldSettings, defaultPoolTree},
                                              ),
                                              name: 'instance_cpu',
                                              caption: i18n('field_instance-cpu'),
                                              tooltip: i18n('context_default-resources'),
                                          },
                                          {
                                              ...descriptionToDialogField<T>(
                                                  resources.instanceMemory,
                                                  {...resourceFieldSettings, defaultPoolTree},
                                              ),
                                              name: 'instance_total_memory',
                                              caption: i18n('field_instance-memory'),
                                              tooltip: i18n('context_default-resources'),
                                          },
                                      ]
                                    : []),
                                {
                                    name: 'tree',
                                    type: 'pool-tree',
                                    caption: i18n('field_pool-tree'),
                                    extras: {
                                        multiple: true,
                                    },
                                },
                                {
                                    name: 'pool',
                                    type: 'pool',
                                    caption: i18n('field_pool'),
                                    extras: ({tree}: T) => {
                                        return {
                                            poolTrees: tree,
                                            placeholder: i18n('field_pool-placeholder'),
                                            allowEmpty: true,
                                        };
                                    },
                                },
                                {
                                    name: 'poolNotice',
                                    type: 'block',
                                    visibilityCondition: {
                                        when: 'pool',
                                        isActive(pool) {
                                            return !pool;
                                        },
                                    },
                                    extras: {
                                        children: (
                                            <Text color="info-heavy" variant="body-2">
                                                {i18n('context_select-pool-for-start')}
                                            </Text>
                                        ),
                                    },
                                },
                                {
                                    name: 'runAfterCreation',
                                    type: 'tumbler',
                                    caption: i18n('action_start-after-creation'),
                                    visibilityCondition: {
                                        when: 'pool',
                                        isActive(v) {
                                            return Boolean(v);
                                        },
                                    },
                                },
                                ...fields,
                                ...makeErrorFields([error]),
                            ]}
                            initialValues={initialValues(defaultPoolTree, resources)}
                        />
                    )}
                </WaitForDefaultPoolTree>
            )}
        </div>
    );
}
