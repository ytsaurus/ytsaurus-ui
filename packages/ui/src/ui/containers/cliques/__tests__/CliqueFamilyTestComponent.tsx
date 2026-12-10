import React, {useState} from 'react';
import {MemoryRouter} from 'react-router';

import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {CliquePageContext, type CliquePageDefinition} from '../clique-context';
import CliqueListToolbar from '../CliqueList/CliqueListToolbar/CliqueListToolbar';
import {CliqueConfirmation} from '../CliqueConfirmation/CliqueConfirmation';

export function CliqueFamilyTestComponent() {
    const [family, setFamily] = useState<CliqueFamily>('dq');
    const [confirm, setConfirm] = useState(false);
    const definition: CliquePageDefinition = {
        family,
        title: family,
        cliqueTitle: family,
        CreateButton: () => null,
        useOnSqlAction: () => () => undefined,
        getMonitoring: () => undefined,
    };
    return (
        <MemoryRouter initialEntries={['/test-cluster/dq']}>
            <CliquePageContext.Provider value={definition}>
                <button onClick={() => setFamily('chyt')}>CHYT</button>
                <button onClick={() => setFamily('dq')}>DQ</button>
                <CliqueListToolbar />
                <button onClick={() => setConfirm(true)}>Stop selected clique</button>
                {confirm && (
                    <CliqueConfirmation
                        alias="same-alias"
                        action="stop"
                        onClose={() => setConfirm(false)}
                        onAction={() => setConfirm(false)}
                    />
                )}
            </CliquePageContext.Provider>
        </MemoryRouter>
    );
}
