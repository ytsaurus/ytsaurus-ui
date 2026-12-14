import React from 'react';
import {Attachments, type AttachmentsChange} from '@gravity-ui/querieskit/modules/Attachments';
import {v4 as uuidv4} from 'uuid';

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
import {type QueryAttachment, toAttachment, toQueryFile} from './adapters';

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
