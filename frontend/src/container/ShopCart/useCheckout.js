import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { ChooseVoucherStart } from '../../action/ShopCartAction';
import { getAllTypeShip } from '../../services/adminService';
import { calculateCheckoutEstimate, isVoucherEligible } from '../../utils/CommonUtils';

export default function useCheckout() {
    const dispatch = useDispatch();
    const [typeShip, setTypeShip] = useState([]);
    const { listCartItem: dataCart, dataVoucher, dataTypeShip } = useSelector(state => state.shopcart);

    useEffect(() => {
        let active = true;
        getAllTypeShip().then(res => {
            if (!active) return;
            if (res?.errCode === 0 && Array.isArray(res.data)) {
                setTypeShip(res.data);
            } else {
                toast.error('Không tải được danh sách đơn vị vận chuyển');
            }
        });
        return () => { active = false; };
    }, []);

    // Use the current rate, even if the selected method changed since the cart page.
    const selectedShip = dataCart.length ? typeShip.find(item => item.id === dataTypeShip?.id) : undefined;
    const estimate = calculateCheckoutEstimate(dataCart, selectedShip?.price, dataVoucher);
    const voucherInvalid = Boolean(dataVoucher?.voucherData) &&
        (!dataCart.length || !isVoucherEligible(dataVoucher.voucherData, estimate.subtotal));
    useEffect(() => {
        if (voucherInvalid) {
            dispatch(ChooseVoucherStart(null));
            toast.warning('Đã bỏ mã giảm giá vì đơn hàng không còn đủ điều kiện');
        }
    }, [dispatch, voucherInvalid]);

    return { dataCart, dataVoucher, typeShip, selectedShip, estimate };
}
