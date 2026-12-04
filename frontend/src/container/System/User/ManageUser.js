import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import moment from 'moment';
import { getAllUsers, DeleteUserService } from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';
import FormSearch from '../../../component/Search/FormSearch';

const ManageUser = () => {
    const [dataUser, setDataUser] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [keyword, setKeyword] = useState('');

    const fetchAllUser = useCallback(async (search = '', page = 0) => {
        const res = await getAllUsers({
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
            keyword: search,
        });
        if (res && res.errCode === 0) {
            setDataUser(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        fetchAllUser('', 0);
    }, [fetchAllUser]);

    const handleChangePage = (number) => {
        setNumberPage(number.selected);
        fetchAllUser(keyword, number.selected);
    };

    const handleSearchUser = (value) => {
        setKeyword(value);
        setNumberPage(0);
        fetchAllUser(value, 0);
    };

    const handleOnchangeSearch = (value) => {
        setKeyword(value);
        if (value === '') {
            setNumberPage(0);
            fetchAllUser('', 0);
        }
    };

    const handleBanUser = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa tài khoản này?')) return;
        const res = await DeleteUserService(id);
        if (res && res.errCode === 0) {
            toast.success('Xóa người dùng thành công');
            fetchAllUser(keyword, numberPage);
        } else {
            toast.error(res?.errMessage || 'Xóa người dùng thất bại');
        }
    };

    const handleExport = async () => {
        const res = await getAllUsers({ limit: '', offset: '', keyword });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach nguoi dung', 'ListUser');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý người dùng</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span>
                        <i className="fas fa-table me-1" />
                        Danh sách người dùng
                    </span>
                    <div className="d-flex gap-2">
                        <Link to="/admin/add-user" className="btn btn-sm btn-primary">
                            Thêm người dùng
                        </Link>
                        <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>
                            Xuất CSV/Excel <i className="fa-solid fa-file-excel ms-1" />
                        </button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-4">
                            <FormSearch
                                title="số điện thoại"
                                handleOnchange={handleOnchangeSearch}
                                handleSearch={handleSearchUser}
                            />
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Email</th>
                                    <th>Họ và tên</th>
                                    <th>Số điện thoại</th>
                                    <th>Ngày sinh</th>
                                    <th>Giới tính</th>
                                    <th>Quyền</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataUser.length > 0 ? (
                                    dataUser.map((item, index) => (
                                        <tr key={item.id}>
                                            <td>{numberPage * PAGINATION.pagerow + index + 1}</td>
                                            <td>{item.email}</td>
                                            <td>{`${item.firstName || ''} ${item.lastName || ''}`.trim()}</td>
                                            <td>{item.phonenumber || '-'}</td>
                                            <td>{item.dob ? moment.unix(+item.dob / 1000).format('DD/MM/YYYY') : '-'}</td>
                                            <td>{item.genderData?.value || item.genderId || '-'}</td>
                                            <td>{item.roleData?.value || item.roleId || '-'}</td>
                                            <td>
                                                <Link to={`/admin/edit-user/${item.id}`} className="btn btn-sm btn-outline-primary me-2">
                                                    Sửa
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger"
                                                    onClick={() => handleBanUser(item.id)}
                                                >
                                                    Xóa
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="text-center text-muted">
                                            Không có dữ liệu người dùng.
                                        </td>
                                    </tr>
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
                            marginPagesDisplayed={2}
                            containerClassName="pagination justify-content-center"
                            pageClassName="page-item"
                            pageLinkClassName="page-link"
                            previousClassName="page-item"
                            previousLinkClassName="page-link"
                            nextClassName="page-item"
                            nextLinkClassName="page-link"
                            breakClassName="page-item"
                            breakLinkClassName="page-link"
                            activeClassName="active"
                            onPageChange={handleChangePage}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageUser;
