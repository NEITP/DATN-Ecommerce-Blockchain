import React from 'react';
import { useDispatch } from 'react-redux';
import { ChooseVoucherStart } from '../../action/ShopCartAction';
import './VoucherItemSmall.scss';

const logoVoucher = '/resources/img/logoVoucher.png';

function VoucherItemSmall(props) {
    const dispatch = useDispatch();

    const handleClickApplyVoucher = () => {
        if (props.data) {
            dispatch(ChooseVoucherStart(props.data));
        }
        props.closeModalFromVoucherItem?.();
    };

    return (
        <div className="box-voucher-small">
            <div className="content-left">
                <img src={logoVoucher} alt="Voucher" />
                <span>{props.name}</span>
            </div>
            <div className="border-center" />
            <div className="content-right">
                <div className="box-content-right">
                    <span className="name-voucher">Giảm {props.typeVoucher}</span>
                    {props.closeModalFromVoucherItem && (
                        <button
                            type="button"
                            style={{ cursor: 'pointer', border: 'none', background: 'transparent' }}
                            onClick={handleClickApplyVoucher}
                            className="use-voucher"
                        >
                            Dùng ngay
                        </button>
                    )}
                    <span className="max-value-voucher">Giảm tối đa {props.maxValue}</span>
                    <div className="box-percent">
                        <div className="wrap-percent">
                            <div style={{ width: `${props.usedAmount || 0}%` }} className="percent" />
                        </div>
                        <span className="used-percent">Đã dùng {props.usedAmount || 0}%</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default VoucherItemSmall;
