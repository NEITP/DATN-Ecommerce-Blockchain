import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { getItemCartStart } from '../../action/ShopCartAction';
import { addShopCartService, deleteItemShopCartService } from '../../services/orderService';
import DeleteShopCartModal from '../../container/ShopCart/DeleteShopCartModal';
import CommonUtils, { resolveImageUrl } from '../../utils/CommonUtils';

function ShopCartItem(props) {
    const [quantity, setQuantity] = useState(props.quantity || 1);
    const [isOpenModal, setIsOpenModal] = useState(false);
    const dispatch = useDispatch();

    useEffect(() => {
        setQuantity(props.quantity);
    }, [props.quantity]);

    const handleOnChange = async (event) => {
        const val = event.target.value;
        setQuantity(val);

        if (val === '0') {
            setIsOpenModal(true);
        } else if (val && Number(val) > 0) {
            const res = await addShopCartService({
                type: 'UPDATE_QUANTITY',
                userId: props.userId,
                productdetailsizeId: props.productdetailsizeId,
                quantity: Number(val),
            });

            if (res && res.errCode === 0) {
                dispatch(getItemCartStart(props.userId));
            } else {
                toast.error(res?.errMessage || 'Không thể cập nhật số lượng');
                if (res?.quantity !== undefined) {
                    setQuantity(res.quantity);
                }
            }
        }
    };

    const closeModal = () => {
        setIsOpenModal(false);
        setQuantity(1);
    };

    const handleDeleteShopCart = async () => {
        const res = await deleteItemShopCartService({
            data: { id: props.id },
        });
        if (res && res.errCode === 0) {
            dispatch(getItemCartStart(props.userId));
            setIsOpenModal(false);
        } else {
            toast.error(res?.errMessage || 'Không thể xóa sản phẩm');
        }
    };

    return (
        <tr>
            <td>
                <div className="media d-flex align-items-center gap-3">
                    <div className="d-flex">
                        <img
                            style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '4px' }}
                            src={resolveImageUrl(props.image)}
                            alt={props.name}
                        />
                    </div>
                    <div className="media-body">
                        <p className="mb-0">{props.name}</p>
                    </div>
                </div>
            </td>
            <td>
                <h5>{CommonUtils.formatter.format(props.price || 0)}</h5>
            </td>
            <td style={{ textAlign: 'center' }}>
                {props.isOrder === true ? (
                    <span>{quantity}</span>
                ) : (
                    <div className="product_count">
                        <input
                            type="number"
                            name="qty"
                            value={quantity}
                            title="Số lượng"
                            className="input-text qty"
                            min="0"
                            onChange={handleOnChange}
                        />
                    </div>
                )}
            </td>
            <td style={{ textAlign: 'center' }}>
                <h5 style={{ color: '#71cd14' }}>
                    {CommonUtils.formatter.format((Number(quantity) || 0) * (Number(props.price) || 0))}
                </h5>
            </td>
            {props.isOrder === false && (
                <>
                    <td
                        className="link-delete"
                        style={{ cursor: 'pointer' }}
                        onClick={() => setIsOpenModal(true)}
                    >
                        Xóa
                    </td>
                    <DeleteShopCartModal
                        handleDeleteShopCart={handleDeleteShopCart}
                        name={props.name}
                        isOpenModal={isOpenModal}
                        closeModal={closeModal}
                    />
                </>
            )}
        </tr>
    );
}

export default ShopCartItem;
