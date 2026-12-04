import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import {
    getAllProductDetailByIdService,
    DeleteProductDetailService,
} from '../../../../services/userService';
import { PAGINATION } from '../../../../utils/constant';
import CommonUtils from '../../../../utils/CommonUtils';

const ManageProductDetail = () => {
    const { id } = useParams();
    const [dataProductDetail, setDataProductDetail] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);

    const loadData = useCallback(async (page = 0) => {
        if (!id) return;
        const res = await getAllProductDetailByIdService({
            id,
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataProductDetail(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, [id]);

    useEffect(() => {
        loadData(0);
    }, [loadData]);

    const handleDelete = async (detailId) => {
        if (!window.confirm('Bạn có chắc muốn xóa biến thể sản phẩm này?')) return;
        const res = await DeleteProductDetailService({ data: { id: detailId } });
        if (res && res.errCode === 0) {
            toast.success('Xóa chi tiết sản phẩm thành công');
            loadData(numberPage);
        } else {
            toast.error(res?.errMessage || 'Xóa thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý biến thể sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách phân loại của sản phẩm #{id}</span>
                    <Link to={`/admin/add-product-detail/${id}`} className="btn btn-sm btn-primary">
                        Thêm phân loại mới
                    </Link>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Tên loại</th>
                                    <th>Giá gốc</th>
                                    <th>Giá khuyến mãi</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataProductDetail.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.nameDetail}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.originalPrice) || 0)}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.discountPrice) || 0)}</td>
                                        <td className="text-nowrap">
                                            <Link to={`/admin/list-product-detail-image/${item.id}`} className="btn btn-sm btn-outline-info me-1">
                                                Ảnh & Size
                                            </Link>
                                            <Link to={`/admin/update-product-detail/${item.id}`} className="btn btn-sm btn-outline-primary me-1">
                                                Sửa
                                            </Link>
                                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(item.id)}>
                                                Xóa
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {dataProductDetail.length === 0 && (
                                    <tr><td colSpan={5} className="text-center text-muted">Chưa có biến thể nào.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {count > 1 && (
                        <ReactPaginate
                            previousLabel="Quay lại"
                            nextLabel="Tiếp"
                            breakLabel="..."
                            pageCount={count}
                            forcePage={numberPage}
                            containerClassName="pagination justify-content-center"
                            pageClassName="page-item"
                            pageLinkClassName="page-link"
                            previousClassName="page-item"
                            previousLinkClassName="page-link"
                            nextClassName="page-item"
                            nextLinkClassName="page-link"
                            activeClassName="active"
                            onPageChange={(n) => {
                                setNumberPage(n.selected);
                                loadData(n.selected);
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageProductDetail;
