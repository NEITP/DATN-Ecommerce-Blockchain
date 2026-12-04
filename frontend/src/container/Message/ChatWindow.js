import React, { useEffect, useState, useRef, useCallback } from 'react';
import moment from 'moment';
import { loadMessage } from '../../services/messageService';
import { resolveAvatarUrl, safeParseUser } from '../../utils/CommonUtils';
import { useSocket } from '../../context/SocketContext';

function ChatWindow({ roomId, userId }) {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [user, setUser] = useState(null);
    const chatBoxRef = useRef(null);
    const { socket } = useSocket();

    const scrollToBottom = () => {
        if (chatBoxRef.current) {
            chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
        }
    };

    const fetchMessages = useCallback(async () => {
        if (!roomId) return;
        const res = await loadMessage(roomId, userId);
        if (res && res.errCode === 0 && Array.isArray(res.data)) {
            setMessages(res.data);
            setTimeout(scrollToBottom, 50);
        }
    }, [roomId, userId]);

    useEffect(() => {
        setUser(safeParseUser());
    }, []);

    useEffect(() => {
        if (!roomId) return undefined;
        fetchMessages();

        if (socket) {
            socket.emit('joinRoom', roomId);
            const onNewMessage = () => {
                fetchMessages();
            };
            socket.on('sendDataServer', onNewMessage);
            return () => {
                socket.off('sendDataServer', onNewMessage);
            };
        }
        return undefined;
    }, [roomId, socket, fetchMessages]);

    const handleSendMessage = () => {
        const trimmed = message.trim();
        if (!trimmed || !roomId) return;

        const senderId = userId || user?.id;
        if (!senderId) return;

        if (socket) {
            socket.emit('sendDataClient', {
                text: trimmed,
                userId: senderId,
                roomId,
            });
            setMessage('');
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    return (
        <div
            className="ks-messages ks-messenger__messages flex-grow-1 d-flex flex-column"
            style={{ minWidth: 0, width: '100%' }}
        >
            <div className="ks-header d-flex justify-content-between align-items-center p-3 border-bottom">
                <div className="ks-description">
                    <div className="ks-name fw-bold">Hỗ trợ khách hàng — Phòng #{roomId}</div>
                    <div className="ks-amount small text-muted">Trò chuyện trực tuyến</div>
                </div>
            </div>

            <div className="ks-body flex-grow-1" style={{ height: '420px', overflow: 'hidden', width: '100%' }}>
                <ul
                    ref={chatBoxRef}
                    id="box-chat"
                    className="ks-items list-unstyled m-0 p-3"
                    style={{ overflowY: 'auto', height: '100%', width: '100%' }}
                >
                    {messages.length > 0 ? (
                        messages.map((item, index) => {
                            const sender = item.userData || {};
                            const isMine = Number(sender.id || item.userId) === Number(userId || user?.id);
                            const displayName =
                                `${sender.firstName || ''} ${sender.lastName || ''}`.trim() || 'Người dùng';
                            return (
                                <li
                                    key={item.id || index}
                                    className={isMine ? 'ks-item ks-from mb-3' : 'ks-item ks-self mb-3'}
                                >
                                    <span className="ks-avatar">
                                        <img
                                            src={resolveAvatarUrl(sender.image)}
                                            width={36}
                                            height={36}
                                            className="rounded-circle"
                                            style={{ objectFit: 'cover' }}
                                            alt={displayName}
                                        />
                                    </span>
                                    <div className="ks-body">
                                        <div className="ks-header d-flex justify-content-between gap-2">
                                            <span className="ks-name fw-semibold">{displayName}</span>
                                            <span className="ks-datetime small text-muted">
                                                {item.createdAt ? moment(item.createdAt).fromNow() : ''}
                                            </span>
                                        </div>
                                        <div className="ks-message">{item.text}</div>
                                    </div>
                                </li>
                            );
                        })
                    ) : (
                        <li className="text-center text-muted py-5">Chưa có tin nhắn nào trong phòng này.</li>
                    )}
                </ul>
            </div>

            <div className="ks-footer d-flex gap-2 p-3 border-top bg-light">
                <textarea
                    rows={2}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    value={message}
                    className="form-control"
                    placeholder="Nhập tin nhắn... (Enter để gửi)"
                />
                <div className="ks-controls d-flex align-items-end">
                    <button
                        type="button"
                        onClick={handleSendMessage}
                        disabled={!message.trim()}
                        className="btn btn-primary px-4"
                    >
                        Gửi
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ChatWindow;
