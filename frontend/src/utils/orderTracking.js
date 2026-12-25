export const ORDER_MILESTONES = [
    { code: 'S3', label: 'Đặt hàng', icon: 'fa-receipt' },
    { code: 'S4', label: 'Đã xác nhận', icon: 'fa-clipboard-check' },
    { code: 'S5', label: 'Đang giao', icon: 'fa-truck' },
    { code: 'S6', label: 'Đã giao', icon: 'fa-box-open' },
];

export const TERMINAL_MILESTONES = {
    S7: { code: 'S7', label: 'Đã hủy', icon: 'fa-times-circle', state: 'cancelled' },
    S8: { code: 'S8', label: 'Hoàn trả', icon: 'fa-undo-alt', state: 'returned' },
};

export const ORDER_FILTER_TABS = [
    { code: 'ALL', label: 'Tất cả' },
    { code: 'S3', label: 'Chờ xác nhận' },
    { code: 'S4', label: 'Đã xác nhận' },
    { code: 'S5', label: 'Đang giao' },
    { code: 'S6', label: 'Đã giao' },
    { code: 'S7', label: 'Đã hủy' },
];

export function buildOrderTimelineSteps(order = {}) {
    const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
    const timestamps = new Map();
    for (const item of history) {
        if (item?.statusId && !timestamps.has(item.statusId)) {
            timestamps.set(item.statusId, item.createdAt || null);
        }
    }

    const currentStatus = order.statusId || history.at(-1)?.statusId || 'S3';
    if (!timestamps.has('S3') && order.createdAt) {
        timestamps.set('S3', order.createdAt);
    }
    if (!timestamps.has(currentStatus) && (order.updatedAt || order.createdAt)) {
        timestamps.set(currentStatus, order.updatedAt || order.createdAt);
    }

    if (TERMINAL_MILESTONES[currentStatus]) {
        const terminal = TERMINAL_MILESTONES[currentStatus];
        const visited = ORDER_MILESTONES.filter((step) => timestamps.has(step.code));
        const priorSteps = visited.length ? visited : [ORDER_MILESTONES[0]];
        return [
            ...priorSteps.map((step) => ({
                ...step,
                state: 'done',
                timestamp: timestamps.get(step.code) || null,
            })),
            {
                ...terminal,
                timestamp: timestamps.get(currentStatus) || order.updatedAt || order.createdAt || null,
            },
        ];
    }

    const currentIdx = Math.max(
        0,
        ORDER_MILESTONES.findIndex((step) => step.code === currentStatus)
    );

    return ORDER_MILESTONES.map((step, idx) => {
        let state = 'pending';
        if (currentStatus === 'S6' || idx < currentIdx) {
            state = 'done';
        } else if (idx === currentIdx) {
            state = 'active';
        }
        return {
            ...step,
            state,
            timestamp: idx <= currentIdx ? timestamps.get(step.code) || null : null,
        };
    });
}
