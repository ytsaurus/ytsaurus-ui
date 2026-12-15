import {type ComponentType, createContext, useContext} from 'react';
import {type CliqueFamily} from '../../utils/strawberryControllerApi';
import {type CliqueMonitoringProps} from '../../UIFactory';

export type CliquePageDefinition = {
    family: CliqueFamily;
    title: string;
    cliqueTitle: string;
    CreateButton: ComponentType;
    getOptionCaption?: (option: {name: string; title?: string}) => string | undefined;
    useOnSqlAction: (openWidget: () => void) => (alias: string) => void;
    getMonitoring: (props: CliqueMonitoringProps) =>
        | undefined
        | {
              component?: ComponentType<CliqueMonitoringProps>;
              url?: string;
              title?: string;
          };
    /** Omit for clique families without a query-log table. */
    getQueryLogsPath?: (alias: string) => string;
};

export const CliquePageContext = createContext<CliquePageDefinition | undefined>(undefined);

export function useCliquePageDefinition() {
    const definition = useContext(CliquePageContext);
    if (!definition) {
        throw new Error('CliquePageContext is required');
    }
    return definition;
}

export function useCliqueOnSqlAction(openWidget: () => void) {
    const {useOnSqlAction} = useCliquePageDefinition();
    return useOnSqlAction(openWidget);
}
