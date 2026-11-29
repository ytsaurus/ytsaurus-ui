import {makeCliqueUrl} from '../../../utils/app-url/makeCliqueUrl';
import {selectCliqueFamily} from '../../../store/selectors/chyt/family';
import {selectClusterUiConfig} from '../../../store/selectors/global';
import {getCliqueApi} from '../../../store/actions/chyt/family';
import {
    isOptionsMap,
    makeDqCreateParams,
    mergeDqOptions,
    validateDqOptions,
} from './dq-creation-options';
import UIFactory from '../../../UIFactory';
import {YT} from '../../../config/yt-config';
import {type DialogField} from '../../../containers/Dialog/Dialog';
import React, {type Key} from 'react';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {useHistory} from 'react-router';
import cn from 'bem-cn-lite';

import ypath from '../../../common/thor/ypath';

import {Breadcrumbs, Flex, Text} from '@gravity-ui/uikit';

import {ClipboardButton} from '@ytsaurus/components';
import Button from '../../../components/Button/Button';
import {YTDFDialog, makeErrorFields} from '../../../containers/Dialog';
import {useErrorYsonSettings} from '../../../hooks/useErrorYsonSettings';
import Favourites, {type FavouritesItem} from '../../../components/Favourites/Favourites';
import {EditableBreadcrumbs} from '../../../components/EditableBreadcrumbs';
import Suggest from '../../../components/Suggest/Suggest';

import {RowWithName} from '../../../containers/AppNavigation/TopRowContent/SectionName';
import {WaitForDefaultPoolTree} from '../../../hooks/global-pool-trees';
import {
    selectFavouriteChyt,
    selectIsActiveCliqueInFavourites,
} from '../../../store/selectors/favourites';
import {selectChytCurrentAlias} from '../../../store/selectors/chyt';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {selectIsAdmin} from '../../../store/selectors/global/is-developer';

import {chytCliqueCreate, chytListAction} from '../../../store/actions/chyt/list';
import {chytToggleFavourite} from '../../../store/actions/favourites';
import {type YTError} from '../../../../@types/types';
import {type NumberInputWithErrorProps} from '../../../components/NumberInput/NumberInput';
import {ChytCliquePageTab} from '../../../constants/chyt-page';
import {useCreationOptions} from './useCreationOptions';
import {descriptionToDialogField} from '../../../containers/Dialog/df-dialog-utils';

import './ChytPageTopRow.scss';
import i18n from './i18n';

const block = cn('chyt-page-top-row');

function CliqueTopRow() {
    const family = useSelector(selectCliqueFamily);
    return (
        <RowWithName
            page={family}
            name={family === 'dq' ? i18n('title_dq-cliques') : i18n('title_chyt-cliques')}
        >
            <ChytFavourites />
            <Flex justifyContent={'space-between'} alignItems={'center'} grow={1}>
                <ChytBreadcrumbs />
                <CreateChytButton />
            </Flex>
        </RowWithName>
    );
}

function ChytFavourites() {
    const family = useSelector(selectCliqueFamily);
    const history = useHistory();
    const cluster = useClusterFromLocation();
    const isActiveInFavourites = useSelector(selectIsActiveCliqueInFavourites);
    const favourites = useSelector(selectFavouriteChyt);
    const dispatch = useDispatch();
    const currentClique = useSelector(selectChytCurrentAlias);

    const handleFavouriteItemClick = React.useCallback(
        (item: FavouritesItem) => {
            history.push(makeCliqueUrl({cluster, family, alias: item.path}));
        },
        [history, cluster, family],
    );

    const handleFavouriteToggle = React.useCallback(() => {
        dispatch(chytToggleFavourite(currentClique));
    }, [dispatch, currentClique]);

    return (
        <Favourites
            isActive={isActiveInFavourites}
            items={favourites}
            onItemClick={handleFavouriteItemClick}
            onToggle={handleFavouriteToggle}
            toggleDisabled={!currentClique}
            theme={'clear'}
        />
    );
}

