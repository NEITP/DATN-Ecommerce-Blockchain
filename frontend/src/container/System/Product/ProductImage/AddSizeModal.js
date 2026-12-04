import React, { useEffect, useState } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter, Button } from '../../../../components/common/ModalDialog';
import { getProductDetailSizeByIdService } from '../../../../services/userService';
import { useFetchAllcode } from '../../../customize/fetch';

const AddSizeModal = ({ isOpenModal, closeModal, productSizeId, sendDataFromModalSize }) => {
    const { data: dataSize } = useFetchAllcode('SIZE');
    const [inputValues, setInputValues] = useState({
        sizeId: '',
        width: '',
        height: '',
        weight: '',
        stock: 0,
    });

    useEffect(() => {
        if (!isOpenModal) return;
        if (productSizeId) {
            getProductDetailSizeByIdService(productSizeId).then((res) => {
                if (res && res.errCode === 0 && res.data) {
                    setInputValues({
                        sizeId: res.data.sizeId || '',
                        width: res.data.width || '',
                        height: res.data.height || '',
                        weight: res.data.weight || '',
                        stock: res.data.stock ?? 0,
                    });
                }
            });
        } else {
            setInputValues({
                sizeId: dataSize[0]?.code || '',
                width: '',
                height: '',
                weight: '',
                stock: 0,
            });
        }
    }, [isOpenModal, productSizeId, dataSize]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        sendDataFromModalSize({
            ...inputValues,
            id: productSizeId,
            isActionUpdate: Boolean(productSizeId),
        });
    };

    return (
        <Modal isOpen={isOpenModal} toggle={closeModal} size="md">
            <ModalHeader toggle={closeModal}>
                {productSizeId ? 'Cập nhật kích cỡ' : 'Thêm kích cỡ chi tiết sản phẩm'}
            </ModalHeader>
            <ModalBody>
                <div className="row g-3">
                    <div className="col-md-6">
                        <label className="form-label">Kích cỡ</label>
                        <select name="sizeId" value={inputValues.sizeId} onChange={handleChange} className="form-select">
                            {dataSize.map((s) => (
                                <option key={s.code} value={s.code}>{s.value}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-6">
                        <label className="form-label">Số lượng tồn kho</label>
                        <input type="number" min={0} name="stock" value={inputValues.stock} onChange={handleChange} className="form-control" />
                    </div>
                    <div className="col-md-4">
                        <label className="form-label">Chiều rộng</label>
                        <input name="width" value={inputValues.width} onChange={handleChange} className="form-control" />
                    </div>
                    <div className="col-md-4">
                        <label className="form-label">Chiều cao</label>
                        <input name="height" value={inputValues.height} onChange={handleChange} className="form-control" />
                    </div>
                    <div className="col-md-4">
                        <label className="form-label">Khối lượng</label>
                        <input name="weight" value={inputValues.weight} onChange={handleChange} className="form-control" />
                    </div>
                </div>
            </ModalBody>
            <ModalFooter>
                <Button color="primary" onClick={handleSave}>Lưu thông tin</Button>
                <Button color="secondary" onClick={closeModal}>Hủy</Button>
            </ModalFooter>
        </Modal>
    );
};

export default AddSizeModal;
