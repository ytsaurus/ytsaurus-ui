import React, {useEffect} from 'react';
import {QueriesVcs} from '@gravity-ui/querieskit/modules/QueriesVcs';
import type {VcsLocation} from '@gravity-ui/querieskit';
import {Flex, Icon, Tooltip} from '@gravity-ui/uikit';
import CircleQuestionIcon from '@gravity-ui/icons/svgs/circle-question.svg';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectCurrentRepository,
    selectListArray,
    selectVcs,
} from '../../../../store/selectors/query-tracker/vcs';
import {
    addFileToQuery,
    changeCurrentBranch,
    changeCurrentRepository,
    getContentByPath,
    getRepositoryContent,
    getVcsRepositories,
    getVcsTokensAvailability,
    insertFileToQuery,
    openFilePreview,
    setLastVcs,
} from '../../../../store/actions/query-tracker/vcs';
import {setListFilter, setPreview} from '../../../../store/reducers/query-tracker/vcsSlice';
import {Vcs} from '../../Vcs';
import headerI18n from '../../Vcs/VcsHeader/i18n';
import listI18n from '../../Vcs/VcsItemsList/i18n';
import {toRepositoryPath, toVcsItem} from './adapters';

export function VcsTab() {
    const dispatch = useDispatch();
    const {
        vcsConfig,
        vcs,
        repository,
        repositories,
        branch,
        branches,
        path,
        preview,
        listFilter,
        listError,
        listLoading,
        listLoaded,
    } = useSelector(selectVcs);
    const list = useSelector(selectListArray);
    const currentRepository = useSelector(selectCurrentRepository);
    const configured = Boolean(vcsConfig?.length);

    useEffect(() => {
        if (configured) {
            dispatch(getVcsTokensAvailability());
            dispatch(setLastVcs());
        }
    }, [dispatch, configured]);

    if (!configured) {
        return <Vcs />;
    }

    const location: VcsLocation = {
        providerId: vcs,
        repositoryId: repository,
        branch,
        path: `/${path}`,
    };
    const closePreview = () => dispatch(setPreview({name: '', content: ''}));
    const handleUpdate = (next: VcsLocation) => {
        if (next.providerId && next.providerId !== vcs) {
            dispatch(getVcsRepositories(next.providerId));
        } else if (next.repositoryId && next.repositoryId !== repository) {
            dispatch(changeCurrentRepository(next.repositoryId));
        } else if (next.branch && next.branch !== branch) {
            dispatch(changeCurrentBranch(next.branch));
        } else if (next.path !== location.path) {
            dispatch(getRepositoryContent(toRepositoryPath(next.path)));
        }
    };
    const previewItem = toVcsItem({name: preview.name, type: 'file', url: ''}, path, null);
    const providerItems = (vcsConfig ?? []).map(({id, name, auth, hasToken}) => ({
        id,
        title: auth !== 'none' && !hasToken ? `${name} ${headerI18n('value_no-api-token')}` : name,
    }));

    return (
        <Flex direction="column" height="100%" gap={2}>
            <Flex justifyContent="flex-end">
                <Tooltip content={headerI18n('context_vcs-token-hint')}>
                    <Icon data={CircleQuestionIcon} size={16} />
                </Tooltip>
            </Flex>
            <QueriesVcs
                location={location}
                onUpdate={handleUpdate}
                providers={{items: providerItems}}
                repositories={{
                    items: Object.entries(repositories).map(([id, value]) => ({
                        id,
                        title: value.name,
                    })),
                }}
                branches={{
                    items: branches.map((value) =>
                        typeof value === 'string'
                            ? {id: value, title: value}
                            : {id: value.value, title: value.text},
                    ),
                }}
                items={list.map((item) => toVcsItem(item, path, currentRepository))}
                search={{
                    value: listFilter,
                    onUpdate: (value) => dispatch(setListFilter(value)),
                }}
                listState={{
                    loading: listLoading,
                    loaded: listLoaded,
                    error:
                        listError && !listLoading
                            ? listI18n('alert_repository-content-error')
                            : undefined,
                }}
                detail={{
                    openedFile: preview.name ? {item: previewItem, location} : undefined,
                    content: preview.content,
                    language: 'plaintext',
                    onOpen: ({item}) => dispatch(openFilePreview(item.title)),
                    onClose: closePreview,
                }}
                onPathSubmit={(next) => dispatch(getContentByPath(toRepositoryPath(next.path)))}
                onInsertFile={({item}) => dispatch(insertFileToQuery(item.title))}
                onAttachFile={({item}) => {
                    closePreview();
                    dispatch(addFileToQuery(item.title));
                }}
            />
        </Flex>
    );
}
