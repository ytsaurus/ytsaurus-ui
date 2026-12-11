import * as React from 'react';
import {Button, Icon, Select} from '@gravity-ui/uikit';
import LockIcon from '@gravity-ui/icons/svgs/lock.svg';
import {useCallback} from 'react';
import {useQueryACO} from '../useQueryACO';
import './QueryACOSelect.scss';
import {selectIsMultipleAco} from '../../../../store/selectors/query-tracker/queryAco';
import {useSelector} from '../../../../store/redux-hooks';
import {hideSharedAco} from './hideSharedAco';
import i18n from './i18n';

export const QueryACOSelect: React.FunctionComponent<{iconOnly?: boolean}> = ({iconOnly}) => {
    const isMultipleAco = useSelector(selectIsMultipleAco);
    const {selectACOOptions, isFlight, changeDraftQueryACO, currentDraftQueryACO} = useQueryACO();

    const handleACOChange = useCallback(
        (value: string[]) => {
            return changeDraftQueryACO({aco: value});
        },
        [changeDraftQueryACO],
    );

    return (
        <>
            <Select<string>
                filterable
                disabled={isFlight}
                width={'auto'}
                label={i18n('field_access')}
                className={iconOnly ? undefined : 'query-aco-select'}
                renderControl={
                    iconOnly
                        ? ({ref, triggerProps, open}) => (
                              <Button
                                  {...triggerProps}
                                  ref={ref as React.Ref<HTMLButtonElement>}
                                  selected={open}
                                  view="flat"
                                  title={i18n('field_access')}
                                  aria-label={i18n('field_access')}
                              >
                                  <Icon data={LockIcon} size={16} />
                              </Button>
                          )
                        : undefined
                }
                options={hideSharedAco(selectACOOptions)}
                value={hideSharedAco(currentDraftQueryACO)}
                onUpdate={handleACOChange}
                multiple={isMultipleAco}
            />
        </>
    );
};
