import React, {type FC, useCallback, useMemo} from 'react';
import {type ErrorPosition, type QueryError} from '../../../../types/query-tracker/api';
import {ErrorTreeNode} from './ErrorTreeNode';
import {useMonaco} from '../../hooks/useMonaco';
import {Position} from 'monaco-editor';
import {ClipboardButton} from '@ytsaurus/components';
import {Flex, Text} from '@gravity-ui/uikit';
import i18n from './i18n';
import uiFactory from '../../../../UIFactory';

type Props = {
    rootError?: QueryError;
    isIssuesTab?: boolean;
    copyButtonSize?: 'm' | 'l';
    TreeContent?: React.ComponentType<{
        error: QueryError;
        onErrorClick: (position: ErrorPosition) => void;
        expanded?: boolean;
    }>;
};

export const ErrorTree: FC<Props> = ({
    rootError,
    isIssuesTab,
    TreeContent = ErrorTreeNode,
    copyButtonSize = 'l',
}) => {
    const {getEditor} = useMonaco();

    const handleErrorClick = useCallback(
        ({row, column}: ErrorPosition) => {
            const monaco = getEditor('queryEditor');
            monaco?.focus();
            monaco?.revealLine(row);
            monaco?.setPosition(new Position(row, column));
        },
        [getEditor],
    );

    const text = useMemo(() => {
        return JSON.stringify(rootError, null, 4);
    }, [rootError]);

    const AskAiButton = uiFactory.getAiChat().AskAiButton;

    if (!rootError) return null;

    const roots =
        isIssuesTab && rootError.inner_errors?.length ? rootError.inner_errors : [rootError];

    return (
        <div>
            <Flex gap={2} alignItems="center">
                <div>
                    <Text variant="subheader-3">
                        {i18n(isIssuesTab ? 'title_issues' : 'title_query-error')}
                    </Text>{' '}
                    <ClipboardButton
                        title={i18n(isIssuesTab ? 'action_copy-issues' : 'action_copy-error')}
                        view="flat-secondary"
                        text={text}
                        size={copyButtonSize}
                    />
                </div>
                {!isIssuesTab && AskAiButton ? <AskAiButton type="query-error-tree" /> : null}
            </Flex>
            {roots.map((error, index) => (
                <TreeContent key={index} error={error} onErrorClick={handleErrorClick} expanded />
            ))}
        </div>
    );
};
