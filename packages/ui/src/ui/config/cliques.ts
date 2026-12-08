import {type CliqueFamily} from '../utils/strawberryControllerApi';
import {type CliqueControllerConfig} from './clique-types';
import {chytCliqueConfig} from './chyt';

export const cliqueConfigs: Record<CliqueFamily, CliqueControllerConfig> = {
    chyt: chytCliqueConfig,
};
