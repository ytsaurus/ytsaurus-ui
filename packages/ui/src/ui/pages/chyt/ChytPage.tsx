import React from 'react';
import {Route, Switch} from 'react-router';

import {useSelector} from '../../store/redux-hooks';
import {useClusterFromLocation} from '../../hooks/use-cluster';
import {selectCliqueFamily} from '../../store/selectors/chyt/family';

import ErrorBoundary from '../../containers/ErrorBoundary/ErrorBoundary';

import {ChytPageList} from './ChytPageList/ChytPageList';
import {ChytPageClique} from './ChytPageClique/ChytPageClique';

export default function ChytPage() {
    const family = useSelector(selectCliqueFamily);
    const cluster = useClusterFromLocation();
    return (
        <div className="elements-main-section">
            <ErrorBoundary key={`${cluster}:${family}`}>
                <Switch>
                    <Route
                        path={`/:cluster/${family}/:alias`}
                        render={(props) => (
                            <ChytPageClique key={props.match.params.alias} {...props} />
                        )}
                    />
                    <Route path={`/:cluster/${family}`} component={ChytPageList} />
                </Switch>
            </ErrorBoundary>
        </div>
    );
}
