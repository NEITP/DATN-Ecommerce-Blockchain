import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ChooseVoucherStart } from '../../action/ShopCartAction';
import { Modal, ModalFooter, ModalBody, Button } from '../../components/common/ModalDialog';
import '../User/StoreVoucher.scss';
import { getAllVoucherByUserIdService } from '../../services/voucherService';
import CommonUtils, { isVoucherEligible } from '../../utils/CommonUtils';
import VoucherItemSmall from '../User/VoucherItemSmall';

const VoucherModal = ({ isOpenModal, closeModal, closeModalFromVoucherItem, id, price = 0 }) => {
    const [dataVoucher, setDataVoucher] = useState([]);
    const dispatch = useDispatch();
    const selectedVoucher = useSelector(state => state.shopcart.dataVoucher?.voucherData);

    useEffect(() => {
        if (!id || !isOpenModal) return;
        let isMounted = true;
        setDataVoucher([]);
        const fetchData = async () => {
            const arrData = await getAllVoucherByUserIdService({
                limit: '',
                offset: '',
                id,
            });
            if (isMounted && arrData && arrData.errCode === 0 && Array.isArray(arrData.data)) {
                const validList = arrData.data.filter((item) =>
                    isVoucherEligible(item.voucherData, price)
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
                                typeInfo.typeVoucher?.toLowerCase() === 'percent'
                                    ? `${typeInfo.value}%`
                                    : CommonUtils.formatter.format(Number(typeInfo.value) || typeInfo.maxValue || 0);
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
                {selectedVoucher && (
                    <Button color="outline-danger" onClick={() => {
                        dispatch(ChooseVoucherStart(null));
                        closeModal();
                    }}>
                        Bỏ mã {selectedVoucher.codeVoucher}
                    </Button>
                )}
                <Button onClick={closeModal}>Đóng</Button>
            </ModalFooter>
        </Modal>
    );
};

export default VoucherModal;
