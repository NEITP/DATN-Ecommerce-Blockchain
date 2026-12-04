import React, { useEffect, useState } from 'react';
import { getDetailAddressUserByIdService } from '../../services/orderService';
import { Modal, ModalFooter, ModalBody, Button } from '../../components/common/ModalDialog';

const EMPTY_FORM = {
    shipName: '',
    shipAdress: '',
    shipEmail: '',
    shipPhonenumber: '',
    isActionUpdate: false,
};

const AddressUsersModal = ({ isOpenModal, addressUserId, closeModaAddressUser, sendDataFromModalAddress }) => {
    const [inputValues, setInputValues] = useState(EMPTY_FORM);

    useEffect(() => {
        if (!isOpenModal) return;
        if (!addressUserId) {
            setInputValues(EMPTY_FORM);
            return;
        }
        let isMounted = true;
        const fetchDetailAddress = async () => {
            const res = await getDetailAddressUserByIdService(addressUserId);
            if (isMounted && res && res.errCode === 0 && res.data) {
                setInputValues({
                    isActionUpdate: true,
                    shipName: res.data.shipName || '',
                    shipAdress: res.data.shipAdress || '',
                    shipEmail: res.data.shipEmail || '',
                    shipPhonenumber: res.data.shipPhonenumber || '',
                });
            }
        };
        fetchDetailAddress();
        return () => {
            isMounted = false;
        };
    }, [isOpenModal, addressUserId]);

    const handleOnChange = (event) => {
        const { name, value } = event.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleCloseModal = () => {
        closeModaAddressUser();
        setInputValues(EMPTY_FORM);
    };

    const handleSaveInfor = () => {
        sendDataFromModalAddress({
            shipName: inputValues.shipName,
            shipAdress: inputValues.shipAdress,
            shipEmail: inputValues.shipEmail,
            shipPhonenumber: inputValues.shipPhonenumber,
            id: addressUserId,
            isActionUpdate: inputValues.isActionUpdate,
        });
        setInputValues(EMPTY_FORM);
    };

    return (
        <Modal isOpen={isOpenModal} toggle={handleCloseModal} className="booking-modal-container" size="md" centered>
            <div className="modal-header">
                <h5 className="modal-title">
                    {inputValues.isActionUpdate ? 'Cập nhật địa chỉ' : 'Địa chỉ mới'}
                </h5>
                <button onClick={handleCloseModal} type="button" className="btn btn-time" aria-label="Close">
                    &times;
                </button>
            </div>
            <ModalBody>
                <div className="row">
                    <div className="col-6 form-group">
                        <label>Họ và tên</label>
                        <input
                            value={inputValues.shipName}
                            name="shipName"
                            onChange={handleOnChange}
                            type="text"
                            className="form-control"
                        />
                    </div>
                    <div className="col-6 form-group">
                        <label>Số điện thoại</label>
                        <input
                            value={inputValues.shipPhonenumber}
                            name="shipPhonenumber"
                            onChange={handleOnChange}
                            type="text"
                            className="form-control"
                        />
                    </div>
                    <div className="col-12 form-group">
                        <label>Email</label>
                        <input
                            value={inputValues.shipEmail}
                            name="shipEmail"
                            onChange={handleOnChange}
                            type="email"
                            className="form-control"
                        />
                    </div>
                    <div className="col-12 form-group">
                        <label>Địa chỉ cụ thể</label>
                        <input
                            value={inputValues.shipAdress}
                            name="shipAdress"
                            onChange={handleOnChange}
                            type="text"
                            className="form-control"
                        />
                    </div>
                </div>
            </ModalBody>
            <ModalFooter>
                <Button color="primary" onClick={handleSaveInfor}>
                    Lưu thông tin
                </Button>{' '}
                <Button onClick={handleCloseModal}>Hủy</Button>
            </ModalFooter>
        </Modal>
    );
};

export default AddressUsersModal;
