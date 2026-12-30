import React from 'react';
import {DropdownMenu, Icon} from '@gravity-ui/uikit';
import ChartLine from '@gravity-ui/icons/svgs/chart-line.svg';
import ChartArea from '@gravity-ui/icons/svgs/chart-area-stacked.svg';
import ChartColumn from '@gravity-ui/icons/svgs/chart-column.svg';
import List from '@gravity-ui/icons/svgs/list-ul.svg';

import type {NumericListMode} from '../../../../../types/query-tracker/queryResult';
import i18n from '../../../QueryResultsView/i18n';

const modes = ['list', 'line', 'area', 'bar'] as const;
const icons = {list: List, line: ChartLine, area: ChartArea, bar: ChartColumn};

type Props = {
    column: string;
    mode: NumericListMode;
    onChange: (mode: NumericListMode) => void;
};

export const NumericListMenu = ({column, mode, onChange}: Props) => {
    const label = i18n('action_display-list', {column});

    return (
        <DropdownMenu
            size="s"
            icon={<Icon data={mode === 'list' ? ChartLine : icons[mode]} size={16} />}
            defaultSwitcherProps={{'aria-label': label, title: label, selected: mode !== 'list'}}
            items={modes.map((value) => ({
                text: i18n(`label_list-mode-${value}`),
                iconStart: <Icon data={icons[value]} size={16} />,
                selected: value === mode,
                action: () => onChange(value),
            }))}
        />
    );
};
