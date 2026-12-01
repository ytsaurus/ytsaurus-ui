import React, {useState} from 'react';
import {NavigationMeta} from '@gravity-ui/querieskit/modules/NavigationMeta';
import {Button} from '@gravity-ui/uikit';
import {ClipboardButton} from '@ytsaurus/components';

import {type QueryItem} from '../../../../../types/query-tracker/api';
import {Yson} from '../../../../../components/Yson/Yson';
import SimpleModal from '../../../../../components/Modal/SimpleModal';
import i18n from '../../../QueryMetaTable/i18n';
import {adaptQueryMeta} from './adapters';

type MetaTabProps = {
    query: QueryItem;
};

export function MetaTab({query}: MetaTabProps) {
    const [selectedOption, setSelectedOption] = useState<object | null>(null);
    const [modalOpened, setModalOpened] = useState(false);

    const data = adaptQueryMeta(query, (value, key) => {
        if (value !== null && typeof value === 'object') {
            return (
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

        // Keep empty values blank instead of NavigationMeta's empty-value placeholder.
        return (
            <>
                {typeof value === 'boolean' ? String(value) : value}
                {key === 'id' && <ClipboardButton size="s" text={query.id} inlineMargins={true} />}
            </>
        );
    });

    return (
        <div data-qa="querieskit-meta">
            <NavigationMeta data={data} />
            <SimpleModal
                visible={modalOpened}
                disableBodyScrollLock
                onCancel={() => setModalOpened(false)}
            >
                {selectedOption && <Yson value={selectedOption} settings={{}} />}
            </SimpleModal>
        </div>
    );
}
