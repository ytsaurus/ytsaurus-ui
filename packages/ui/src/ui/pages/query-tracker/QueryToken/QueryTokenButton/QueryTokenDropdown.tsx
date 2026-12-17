import React, {type FC, useMemo} from 'react';
import {Flex, Icon, Select, Text, Tooltip} from '@gravity-ui/uikit';
import './QueryTokenDropdown.scss';
import cn from 'bem-cn-lite';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectQueryTokens} from '../../../../store/selectors/settings/settings-queries';
import CircleQuestionIcon from '@gravity-ui/icons/svgs/circle-question.svg';
import {updateQueryDraft} from '../../../../store/actions/query-tracker/query';
import {type QuerySecret} from '../../../../types/query-tracker/api';
import {selectCurrentSecretIds} from '../../../../store/selectors/query-tracker/query';
import i18n from './i18n';

const block = cn('yt-qt-token-dropdown');

export const QueryTokenDropdown: FC<{inline?: boolean}> = ({inline}) => {
    const dispatch = useDispatch();
    const tokens = useSelector(selectQueryTokens);
    const secretIds = useSelector(selectCurrentSecretIds);

    const options = useMemo(() => {
        return tokens.map((token) => ({
            value: token.name,
            content: token.name,
        }));
    }, [tokens]);

    const handleTokenChange = (values: string[]) => {
        const selectedTokens = tokens.filter((token) => values.includes(token.name));
        const secrets: QuerySecret[] = selectedTokens.map((token) => ({
            id: token.name,
            ypath: `${token.cluster}:${token.path}`,
        }));
        dispatch(updateQueryDraft({secrets}));
    };

    return (
        <Flex direction="column" className={block({inline})} gap={inline ? 1 : 3}>
            <Flex alignItems="center" gap={1}>
                <Text variant={inline ? 'body-1' : 'subheader-3'}>{i18n('title_tokens')}</Text>
                <Tooltip content={i18n('context_add-token-info')}>
                    <Icon className={block('icon')} data={CircleQuestionIcon} size={16} />
                </Tooltip>
            </Flex>
            <Select
                aria-label={inline ? i18n('title_tokens') : undefined}
                options={options}
                value={secretIds}
                multiple
                hasClear
                onUpdate={handleTokenChange}
            />
        </Flex>
    );
};
