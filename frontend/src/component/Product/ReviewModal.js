import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Modal, ModalFooter, ModalBody, Button } from '../../components/common/ModalDialog';

const ReviewModal = ({ isOpenModal, closeModal, sendDataFromReViewModal }) => {
    const [content, setContent] = useState('');

    const handleCloseModal = () => {
        setContent('');
        closeModal?.();
    };

    const handleSaveInfor = () => {
        const trimmed = content.trim();
        if (!trimmed) {
            toast.error('Nội dung phản hồi không được để trống');
            return;
        }
        sendDataFromReViewModal?.(trimmed);
        setContent('');
    };

    return (
        <Modal
            isOpen={isOpenModal}
            toggle={handleCloseModal}
            className="booking-modal-container"
            size="md"
            centered
        >
            <div className="modal-header">
                <h5 className="modal-title">Viết phản hồi đánh giá sản phẩm</h5>
                <button
                    onClick={handleCloseModal}
                    type="button"
                    className="btn btn-time"
                    aria-label="Close"
                >
                    X
                </button>
            </div>
            <ModalBody>
                <div className="row">
                    <div className="col-12 form-group">
                        <label>Phản hồi</label>
                        <textarea
                            name="content"
                            rows={4}
                            value={content}
                            onChange={(event) => setContent(event.target.value)}
                            className="form-control"
                            placeholder="Nhập nội dung phản hồi..."
                        />
                    </div>
                </div>
            </ModalBody>
            <ModalFooter>
                <Button color="primary" onClick={handleSaveInfor}>
                    Lưu thông tin
                </Button>
                <Button color="secondary" onClick={handleCloseModal}>
                    Hủy
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default ReviewModal;
