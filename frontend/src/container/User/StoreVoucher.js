import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import moment from 'moment';
import './StoreVoucher.scss';
import VoucherItemSmall from './VoucherItemSmall';
import { getAllVoucherByUserIdService } from '../../services/voucherService';
import { PAGINATION } from '../../utils/constant';
import CommonUtils from '../../utils/CommonUtils';

const isActiveVoucher = (voucher) => {
    if (!voucher || !voucher.typeVoucherOfVoucherData) return false;
    const today = moment().startOf('day').valueOf();
    const fromDay = moment(Number(voucher.fromDate)).startOf('day').valueOf();
    const toDay = moment(Number(voucher.toDate)).endOf('day').valueOf();
    return Number(voucher.amount) > Number(voucher.usedAmount) && today >= fromDay && today <= toDay;
};

function StoreVoucher(props) {
    const { id: paramId } = useParams();
    const userId = props.id || paramId;
    const [dataVoucher, setDataVoucher] = useState([]);

    useEffect(() => {
        if (!userId) return undefined;
        let isMounted = true;
        const fetchData = async () => {
            const arrData = await getAllVoucherByUserIdService({
                limit: PAGINATION.pagerow,
                offset: 0,
                id: userId,
            });
            if (isMounted && arrData && arrData.errCode === 0 && Array.isArray(arrData.data)) {
                const validList = arrData.data.filter((item) => isActiveVoucher(item.voucherData));
                setDataVoucher(validList);
            }
        };
        fetchData();
        return () => {
            isMounted = false;
        };
    }, [userId]);

    return (
        <div className="container rounded bg-white mt-4 mb-5">
            <div className="row">
                <div className="col-md-12 border-right border-left">
                    <div className="box-heading">
                        <div className="content-left">
                            <span>Ví voucher</span>
                        </div>
                    </div>

                    <div className="container-voucher">
                        {dataVoucher.length > 0 ? (
                            dataVoucher.map((item) => {
                                const typeInfo = item.voucherData.typeVoucherOfVoucherData;
                                const percent =
                                    typeInfo.typeVoucher === 'percent'
                                        ? `${typeInfo.value}%`
                                        : CommonUtils.formatter.format(typeInfo.value || 0);
                                const maxValue = CommonUtils.formatter.format(typeInfo.maxValue || 0);
                                const usedPct =
                                    item.voucherData.amount > 0
                                        ? Math.round(((item.voucherData.usedAmount * 100) / item.voucherData.amount) * 10) / 10
                                        : 0;

                                return (
                                    <VoucherItemSmall
                                        key={item.id}
                                        id={item.id}
                                        data={item}
                                        name={item.voucherData.codeVoucher}
                                        widthPercent={usedPct}
                                        maxValue={maxValue}
                                        usedAmount={usedPct}
                                        typeVoucher={percent}
                                    />
                                );
                            })
                        ) : (
                            <p className="text-muted text-center py-4 w-100">Bạn chưa lưu mã giảm giá nào còn hiệu lực.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default StoreVoucher;
