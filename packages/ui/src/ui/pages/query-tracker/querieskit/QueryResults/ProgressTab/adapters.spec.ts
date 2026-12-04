import {adaptGraph, adaptTimeline} from './adapters';
import {type RawAxis} from '../../../Plan/Timeline/utils';

function axis(overrides: Partial<RawAxis> = {}): RawAxis {
    return {
        id: 'operation',
        label: 'Map',
        level: 1,
        from: 1000,
        to: 4000,
        node: {id: 'operation', level: 1, type: 'op', progress: {state: 'Finished'}},
        status: 'Finished',
        isExpandable: false,
        events: [],
        ...overrides,
    };
}

describe('Progress adapters', () => {
    test('preserves graph identity, parallel edges, operation kind and job counts', () => {
        const graph = adaptGraph(
            [
                {id: 'input', level: 0, type: 'in', title: 'table'},
                {
                    id: 'map',
                    level: 1,
                    type: 'op',
                    title: 'YtMapReduce',
                    progress: {state: 'InProgress', total: 10, completed: 3, running: 2},
                },
                {id: 'output', level: 2, type: 'out'},
            ],
            [
                {from: 'input', to: 'map'},
                {from: 'input', to: 'map'},
            ],
        );
        expect(graph.nodes.map(({kind}) => kind)).toEqual(['input', 'operation', 'output']);
        expect(graph.nodes[1]).toMatchObject({
            id: 'map',
            operationType: 'map-reduce',
            status: 'running',
            progress: {total: 10, completed: 3, running: 2},
        });
        expect(graph.edges[0]).toMatchObject({source: 'input', target: 'map'});
        expect(graph.edges[0].id).not.toBe(graph.edges[1].id);
    });

    test('keeps waiting, failed and aborted states distinct from missing progress', () => {
        const graph = adaptGraph(
            [
                {id: 'waiting', level: 0, progress: {state: 'Started'}},
                {id: 'failed', level: 0, progress: {state: 'Failed'}},
                {id: 'aborted', level: 0, progress: {state: 'Aborted'}},
                {id: 'new', level: 0},
            ],
            [],
        );
        expect(graph.nodes.map(({status}) => status)).toEqual([
            'waiting',
            'failed',
            'aborted',
            'not-started',
        ]);
    });

    test('leaves running intervals open and keeps completed and unstarted rows distinct', () => {
        const items = adaptTimeline([
            axis({id: 'running', node: {id: 'running', level: 0, progress: {state: 'InProgress'}}}),
            axis(),
            axis({id: 'new', from: Infinity, to: 0}),
            axis({id: 'invalid', from: 4000, to: 1000}),
        ]);
        expect(items[0].interval).toEqual({start: 1000, end: undefined});
        expect(items[1].interval).toEqual({start: 1000, end: 4000});
        expect(items[2].interval).toBeUndefined();
        expect(items[3].interval).toBeUndefined();
        expect(items).toHaveLength(4);
    });
    test('omits the aggregate event, preserves stage boundaries and opens only the last running stage', () => {
        const event = (id: string, from: number, to: number) => ({
            id,
            from,
            to,
            name: id,
            axisId: 'operation',
            trackIndex: 0,
            renderType: 'operation',
            eventsCount: 1,
            colors: {},
            isExpanded: false,
        });
        const input = axis({
            node: {id: 'operation', level: 1, progress: {state: 'InProgress'}},
            events: [
                event('aggregate', 1000, 4000),
                event('init', 1000, 2000),
                event('run', 2000, 4000),
            ],
        });
        expect(adaptTimeline([input])[0].stages).toEqual([
            {id: 'init', label: 'init', interval: {start: 1000, end: 2000}},
            {id: 'run', label: 'run', interval: {start: 2000, end: undefined}},
        ]);
        expect(
            adaptTimeline([{...input, node: {...input.node, progress: {state: 'Finished'}}}])[0]
                .stages?.[1].interval,
        ).toEqual({start: 2000, end: 4000});
        expect(input.events[2].to).toBe(4000);
    });
});
