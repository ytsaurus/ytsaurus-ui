import React from 'react';
import {Route, Switch} from 'react-router';

import {useCliquePageDefinition} from '../clique-context';

import ErrorBoundary from '../../../containers/ErrorBoundary/ErrorBoundary';

import {CliqueList} from '../CliqueList/CliqueList';
import {CliqueDetails} from '../CliqueDetails/CliqueDetails';

export default function CliquePage() {
    const {family} = useCliquePageDefinition();
    return (
        <div className="elements-main-section">
            <ErrorBoundary>
                <Switch>
                    <Route path={`/:cluster/${family}/:alias`} component={CliqueDetails} />
                    <Route path={`/:cluster/${family}`} component={CliqueList} />
                </Switch>
            </ErrorBoundary>
        </div>
    );
}
