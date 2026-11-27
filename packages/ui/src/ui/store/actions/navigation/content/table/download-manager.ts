import {type ThunkAction} from 'redux-thunk';
import {type UnknownAction} from 'redux';
import {v4 as uuidv4} from 'uuid';

import {type RootState} from '../../../../reducers';

import {
    copyFileToClipboard,
    downloadFileFromResponse,
    downloadFileWithToast,
} from '../../../../../utils/download';

export const downloadFile = (
    url: string,
    filename: string,
    copy?: boolean,
): ThunkAction<Promise<void>, RootState, unknown, UnknownAction> => {
    const id = uuidv4();

    return async () => {
        await downloadFileWithToast({
            toast: {
                name: `downloadingFile_${id}`,
                filename,
            },
            request: {url, withCredentials: true},
            download: async (response) => {
                if (copy) {
                    await copyFileToClipboard(response);
                } else {
                    downloadFileFromResponse(response, {filename});
                }
            },
        });
    };
};
