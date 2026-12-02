import {
    type StrawberryApiType,
    type StrawberryListAttributes,
} from '../utils/strawberryControllerApi';

import {type OptionsGroup} from '../containers/Dialog/df-dialog-utils';

export type CliqueControllerConfig = {
    prepareOptions?: (groups: OptionsGroup[], speclet: unknown) => Promise<OptionsGroup[]>;
    api: StrawberryApiType;
    creationResources: {cpu: string; memory: string};
    listResourceAttributes: Partial<Record<StrawberryListAttributes, StrawberryListAttributes[]>>;
};
