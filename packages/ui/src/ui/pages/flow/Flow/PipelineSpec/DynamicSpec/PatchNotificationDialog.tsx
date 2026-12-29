import React from 'react';

import {type FlowPatchNotifications, type Int64} from '../../../../../../shared/yt-types';
import {type YTError} from '../../../../../../@types/types';
import {YTDFDialog, makeErrorFields} from '../../../../../containers/Dialog';
import Loader from '../../../../../components/Loader/Loader';
import i18n from '../i18n';

type Props = {
    load: () => Promise<{version: Int64; settings: FlowPatchNotifications | null}>;
    save: (settings: FlowPatchNotifications, version: Int64) => Promise<void>;
    onClose: () => void;
};

export function PatchNotificationDialog({load, save, onClose}: Props) {
    const [state, setState] = React.useState<Awaited<ReturnType<Props['load']>>>();
    const [error, setError] = React.useState<YTError>();
    React.useEffect(() => {
        let active = true;
        load()
            .then((result) => {
                if (active) setState(result);
            })
            .catch((cause) => {
                if (active) setError(cause as YTError);
            });
        return () => {
            active = false;
        };
    }, [load]);
    return (
        <YTDFDialog<FlowPatchNotifications>
            visible
            onClose={onClose}
            headerProps={{title: i18n('title_notifications')}}
            initialValues={state?.settings ?? {publish_changes: false}}
            footerProps={{propsButtonApply: {disabled: !state}}}
            onAdd={async (form) => {
                if (!state) return;
                try {
                    const {publish_changes, reminder_age_days, recipient, reminder_issue} =
                        form.getState().values;
                    await save(
                        {
                            publish_changes,
                            ...(reminder_age_days
                                ? {
                                      reminder_age_days: Number(reminder_age_days),
                                      recipient,
                                      reminder_issue,
                                  }
                                : {}),
                        },
                        state.version,
                    );
                } catch (cause) {
                    setError(cause as YTError);
                    throw cause;
                }
            }}
            fields={[
                ...(state
                    ? [
                          {
                              name: 'publish_changes',
                              type: 'tumbler' as const,
                              caption: i18n('field_publish-changes'),
                          },
                          {
                              name: 'reminder_age_days',
                              type: 'text' as const,
                              caption: i18n('field_reminder-age'),
                              validator: (value: string | number | undefined) =>
                                  value === undefined ||
                                  value === '' ||
                                  (/^[1-9]\d*$/.test(String(value)) && Number(value) <= 2147483647)
                                      ? undefined
                                      : i18n('error_reminder-age'),
                          },
                          {
                              name: 'recipient',
                              type: 'text' as const,
                              caption: i18n('field_recipient'),
                          },
                          {
                              name: 'reminder_issue',
                              type: 'text' as const,
                              caption: i18n('field_reminder-issue'),
                          },
                      ]
                    : [
                          {
                              name: 'loading',
                              type: 'block' as const,
                              extras: {children: error ? null : <Loader />},
                          },
                      ]),
                ...makeErrorFields([error]),
            ]}
        />
    );
}
