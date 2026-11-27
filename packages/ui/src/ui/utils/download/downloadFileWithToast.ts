import {type DownloadFileParams, downloadFile} from './downloadFile';
import {renderDefaultToastContent} from './utils/renderDefaultToastContent';
import {type DownloadToastOptions, updateToaster} from './utils/updateToaster';

type DownloadFileWithToastParams = DownloadFileParams & {
    toast: DownloadToastOptions & {
        name: string;
        filename?: string;
    };
};

/**
 * Shows a download toast and updates it when the file has been handled or an error occurs.
 * @param params Download parameters and toast options.
 * @returns Completion of the download lifecycle.
 */
export const downloadFileWithToast = async (params: DownloadFileWithToastParams): Promise<void> => {
    const {toast, request, download, onSuccess, onError, onComplete} = params;
    const {name, filename, renderContent, ...titles} = toast;

    const startTime = Date.now();
    let endTime: number | undefined;

    const options: DownloadToastOptions = {
        ...titles,
        renderContent:
            renderContent ??
            ((state) => renderDefaultToastContent(state, {startTime, endTime, filename})),
    };

    try {
        updateToaster(name, {status: 'loading'}, options);

        await downloadFile({
            request,
            download,
            onSuccess: (response) => {
                endTime = Date.now();
                updateToaster(name, {status: 'success'}, options);
                onSuccess?.(response);
            },
            onError: (error) => {
                endTime = Date.now();
                updateToaster(name, {status: 'failure', error}, options);
                onError?.(error);
            },
        });
    } finally {
        onComplete?.();
    }
};
