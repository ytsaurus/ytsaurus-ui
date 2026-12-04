import React from 'react';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import reduce_ from 'lodash/reduce';
import isEqual_ from 'lodash/isEqual';
import cn from 'bem-cn-lite';

import Button from '../../../../components/Button/Button';
import {YTErrorBlock} from '../../../../containers/Block/Block';
import Icon from '../../../../components/Icon/Icon';
import {YTDFDialog} from '../../../../containers/Dialog';
import {YsonWithScroll} from '../../../../components/Yson/YsonWithScroll';
import {type UnipikaSettings} from '../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import {
    linkPoolWithPoolTree,
    makeTabbedDialogFieldsFromDescription,
} from '../../../../containers/Dialog/df-dialog-utils';

import {useUpdater} from '../../../../hooks/use-updater';

import {selectCliqueCurrentAlias} from '../../../../store/selectors/cliques';
import {
    selectCliqueOptionsData,
    selectCliqueOptionsDataAlias,
    selectCliqueOptionsError,
} from '../../../../store/selectors/cliques/options';
import {selectEditJsonYsonSettings} from '../../../../store/selectors/thor/unipika';
import {cliqueLoadCliqueSpeclet} from '../../../../store/actions/cliques/speclet';
import {
    cliqueEditOptions,
    cliqueLoadCliqueOptions,
} from '../../../../store/actions/cliques/options';
import {type CliqueOptionsState} from '../../../../store/reducers/cliques/options';
import {
    selectCliqueSpecletData,
    selectCliqueSpecletDataAlias,
    selectCliqueSpecletError,
    selectCliqueSpecletLoaded,
} from '../../../../store/selectors/cliques/speclet';
import {type YTError} from '../../../../../@types/types';
import {WaitForDefaultPoolTree} from '../../../../hooks/global-pool-trees';

import './CliqueSpeclet.scss';
import {YsonDownloadButton} from '../../../../components/DownloadAttributesButton';
import i18n from '../i18n';

const block = cn('yt-clique-clique-speclet');

function useSpecletData({
    showTooltipError,
    skipLoad,
}: {showTooltipError?: boolean; skipLoad?: boolean} = {}) {
    const dispatch = useDispatch();
    const alias = useSelector(selectCliqueCurrentAlias);

    React.useEffect(() => {
        if (alias && !skipLoad) {
            dispatch(cliqueLoadCliqueOptions(alias, showTooltipError));
        }
    }, [alias, skipLoad, showTooltipError, dispatch]);

    const specletData = useSelector(selectCliqueOptionsData);
    const dataAlias = useSelector(selectCliqueOptionsDataAlias);
    const error = useSelector(selectCliqueOptionsError);
    const unipikaSettings = useSelector(selectEditJsonYsonSettings);

    return {alias, specletData, dataAlias, error, unipikaSettings};
}

export function CliqueSpeclet() {
    const dispatch = useDispatch();
    const {error, alias, specletData, unipikaSettings} = useSpecletData({skipLoad: true});

    const update = React.useCallback(() => {
        if (alias) {
            dispatch(cliqueLoadCliqueSpeclet(alias));
        }
    }, [alias, dispatch]);

    useUpdater(update);

    return (
        <React.Fragment>
            {error && <YTErrorBlock bottomMargin error={error} />}
            {!specletData ? null : (
                <React.Fragment>
                    <div className={block('edit')}>
                        <CliqueSpecletEditButton skipLoad />
                    </div>
                    <CliqueSpecletContent alias={alias} unipikaSettings={unipikaSettings} />
                </React.Fragment>
            )}
        </React.Fragment>
    );
}

function CliqueSpecletContent({
    alias,
    unipikaSettings,
}: {
    alias?: string;
    unipikaSettings: UnipikaSettings;
}) {
    const data = useSelector(selectCliqueSpecletData);
    const error = useSelector(selectCliqueSpecletError);
    const dataAlias = useSelector(selectCliqueSpecletDataAlias);
    const loaded = useSelector(selectCliqueSpecletLoaded);

    return dataAlias !== alias ? null : (
        <div className={block()}>
            {error && (
                <YTErrorBlock className={block('raw-speclet-error')} error={error} bottomMargin />
            )}
            {loaded && (
                <YsonWithScroll
                    className={block('raw-speclet')}
                    value={data}
                    settings={unipikaSettings}
                    extraTools={
                        <YsonDownloadButton
                            value={data}
                            settings={unipikaSettings}
                            name={`clique_speclet_${alias}`}
                        />
                    }
                />
            )}
        </div>
    );
}

