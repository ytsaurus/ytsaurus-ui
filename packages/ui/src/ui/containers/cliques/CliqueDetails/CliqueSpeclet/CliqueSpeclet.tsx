import React from 'react';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import reduce_ from 'lodash/reduce';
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

import {selectChytCurrentAlias} from '../../../../store/selectors/cliques';
import {
    selectChytOptionsData,
    selectChytOptionsDataAlias,
    selectChytOptionsError,
} from '../../../../store/selectors/cliques/options';
import {selectEditJsonYsonSettings} from '../../../../store/selectors/thor/unipika';
import {chytLoadCliqueSpeclet} from '../../../../store/actions/cliques/speclet';
import {chytEditOptions, chytLoadCliqueOptions} from '../../../../store/actions/cliques/options';
import {type ChytCliqueOptionsState} from '../../../../store/reducers/cliques/options';
import {
    selectChytSpecletData,
    selectChytSpecletDataAlias,
    selectChytSpecletError,
    selectChytSpecletLoaded,
} from '../../../../store/selectors/cliques/speclet';
import {type YTError} from '../../../../../@types/types';
import {WaitForDefaultPoolTree} from '../../../../hooks/global-pool-trees';

import './CliqueSpeclet.scss';
import {YsonDownloadButton} from '../../../../components/DownloadAttributesButton';
import i18n from '../i18n';

const block = cn('yt-chyt-clique-speclet');

function useSpecletData({
    showTooltipError,
    skipLoad,
}: {showTooltipError?: boolean; skipLoad?: boolean} = {}) {
    const dispatch = useDispatch();
    const alias = useSelector(selectChytCurrentAlias);

    React.useMemo(() => {
        if (alias && !skipLoad) {
            dispatch(chytLoadCliqueOptions(alias, showTooltipError));
        }
    }, [alias, skipLoad, showTooltipError, dispatch]);

    const specletData = useSelector(selectChytOptionsData);
    const dataAlias = useSelector(selectChytOptionsDataAlias);
    const error = useSelector(selectChytOptionsError);
    const unipikaSettings = useSelector(selectEditJsonYsonSettings);

    return {alias, specletData, dataAlias, error, unipikaSettings};
}

export function ChytPageCliqueSpeclet() {
    const dispatch = useDispatch();
    const {error, alias, specletData, unipikaSettings} = useSpecletData({skipLoad: true});

    const update = React.useCallback(() => {
        if (alias) {
            dispatch(chytLoadCliqueSpeclet(alias));
        }
    }, [alias, dispatch]);

    useUpdater(update);

    return (
        <React.Fragment>
            {error && <YTErrorBlock bottomMargin error={error} />}
            {!specletData ? null : (
                <React.Fragment>
                    <div className={block('edit')}>
                        <ChytSpecletEditButton skipLoad />
                    </div>
                    <ChytSpeclet alias={alias} unipikaSettings={unipikaSettings} />
                </React.Fragment>
            )}
        </React.Fragment>
    );
}

function ChytSpeclet({alias, unipikaSettings}: {alias?: string; unipikaSettings: UnipikaSettings}) {
    const data = useSelector(selectChytSpecletData);
    const error = useSelector(selectChytSpecletError);
    const dataAlias = useSelector(selectChytSpecletDataAlias);
    const loaded = useSelector(selectChytSpecletLoaded);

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
                            name={`chyt_speclet_${alias}`}
                        />
                    }
                />
            )}
        </div>
    );
}

export function ChytSpecletEditButton({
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
                        <ChytSpecletEditDialog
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

function ChytSpecletEditDialog({
    alias,
    data,
    allowEdit,
    unipikaSettings,
    onClose,
    defaultPoolTree,
}: {
    allowEdit: boolean;
    alias: string;
    data: ChytCliqueOptionsState['data'];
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
    }, [data, allowEdit, unipikaSettings]);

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

                    const {restart_on_speclet_change} = values as any;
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
                            const oldV = converter.fromFieldValue(oldValue);
                            const v = converter.fromFieldValue(value, oldV);
                            if (v !== oldV) {
                                if (v !== null && v !== undefined && v !== '') {
                                    acc[key] = v;
                                } else {
                                    acc[key] = undefined;
                                }
                            }
                            return acc;
                        },
                        {restart_on_speclet_change} as Record<string, unknown>,
                    );

                    return dispatch(chytEditOptions(alias, diff))
                        .then(() => {
                            setError(undefined);
                        })
                        .catch((e: any) => setError(e));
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
