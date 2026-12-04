import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import { getAllBlog, deleteBlogService } from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils, { resolveImageUrl } from '../../../utils/CommonUtils';
import FormSearch from '../../../component/Search/FormSearch';
import ImageLightbox from '../../../components/common/ImageLightbox';

const ManageBlog = () => {
    const [dataBlog, setDataBlog] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [keyword, setKeyword] = useState('');
    const [previewImg, setPreviewImg] = useState('');

    const fetchData = useCallback(async (search = '', page = 0) => {
        const res = await getAllBlog({
            subjectId: '',
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
            keyword: search,
        });
        if (res && res.errCode === 0) {
            setDataBlog(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        fetchData('', 0);
    }, [fetchData]);

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa bài viết này?')) return;
        const res = await deleteBlogService({ data: { id } });
        if (res && res.errCode === 0) {
            toast.success('Xóa bài đăng thành công');
            fetchData(keyword, numberPage);
        } else {
            toast.error(res?.errMessage || 'Xóa bài đăng thất bại');
        }
    };

    const handleExport = async () => {
        const res = await getAllBlog({ subjectId: '', limit: '', offset: '', keyword });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach bai dang', 'ListBlog');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý bài đăng</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách bài đăng</span>
                    <div className="d-flex gap-2">
                        <Link to="/admin/add-blog" className="btn btn-sm btn-primary">Thêm bài đăng</Link>
                        <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>Xuất CSV/Excel</button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-4">
                            <FormSearch
                                title="tiêu đề bài đăng"
                                handleOnchange={(val) => {
                                    setKeyword(val);
                                    if (val === '') {
                                        setNumberPage(0);
                                        fetchData('', 0);
                                    }
                                }}
                                handleSearch={(val) => {
                                    setKeyword(val);
                                    setNumberPage(0);
                                    fetchData(val, 0);
                                }}
                            />
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Tên bài đăng</th>
                                    <th>Chủ đề</th>
                                    <th>Hình ảnh</th>
                                    <th>Lượt xem</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataBlog.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.title}</td>
                                        <td>{item.subjectData?.value || item.subjectId || '-'}</td>
                                        <td>
                                            {item.image && (
                                                <img
                                                    src={resolveImageUrl(item.image)}
                                                    alt={item.title}
                                                    style={{ height: '55px', cursor: 'pointer', objectFit: 'cover', borderRadius: '4px' }}
                                                    onClick={() => setPreviewImg(item.image)}
                                                />
                                            )}
                                        </td>
                                        <td>{item.view || 0}</td>
                                        <td>
                                            <Link to={`/admin/edit-blog/${item.id}`} className="btn btn-sm btn-outline-primary me-2">Sửa</Link>
                                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(item.id)}>Xóa</button>
                                        </td>
                                    </tr>
                                ))}
                                {dataBlog.length === 0 && (
                                    <tr><td colSpan={6} className="text-center text-muted">Không có bài đăng nào.</td></tr>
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
                                fetchData(keyword, n.selected);
                            }}
                        />
                    )}
                </div>
            </div>
            {previewImg && <ImageLightbox mainSrc={previewImg} onCloseRequest={() => setPreviewImg('')} />}
        </div>
    );
};

export default ManageBlog;