export function CliqueSpecletEditButton({
    compact,
    className,
    skipLoad,
}: {
    compact?: boolean;
    className?: string;
    skipLoad?: boolean;
}) {
    const [visible, setVisible] = React.useState(false);

    const {specletData, dataAlias, alias, unipikaSettings} = useSpecletData({
        showTooltipError: true,
        skipLoad,
    });

    return (
        <React.Fragment>
            {!visible || !specletData ? null : (
                <WaitForDefaultPoolTree>
                    {({defaultPoolTree}) => (
                        <CliqueSpecletEditDialog
                            key={dataAlias}
                            data={specletData}
                            alias={alias}
                            unipikaSettings={unipikaSettings}
                            allowEdit={dataAlias === alias}
                            onClose={() => setVisible(false)}
                            defaultPoolTree={defaultPoolTree}
                        />
                    )}
                </WaitForDefaultPoolTree>
            )}
            <Button
                view={compact ? 'outlined' : undefined}
                className={className}
                title={i18n('action_edit-speclet')}
                onClick={() => setVisible(!visible)}
                disabled={!specletData}
            >
                <Icon awesome={'pencil'} />
                {!compact && i18n('action_edit-speclet')}
            </Button>
        </React.Fragment>
    );
}

function CliqueSpecletEditDialog({
    alias,
    data,
    allowEdit,
    unipikaSettings,
    onClose,
    defaultPoolTree,
}: {
    allowEdit: boolean;
    alias: string;
    data: CliqueOptionsState['data'];
    unipikaSettings: UnipikaSettings;
    onClose: () => void;
    defaultPoolTree: string;
}) {
    const dispatch = useDispatch();
    const [error, setError] = React.useState<YTError | undefined>();

    const {fields, initialValues, fieldTypeByName} = React.useMemo(() => {
        const groups = makeTabbedDialogFieldsFromDescription(data ?? [], {
            allowEdit,
            unipikaSettings,
            defaultPoolTree,
        });

        linkPoolWithPoolTree(groups);

        return groups;
    }, [data, allowEdit, unipikaSettings, defaultPoolTree]);

    return (
        <React.Fragment>
            {error && <YTErrorBlock bottomMargin error={error} />}
            <YTDFDialog
                className={block('dialog')}
                size="l"
                visible
                onClose={onClose}
                onAdd={(form) => {
                    const {values: formValues} = form.getState();
                    const values = reduce_(
                        formValues,
                        (acc, tabValues) => {
                            return {...acc, ...tabValues};
                        },
                        {},
                    );

                    const initials = reduce_(
                        initialValues,
                        (acc, tabValues) => {
                            return {...acc, ...tabValues};
                        },
                        {},
                    );
                    const diff = reduce_(
                        values as any,
                        (acc, value, key) => {
                            const oldValue = initials[key as keyof typeof initials];
                            const {converter} = fieldTypeByName[key];
                            const oldV = converter.fromFieldValue(oldValue) ?? undefined;
                            const v = converter.fromFieldValue(value, oldV) ?? undefined;
                            // Empty controls and missing overrides both mean "use the default".
                            const previous = oldV === '' ? undefined : oldV;
                            const next = v === '' ? undefined : v;
                            if (!isEqual_(next, previous)) {
                                acc[key] = next;
                            }
                            return acc;
                        },
                        {} as Record<string, unknown>,
                    );

                    return dispatch(cliqueEditOptions(alias, diff, data ?? []))
                        .then(() => {
                            setError(undefined);
                        })
                        .catch((e: YTError) => {
                            setError(e);
                            throw e;
                        });
                }}
                fields={fields}
                initialValues={initialValues}
                headerProps={{
                    title: <span>{i18n('title_edit-clique', {alias})}</span>,
                }}
            />
        </React.Fragment>
    );
}
