import React from 'react';
import CommonUtils from '../../utils/CommonUtils';
import './VoucherItem.scss';

const logoVoucher = '/resources/img/logoVoucher.png';

function VoucherItem(props) {
    return (
        <div>
            <div style={{ width: props.width, height: props.height }} className="box-voucher">
                <div className="content-left">
                    <img src={logoVoucher} alt="Logo Voucher" />
                    <span>{props.name}</span>
                </div>
                <div className="border-center" />
                <div className="content-right">
                    <div className="box-content-right">
                        <span className="name-voucher">Giảm {props.typeVoucher}</span>
                        <span className="max-value-voucher">
                            Giảm tối đa {CommonUtils.formatter.format(props.maxValue || 0)}
                        </span>
                        <div className="box-percent">
                            <div className="wrap-percent">
                                <div style={{ width: `${props.widthPercent || 0}%` }} className="percent" />
                            </div>
                            <span className="used-percent">Đã dùng {props.usedAmount || 0}%</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => props.sendDataFromVoucherItem?.(props.id)}
                            className="btn-voucher"
                        >
                            Lưu
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default VoucherItem;
