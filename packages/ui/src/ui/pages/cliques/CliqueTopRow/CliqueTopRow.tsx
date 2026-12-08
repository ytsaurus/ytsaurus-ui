import {useCliquePageDefinition} from '../clique-context';
import {makeCliqueUrl} from '../../../utils/app-url/makeCliqueUrl';
import {getCliqueApi} from '../../../store/actions/cliques/family';
import React, {type Key} from 'react';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {useHistory} from 'react-router';
import cn from 'bem-cn-lite';

import ypath from '../../../common/thor/ypath';

import {Breadcrumbs, Flex} from '@gravity-ui/uikit';

import {ClipboardButton} from '@ytsaurus/components';
import Favourites, {type FavouritesItem} from '../../../components/Favourites/Favourites';
import {EditableBreadcrumbs} from '../../../components/EditableBreadcrumbs';
import Suggest from '../../../components/Suggest/Suggest';

import {RowWithName} from '../../../containers/AppNavigation/TopRowContent/SectionName';
import {
    selectFavouriteCliques,
    selectIsActiveCliqueInFavourites,
} from '../../../store/selectors/favourites';
import {selectCliqueCurrentAlias} from '../../../store/selectors/cliques';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {selectIsAdmin} from '../../../store/selectors/global/is-developer';

import {cliqueToggleFavourite} from '../../../store/actions/favourites';

import './CliqueTopRow.scss';

const block = cn('clique-page-top-row');

function TopRowContent() {
    const {title, CreateButton} = useCliquePageDefinition();
    const {family} = useCliquePageDefinition();
    return (
        <RowWithName page={family} name={title}>
            <CliqueFavourites />
            <Flex justifyContent={'space-between'} alignItems={'center'} grow={1}>
                <CliqueBreadcrumbs />
                <CreateButton />
            </Flex>
        </RowWithName>
    );
}

function CliqueFavourites() {
    const {family} = useCliquePageDefinition();
    const history = useHistory();
    const cluster = useClusterFromLocation();
    const isActiveInFavourites = useSelector(selectIsActiveCliqueInFavourites);
    const favourites = useSelector(selectFavouriteCliques);
    const dispatch = useDispatch();
    const currentClique = useSelector(selectCliqueCurrentAlias);

    const handleFavouriteItemClick = React.useCallback(
        (item: FavouritesItem) => {
            history.push(makeCliqueUrl({cluster, family, alias: item.path}));
        },
        [history, cluster, family],
    );

    const handleFavouriteToggle = React.useCallback(() => {
        dispatch(cliqueToggleFavourite(currentClique));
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

function CliqueBreadcrumbs() {
    const {family} = useCliquePageDefinition();
    const history = useHistory();
    const cluster = useClusterFromLocation();
    const alias = useSelector(selectCliqueCurrentAlias);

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
            renderEditor={(props) => <CliqueAliasSuggest cluster={cluster} {...props} />}
            endContent={<>{alias && <ClipboardButton text={alias} />}</>}
        >
            {items}
        </EditableBreadcrumbs>
    );
}

function CliqueAliasSuggest({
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
    const {family} = useCliquePageDefinition();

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

export function CliqueTopRow() {
    const {family} = useCliquePageDefinition();
    const cluster = useClusterFromLocation();
    return <TopRowContent key={`${family}:${cluster}`} />;
}
