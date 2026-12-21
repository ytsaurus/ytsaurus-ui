import React, {useState} from 'react';
import cn from 'bem-cn-lite';
import {Button, Flex, Text} from '@gravity-ui/uikit';
import {FormField} from '@gravity-ui/querieskit/components/FormField';
import {QuerySettings as KitQuerySettings} from '@gravity-ui/querieskit/modules/QuerySettings';

import type {DraftQuery} from '../../../../types/query-tracker/api';
import {QueryEngine, QueryEnginesNames} from '../../../../../shared/constants/engines';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectQueryDraft} from '../../../../store/selectors/query-tracker/query';
import {
    selectAvailableSpytConnect,
    selectAvailableYql,
} from '../../../../store/selectors/query-tracker/queryTrackerEnginesInfo';
import {updateQueryDraft} from '../../../../store/actions/query-tracker/query';
import {setQueryName} from '../../../../store/actions/query-tracker/queryAnnotations';
import {QueryACOSelect} from '../../QueryACO/QueryACOSelect';
import {QuerySelectorsByEngine} from '../../QueryTrackerTopRow/QuerySelectorsByEngine';
import {SpytSettings} from '../../QuerySettingsButton/SpytSettings/SpytSettings';
import {QueryTokenDropdown} from '../../QueryToken/QueryTokenButton/QueryTokenDropdown';
import i18n from '../../QueryEditor/QueryEditorView/i18n';
import {getQueryAttributesEditorProps} from './adapters';

const b = cn('yt-query-side-panel');

type Props = {
    showAccess: boolean;
    onClose: () => void;
};

export const QuerySettings = ({showAccess, onClose}: Props) => {
    const dispatch = useDispatch();
    const {id, annotations, engine, settings} = useSelector(selectQueryDraft);
    const availableYql = useSelector(selectAvailableYql);
    const hasSpytConnect = useSelector(selectAvailableSpytConnect);
    const [editedName, setEditedName] = useState<string>();
    const queryName = annotations?.title ?? '';
    const showYqlVersion = engine === QueryEngine.YQL && availableYql.length > 0;
    const showSpytSettings = engine === QueryEngine.SPYT && hasSpytConnect;

    const applyName = async () => {
        if (editedName === undefined) {
            return;
        }

        dispatch(updateQueryDraft({annotations: {...annotations, title: editedName}}));
        setEditedName(undefined);

        if (id && annotations) {
            try {
                await dispatch(setQueryName(id, editedName));
            } catch {
                // saveQueryAnnotations reports failures through the shared toaster.
            }
        }
    };

    const handleNameChange = (value: string) => {
        setEditedName(value === queryName ? undefined : value);
    };

    const handleSettingsChange = (nextSettings: DraftQuery['settings']) => {
        dispatch(updateQueryDraft({settings: nextSettings}));
    };

    const handleSpytSettingsChange = (nextSettings: NonNullable<DraftQuery['settings']>) => {
        handleSettingsChange(nextSettings);
        onClose();
    };

    const attributes = showSpytSettings
        ? undefined
        : getQueryAttributesEditorProps(settings, handleSettingsChange);

    // Query name and Tokens are always visible.
    const generalCount = 2 + Number(showYqlVersion) + Number(showAccess);
    const customFields = (
        <>
            {editedName !== undefined && (
                <Flex gap={2}>
                    <Button view="action" onClick={applyName}>
                        {i18n('action_apply')}
                    </Button>
                    <Button onClick={() => setEditedName(undefined)}>
                        {i18n('action_cancel')}
                    </Button>
                </Flex>
            )}
            {showYqlVersion && (
                <FormField label={i18n('field_yql-version')}>
                    <QuerySelectorsByEngine />
                </FormField>
            )}
            <QueryTokenDropdown inline />
            {showAccess && <QueryACOSelect />}
        </>
    );

    return (
        <KitQuerySettings
            className={b('settings')}
            key={engine}
            mode="sections"
            general={{
                count: generalCount,
                queryName: {
                    value: editedName ?? queryName,
                    onChange: handleNameChange,
                },
                customFields,
            }}
            attributes={attributes && {...attributes, count: attributes.items.length}}
            sections={
                showSpytSettings
                    ? [
                          {
                              id: QueryEngine.SPYT,
                              title: (
                                  <Text variant="subheader-1">
                                      {QueryEnginesNames[QueryEngine.SPYT]}
                                  </Text>
                              ),
                              content: (
                                  <SpytSettings
                                      settings={settings}
                                      onChange={handleSpytSettingsChange}
                                      onCancel={onClose}
                                  />
                              ),
                          },
                      ]
                    : undefined
            }
        />
    );
};