function ChytBreadcrumbs() {
    const family = useSelector(selectCliqueFamily);
    const history = useHistory();
    const cluster = useClusterFromLocation();
    const alias = useSelector(selectChytCurrentAlias);

    const handleBreadcrumbClick = React.useCallback(
        (key: Key) => {
            history.push(
                makeCliqueUrl({cluster, family, alias: key === '/' ? undefined : String(key)}),
            );
        },
        [history, cluster, family],
    );

    const items = React.useMemo(() => {
        const result = [
            <Breadcrumbs.Item
                key="/"
                href={makeCliqueUrl({cluster, family})}
                onClick={(e) => e.preventDefault()}
            >
                {'<Root>'}
            </Breadcrumbs.Item>,
        ];

        if (alias) {
            result.push(
                <Breadcrumbs.Item
                    key={alias}
                    href={makeCliqueUrl({cluster, family, alias})}
                    onClick={(e) => e.preventDefault()}
                >
                    {alias}
                </Breadcrumbs.Item>,
            );
        }

        return result;
    }, [alias, cluster, family]);

    return (
        <EditableBreadcrumbs
            className={block('breadcrumbs')}
            onChange={(text) => {
                if (!text) {
                    history.push(makeCliqueUrl({cluster, family}));
                } else if (text !== alias) {
                    history.push(makeCliqueUrl({cluster, family, alias: text}));
                }
            }}
            onAction={handleBreadcrumbClick}
            text={alias}
            disableEdit={Boolean(!alias)}
            renderEditor={(props) => <ChytAliasSuggest cluster={cluster} {...props} />}
            endContent={<>{alias && <ClipboardButton text={alias} />}</>}
        >
            {items}
        </EditableBreadcrumbs>
    );
}

function ChytAliasSuggest({
    value,
    onChange,
    className,
    onApply,
    cluster,
    onBlur,
}: {
    cluster: string;
    value?: string;
    onChange: (value?: string) => void;
    className?: string;
    onBlur: () => void;
    onApply: (value?: string) => void;
}) {
    const [items, setItems] = React.useState<Array<string>>([]);

    const isAdmin = useSelector(selectIsAdmin);
    const family = useSelector(selectCliqueFamily);

    React.useEffect(() => {
        let active = true;
        getCliqueApi(family)('list', cluster, {}, {isAdmin})
            .then((data) => {
                if (active) {
                    setItems(data.result.map((item) => ypath.getValue(item)));
                }
            })
            .catch(() => {
                if (active) {
                    setItems([]);
                }
            });
        return () => {
            active = false;
        };
    }, [isAdmin, family, cluster]);

    return (
        <Suggest
            autoFocus
            className={`${block('alias-suggest')} ${className}`}
            text={value}
            filter={(_x, text) => {
                if (!text) {
                    return items;
                }
                return items.filter((item) => {
                    return -1 !== item.indexOf(text);
                });
            }}
            apply={(item) => {
                if ('string' === typeof item) {
                    onChange(item);
                } else {
                    onChange(item.value);
                }
            }}
            onItemClick={(item) => {
                onApply(typeof item === 'string' ? item : item.value);
            }}
            onBlur={onBlur}
        />
    );
}

type FormValues = {
    alias: string;
    instance_count: number;
    instance_cpu?: NumberInputWithErrorProps['value'];
    instance_total_memory?: NumberInputWithErrorProps['value'];
    tree: string[];
    pool: string;
    runAfterCreation: boolean;
    user: string;
    token: string;
    additionalOptions: string;
};

