import React, { useEffect, useState, useCallback } from 'react';
import ReactPaginate from 'react-paginate';
import { getStatisticStockProduct } from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';

const StockProduct = () => {
    const [dataStockProduct, setDataStockProduct] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);

    const loadStock = useCallback(async (page = 0) => {
        const res = await getStatisticStockProduct({
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataStockProduct(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        loadStock(0);
    }, [loadStock]);

    const handleExport = async () => {
        const res = await getStatisticStockProduct({ limit: '', offset: '' });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Ton kho san pham', 'StockProducts');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Thống kê tồn kho sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách tồn kho theo kích cỡ</span>
                    <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>
                        Xuất CSV/Excel
                    </button>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Tên sản phẩm</th>
                                    <th>Danh mục</th>
                                    <th>Phân loại</th>
                                    <th>Kích cỡ</th>
                                    <th>Số lượng tồn</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataStockProduct.map((item, idx) => (
                                    <tr key={item.id || idx}>
                                        <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.productdData?.name || item.productData?.name || '-'}</td>
                                        <td>{item.productdData?.categoryData?.value || '-'}</td>
                                        <td>{item.productDetaildData?.nameDetail || item.productDetailData?.nameDetail || '-'}</td>
                                        <td>{item.sizeData?.value || item.sizeId || '-'}</td>
                                        <td>
                                            <span className={`badge ${(item.stock || 0) > 0 ? 'bg-success' : 'bg-danger'}`}>
                                                {item.stock ?? 0}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {dataStockProduct.length === 0 && (
                                    <tr><td colSpan={6} className="text-center text-muted">Không có dữ liệu tồn kho.</td></tr>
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
                                loadStock(n.selected);
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default StockProduct;
