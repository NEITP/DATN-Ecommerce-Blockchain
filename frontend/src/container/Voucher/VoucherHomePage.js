import React, { useEffect, useState, useCallback } from 'react';
import moment from 'moment';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import './VoucherHomePage.scss';
import VoucherItem from './VoucherItem';
import { getAllVoucher, saveUserVoucherService } from '../../services/voucherService';
import { PAGINATION } from '../../utils/constant';
import CommonUtils, { safeParseUser } from '../../utils/CommonUtils';

const bannerPhoto = '/resources/img/banner-voucher.jfif';
const voucherTodayPhoto = '/resources/img/voucher-today.png';
const voucherAllPhoto = '/resources/img/voucher-all.jfif';
const applyVoucherPhoto = '/resources/img/applyVoucher.jfif';

const filterActiveVouchers = (list = []) => {
    const today = moment().startOf('day').valueOf();
    return list.filter((voucher) => {
        if (!voucher || !voucher.typeVoucherOfVoucherData) return false;
        const fromDay = moment(Number(voucher.fromDate)).startOf('day').valueOf();
        const toDay = moment(Number(voucher.toDate)).endOf('day').valueOf();
        return Number(voucher.amount) > Number(voucher.usedAmount) && today >= fromDay && today <= toDay;
    });
};

function VoucherHomePage() {
    const [dataVoucher, setDataVoucher] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [user, setUser] = useState(null);

    const fetchPage = useCallback(async (pageIndex = 0) => {
        const arrData = await getAllVoucher({
            limit: PAGINATION.pagerow,
            offset: pageIndex * PAGINATION.pagerow,
        });
        if (arrData && arrData.errCode === 0 && Array.isArray(arrData.data)) {
            setDataVoucher(filterActiveVouchers(arrData.data));
            setCount(Math.ceil((arrData.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        setUser(safeParseUser());
        fetchPage(0);
    }, [fetchPage]);

    const handleChangePage = async (number) => {
        setNumberPage(number.selected);
        await fetchPage(number.selected);
    };

    const sendDataFromVoucherItem = async (id) => {
        if (user && user.id) {
            const res = await saveUserVoucherService({
                userId: user.id,
                voucherId: id,
            });
            if (res && res.errCode === 0) {
                toast.success('Lưu mã voucher thành công!');
                await fetchPage(numberPage);
            } else {
                toast.error(res?.errMessage || 'Không thể lưu mã voucher');
            }
        } else {
            toast.error('Vui lòng đăng nhập để lưu mã giảm giá');
        }
    };

    return (
        <div className="voucher-container">
            <div className="voucher-banner">
                <img className="photo-banner" src={bannerPhoto} alt="Banner voucher" />
                <img src={voucherTodayPhoto} alt="Voucher hôm nay" />
                <img src={voucherAllPhoto} alt="Tất cả voucher" />
                <img src={applyVoucherPhoto} alt="Áp dụng voucher" />
            </div>

            <div className="voucher-list">
                {dataVoucher.length > 0 ? (
                    dataVoucher.map((item) => {
                        const typeInfo = item.typeVoucherOfVoucherData;
                        const percent =
                            typeInfo.typeVoucher === 'percent'
                                ? `${typeInfo.value}%`
                                : CommonUtils.formatter.format(typeInfo.value || 0);
                        const usedPct =
                            item.amount > 0
                                ? Math.round(((item.usedAmount * 100) / item.amount) * 10) / 10
                                : 0;

                        return (
                            <VoucherItem
                                key={item.id}
                                sendDataFromVoucherItem={sendDataFromVoucherItem}
                                id={item.id}
                                width="550px"
                                height="330px"
                                name={item.codeVoucher}
                                widthPercent={usedPct}
                                maxValue={typeInfo.maxValue}
                                usedAmount={usedPct}
                                typeVoucher={percent}
                            />
                        );
                    })
                ) : (
                    <p className="text-muted text-center my-5">Hiện chưa có mã giảm giá nào đang hoạt động.</p>
                )}
            </div>

            {count > 1 && (
                <div className="box-pagination">
                    <ReactPaginate
                        previousLabel="Quay lại"
                        nextLabel="Tiếp"
                        breakLabel="..."
                        pageCount={count}
                        forcePage={numberPage}
                        marginPagesDisplayed={3}
                        containerClassName="pagination justify-content-center"
                        pageClassName="page-item"
                        pageLinkClassName="page-link"
                        previousClassName="page-item"
                        previousLinkClassName="page-link"
                        nextClassName="page-item"
                        nextLinkClassName="page-link"
                        breakLinkClassName="page-link"
                        breakClassName="page-item"
                        activeClassName="active"
                        onPageChange={handleChangePage}
                    />
                </div>
            )}
        </div>
    );
}

export default VoucherHomePage;