function CreateChytButton() {
    const family = useSelector(selectCliqueFamily);
    const dispatch = useDispatch();
    const history = useHistory();
    const cluster = useClusterFromLocation();
    const [visible, setVisible] = React.useState(false);
    const isAdmin = useSelector(selectIsAdmin);
    const unipikaSettings = useErrorYsonSettings();
    const {load, loading, options} = useCreationOptions(cluster, isAdmin, family);
    const defaults = useSelector(selectClusterUiConfig).dq_clique_speclet_defaults ?? {};
    const resources = options?.resources;
    const mounted = React.useRef(true);
    React.useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const dqFields: DialogField<FormValues>[] =
        family !== 'dq'
            ? []
            : [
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
                            } satisfies DialogField<FormValues>,
                        ]
                      : []),
              ];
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
                        <YTDFDialog<FormValues>
                            visible
                            size={family === 'dq' ? 'l' : undefined}
                            className={block('create-dialog')}
                            headerProps={{title: i18n('action_create-clique')}}
                            onClose={() => setVisible(false)}
                            onAdd={async (form) => {
                                const {values} = form.getState();
                                try {
                                    if (family === 'dq') {
                                        const extra =
                                            values.additionalOptions?.trim() &&
                                            UIFactory.parseCliqueOptionsYson
                                                ? validateDqOptions(
                                                      await UIFactory.parseCliqueOptionsYson(
                                                          cluster,
                                                          values.additionalOptions,
                                                      ),
                                                  )
                                                : {};
                                        await dispatch(
                                            chytListAction(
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
                                                {family},
                                            ),
                                        );
                                    } else {
                                        await dispatch(
                                            chytCliqueCreate({
                                                cluster,
                                                alias: values.alias,
                                                pool: values.pool,
                                                runAfterCreation: values.runAfterCreation,
                                                instance_count: values.instance_count,
                                                instance_cpu: values.instance_cpu?.value,
                                                instance_total_memory:
                                                    values.instance_total_memory?.value,
                                            }),
                                        );
                                    }
                                    if (mounted.current) {
                                        setError(undefined);
                                        history.push(
                                            makeCliqueUrl({
                                                cluster,
                                                family,
                                                alias: values.alias,
                                                tab: ChytCliquePageTab.SPECLET,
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
                                              ...descriptionToDialogField<FormValues>(
                                                  resources.instanceCpu,
                                                  {...resourceFieldSettings, defaultPoolTree},
                                              ),
                                              name: 'instance_cpu',
                                              caption: i18n('field_instance-cpu'),
                                              tooltip: i18n('context_default-resources'),
                                          },
                                          {
                                              ...descriptionToDialogField<FormValues>(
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
                                    extras: ({tree}: FormValues) => {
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
                                ...dqFields,
                                ...makeErrorFields([error]),
                            ]}
                            initialValues={{
                                instance_count:
                                    family === 'dq' && typeof defaults.instance_count === 'number'
                                        ? defaults.instance_count
                                        : (resources?.instanceCount.default_value ?? 1),
                                tree:
                                    family === 'dq' && Array.isArray(defaults.pool_trees)
                                        ? defaults.pool_trees.filter(
                                              (x): x is string => typeof x === 'string',
                                          )
                                        : [defaultPoolTree],
                                pool:
                                    family === 'dq' && typeof defaults.pool === 'string'
                                        ? defaults.pool
                                        : '',
                                user:
                                    family === 'dq' &&
                                    isOptionsMap(defaults.coordinator) &&
                                    typeof defaults.coordinator.user === 'string'
                                        ? defaults.coordinator.user
                                        : '',
                                token: YT.isLocalCluster ? 'xyz' : '',
                                additionalOptions: '{}',
                                instance_cpu:
                                    family === 'dq' && typeof defaults.cpu_limit === 'number'
                                        ? {value: defaults.cpu_limit}
                                        : undefined,
                                instance_total_memory:
                                    family === 'dq' && typeof defaults.memory_limit === 'number'
                                        ? {value: defaults.memory_limit}
                                        : undefined,
                                runAfterCreation: true,
                            }}
                        />
                    )}
                </WaitForDefaultPoolTree>
            )}
        </div>
    );
}

export default function ChytPageTopRow() {
    const family = useSelector(selectCliqueFamily);
    const cluster = useClusterFromLocation();
    return <CliqueTopRow key={`${family}:${cluster}`} />;
}
