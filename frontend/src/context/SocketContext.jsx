import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { getAuthToken, safeParseUser } from '../utils/CommonUtils';

const SocketContext = createContext({
    socket: null,
    isConnected: false,
    reconnectSocket: () => {},
});

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [reconnectKey, setReconnectKey] = useState(0);

    useEffect(() => {
        const token = getAuthToken();
        const user = safeParseUser();

        if (!token || !user) {
            setSocket(null);
            setIsConnected(false);
            return undefined;
        }

        const host = (import.meta.env.VITE_BACKEND_URL || '').replace(/\/+$/, '');
        const socketInstance = io(host || undefined, {
            auth: { token },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
        });

        const onConnect = () => setIsConnected(true);
        const onDisconnect = () => setIsConnected(false);

        socketInstance.on('connect', onConnect);
        socketInstance.on('disconnect', onDisconnect);
        setSocket(socketInstance);

        return () => {
            socketInstance.off('connect', onConnect);
            socketInstance.off('disconnect', onDisconnect);
            socketInstance.disconnect();
        };
    }, [reconnectKey]);

    const reconnectSocket = () => setReconnectKey((k) => k + 1);

    return (
        <SocketContext.Provider value={{ socket, isConnected, reconnectSocket }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);
export default SocketContext;
