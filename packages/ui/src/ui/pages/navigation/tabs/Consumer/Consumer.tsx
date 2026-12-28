import {connect} from 'react-redux';
import {
    cancelConsumerStatus,
    loadConsumerStatus,
} from '../../../../store/actions/navigation/tabs/consumer/status';
import {type RootState} from '../../../../store/reducers';
import {
    selectConsumerMode,
    selectOwner,
    selectPartitionCount,
    selectQueueAgentHost,
    selectReadDataWeightRate,
    selectReadRowCountRate,
    selectStatusError,
    selectStatusLoaded,
    selectStatusRequestError,
} from '../../../../store/selectors/navigation/tabs/consumer';

import {ConsumerBase} from './ConsumerBase';

function mapStateToProps(state: RootState) {
    return {
        owner: selectOwner(state),
        partitionCount: selectPartitionCount(state),
        queueAgentHost: selectQueueAgentHost(state),
        readDataWeightRate: selectReadDataWeightRate(state),
        readRowCountRate: selectReadRowCountRate(state),
        consumerMode: selectConsumerMode(state),
        statusError: selectStatusError(state),
        statusLoaded: selectStatusLoaded(state),
        statusRequestError: selectStatusRequestError(state),
    };
}

const mapDispatchToProps = {
    cancelConsumerStatus,
    loadConsumerStatus,
};

const Consumer = connect(mapStateToProps, mapDispatchToProps)(ConsumerBase);

export default Consumer;
