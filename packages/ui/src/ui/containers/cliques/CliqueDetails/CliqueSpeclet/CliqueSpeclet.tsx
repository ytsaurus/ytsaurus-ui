import {useCliquePageDefinition} from '../../cliqueContext';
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
} from '../../../../containers/Dialog/utils';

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
    const {family} = useCliquePageDefinition();
    const dispatch = useDispatch();
    const alias = useSelector((state) => selectCliqueCurrentAlias(state, family));

    React.useMemo(() => {
        if (alias && !skipLoad) {
            dispatch(cliqueLoadCliqueOptions(family, alias, showTooltipError));
        }
    }, [alias, skipLoad, showTooltipError, dispatch, family]);

    const specletData = useSelector((state) => selectCliqueOptionsData(state, family));
    const dataAlias = useSelector((state) => selectCliqueOptionsDataAlias(state, family));
    const error = useSelector((state) => selectCliqueOptionsError(state, family));
    const unipikaSettings = useSelector(selectEditJsonYsonSettings);

    return {alias, specletData, dataAlias, error, unipikaSettings};
}

export function CliqueSpeclet() {
    const {family} = useCliquePageDefinition();
    const dispatch = useDispatch();
    const {error, alias, specletData, unipikaSettings} = useSpecletData({skipLoad: true});

    const update = React.useCallback(() => {
        if (alias) {
            dispatch(cliqueLoadCliqueSpeclet(family, alias));
        }
    }, [alias, dispatch, family]);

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
    const {family} = useCliquePageDefinition();
    const data = useSelector((state) => selectCliqueSpecletData(state, family));
    const error = useSelector((state) => selectCliqueSpecletError(state, family));
    const dataAlias = useSelector((state) => selectCliqueSpecletDataAlias(state, family));
    const loaded = useSelector((state) => selectCliqueSpecletLoaded(state, family));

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
                            name={`${family}_speclet_${alias}`}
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
    const {family, getOptionCaption} = useCliquePageDefinition();
    const dispatch = useDispatch();
    const [error, setError] = React.useState<YTError | undefined>();
    // Keep the form and nested patches on the same baseline while options refresh.
    const [initialOptions] = React.useState(data ?? []);

    const {fields, initialValues, fieldTypeByName} = React.useMemo(() => {
        const groups = makeTabbedDialogFieldsFromDescription(initialOptions, {
            allowEdit,
            unipikaSettings,
            defaultPoolTree,
            getOptionCaption,
        });

        linkPoolWithPoolTree(groups);

        return groups;
    }, [initialOptions, allowEdit, unipikaSettings, getOptionCaption]);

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
                            if (!isEqual_(v, oldV)) {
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

                    return dispatch(cliqueEditOptions(family, alias, diff, initialOptions))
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
