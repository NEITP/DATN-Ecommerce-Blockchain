import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal, ModalHeader, ModalBody, ModalFooter, Button } from '../../../../components/common/ModalDialog';
import { getProductDetailImageByIdService, uploadImageService } from '../../../../services/userService';
import { resolveImageUrl } from '../../../../utils/CommonUtils';

const AddImageModal = ({ isOpenModal, closeModal, productImageId, sendDataFromModal }) => {
    const [uploading, setUploading] = useState(false);
    const [caption, setCaption] = useState('');
    const [image, setImage] = useState('');

    useEffect(() => {
        if (!isOpenModal) return;
        if (productImageId) {
            getProductDetailImageByIdService(productImageId).then((res) => {
                if (res && res.errCode === 0 && res.data) {
                    setCaption(res.data.caption || '');
                    setImage(res.data.image || '');
                }
            });
        } else {
            setCaption('');
            setImage('');
        }
    }, [isOpenModal, productImageId]);

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa 5MB');
            return;
        }
        setUploading(true);
        try {
            const res = await uploadImageService(file);
            if (res && res.errCode === 0 && res.url) {
                setImage(res.url);
                toast.success('Tải ảnh thành công');
            } else {
                toast.error(res?.errMessage || 'Tải ảnh thất bại');
            }
        } finally {
            setUploading(false);
        }
    };

    const handleSave = () => {
        if (!image) {
            toast.error('Vui lòng chọn hình ảnh');
            return;
        }
        sendDataFromModal({
            id: productImageId,
            caption,
            image,
            isActionUpdate: Boolean(productImageId),
        });
    };

    return (
        <Modal isOpen={isOpenModal} toggle={closeModal} size="md">
            <ModalHeader toggle={closeModal}>
                {productImageId ? 'Cập nhật hình ảnh sản phẩm' : 'Thêm hình ảnh chi tiết sản phẩm'}
            </ModalHeader>
            <ModalBody>
                <div className="mb-3">
                    <label className="form-label">Tên / chú thích hình ảnh</label>
                    <input
                        type="text"
                        className="form-control"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                    />
                </div>
                <div className="mb-3">
                    <label className="form-label">Chọn tệp hình ảnh (tối đa 5MB)</label>
                    <input
                        type="file"
                        accept="image/*"
                        className="form-control"
                        onChange={handleFileChange}
                        disabled={uploading}
                    />
                </div>
                {image && (
                    <div className="text-center">
                        <img
                            src={resolveImageUrl(image)}
                            alt="Preview"
                            style={{ maxHeight: '180px', maxWidth: '100%', objectFit: 'contain', borderRadius: '6px' }}
                        />
                    </div>
                )}
            </ModalBody>
            <ModalFooter>
                <Button color="primary" onClick={handleSave} disabled={uploading}>
                    {uploading ? 'Đang tải ảnh...' : 'Lưu thông tin'}
                </Button>
                <Button color="secondary" onClick={closeModal}>Hủy</Button>
            </ModalFooter>
        </Modal>
    );
};

export default AddImageModal;
