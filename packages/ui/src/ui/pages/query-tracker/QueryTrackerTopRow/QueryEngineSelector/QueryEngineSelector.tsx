import React, {type FC, useCallback, useState} from 'react';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectClusterLoading,
    selectHasLoadedQueryItem,
    selectIsQueryDraftEditted,
    selectQueryEngine,
    selectQueryGetParams,
    selectSupportedEnginesOptions,
} from '../../../../store/selectors/query-tracker/query';
import {
    createQueryFromTablePath,
    setQueryEngine,
} from '../../../../store/actions/query-tracker/query';
import {type QueryEngine} from '../../../../../shared/constants/engines';
import {ModalWithoutHandledScrollBar as Modal} from '../../../../components/Modal/Modal';
import RadioButton from '../../../../components/RadioButton/RadioButton';
import {Select} from '@gravity-ui/uikit';
import './QueryEngineSelector.scss';
import cn from 'bem-cn-lite';
import i18n from './i18n';
import {toaster} from '../../../../utils/toaster';

const block = cn('yt-query-engine-selector');

type Props = {
    isDesktop?: boolean;
    className?: string;
    onChange?: (newEngine: QueryEngine) => void | Promise<void>;
    tableCluster?: string;
    tablePath?: string;
};

export const useQueryEngineSelector = ({
    onChange,
    tableCluster,
    tablePath,
}: Pick<Props, 'onChange' | 'tableCluster' | 'tablePath'>) => {
    const dispatch = useDispatch();
    const engine = useSelector(selectQueryEngine);
    const options = useSelector(selectSupportedEnginesOptions);
    const isEdited = useSelector(selectIsQueryDraftEditted);
    const hasLoadedQuery = useSelector(selectHasLoadedQueryItem);
    const loading = useSelector(selectClusterLoading);
    const {cluster: paramCluster, path: paramPath} = useSelector(selectQueryGetParams);

    const hasFullParams = Boolean(paramCluster && paramPath);
    const hasFullTableFallback = Boolean(tableCluster && tablePath);
    let cluster: string | undefined;
    let path: string | undefined;

    if (hasFullParams) {
        cluster = paramCluster;
        path = paramPath;
    } else if (hasFullTableFallback) {
        cluster = tableCluster;
        path = tablePath;
    }

    const showPrompt = Boolean((isEdited || hasLoadedQuery) && cluster && path);

    const [modalVisibility, setModalVisibility] = useState<boolean>(false);
    const [selectedEngine, setSelectedEngine] = useState<QueryEngine | undefined>(undefined);

    const handleChangeEngine = useCallback(
        async (newEngine: QueryEngine) => {
            try {
                if (cluster && path) {
                    await dispatch(createQueryFromTablePath(newEngine, cluster, path));
                } else {
                    dispatch(setQueryEngine(newEngine));
                }
                await onChange?.(newEngine);
            } catch {
                toaster.add({
                    name: 'query_engine_selector_change_failed',
                    theme: 'danger',
                    title: i18n('alert_change-engine-failed'),
                });
            }
        },
        [cluster, dispatch, onChange, path],
    );

    const handleOnChange = useCallback(
        (value: string | string[]) => {
            const newEngine = (Array.isArray(value) ? value[0] : value) as QueryEngine;
            setSelectedEngine(newEngine);

            if (showPrompt) {
                setModalVisibility(true);
            } else {
                handleChangeEngine(newEngine);
            }
        },
        [handleChangeEngine, showPrompt],
    );

    const handleClose = useCallback(() => {
        setSelectedEngine(undefined);
        setModalVisibility(false);
    }, []);

    const handleConfirm = useCallback(() => {
        const engineToApply = selectedEngine;
        setSelectedEngine(undefined);
        setModalVisibility(false);

        if (engineToApply) {
            handleChangeEngine(engineToApply);
        }
    }, [selectedEngine, handleChangeEngine]);

    const confirmation = (
        <Modal
            title={i18n('title_switching-engine')}
            content={i18n('confirm_switching-engine')}
            visible={modalVisibility}
            onCancel={handleClose}
            onConfirm={handleConfirm}
        />
    );

    return {engine, options, loading, handleOnChange, confirmation};
};

export const QueryEngineSelector: FC<Props> = ({
    isDesktop,
    className,
    onChange,
    tableCluster,
    tablePath,
}) => {
    const {engine, options, loading, handleOnChange, confirmation} = useQueryEngineSelector({
        onChange,
        tableCluster,
        tablePath,
    });
    return (
        <>
            <div className={block()}>
                {isDesktop ? (
                    <RadioButton
                        className={className}
                        value={engine}
                        size="l"
                        items={options}
                        disabled={loading}
                        onUpdate={handleOnChange}
                    />
                ) : (
                    <Select
                        className={block('select', className)}
                        value={[engine]}
                        size="l"
                        options={options}
                        disabled={loading}
                        onUpdate={handleOnChange}
                    />
                )}
            </div>
            {confirmation}
        </>
    );
};
