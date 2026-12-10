import {type ConfigData} from '../../shared/yt-types';

const errors: NonNullable<ConfigData['configurationErrors']> = [];

export function addConfigurationError(error: (typeof errors)[number]) {
    errors.push(error);
}

export function getConfigurationErrors() {
    return [...errors];
}
