import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { Modal, ModalFooter, ModalBody, Button } from '../../components/common/ModalDialog';
import '../User/StoreVoucher.scss';
import { getAllVoucherByUserIdService } from '../../services/voucherService';
import CommonUtils from '../../utils/CommonUtils';
import VoucherItemSmall from '../User/VoucherItemSmall';

const isVoucherValid = (voucher, orderPrice) => {
    if (!voucher || !voucher.typeVoucherOfVoucherData) return false;
    const nowStart = moment().startOf('day').valueOf();
    const fromMs = Number(voucher.fromDate);
    const toMs = Number(voucher.toDate);
    const fromStart = moment(fromMs).startOf('day').valueOf();
    const toEnd = moment(toMs).endOf('day').valueOf();
    const amount = Number(voucher.amount) || 0;
    const usedAmount = Number(voucher.usedAmount) || 0;
    const minValue = Number(voucher.typeVoucherOfVoucherData.minValue) || 0;

    return amount > usedAmount && nowStart >= fromStart && nowStart <= toEnd && minValue <= orderPrice;
};

const VoucherModal = ({ isOpenModal, closeModal, closeModalFromVoucherItem, id, price = 0 }) => {
    const [dataVoucher, setDataVoucher] = useState([]);

    useEffect(() => {
        if (!id || !isOpenModal) return;
        let isMounted = true;
        const fetchData = async () => {
            const arrData = await getAllVoucherByUserIdService({
                limit: '',
                offset: '',
                id,
            });
            if (isMounted && arrData && arrData.errCode === 0 && Array.isArray(arrData.data)) {
                const validList = arrData.data.filter((item) =>
                    isVoucherValid(item.voucherData, Number(price) || 0)
                );
                setDataVoucher(validList);
            }
        };
        fetchData();
        return () => {
            isMounted = false;
        };
    }, [id, isOpenModal, price]);

    return (
        <Modal isOpen={isOpenModal} toggle={closeModal} className="booking-modal-container" size="md" centered>
            <div className="modal-header">
                <h5 className="modal-title">Chọn Eiser Voucher</h5>
                <button onClick={closeModal} type="button" className="btn btn-time" aria-label="Close">
                    &times;
                </button>
            </div>
            <ModalBody>
                <div style={{ maxHeight: '400px', overflowY: 'auto', overflowX: 'hidden' }} className="container-voucher">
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
                                    closeModalFromVoucherItem={closeModalFromVoucherItem}
                                    data={item}
                                    id={item.id}
                                    name={item.voucherData.codeVoucher}
                                    maxValue={maxValue}
                                    usedAmount={usedPct}
                                    typeVoucher={percent}
                                />
                            );
                        })
                    ) : (
                        <p className="text-muted text-center my-3">
                            Không có mã giảm giá nào phù hợp với đơn hàng này.
                        </p>
                    )}
                </div>
            </ModalBody>
            <ModalFooter>
                <Button onClick={closeModal}>Đóng</Button>
            </ModalFooter>
        </Modal>
    );
};

export default VoucherModal;
