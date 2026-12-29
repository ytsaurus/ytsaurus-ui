import React from 'react';
import cn from 'bem-cn-lite';

import {Alert, Link} from '@gravity-ui/uikit';

import {type YTError} from '../../../../../../@types/types';
import {YTDFDialog, makeErrorFields} from '../../../../../containers/Dialog';
import {type UnipikaSettings} from '../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import UIFactory from '../../../../../UIFactory';
import isEqual_ from 'lodash/isEqual';
import {dynamicSpecHasComment} from '../../../../../utils/flow/dynamic-spec';

import i18n from '../i18n';

import './EditSpecDialog.scss';

const block = cn('yt-pipeline-spec');

import {type FlowPatchOwnership} from '../../../../../../shared/yt-types';

type FormValues = FlowPatchOwnership & {
    text: {value?: string};
    path: string;
    force?: boolean;
    comment?: string;
};

export type SpecEditOptions = FlowPatchOwnership & {force?: boolean; comment?: string};

type Props = {
    name: string;
    path: string;
    spec?: unknown;
    jsonSchema?: object;
    visible: boolean;
    onClose: () => void;
    settings: UnipikaSettings;
    onSpecApply: (spec: unknown, options: SpecEditOptions) => Promise<void>;
    allowForce?: boolean;
    withComment?: boolean;
    requireComment?: boolean;
    allowCommentOnly?: boolean;
    ownership?: FlowPatchOwnership;
    initialComment?: string;
    title?: string;
    specCaption?: string;
};

export function EditSpecDialog({
    path,
    visible,
    spec,
    jsonSchema,
    onClose,
    onSpecApply,
    name,
    settings,
    allowForce,
    withComment,
    requireComment,
    allowCommentOnly,
    initialComment,
    ownership,
    title,
    specCaption,
}: Props) {
    const [error, setError] = React.useState<YTError | undefined>();

    const text = React.useMemo(() => {
        return {value: JSON.stringify(spec, null, 4)};
    }, [spec]);
    const initialValues = React.useMemo(
        () => ({
            text,
            path,
            ...(ownership ? {owner: ownership.owner ?? '', issue: ownership.issue ?? ''} : {}),
            ...(requireComment ? {comment: initialComment ?? ''} : {}),
        }),
        [text, path, requireComment, initialComment, ownership],
    );

    const forceHelpUrl = UIFactory.docsUrls['flow:update_static_spec:force'];
    const updateError = (value: unknown, comment?: string, owner?: string, issue?: string) => {
        if (!requireComment) {
            return undefined;
        }
        if (!dynamicSpecHasComment(comment)) {
            return i18n('context_comment-required');
        }
        if (
            isEqual_(spec ?? null, value) &&
            (!allowCommentOnly ||
                (comment === initialComment &&
                    (owner ?? '') === (ownership?.owner ?? '') &&
                    (issue ?? '') === (ownership?.issue ?? '')))
        ) {
            return i18n(
                allowCommentOnly
                    ? 'context_patch-change-required'
                    : 'context_value-change-required',
            );
        }
        return undefined;
    };

    return (
        visible && (
            <YTDFDialog<FormValues>
                visible
                size="l"
                onClose={onClose}
                initialValues={initialValues}
                validate={
                    requireComment
                        ? (values) => {
                              try {
                                  const message = updateError(
                                      JSON.parse(values.text.value ?? ''),
                                      values.comment,
                                      values.owner,
                                      values.issue,
                                  );
                                  return message ? {comment: message} : undefined;
                              } catch {
                                  return undefined;
                              }
                          }
                        : undefined
                }
                headerProps={{
                    title: title ?? `Edit ${name}`,
                }}
                onAdd={async (f) => {
                    setError(undefined);
                    const {text: textData, force, comment, owner, issue} = f.getState().values;
                    if (textData.value) {
                        try {
                            const value = JSON.parse(textData.value);
                            if (updateError(value, comment, owner, issue)) {
                                return Promise.resolve();
                            }
                            return await onSpecApply(value, {
                                force,
                                comment,
                                ...(ownership
                                    ? {owner: owner?.trim() ?? '', issue: issue?.trim() ?? ''}
                                    : {}),
                            });
                        } catch (e: any) {
                            setError(e);
                            return Promise.reject(e);
                        }
                    } else {
                        return Promise.resolve();
                    }
                }}
                fields={[
                    {
                        caption: i18n('pipeline-path'),
                        name: 'path',
                        type: 'plain',
                    },
                    {
                        name: 'text',
                        caption: specCaption ?? i18n('specification'),
                        type: 'json',
                        validateFields: requireComment ? ['comment'] : undefined,
                        fullWidth: true,
                        extras: {
                            className: block('editor'),
                            initialShowPreview: false,
                            unipikaSettings: settings,
                            jsonSchema,
                        },
                    },
                    ...(withComment
                        ? [
                              {
                                  name: 'comment',
                                  caption: i18n('field_comment'),
                                  type: 'textarea' as const,
                              },
                          ]
                        : []),
                    ...(ownership
                        ? [
                              {name: 'owner', caption: i18n('field_owner'), type: 'text' as const},
                              {name: 'issue', caption: i18n('field_issue'), type: 'text' as const},
                          ]
                        : []),
                    ...(allowForce
                        ? [
                              {
                                  name: 'force',
                                  caption: i18n('force'),
                                  type: 'tumbler' as const,
                              },
                          ]
                        : []),
                    {
                        name: 'forceWarningn',
                        caption: '',
                        type: 'block',
                        visibilityCondition: {when: 'force', isActive: (v) => v},
                        extras: {
                            children: (
                                <Alert
                                    style={{marginTop: -16}}
                                    theme="warning"
                                    message={
                                        <div>
                                            {i18n('alert_force-mode-unrecoverable')}{' '}
                                            {Boolean(forceHelpUrl) && (
                                                <>
                                                    {i18n('for-more-details-1')}{' '}
                                                    <Link
                                                        href={forceHelpUrl}
                                                        target="_blank"
                                                        style={{display: 'inline'}}
                                                    >
                                                        {i18n('for-more-details-2')}.
                                                    </Link>
                                                </>
                                            )}
                                        </div>
                                    }
                                />
                            ),
                        },
                    },
                    ...makeErrorFields([error]),
                ]}
            />
        )
    );
}
