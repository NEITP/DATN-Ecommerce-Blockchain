import React, { useEffect, useState } from 'react';
import { getAuditOverview, getOrderTimeline } from '../../../services/blockchainService';
import './AuditDashboard.scss';

const labels = { S3: 'Chờ xác nhận', S4: 'Đã xác nhận', S5: 'Đang giao hàng', S6: 'Đã giao hàng', S7: 'Đã hủy', S8: 'Hoàn trả' };
const sync = { PENDING: 'Chờ ghi', FAILED: 'Lỗi', SYNCED: 'Đã ghi' };
const number = n => n == null ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

function useLiveData(read, key, refresh) {
    const [state, setState] = useState({});
    useEffect(() => {
        let stopped = false;
        let timer;
        async function poll() {
            if (!document.hidden) {
                const response = await read(key);
                if (stopped) return;
                setState({ key, data: response.errCode === 0 ? response.data : null });
            }
            if (!stopped) timer = setTimeout(poll, 5000);
        }
        poll();
        return () => { stopped = true; clearTimeout(timer); };
    }, [read, key, refresh]);
    return key === state.key ? state.data : undefined;
}

export function OrderTimeline({ orderId, refresh, onVerify }) {
    const rows = useLiveData(getOrderTimeline, orderId, refresh);
    return (
        <section className="audit-trail">
            <h2>Lịch sử đơn #{orderId}</h2>
            {!rows?.length && <p>{rows === undefined ? 'Đang tải…' : rows === null ? 'Không tải được lịch sử.' : 'Chưa có bản ghi.'}</p>}
            <ol>
                {rows?.map(row => (
                    <li key={row.id}>
                        <time>{new Date(row.createdAt).toLocaleString('vi-VN')}</time>
                        <strong>{labels[row.statusId] || 'Thay đổi đơn'}</strong>
                        <span>{row.paymentStatus} · {sync[row.syncStatus]}</span>
                        {row.blockNumber != null && <span title={row.txHash}>Khối #{row.blockNumber}</span>}
                        {onVerify && <button type="button" onClick={() => onVerify(row.id)}>Kiểm tra #{row.id}</button>}
                    </li>
                ))}
            </ol>
        </section>
    );
}

export default function AuditDashboard({ refresh, onVerify }) {
    const data = useLiveData(getAuditOverview, 'overview', refresh);
    const [orderId, setOrderId] = useState('');
    const fee = data?.feeWei == null ? '—' : Number(data.feeWei / 1e18).toLocaleString('vi-VN', { maximumSignificantDigits: 6 });
    return (
        <div className="audit-live">
            {data ? <>
                <div className="audit-network">
                    <strong className={data.connected ? 'is-online' : ''}>
                        {data.connected ? 'Đã kết nối · Chain ' + data.chainId + ' · Khối #' + data.blockNumber :
                            data.enabled ? 'Mất kết nối · Hệ thống sẽ thử lại' : 'Đã tắt đồng bộ'}
                    </strong>
                    <small>Tự làm mới sau 5 giây</small>
                </div>
                <dl>{[
                    ['Đã ghi', data.synced], ['Đang chờ', data.pending], ['Lỗi', data.failed],
                    ['Bản ghi trong 60 giây', data.lastMinute], ['Chờ trung bình (giây)', data.avgSeconds],
                    ['Tổng gas', data.gasUsed], ['Phí mạng (ETH)', fee, true],
                ].map(([title, value, formatted]) => <div key={title}><dt>{title}</dt><dd>{formatted ? value : number(value)}</dd></div>)}</dl>
                <small>Gas và phí tính trên {data.measuredTransactions} giao dịch có số liệu. Mỗi lô chỉ tính một lần.</small>
            </> : <p>{data === null ? 'Không tải được số liệu. Đang thử lại…' : 'Đang tải số liệu…'}</p>}
            <form onSubmit={event => { event.preventDefault(); setOrderId(event.target.elements.order.value); }}>
                <label htmlFor="audit-order">Tra cứu theo mã đơn</label>
                <input required type="number" min="1" step="1" id="audit-order" name="order" placeholder="Ví dụ 125" />
                <button type="submit">Xem lịch sử</button>
            </form>
            {orderId && <OrderTimeline orderId={orderId} refresh={refresh} onVerify={onVerify} />}
        </div>
    );
}
