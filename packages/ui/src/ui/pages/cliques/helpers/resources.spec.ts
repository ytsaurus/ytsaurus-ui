import {withTotalResources} from './resources';

it('normalizes DQ per-instance resources to totals', () => {
    expect(
        withTotalResources({instance_count: 3, cpu_limit: 6, memory_limit: 8 * 1024 ** 3}),
    ).toMatchObject({total_cpu: 18, total_memory: 24 * 1024 ** 3});
});
it('retains controller-provided CHYT totals including zero', () => {
    expect(
        withTotalResources({instance_count: 3, cpu_limit: 6, total_cpu: 0, total_memory: 7}),
    ).toMatchObject({total_cpu: 0, total_memory: 7});
});
it('does not display a fabricated total when instance count is missing', () => {
    expect(withTotalResources({cpu_limit: 6}).total_cpu).toBeUndefined();
});
