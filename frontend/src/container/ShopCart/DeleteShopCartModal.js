import React from 'react';
import { Modal, ModalFooter, ModalBody, Button } from '../../components/common/ModalDialog';

const DeleteShopCartModal = ({ isOpenModal, closeModal, handleDeleteShopCart, name }) => {
    return (
        <Modal isOpen={isOpenModal} toggle={closeModal} className="booking-modal-container" size="md" centered>
            <div className="modal-header">
                <h5 className="modal-title">Bạn chắc chắn muốn bỏ sản phẩm này?</h5>
                <button onClick={closeModal} type="button" className="btn btn-time" aria-label="Close">
                    &times;
                </button>
            </div>
            <ModalBody>
                <div style={{ padding: '10px 20px', fontSize: '18px' }} className="row">
                    {name}
                </div>
            </ModalBody>
            <ModalFooter>
                <Button color="primary" onClick={handleDeleteShopCart}>
                    Thực hiện
                </Button>{' '}
                <Button onClick={closeModal}>Hủy</Button>
            </ModalFooter>
        </Modal>
    );
};

export default DeleteShopCartModal;
