import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOrderTimelineSteps, ORDER_FILTER_TABS } from '../src/utils/orderTracking.js';

test('normal progression marks visited steps done, current active, and remaining pending with timestamps', () => {
    const steps = buildOrderTimelineSteps({
        statusId: 'S5',
        createdAt: '2026-12-20T08:00:00Z',
        statusHistory: [
            { statusId: 'S3', createdAt: '2026-12-20T08:00:00Z' },
            { statusId: 'S4', createdAt: '2026-12-20T10:00:00Z' },
            { statusId: 'S5', createdAt: '2026-12-21T09:00:00Z' },
        ],
    });

    assert.deepEqual(steps.map((s) => [s.code, s.state]), [
        ['S3', 'done'],
        ['S4', 'done'],
        ['S5', 'active'],
        ['S6', 'pending'],
    ]);
    assert.equal(steps[0].timestamp, '2026-12-20T08:00:00Z');
    assert.equal(steps[2].timestamp, '2026-12-21T09:00:00Z');
    assert.equal(steps[3].timestamp, null);
});

test('delivered order marks all four milestones done', () => {
    const steps = buildOrderTimelineSteps({
        statusId: 'S6',
        statusHistory: [
            { statusId: 'S3', createdAt: '2026-12-20T08:00:00Z' },
            { statusId: 'S4', createdAt: '2026-12-20T09:00:00Z' },
            { statusId: 'S5', createdAt: '2026-12-21T08:00:00Z' },
            { statusId: 'S6', createdAt: '2026-12-22T14:30:00Z' },
        ],
    });
    assert.deepEqual(steps.map((s) => s.state), ['done', 'done', 'done', 'done']);
    assert.equal(steps[3].timestamp, '2026-12-22T14:30:00Z');
});

test('cancelled order preserves prior milestones and appends cancelled terminal state', () => {
    const steps = buildOrderTimelineSteps({
        statusId: 'S7',
        statusHistory: [
            { statusId: 'S3', createdAt: '2026-12-20T08:00:00Z' },
            { statusId: 'S7', createdAt: '2026-12-20T08:30:00Z' },
        ],
    });
    assert.deepEqual(steps.map((s) => [s.code, s.state]), [
        ['S3', 'done'],
        ['S7', 'cancelled'],
    ]);
    assert.equal(steps[1].timestamp, '2026-12-20T08:30:00Z');
});

test('returned order shows completed delivery path followed by returned milestone', () => {
    const steps = buildOrderTimelineSteps({
        statusId: 'S8',
        statusHistory: [
            { statusId: 'S3', createdAt: '2026-12-20T08:00:00Z' },
            { statusId: 'S6', createdAt: '2026-12-22T10:00:00Z' },
            { statusId: 'S8', createdAt: '2026-12-23T11:00:00Z' },
        ],
    });
    assert.equal(steps.at(-1).code, 'S8');
    assert.equal(steps.at(-1).state, 'returned');
});

test('orders without statusHistory fall back gracefully to current statusId and timestamps', () => {
    const steps = buildOrderTimelineSteps({
        statusId: 'S4',
        createdAt: '2026-12-20T08:00:00Z',
        updatedAt: '2026-12-20T12:00:00Z',
    });
    assert.deepEqual(steps.map((s) => [s.code, s.state]), [
        ['S3', 'done'],
        ['S4', 'active'],
        ['S5', 'pending'],
        ['S6', 'pending'],
    ]);
    assert.equal(steps[0].timestamp, '2026-12-20T08:00:00Z');
    assert.equal(steps[1].timestamp, '2026-12-20T12:00:00Z');
    assert.ok(ORDER_FILTER_TABS.some((tab) => tab.code === 'ALL'));
});
