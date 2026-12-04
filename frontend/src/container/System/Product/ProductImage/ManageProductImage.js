import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import {
    getAllProductDetailImageByIdService,
    createNewProductImageService,
    UpdateProductDetailImageService,
    DeleteProductDetailImageService,
    getAllProductDetailSizeByIdService,
    createNewProductSizeService,
    UpdateProductDetailSizeService,
    DeleteProductDetailSizeService,
} from '../../../../services/userService';
import { PAGINATION } from '../../../../utils/constant';
import { resolveImageUrl } from '../../../../utils/CommonUtils';
import ImageLightbox from '../../../../components/common/ImageLightbox';
import AddImageModal from './AddImageModal';
import AddSizeModal from './AddSizeModal';
import './ManageProductImage.scss';

const ManageProductImage = () => {
    const { id } = useParams();
    const [dataProductDetailImage, setDataProductDetailImage] = useState([]);
    const [dataProductDetailSize, setDataProductDetailSize] = useState([]);
    const [countImage, setCountImage] = useState(0);
    const [countSize, setCountSize] = useState(0);
    const [pageImage, setPageImage] = useState(0);
    const [pageSize, setPageSize] = useState(0);

    const [previewImg, setPreviewImg] = useState('');
    const [isOpenImgModal, setIsOpenImgModal] = useState(false);
    const [editImageId, setEditImageId] = useState('');
    const [isOpenSizeModal, setIsOpenSizeModal] = useState(false);
    const [editSizeId, setEditSizeId] = useState('');

    const loadImages = useCallback(async (page = 0) => {
        if (!id) return;
        const res = await getAllProductDetailImageByIdService({
            id,
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataProductDetailImage(res.data || []);
            setCountImage(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, [id]);

    const loadSizes = useCallback(async (page = 0) => {
        if (!id) return;
        const res = await getAllProductDetailSizeByIdService({
            id,
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataProductDetailSize(res.data || []);
            setCountSize(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, [id]);

    useEffect(() => {
        loadImages(0);
        loadSizes(0);
    }, [loadImages, loadSizes]);

    const handleSaveImage = async (payload) => {
        const res = payload.isActionUpdate
            ? await UpdateProductDetailImageService({ id: payload.id, caption: payload.caption, image: payload.image })
            : await createNewProductImageService({ id, caption: payload.caption, image: payload.image });
        if (res && res.errCode === 0) {
            toast.success(payload.isActionUpdate ? 'Cập nhật ảnh thành công' : 'Thêm ảnh thành công');
            setIsOpenImgModal(false);
            setEditImageId('');
            loadImages(pageImage);
        } else {
            toast.error(res?.errMessage || 'Lưu ảnh thất bại');
        }
    };

    const handleDeleteImage = async (imgId) => {
        if (!window.confirm('Xóa hình ảnh này?')) return;
        const res = await DeleteProductDetailImageService({ data: { id: imgId } });
        if (res && res.errCode === 0) {
            toast.success('Xóa hình ảnh thành công');
            loadImages(pageImage);
        } else {
            toast.error(res?.errMessage || 'Xóa thất bại');
        }
    };

    const handleSaveSize = async (payload) => {
        const res = payload.isActionUpdate
            ? await UpdateProductDetailSizeService({
                id: payload.id,
                sizeId: payload.sizeId,
                width: payload.width,
                height: payload.height,
                weight: payload.weight,
                stock: Number(payload.stock) || 0,
            })
            : await createNewProductSizeService({
                productdetailId: id,
                sizeId: payload.sizeId,
                width: payload.width,
                height: payload.height,
                weight: payload.weight,
                stock: Number(payload.stock) || 0,
            });
        if (res && res.errCode === 0) {
            toast.success(payload.isActionUpdate ? 'Cập nhật kích cỡ thành công' : 'Thêm kích cỡ thành công');
            setIsOpenSizeModal(false);
            setEditSizeId('');
            loadSizes(pageSize);
        } else {
            toast.error(res?.errMessage || 'Lưu kích cỡ thất bại');
        }
    };

    const handleDeleteSize = async (sizeId) => {
        if (!window.confirm('Xóa kích cỡ này?')) return;
        const res = await DeleteProductDetailSizeService({ data: { id: sizeId } });
        if (res && res.errCode === 0) {
            toast.success('Xóa kích cỡ thành công');
            loadSizes(pageSize);
        } else {
            toast.error(res?.errMessage || 'Xóa thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý hình ảnh & kích cỡ</h1>

            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-images me-1" /> Danh sách hình ảnh chi tiết</span>
                    <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                            setEditImageId('');
                            setIsOpenImgModal(true);
                        }}
                    >
                        Thêm hình ảnh
                    </button>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Tên hình ảnh</th>
                                    <th>Hình ảnh</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataProductDetailImage.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{pageImage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.caption || '-'}</td>
                                        <td>
                                            {item.image && (
                                                <img
                                                    src={resolveImageUrl(item.image)}
                                                    alt={item.caption || 'Product'}
                                                    style={{ height: '60px', cursor: 'pointer', objectFit: 'cover', borderRadius: '4px' }}
                                                    onClick={() => setPreviewImg(item.image)}
                                                />
                                            )}
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary me-2"
                                                onClick={() => {
                                                    setEditImageId(item.id);
                                                    setIsOpenImgModal(true);
                                                }}
                                            >
                                                Sửa
                                            </button>
                                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteImage(item.id)}>
                                                Xóa
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {dataProductDetailImage.length === 0 && (
                                    <tr><td colSpan={4} className="text-center text-muted">Chưa có hình ảnh nào.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {countImage > 1 && (
                        <ReactPaginate
                            previousLabel="Quay lại"
                            nextLabel="Tiếp"
                            breakLabel="..."
                            pageCount={countImage}
                            forcePage={pageImage}
                            containerClassName="pagination justify-content-center"
                            pageClassName="page-item"
                            pageLinkClassName="page-link"
                            previousClassName="page-item"
                            previousLinkClassName="page-link"
                            nextClassName="page-item"
                            nextLinkClassName="page-link"
                            activeClassName="active"
                            onPageChange={(n) => {
                                setPageImage(n.selected);
                                loadImages(n.selected);
                            }}
                        />
                    )}
                </div>
            </div>

            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-ruler me-1" /> Danh sách kích cỡ & tồn kho</span>
                    <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                            setEditSizeId('');
                            setIsOpenSizeModal(true);
                        }}
                    >
                        Thêm kích cỡ
                    </button>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Kích cỡ</th>
                                    <th>Chiều rộng</th>
                                    <th>Chiều cao</th>
                                    <th>Khối lượng</th>
                                    <th>Tồn kho</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataProductDetailSize.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{pageSize * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.sizeData?.value || item.sizeId}</td>
                                        <td>{item.width || '-'}</td>
                                        <td>{item.height || '-'}</td>
                                        <td>{item.weight || '-'}</td>
                                        <td><span className="badge bg-info text-dark">{item.stock ?? 0}</span></td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary me-2"
                                                onClick={() => {
                                                    setEditSizeId(item.id);
                                                    setIsOpenSizeModal(true);
                                                }}
                                            >
                                                Sửa
                                            </button>
                                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteSize(item.id)}>
                                                Xóa
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {dataProductDetailSize.length === 0 && (
                                    <tr><td colSpan={7} className="text-center text-muted">Chưa có kích cỡ nào.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {countSize > 1 && (
                        <ReactPaginate
                            previousLabel="Quay lại"
                            nextLabel="Tiếp"
                            breakLabel="..."
                            pageCount={countSize}
                            forcePage={pageSize}
                            containerClassName="pagination justify-content-center"
                            pageClassName="page-item"
                            pageLinkClassName="page-link"
                            previousClassName="page-item"
                            previousLinkClassName="page-link"
                            nextClassName="page-item"
                            nextLinkClassName="page-link"
                            activeClassName="active"
                            onPageChange={(n) => {
                                setPageSize(n.selected);
                                loadSizes(n.selected);
                            }}
                        />
                    )}
                </div>
            </div>

            <AddImageModal
                isOpenModal={isOpenImgModal}
                closeModal={() => {
                    setIsOpenImgModal(false);
                    setEditImageId('');
                }}
                productImageId={editImageId}
                sendDataFromModal={handleSaveImage}
            />
            <AddSizeModal
                isOpenModal={isOpenSizeModal}
                closeModal={() => {
                    setIsOpenSizeModal(false);
                    setEditSizeId('');
                }}
                productSizeId={editSizeId}
                sendDataFromModalSize={handleSaveSize}
            />
            {previewImg && <ImageLightbox mainSrc={previewImg} onCloseRequest={() => setPreviewImg('')} />}
        </div>
    );
};

export default ManageProductImage;
