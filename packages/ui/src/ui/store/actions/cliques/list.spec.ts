import {type RootState} from '../../reducers';
import {CLIQUE_LIST} from '../../../constants/clique-page';
import {type StrawberryListResponse, chytApiAction} from '../../../utils/strawberryControllerApi';
import {cliqueLoadList} from './list';

jest.mock('../../../utils/strawberryControllerApi', () => ({chytApiAction: jest.fn()}));
jest.mock('../../selectors/global', () => ({
    selectCluster: (state: RootState) => state.global.cluster,
}));
jest.mock('../../selectors/global/is-developer', () => ({selectIsAdmin: () => false}));
jest.mock('../../selectors/cliques', () => ({
    selectCliqueListVisibleColumns: () => ['total_cpu', 'total_memory'],
}));
jest.mock('../settings', () => ({setSettingByKey: jest.fn()}));

function makeState(cluster: string) {
    return {global: {cluster}} as RootState;
}

it('keeps CHYT resource attributes and response values unchanged', async () => {
    const item = {
        $value: 'analytics',
        $attributes: {total_cpu: 12, total_memory: 1024, pool: 'research', health: 'good' as const},
    };
    jest.mocked(chytApiAction).mockResolvedValue({result: [item]});
    const dispatch = jest.fn();
    await cliqueLoadList('alpha')(dispatch, () => makeState('alpha'), undefined);

    expect(chytApiAction).toHaveBeenCalledWith(
        'list',
        'alpha',
        {attributes: ['yt_operation_id', 'creator', 'state', 'total_cpu', 'total_memory', 'pool']},
        expect.objectContaining({isAdmin: false}),
    );
    expect(dispatch).toHaveBeenLastCalledWith({
        type: CLIQUE_LIST.SUCCESS,
        cliqueFamily: 'chyt',
        data: {data: {items: [{alias: 'analytics', ...item.$attributes}]}},
    });
});

it('does not replace the new cluster list with a late response from the old cluster', async () => {
    let resolveFirst!: (response: StrawberryListResponse) => void;
    jest.mocked(chytApiAction).mockImplementationOnce(
        () =>
            new Promise<StrawberryListResponse>((resolve) => {
                resolveFirst = resolve;
            }),
    );
    jest.mocked(chytApiAction).mockResolvedValueOnce({result: [{$value: 'new-clique'}]});
    let current = makeState('alpha');
    const dispatch = jest.fn();
    const first = cliqueLoadList('alpha')(dispatch, () => current, undefined);
    current = makeState('beta');
    await cliqueLoadList('beta')(dispatch, () => current, undefined);
    resolveFirst({result: [{$value: 'old-clique'}]});
    await first;

    const successes = dispatch.mock.calls.filter(([action]) => action.type === CLIQUE_LIST.SUCCESS);
    expect(successes).toEqual([
        [
            {
                type: CLIQUE_LIST.SUCCESS,
                cliqueFamily: 'chyt',
                data: {data: {items: [{alias: 'new-clique'}]}},
            },
        ],
    ]);
});
