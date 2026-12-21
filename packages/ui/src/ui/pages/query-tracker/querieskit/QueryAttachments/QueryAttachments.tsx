import React from 'react';
import cn from 'bem-cn-lite';
import {ArrowUpFromSquare, ChevronDown, File, Link, Plus, TrashBin} from '@gravity-ui/icons';
import {Button, DropdownMenu, Flex, Icon, Text} from '@gravity-ui/uikit';
import {Attachments, type AttachmentsChange} from '@gravity-ui/querieskit/modules/Attachments';
import {v4 as uuidv4} from 'uuid';

import {whenDocsEnabled} from '../../../../config';
import UIFactory from '../../../../UIFactory';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectQueryFiles} from '../../../../store/selectors/query-tracker/query';
import {
    selectDeletedFiles,
    selectFileEditor,
} from '../../../../store/selectors/query-tracker/queryFilesForm';
import {
    setDeletedFiles,
    setFileEditor,
} from '../../../../store/reducers/query-tracker/queryFilesFormSlice';
import {updateQueryDraft} from '../../../../store/actions/query-tracker/query';
import {
    changeQueryFile,
    deleteQueryFile,
    restoreQueryFile,
} from '../../../../store/actions/query-tracker/queryFilesForm';
import {VALIDATOR_ERRORS_TEXT} from '../../QuerySettingsButton/formValidator';
import i18n from '../../QueryFilesButton/QueryFilesButton/i18n';
import {type QueryAttachment, toAttachment, toQueryFile} from './adapters';
import './QueryAttachments.scss';

const b = cn('yt-query-attachments');

type Props = {
    onClose: () => void;
};

export const QueryAttachments = ({onClose}: Props) => {
    const dispatch = useDispatch();
    const files = useSelector(selectQueryFiles);
    const deletedFiles = useSelector(selectDeletedFiles);
    const editor = useSelector(selectFileEditor);

    const closeFileEditor = () => {
        if (editor.isOpen) {
            dispatch(setFileEditor({...editor, isOpen: false, isFullWidth: false, fileId: null}));
        }
    };

    const handleChange = (change: AttachmentsChange<QueryAttachment>) => {
        switch (change.type) {
            case 'create':
                dispatch(updateQueryDraft({files: [...files, toQueryFile(change.item)]}));
                return;
            case 'update':
                dispatch(changeQueryFile(toQueryFile(change.item)));
                return;
            case 'delete':
                dispatch(deleteQueryFile(change.item.id));
                if (editor.fileId === change.item.id) {
                    closeFileEditor();
                }
                return;
            case 'restore':
                dispatch(restoreQueryFile(change.item.id));
                if (editor.fileId === change.item.id) {
                    closeFileEditor();
                }
                return;
            case 'delete-all':
                dispatch(setDeletedFiles([...deletedFiles, ...files]));
                dispatch(updateQueryDraft({files: []}));
                if (editor.fileType === 'file') {
                    closeFileEditor();
                }
                return;
        }
    };

    const openFile = ({id, link}: QueryAttachment) => {
        if (link !== undefined) {
            return;
        }

        const deleted = deletedFiles.some((file) => file.id === id);
        dispatch(
            setFileEditor({
                fileId: id,
                fileType: deleted ? 'deletedFile' : 'file',
                isOpen: true,
                isFullWidth: false,
            }),
        );
        onClose();
    };

    return (
        <Attachments<QueryAttachment>
            attachments={files.map(toAttachment)}
            placeholderProps={{
                description: (
                    <Text variant="body-1" className={b('description')}>
                        {i18n('context_attachment-help')}
                    </Text>
                ),
                linkForDoc: whenDocsEnabled(UIFactory.docsUrls['query-tracker:about']),
                linkText: i18n('action_attachment-help'),
            }}
            renderActions={({addFile, addLink, upload, removeAll}) => (
                <Flex gap={2} justifyContent={removeAll ? 'flex-start' : 'center'} wrap="wrap">
                    <DropdownMenu
                        size="m"
                        items={[
                            {
                                text: i18n('action_file'),
                                iconStart: <Icon data={File} size={16} />,
                                action: addFile,
                            },
                            {
                                text: i18n('action_link'),
                                iconStart: <Icon data={Link} size={16} />,
                                action: addLink,
                            },
                        ]}
                        renderSwitcher={(props) => (
                            <Button {...props} size="m">
                                <Icon data={Plus} size={16} />
                                {i18n('action_add')}
                                <Icon data={ChevronDown} size={16} />
                            </Button>
                        )}
                    />
                    {upload && (
                        <Button {...upload} size="m" view="outlined">
                            <Icon data={ArrowUpFromSquare} size={16} />
                            {i18n('action_upload')}
                        </Button>
                    )}
                    {removeAll && (
                        <Button onClick={removeAll} size="m" view="flat">
                            <Icon data={TrashBin} size={16} />
                            {i18n('action_remove-all')}
                        </Button>
                    )}
                </Flex>
            )}
            deletedAttachments={deletedFiles.map(toAttachment)}
            createAttachment={(draft) => ({...draft, content: ''})}
            onSelectFile={async (file) => ({
                id: uuidv4(),
                name: file.name,
                content: await file.text(),
            })}
            onChange={(_, change) => handleChange(change)}
            onItemClick={openFile}
            nameValidator={(name) => (name ? null : VALIDATOR_ERRORS_TEXT.NAME_REQUIRED)}
            linkValidator={({link}) => (link ? null : {link: VALIDATOR_ERRORS_TEXT.VALUE_REQUIRED})}
            validateDuplicates
        />
    );
};
