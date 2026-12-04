import axios from 'axios';

import {chytApiAction, dqApiAction} from '../../../utils/strawberryControllerApi';
import {loadCreationOptions} from './creation-options-api';

jest.mock('../../../utils/strawberryControllerApi', () => ({
    chytApiAction: jest.fn(),
    dqApiAction: jest.fn(),
}));
const api = jest.mocked(chytApiAction);

beforeEach(() => jest.resetAllMocks());

it('requests controller defaults without alias and preserves configured values', async () => {
    const cancelToken = axios.CancelToken.source().token;
    api.mockResolvedValueOnce({commands: [{name: 'describe_default_options'}], clusters: []});
    api.mockResolvedValueOnce({
        result: [
            {
                title: 'Resources',
                hidden: false,
                options: [
                    {
                        name: 'instance_count',
                        type: 'int64',
                        default_value: 3,
                        min_value: 1,
                        max_value: 20,
                    },
                    {name: 'instance_cpu', type: 'int64', default_value: 12},
                    {
                        name: 'instance_total_memory',
                        type: 'byte_count',
                        default_value: 48 * 1024 ** 3,
                    },
                ],
            },
        ],
    });
    const options = await loadCreationOptions('test-cluster', true, cancelToken, 'chyt');
    expect(api).toHaveBeenCalledWith(
        'describe_default_options',
        'test-cluster',
        {},
        {
            isAdmin: true,
            cancelToken,
            skipErrorToast: true,
        },
    );
    expect(options).toMatchObject({
        resources: {
            instanceCount: {default_value: 3},
            instanceCpu: {default_value: 12},
            instanceMemory: {default_value: 48 * 1024 ** 3},
        },
    });
});

it('does not request creation options when describe does not advertise the command', async () => {
    api.mockResolvedValueOnce({commands: [{name: 'describe_options'}], clusters: []});
    await expect(
        loadCreationOptions('old-cluster', false, axios.CancelToken.source().token, 'chyt'),
    ).resolves.toEqual({});
    expect(api).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[0][0]).toBe('describe');
});

it('propagates request errors', async () => {
    const error = new Error('Controller request failed');
    api.mockRejectedValueOnce(error);
    await expect(
        loadCreationOptions('test-cluster', false, axios.CancelToken.source().token, 'chyt'),
    ).rejects.toBe(error);
});

it('propagates request cancellation', async () => {
    const source = axios.CancelToken.source();
    source.cancel();
    api.mockRejectedValue(source.token.reason);
    await expect(loadCreationOptions('test-cluster', false, source.token, 'chyt')).rejects.toBe(
        source.token.reason,
    );
});

it('loads DQ resource descriptors from the DQ controller', async () => {
    jest.mocked(dqApiAction).mockResolvedValueOnce({
        commands: [{name: 'describe_default_options'}],
        clusters: [],
    });
    jest.mocked(dqApiAction).mockResolvedValueOnce({
        result: [
            {
                title: 'Resources',
                hidden: false,
                options: [
                    {name: 'instance_count', type: 'int64', default_value: 2},
                    {name: 'cpu_limit', type: 'int64', default_value: 4},
                    {name: 'memory_limit', type: 'byte_count', default_value: 1024},
                ],
            },
        ],
    });
    const options = await loadCreationOptions(
        'test',
        false,
        axios.CancelToken.source().token,
        'dq',
    );
    expect(options.resources).toMatchObject({
        instanceCpu: {name: 'cpu_limit'},
        instanceMemory: {name: 'memory_limit'},
    });
    expect(chytApiAction).not.toHaveBeenCalled();
});
