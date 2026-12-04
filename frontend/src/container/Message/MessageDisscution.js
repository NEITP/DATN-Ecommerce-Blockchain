import React, { useMemo, useState } from 'react';
import moment from 'moment';
import { resolveAvatarUrl } from '../../utils/CommonUtils';

function MessageDisscution({ data = [], isAdmin = false, userId, selectedRoom, handleClickRoom }) {
    const [textSearch, setTextSearch] = useState('');

    const filteredRooms = useMemo(() => {
        const list = Array.isArray(data) ? [...data] : [];
        list.sort((a, b) => {
            const count1 = (a.messageData || []).filter((m) => m.unRead === 1).length;
            const count2 = (b.messageData || []).filter((m) => m.unRead === 1).length;
            return count2 - count1;
        });

        const keyword = textSearch.trim().toLowerCase();
        if (!keyword) return list;

        return list.filter((item) => {
            const peer = isAdmin ? item.userOneData : item.userTwoData;
            const name = `${peer?.firstName || ''} ${peer?.lastName || ''}`.trim().toLowerCase();
            return name.includes(keyword);
        });
    }, [data, isAdmin, textSearch]);

    return (
        <div
            className="ks-discussions border-end"
            style={{ width: '100%', maxWidth: '320px', flexShrink: 0 }}
        >
            <div className="ks-search p-3 border-bottom">
                <input
                    onChange={(e) => setTextSearch(e.target.value)}
                    value={textSearch}
                    type="text"
                    className="form-control"
                    placeholder="Tìm kiếm theo tên..."
                />
            </div>
            <div
                className="ks-body"
                style={{ height: '480px', overflowY: 'auto', padding: 0, width: '100%' }}
            >
                <ul className="ks-items list-unstyled m-0">
                    {filteredRooms.length > 0 ? (
                        filteredRooms.map((item) => {
                            const peer = (isAdmin ? item.userOneData : item.userTwoData) || {};
                            const msgs = Array.isArray(item.messageData) ? item.messageData : [];
                            const unreadCount = msgs.filter(
                                (el) => el.unRead === 1 && Number(el.userId) !== Number(userId)
                            ).length;
                            const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
                            const displayName =
                                `${peer.firstName || ''} ${peer.lastName || ''}`.trim() || 'Khách hàng';
                            const isActive = item.id === selectedRoom;

                            return (
                                <li
                                    key={item.id}
                                    onClick={() => handleClickRoom(item.id)}
                                    className={`ks-item p-3 border-bottom ${isActive ? 'bg-light' : ''}`}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="ks-avatar position-relative">
                                            <img
                                                src={resolveAvatarUrl(peer.image)}
                                                width={38}
                                                height={38}
                                                className="rounded-circle"
                                                style={{ objectFit: 'cover' }}
                                                alt={displayName}
                                            />
                                            {unreadCount > 0 && (
                                                <span className="badge badge-pill badge-danger position-absolute top-0 start-100 translate-middle">
                                                    {unreadCount}
                                                </span>
                                            )}
                                        </span>
                                        <div className="ks-body flex-grow-1 overflow-hidden">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <span className="fw-semibold text-truncate">{displayName}</span>
                                                <span className="small text-muted ms-2">
                                                    {lastMsg?.createdAt ? moment(lastMsg.createdAt).fromNow() : ''}
                                                </span>
                                            </div>
                                            <div className="small text-muted text-truncate">
                                                {lastMsg ? lastMsg.text : 'Chưa có tin nhắn'}
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })
                    ) : (
                        <li className="p-3 text-center text-muted small">Không có phòng chat nào</li>
                    )}
                </ul>
            </div>
        </div>
    );
}

export default MessageDisscution;
