import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import {
    getAllProductAdmin,
    handleBanProductService,
    handleActiveProductService,
} from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';
import FormSearch from '../../../component/Search/FormSearch';

const ManageProduct = () => {
    const [dataProduct, setDataProduct] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [keyword, setKeyword] = useState('');

    const loadProduct = useCallback(async (search = '', page = 0) => {
        const res = await getAllProductAdmin({
            sortName: '',
            sortPrice: '',
            categoryId: 'ALL',
            brandId: 'ALL',
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
            keyword: search,
        });
        if (res && res.errCode === 0) {
            setDataProduct(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        loadProduct('', 0);
    }, [loadProduct]);

    const handleBan = async (id) => {
        const res = await handleBanProductService({ id });
        if (res && res.errCode === 0) {
            toast.success('Ẩn sản phẩm thành công');
            loadProduct(keyword, numberPage);
        } else {
            toast.error(res?.errMessage || 'Thao tác thất bại');
        }
    };

    const handleActive = async (id) => {
        const res = await handleActiveProductService({ id });
        if (res && res.errCode === 0) {
            toast.success('Hiển thị sản phẩm thành công');
            loadProduct(keyword, numberPage);
        } else {
            toast.error(res?.errMessage || 'Thao tác thất bại');
        }
    };

    const handleExport = async () => {
        const res = await getAllProductAdmin({
            sortName: '',
            sortPrice: '',
            categoryId: 'ALL',
            brandId: 'ALL',
            limit: '',
            offset: '',
            keyword,
        });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach san pham', 'ListProduct');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách sản phẩm</span>
                    <div className="d-flex gap-2">
                        <Link to="/admin/add-product" className="btn btn-sm btn-primary">Thêm sản phẩm</Link>
                        <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>Xuất CSV/Excel</button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-4">
                            <FormSearch
                                title="tên sản phẩm"
                                handleOnchange={(val) => {
                                    setKeyword(val);
                                    if (val === '') {
                                        setNumberPage(0);
                                        loadProduct('', 0);
                                    }
                                }}
                                handleSearch={(val) => {
                                    setKeyword(val);
                                    setNumberPage(0);
                                    loadProduct(val, 0);
                                }}
                            />
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Tên sản phẩm</th>
                                    <th>Danh mục</th>
                                    <th>Nhãn hàng</th>
                                    <th>Chất liệu</th>
                                    <th>Lượt xem</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataProduct.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.name}</td>
                                        <td>{item.categoryData?.value || item.categoryId || '-'}</td>
                                        <td>{item.brandData?.value || item.brandId || '-'}</td>
                                        <td>{item.material || '-'}</td>
                                        <td>{item.view || 0}</td>
                                        <td>
                                            <span className={`badge ${item.statusId === 'S1' ? 'bg-success' : 'bg-secondary'}`}>
                                                {item.statusData?.value || item.statusId}
                                            </span>
                                        </td>
                                        <td className="text-nowrap">
                                            <Link to={`/admin/list-product-detail/${item.id}`} className="btn btn-sm btn-outline-info me-1">
                                                Biến thể
                                            </Link>
                                            <Link to={`/admin/edit-product/${item.id}`} className="btn btn-sm btn-outline-primary me-1">
                                                Sửa
                                            </Link>
                                            {item.statusId === 'S1' ? (
                                                <button type="button" className="btn btn-sm btn-outline-warning" onClick={() => handleBan(item.id)}>
                                                    Ẩn
                                                </button>
                                            ) : (
                                                <button type="button" className="btn btn-sm btn-outline-success" onClick={() => handleActive(item.id)}>
                                                    Hiện
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {dataProduct.length === 0 && (
                                    <tr><td colSpan={8} className="text-center text-muted">Không có sản phẩm nào.</td></tr>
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
                                loadProduct(keyword, n.selected);
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageProduct;
