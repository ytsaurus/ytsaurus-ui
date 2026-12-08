import React from 'react';
import {Route, Switch} from 'react-router';

import {Page} from '../../../../shared/constants/settings';

import ErrorBoundary from '../../../containers/ErrorBoundary/ErrorBoundary';

import {ChytPageList} from '../CliqueList/CliqueList';
import {ChytPageClique} from '../CliqueDetails/CliqueDetails';

export default function ChytPage() {
    return (
        <div className="elements-main-section">
            <ErrorBoundary>
                <Switch>
                    <Route path={`/:cluster/${Page.CHYT}/:alias`} component={ChytPageClique} />
                    <Route path={`/:cluster/${Page.CHYT}`} component={ChytPageList} />
                </Switch>
            </ErrorBoundary>
        </div>
    );
}
