import React from 'react';
import cn from 'bem-cn-lite';

import hammer from '../../common/hammer';
import NumberInput, {
    type NumberInputProps,
    NumberInputWithError,
    type NumberInputWithErrorProps,
} from '../../components/NumberInput/NumberInput';
import i18n from './i18n';

import './QuotaEditor.scss';

const block = cn('yt-quota-editor');

export interface QuotaEditorProps {
    className?: string;
    limit: number | undefined;

    min?: number;
    max?: number;

    error?: string;
    prevLimit?: number;
    format: NumberInputProps['format'];
    decimalPlaces?: number;
    currentAccount: string;
    sourceAccount?: string;

    showHint?: boolean;

    onChange: (value: {limit?: number; source?: string; error?: string}) => void;
    onEnterKeyDown?: () => void;

    getInfoByName: (account: string) => {
        limit?: number;
        total?: number;
        totalChildrenLimit?: number;
        allowChildrenOverCommit?: number;
    };

    limitInputTitle?: React.ReactNode;
    sourceSuggestTitle?: React.ReactNode;
    renderSourceSuggest?: (props: SuggestProps) => React.ReactNode;
    sourceSuggestDisabled?: boolean;
}

interface SuggestProps {
    value: string;
    onChange: (value?: string) => void;
    disabled?: boolean;
}

export default class QuotaEditor extends React.Component<QuotaEditorProps> {
    override render() {
        const {
            className,
            format,
            sourceSuggestTitle,
            renderSourceSuggest,
            sourceAccount,
            limitInputTitle,
            showHint,
            error,
            decimalPlaces,
            sourceSuggestDisabled,
        } = this.props;

        return (
            <div className={block(null, className)}>
                {renderSourceSuggest && (
                    <div className={block('item')}>
                        <div className={block('item-title')}>
                            {sourceSuggestTitle || i18n('title_account-for-distribution')}
                        </div>
                        {renderSourceSuggest({
                            value: sourceAccount || '',
                            onChange: this.onAccountChange,
                            disabled: sourceSuggestDisabled,
                        })}
                        <div className={block('free')}>
                            <React.Fragment>
                                {i18n('label_free-to-distribute')}
                                <span className={block('free-value')}>
                                    {' '}
                                    {this.getFreeFormatted()}
                                </span>
                            </React.Fragment>
                        </div>
                    </div>
                )}
                <div className={block('item')}>
                    <div className={block('item-title')}>
                        {limitInputTitle || i18n('title_new-quota-limit')}
                    </div>
                    <NumberInputWithError
                        key={sourceAccount}
                        onChange={this.onBytesChange}
                        value={{value: this.getLimit(), error}}
                        format={format}
                        showHint={showHint}
                        min={this.getMinLimit()}
                        max={this.getMaxLimit(sourceAccount)}
                        onEnterKeyDown={this.onEnterKeyDown}
                        decimalPlaces={decimalPlaces}
                        qa="quota-editor-new-limit"
                    />
                </div>
            </div>
        );
    }

    private onEnterKeyDown = () => {
        const {onEnterKeyDown = () => {}} = this.props;
        onEnterKeyDown();
    };

    private onBytesChange: NumberInputWithErrorProps['onChange'] = (value) => {
        const {onChange, sourceAccount} = this.props;
        onChange({
            limit: value?.value,
            source: sourceAccount,
            error: value?.error || this.checkForError(value?.value, sourceAccount),
        });
    };

    private onAccountChange = (source?: string) => {
        const {onChange, limit, format, decimalPlaces} = this.props;
        const inputError = NumberInputWithError.errorFromValue(
            {value: limit},
            {onChange: this.onBytesChange, format, decimalPlaces, min: this.getMinLimit()},
        );

        onChange({
            limit,
            source,
            error: inputError || this.checkForError(limit, source),
        });
    };

    private getLimit() {
        const {limit, prevLimit} = this.props;
        return limit !== undefined ? limit : prevLimit;
    }

    private getFreeAndMaxLimit(sourceAccount: string | undefined) {
        const info = this.calcLimitTotal(sourceAccount);
        const {limit, total, allowChildrenOverCommit, totalChildrenLimit = 0} = info;
        if (limit === undefined || total === undefined) {
            return {};
        }

        if (allowChildrenOverCommit) {
            const free = Math.max(0, limit);
            return {
                free,
                maxValue: free,
            };
        } else {
            const {prevLimit: itemLimit = 0} = this.props;
            const {limit: itemNewLimit = itemLimit} = this.props;
            const free = Math.max(0, limit - totalChildrenLimit);
            return {
                free: free + itemLimit - itemNewLimit,
                maxValue: free + itemLimit,
            };
        }
    }

    private calcLimitTotal(account = '') {
        return this.props.getInfoByName(account);
    }

    private getMinLimit() {
        const {min} = this.props;
        if (min !== undefined) {
            return min;
        }

        const {currentAccount, getInfoByName} = this.props;
        const {totalChildrenLimit, total} = getInfoByName(currentAccount);
        const res = (total || 0) + (totalChildrenLimit || 0);

        return res;
    }

    private getMaxLimit(sourceAccount: string | undefined) {
        const {max} = this.props;
        if (max !== undefined) {
            return max;
        }
        return this.getFreeAndMaxLimit(sourceAccount).maxValue;
    }

    private getFreeFormatted() {
        const {sourceAccount} = this.props;
        if (!sourceAccount) {
            return hammer.format.NO_VALUE;
        }
        const {free} = this.getFreeAndMaxLimit(sourceAccount);

        if (free === undefined) {
            return hammer.format.NO_VALUE;
        }

        return NumberInput.format(free, this.props.format);
    }

    private checkForError(newLimit?: number, srcAccount?: string) {
        if (newLimit === undefined) {
            return undefined;
        }

        if (isNaN(newLimit!)) {
            return i18n('error_wrong-format');
        }

        const {currentAccount} = this.props;
        if (currentAccount === srcAccount) {
            return i18n('error_same-source-account');
        }

        if (newLimit <= this.props.prevLimit!) {
            return undefined;
        }

        const maxLimit = this.getMaxLimit(srcAccount);

        if (srcAccount && (maxLimit === undefined || newLimit > maxLimit)) {
            return i18n('error_value-too-big');
        }

        return undefined;
    }
}
