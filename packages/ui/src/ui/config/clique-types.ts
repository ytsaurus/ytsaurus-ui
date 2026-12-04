import {
    type StrawberryApiType,
    type StrawberryListAttributes,
} from '../utils/strawberryControllerApi';

import {type OptionsGroup} from '../containers/Dialog/df-dialog-utils';

export type CliqueControllerConfig = {
    prepareOptions?: (groups: OptionsGroup[], speclet: unknown) => Promise<OptionsGroup[]>;
    prepareOptionChanges?: (
        changes: Record<string, unknown>,
        initialOptions: OptionsGroup[],
    ) => Promise<Record<string, unknown>>;
    api: StrawberryApiType;
    creationResources: {cpu: string; memory: string};
    listResourceAttributes: Partial<Record<StrawberryListAttributes, StrawberryListAttributes[]>>;
};
