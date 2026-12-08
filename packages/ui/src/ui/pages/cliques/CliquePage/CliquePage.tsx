import React from 'react';
import {Route, Switch} from 'react-router';

import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {useCliquePageDefinition} from '../clique-context';

import ErrorBoundary from '../../../containers/ErrorBoundary/ErrorBoundary';

import {CliqueList} from '../CliqueList/CliqueList';
import {CliqueDetails} from '../CliqueDetails/CliqueDetails';

export default function CliquePage() {
    const {family} = useCliquePageDefinition();
    const cluster = useClusterFromLocation();
    return (
        <div className="elements-main-section">
            <ErrorBoundary key={`${cluster}:${family}`}>
                <Switch>
                    <Route
                        path={`/:cluster/${family}/:alias`}
                        render={(props) => (
                            <CliqueDetails key={props.match.params.alias} {...props} />
                        )}
                    />
                    <Route path={`/:cluster/${family}`} component={CliqueList} />
                </Switch>
            </ErrorBoundary>
        </div>
    );
}
