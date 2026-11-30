import {
    type StrawberryApiType,
    type StrawberryListAttributes,
} from '../utils/strawberryControllerApi';

export type CliqueControllerConfig = {
    api: StrawberryApiType;
    creationResources: {cpu: string; memory: string};
    listResourceAttributes: Partial<Record<StrawberryListAttributes, StrawberryListAttributes[]>>;
};
