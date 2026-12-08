import {type StrawberryApiType} from '../utils/strawberryControllerApi';

export type CliqueControllerConfig = {
    api: StrawberryApiType;
    creationResources: {cpu: string; memory: string};
};
