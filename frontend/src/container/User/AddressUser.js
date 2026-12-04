import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    getAllAddressUserByUserIdService,
    createNewAddressUserrService,
    deleteAddressUserService,
    editAddressUserService,
} from '../../services/orderService';
import AddressUsersModal from '../ShopCart/AdressUserModal';
import './AddressUser.scss';

function AddressUser(props) {
    const { id: paramId } = useParams();
    const userId = props.id || paramId;
    const [dataAddressUser, setDataAddressUser] = useState([]);
    const [addressUserId, setAddressUserId] = useState('');
    const [isOpenModalAddressUser, setIsOpenModalAddressUser] = useState(false);

    const fetchAddresses = useCallback(async () => {
        if (!userId) return;
        const res = await getAllAddressUserByUserIdService(userId);
        if (res && res.errCode === 0 && Array.isArray(res.data)) {
            setDataAddressUser(res.data);
        }
    }, [userId]);

    useEffect(() => {
        fetchAddresses();
    }, [fetchAddresses]);

    const sendDataFromModalAddress = async (data) => {
        setIsOpenModalAddressUser(false);
        setAddressUserId('');
        if (data.isActionUpdate === false) {
            const res = await createNewAddressUserrService({
                shipName: data.shipName,
                shipAdress: data.shipAdress,
                shipEmail: data.shipEmail,
                shipPhonenumber: data.shipPhonenumber,
                userId,
            });
            if (res && res.errCode === 0) {
                toast.success('Thêm địa chỉ thành công!');
                await fetchAddresses();
            } else {
                toast.error(res?.errMessage || 'Thêm địa chỉ thất bại');
            }
        } else {
            const res = await editAddressUserService({
                id: data.id,
                shipName: data.shipName,
                shipAdress: data.shipAdress,
                shipEmail: data.shipEmail,
                shipPhonenumber: data.shipPhonenumber,
                userId,
            });
            if (res && res.errCode === 0) {
                toast.success('Cập nhật địa chỉ thành công!');
                await fetchAddresses();
            } else {
                toast.error(res?.errMessage || 'Cập nhật địa chỉ thất bại');
            }
        }
    };

    const closeModaAddressUser = () => {
        setIsOpenModalAddressUser(false);
        setAddressUserId('');
    };

    const handleDeleteAddress = async (id) => {
        const res = await deleteAddressUserService({
            data: { id },
        });
        if (res && res.errCode === 0) {
            toast.success('Xóa địa chỉ thành công');
            await fetchAddresses();
        } else {
            toast.error(res?.errMessage || 'Xóa địa chỉ thất bại');
        }
    };

    const handleEditAddress = (id) => {
        setAddressUserId(id);
        setIsOpenModalAddressUser(true);
    };

    return (
        <div className="container rounded bg-white mt-4 mb-5">
            <div className="row">
                <div className="col-md-12 border-right border-left">
                    <div className="box-heading">
                        <div className="content-left">
                            <span>Địa chỉ của tôi</span>
                        </div>
                        <div className="content-right">
                            <div
                                onClick={() => setIsOpenModalAddressUser(true)}
                                className="wrap-add-address"
                                style={{ cursor: 'pointer' }}
                            >
                                <i className="fas fa-plus" />
                                <span>Thêm địa chỉ mới</span>
                            </div>
                        </div>
                    </div>

                    {dataAddressUser.length > 0 ? (
                        dataAddressUser.map((item, index) => (
                            <div key={item.id || index} className="box-address-user">
                                <div className="content-left">
                                    <div className="box-label">
                                        <div className="label">
                                            <div>Họ Và Tên</div>
                                            <div>Số Điện Thoại</div>
                                            <div>Địa Chỉ</div>
                                        </div>
                                        <div className="content">
                                            <div>{item.shipName}</div>
                                            <div>{item.shipPhonenumber}</div>
                                            <div>{item.shipAdress}</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="content-right">
                                    <span
                                        onClick={() => handleEditAddress(item.id)}
                                        className="text-underline"
                                        style={{ cursor: 'pointer' }}
                                    >
                                        Sửa
                                    </span>
                                    <span
                                        onClick={() => handleDeleteAddress(item.id)}
                                        className="text-underline"
                                        style={{ cursor: 'pointer' }}
                                    >
                                        Xóa
                                    </span>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="text-muted text-center py-4">Chưa có địa chỉ nhận hàng nào.</p>
                    )}
                </div>
            </div>

            <AddressUsersModal
                addressUserId={addressUserId}
                sendDataFromModalAddress={sendDataFromModalAddress}
                isOpenModal={isOpenModalAddressUser}
                closeModaAddressUser={closeModaAddressUser}
            />
        </div>
    );
}

export default AddressUser;
