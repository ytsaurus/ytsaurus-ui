import React from 'react';
import {useClusterFromLocation} from '../../../../hooks/use-cluster';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import cn from 'bem-cn-lite';

import {Button, TextInput} from '@gravity-ui/uikit';

import {Toolbar} from '../../../../components/WithStickyToolbar/Toolbar/Toolbar';
import {SelectSingle} from '../../../../components/Select/Select';
import ColumnSelectorModal from '../../../../components/ColumnSelectorModal/ColumnSelectorModal';

import {cliqueUpdateListFilters} from '../../../../store/actions/cliques/list-fitlers';
import {
    selectCliqueListAvailableCreators,
    selectCliqueListAvailableHealths,
    selectCliqueListAvailableStates,
    selectCliqueListColumns,
    selectCliqueListFilterAlias,
    selectCliqueListFilterCreator,
    selectCliqueListFilterHealth,
    selectCliqueListFilterState,
} from '../../../../store/selectors/cliques';
import {type CliqueListFilters} from '../../../../store/reducers/cliques/list-filters';
import {cliqueSetVisibleColumns} from '../../../../store/actions/cliques/list';
import {CLIQUE_TABLE_TITLES} from '../../helpers/clique-list-columns';
import Icon from '../../../../components/Icon/Icon';
import i18nCliqueValues from '../../i18n-clique-values';

import './CliqueListToolbar.scss';

import i18n from './i18n';

const block = cn('clique-list-toolbar');

function CliqueListToolbar() {
    const dispatch = useDispatch();

    const onUpdate = React.useCallback(
        (filters: Partial<CliqueListFilters>) => {
            dispatch(cliqueUpdateListFilters(filters));
        },
        [dispatch],
    );

    return (
        <Toolbar
            itemsToWrap={[
                {
                    name: 'alias',
                    node: <NameIdFilter onUpdate={onUpdate} />,
                    growable: true,
                    wrapperClassName: block('name-filter'),
                },
                {
                    name: 'creator',
                    node: <CreatorFilter onUpdate={onUpdate} />,
                },
                {
                    name: 'state',
                    node: <StateFilter onUpdate={onUpdate} />,
                },
                {
                    name: 'health',
                    node: <HealthFilter onUpdate={onUpdate} />,
                },
                {
                    name: 'columns',
                    node: <CliqueListColumnsButton />,
                },
            ]}
        />
    );
}

function NameIdFilter({onUpdate}: {onUpdate: (value: {name: string}) => void}) {
    const value = useSelector(selectCliqueListFilterAlias);

    return (
        <TextInput
            value={value}
            onUpdate={(name) => {
                onUpdate({name});
            }}
            placeholder={i18n('field_filter-placeholder')}
        />
    );
}

function CreatorFilter({onUpdate}: {onUpdate: (value: {creator?: string}) => void}) {
    const value = useSelector(selectCliqueListFilterCreator);
    const creators = useSelector(selectCliqueListAvailableCreators);

    const items = React.useMemo(() => {
        return creators.map((item) => {
            return {
                value: item,
                text: item,
            };
        });
    }, [creators]);

    return (
        <SelectSingle
            className={block('select-filter')}
            label={i18n('field_creator') + ':'}
            value={value}
            items={items}
            onChange={(creator) => {
                onUpdate({creator});
            }}
        />
    );
}

function HealthFilter({onUpdate}: {onUpdate: (value: {health?: string}) => void}) {
    const value = useSelector(selectCliqueListFilterHealth);
    const choices = useSelector(selectCliqueListAvailableHealths);

    const items = React.useMemo(() => {
        return choices.map((item) => {
            return {
                value: item,
                text: i18nCliqueValues(`state-value_${item}`),
            };
        });
    }, [choices]);

    return (
        <SelectSingle
            className={block('select-filter')}
            label={i18n('field_health') + ':'}
            value={value}
            items={items}
            onChange={(health) => {
                onUpdate({health});
            }}
        />
    );
}

function StateFilter({onUpdate}: {onUpdate: (value: {state?: string}) => void}) {
    const value = useSelector(selectCliqueListFilterState);
    const states = useSelector(selectCliqueListAvailableStates);

    const items = React.useMemo(() => {
        return states.map((item) => {
            return {
                value: item,
                text: i18nCliqueValues(`state-value_${item}`),
            };
        });
    }, [states]);
    return (
        <SelectSingle
            className={block('select-filter')}
            label={i18n('field_state') + ':'}
            value={value}
            items={items}
            onChange={(state) => {
                onUpdate({state});
            }}
        />
    );
}

function CliqueListColumnsButton() {
    const dispatch = useDispatch();
    const cluster = useClusterFromLocation();

    const [visible, setVisible] = React.useState(false);
    const columns = useSelector(selectCliqueListColumns);

    const dialog = (
        <ColumnSelectorModal
            isVisible={visible}
            items={columns.map((i) => {
                return {
                    name: CLIQUE_TABLE_TITLES[i.column],
                    checked: i.checked,
                    data: {
                        column: i.column,
                    },
                };
            })}
            onConfirm={(value) => {
                const newColumns = value.filter((i) => i.checked).map((i) => i.data.column);
                dispatch(cliqueSetVisibleColumns(cluster, newColumns));
                setVisible(false);
            }}
            onCancel={() => setVisible(false)}
            itemRenderer={(item) => item.name}
        />
    );

    return (
        <React.Fragment>
            {visible && dialog}
            <Button view="outlined" onClick={() => setVisible(true)}>
                <Icon awesome="layout-columns-3" />
                {i18n('action_columns')}
            </Button>
        </React.Fragment>
    );
}

export default React.memo(CliqueListToolbar);
