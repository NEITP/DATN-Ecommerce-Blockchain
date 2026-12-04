import { useEffect, useState } from 'react';
import { getAllCodeService } from '../../services/userService';

const useFetchAllcode = (type) => {
    const [data, setData] = useState([]);

    useEffect(() => {
        if (!type) return undefined;
        let isMounted = true;
        const fetchData = async () => {
            try {
                const arrData = await getAllCodeService(type);
                if (isMounted && arrData && arrData.errCode === 0) {
                    setData(arrData.data || []);
                }
            } catch (error) {
                console.error('useFetchAllcode error:', error);
            }
        };
        fetchData();
        return () => {
            isMounted = false;
        };
    }, [type]);

    return { data };
};

export { useFetchAllcode };
