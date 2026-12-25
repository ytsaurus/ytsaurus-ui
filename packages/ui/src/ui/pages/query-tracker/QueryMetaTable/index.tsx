import React, {useMemo, useState} from 'react';
import block from 'bem-cn-lite';
import hammer from '../../../common/hammer';

import './index.scss';
import {type QueryItem} from '../../../types/query-tracker/api';
import {Button, Link} from '@gravity-ui/uikit';
import {Yson} from '../../../components/Yson/Yson';
import SimpleModal from '../../../components/Modal/SimpleModal';
import {ClipboardButton} from '@ytsaurus/components';
import i18n from './i18n';
import {getQueryOperation} from './getQueryOperation';

interface MetaTableProps {
    query: QueryItem;
    className?: string;
}

const b = block('query-meta-table');

const titleClassName = b('title');
const valueClassName = b('value');

type QueryMetaItem = {
    title: string;
    value: string | number | boolean;
    showCopy: boolean;
};

const exceptFields: (keyof QueryItem | 'access_control_object')[] = [
    'query',
    'access_control_object',
];

const FIELD_WITH_COPY_BUTTON = 'id';

export default function QueryMetaTable({query, className}: MetaTableProps) {
    const [selectedOption, setSelectedOption] = useState<Record<string, unknown> | null>(null);
    const [modalOpened, setModalOpened] = useState<boolean>(false);

    const items: QueryMetaItem[] = useMemo(() => {
        const operation = getQueryOperation(query);
        const fields = Object.entries(query)
            .filter(([key]) => {
                return !exceptFields.includes(key as keyof QueryItem);
            })
            .map(([title, value]) => {
                const isObject = typeof value === 'object';

                let finalValue = value;
                if (isObject) {
                    finalValue = (
                        <Button
                            view="outlined"
                            onClick={() => {
                                setSelectedOption(value);
                                setModalOpened(true);
                            }}
                        >
                            {i18n('action_view-details')}
                        </Button>
                    );
                }

                return {
                    title: hammer.format.Readable(title),
                    value: finalValue,
                    showCopy: FIELD_WITH_COPY_BUTTON === title,
                };
            });
        if (!operation) {
            return fields;
        }
        const link = (
            <Link href={operation.url} target="_blank">
                {operation.id}
            </Link>
        );
        return [{title: i18n('field_operation'), value: link, showCopy: false}, ...fields];
    }, [query]);

    return (
        <>
            <dl className={b(null, className)}>
                {items.map((item) => {
                    const valueItems = Array.isArray(item.value) ? item.value : [item.value];
                    return (
                        <React.Fragment key={item.title}>
                            <dt className={titleClassName}>{item.title}</dt>
                            {valueItems.map((value, index) => (
                                <dd key={index} className={valueClassName}>
                                    {typeof value === 'boolean' ? String(value) : value}
                                    {item.showCopy && (
                                        <ClipboardButton
                                            size="s"
                                            text={value}
                                            inlineMargins={true}
                                        />
                                    )}
                                </dd>
                            ))}
                        </React.Fragment>
                    );
                })}
            </dl>
            <SimpleModal
                visible={modalOpened}
                disableBodyScrollLock
                onCancel={() => setModalOpened(false)}
            >
                {selectedOption && <Yson value={selectedOption} settings={{}}></Yson>}
            </SimpleModal>
        </>
    );
}
