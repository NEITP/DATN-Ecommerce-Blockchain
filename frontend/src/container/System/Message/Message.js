import React, { useEffect, useState, useCallback } from 'react';
import { listRoomOfAdmin } from '../../../services/messageService';
import { safeParseUser } from '../../../utils/CommonUtils';
import { useSocket } from '../../../context/SocketContext';
import MessageDisscution from '../../Message/MessageDisscution';
import ChatWindow from '../../Message/ChatWindow';

const Message = () => {
    const [dataUser, setDataUser] = useState(null);
    const [dataRoom, setDataRoom] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState('');
    const { socket } = useSocket();

    const fetchListRoom = useCallback(async () => {
        const res = await listRoomOfAdmin();
        if (res && res.errCode === 0 && Array.isArray(res.data)) {
            setDataRoom(res.data);
        }
    }, []);

    // Fetch rooms immediately on mount (fixes legacy bug where admin chat list was empty!)
    useEffect(() => {
        setDataUser(safeParseUser());
        fetchListRoom();
    }, [fetchListRoom]);

    useEffect(() => {
        if (!socket) return undefined;

        const handleRefresh = () => {
            fetchListRoom();
        };

        socket.on('sendDataServer', handleRefresh);
        socket.on('loadRoomServer', handleRefresh);

        return () => {
            socket.off('sendDataServer', handleRefresh);
            socket.off('loadRoomServer', handleRefresh);
        };
    }, [socket, fetchListRoom]);

    const handleClickRoom = (roomId) => {
        if (socket) {
            socket.emit('joinRoom', roomId);
            socket.emit('loadRoomClient');
        }
        setSelectedRoom(roomId);
    };

    return (
        <div className="container-fluid px-4 py-3">
            <h1 className="mt-2 mb-3">Quản lý tin nhắn khách hàng</h1>
            <div className="ks-page-content">
                <div className="ks-page-content-body">
                    <div
                        className="ks-messenger d-flex flex-column flex-md-row border rounded bg-white shadow-sm"
                        style={{ minHeight: '560px' }}
                    >
                        <MessageDisscution
                            userId={dataUser?.id}
                            isAdmin={true}
                            selectedRoom={selectedRoom}
                            handleClickRoom={handleClickRoom}
                            data={dataRoom}
                        />
                        {selectedRoom ? (
                            <ChatWindow userId={dataUser?.id} roomId={selectedRoom} />
                        ) : (
                            <div className="flex-grow-1 d-flex align-items-center justify-content-center p-4 text-muted">
                                <div className="text-center">
                                    <i className="far fa-comments fa-3x mb-3" />
                                    <div className="title">Chưa chọn phòng hội thoại</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Message;
