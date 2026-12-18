import React, {type FC, useCallback, useMemo} from 'react';
import {type ErrorPosition, type QueryError} from '../../../../types/query-tracker/api';
import {ErrorTreeNode} from './ErrorTreeNode';
import {useMonaco} from '../../hooks/useMonaco';
import {Position} from 'monaco-editor';
import {ClipboardButton} from '@ytsaurus/components';
import {Flex, Text} from '@gravity-ui/uikit';
import uiFactory from '../../../../UIFactory';

type Props = {
    rootError?: QueryError;
    copyButtonSize?: 'm' | 'l';
    TreeContent?: React.ComponentType<{
        error: QueryError;
        onErrorClick: (position: ErrorPosition) => void;
        expanded?: boolean;
    }>;
};

export const ErrorTree: FC<Props> = ({
    rootError,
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

    return (
        <div>
            <Flex gap={2} alignItems="center">
                <div>
                    <Text variant="subheader-3">Query error</Text>{' '}
                    <ClipboardButton
                        title="Copy error"
                        view="flat-secondary"
                        text={text}
                        size={copyButtonSize}
                    />
                </div>
                {AskAiButton ? <AskAiButton type="query-error-tree" /> : null}
            </Flex>
            <TreeContent error={rootError} onErrorClick={handleErrorClick} expanded />
        </div>
    );
};
