import {type RootState} from '../../reducers';
import {chytApiAction} from '../../../utils/strawberryControllerApi';
import {chytCliqueCreate} from './create';

jest.mock('../../../utils/strawberryControllerApi', () => ({chytApiAction: jest.fn()}));
jest.mock('../../../utils/cancel-helper', () => ({
    __esModule: true,
    default: jest.fn(),
    isCancelled: jest.fn(),
}));
jest.mock('../../selectors/global', () => ({selectCluster: () => 'test-cluster'}));
jest.mock('../../selectors/global/is-developer', () => ({selectIsAdmin: () => false}));
jest.mock('../../selectors/cliques', () => ({selectCliqueListVisibleColumns: () => []}));
jest.mock('../settings', () => ({setSettingByKey: jest.fn()}));
jest.mock('../cliques/i18n', () => ({__esModule: true, default: () => 'Clique created'}));

describe('create CHYT clique resources', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(chytApiAction).mockResolvedValue(undefined);
    });

    it.each([
        {instance_cpu: 8, instance_total_memory: 32 * 1024 ** 3},
        {instance_cpu: undefined, instance_total_memory: undefined},
    ])('sends only explicitly selected resources: %p', async (resources) => {
        await chytCliqueCreate({
            alias: 'test-clique',
            instance_count: 3,
            pool: 'test-pool',
            runAfterCreation: true,
            ...resources,
        })(jest.fn(), () => ({global: {}}) as RootState, undefined);

        const speclet = jest.mocked(chytApiAction).mock.calls[0][2] as {
            speclet_options: Record<string, unknown>;
        };
        for (const key of ['instance_cpu', 'instance_total_memory'] as const) {
            if (resources[key] === undefined) {
                expect(speclet.speclet_options).not.toHaveProperty(key);
            } else {
                expect(speclet.speclet_options[key]).toBe(resources[key]);
            }
        }
    });
});

it.each([
    {pool: 'test-pool', runAfterCreation: true, active: true},
    {pool: 'test-pool', runAfterCreation: false, active: false},
    {pool: '', runAfterCreation: true, active: false},
])('preserves CHYT start behavior: %p', async ({pool, runAfterCreation, active}) => {
    jest.mocked(chytApiAction).mockResolvedValue(undefined);
    await chytCliqueCreate({
        cluster: 'route-cluster',
        alias: 'test-clique',
        instance_count: 2,
        pool,
        runAfterCreation,
    })(jest.fn(), () => ({global: {}}) as RootState, undefined);

    expect(chytApiAction).toHaveBeenCalledWith(
        'create',
        'route-cluster',
        {
            alias: 'test-clique',
            speclet_options: {
                active,
                instance_count: 2,
                ...(pool ? {pool} : {}),
            },
        },
        expect.objectContaining({isAdmin: false}),
    );
});
