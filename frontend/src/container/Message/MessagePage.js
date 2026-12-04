import React, { useEffect, useState, useCallback } from 'react';
import ChatWindow from './ChatWindow';
import MessageDisscution from './MessageDisscution';
import './MessagePage.scss';
import { createNewRoom, listRoomOfUser } from '../../services/messageService';
import { safeParseUser } from '../../utils/CommonUtils';
import { useSocket } from '../../context/SocketContext';

function MessagePage() {
    const [dataRoom, setDataRoom] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState('');
    const [dataUser, setDataUser] = useState(null);
    const { socket } = useSocket();

    const fetchListRoom = useCallback(async (userId) => {
        if (!userId) return;
        const res = await listRoomOfUser(userId);
        if (res && res.errCode === 0 && Array.isArray(res.data)) {
            setDataRoom(res.data);
        }
    }, []);

    useEffect(() => {
        const userData = safeParseUser();
        setDataUser(userData);
        if (!userData?.id) return;

        const initRooms = async () => {
            const res = await createNewRoom({ userId1: userData.id });
            if (res && (res.errCode === 0 || res.errCode === 2)) {
                await fetchListRoom(userData.id);
            } else {
                await fetchListRoom(userData.id);
            }
        };
        initRooms();
    }, [fetchListRoom]);

    useEffect(() => {
        if (!socket || !dataUser?.id) return undefined;

        const handleRefresh = () => {
            fetchListRoom(dataUser.id);
        };

        socket.on('sendDataServer', handleRefresh);
        socket.on('loadRoomServer', handleRefresh);

        return () => {
            socket.off('sendDataServer', handleRefresh);
            socket.off('loadRoomServer', handleRefresh);
        };
    }, [socket, dataUser?.id, fetchListRoom]);

    const handleClickRoom = (roomId) => {
        if (socket) {
            socket.emit('joinRoom', roomId);
            socket.emit('loadRoomClient');
        }
        setSelectedRoom(roomId);
    };

    return (
        <div className="container my-4">
            <div className="ks-page-content">
                <div className="ks-page-content-body">
                    <div
                        className="ks-messenger d-flex flex-column flex-md-row border rounded bg-white shadow-sm"
                        style={{ minHeight: '560px' }}
                    >
                        <MessageDisscution
                            userId={dataUser?.id}
                            isAdmin={false}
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
                                    <div className="title">Chọn một cuộc trò chuyện để bắt đầu</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default MessagePage;
