import React from 'react';

function ProfileProduct({ data = {} }) {
    return (
        <div className="table-responsive">
            <table className="table">
                <tbody>
                    <tr>
                        <td>
                            <h5>Chiều rộng</h5>
                        </td>
                        <td>
                            <h5>{data?.width || 'Đang cập nhật'}</h5>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <h5>Chiều dài</h5>
                        </td>
                        <td>
                            <h5>{data?.height || 'Đang cập nhật'}</h5>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <h5>Khối lượng</h5>
                        </td>
                        <td>
                            <h5>{data?.weight || 'Đang cập nhật'}</h5>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <h5>Kiểm tra chất lượng</h5>
                        </td>
                        <td>
                            <h5>Có</h5>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <h5>Bảo hành</h5>
                        </td>
                        <td>
                            <h5>Có</h5>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}

export default ProfileProduct;
