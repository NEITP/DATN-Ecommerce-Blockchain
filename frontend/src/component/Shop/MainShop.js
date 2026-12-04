import React, { useState, useEffect } from 'react';
import ReactPaginate from 'react-paginate';
import ItemProduct from '../Product/ItemProduct';
import { getAllProductUser } from '../../services/userService';
import FormSearch from '../Search/FormSearch';

function MainShop({ categoryId = '', brandId = '', myRef }) {
    const [dataProduct, setDataProduct] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [limitPage, setLimitPage] = useState(6);
    const [sortValue, setSortValue] = useState(1);
    const [sortPrice, setSortPrice] = useState('');
    const [sortName, setSortName] = useState('');
    const [keyword, setKeyword] = useState('');

    // Reset to first page when filters change
    useEffect(() => {
        setNumberPage(0);
    }, [categoryId, brandId]);

    // Single consolidated fetch effect (fixes duplicate fetch on mount)
    useEffect(() => {
        let isMounted = true;
        const fetchProducts = async () => {
            const arrData = await getAllProductUser({
                sortPrice,
                sortName,
                limit: limitPage,
                offset: numberPage * limitPage,
                categoryId,
                brandId,
                keyword,
            });
            if (isMounted && arrData && arrData.errCode === 0) {
                setDataProduct(arrData.data || []);
                setCount(Math.ceil((arrData.count || 0) / limitPage));
            }
        };
        fetchProducts();
        return () => {
            isMounted = false;
        };
    }, [limitPage, sortPrice, sortName, numberPage, categoryId, brandId, keyword]);

    const handleSelectLimitPage = (event) => {
        const nextLimit = Number(event.target.value) || 6;
        setLimitPage(nextLimit);
        setNumberPage(0);
    };

    const handleChangePage = (selectedItem) => {
        setNumberPage(selectedItem.selected);
        myRef?.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSelectSort = (event) => {
        const value = Number(event.target.value);
        setSortValue(value);
        setNumberPage(0);
        if (value === 1) {
            setSortPrice('');
            setSortName('');
        } else if (value === 2) {
            setSortPrice(true);
            setSortName('');
        } else if (value === 3) {
            setSortPrice('');
            setSortName(true);
        }
    };

    const handleSearch = (text) => {
        setKeyword(text);
        setNumberPage(0);
    };

    const handleOnchangeSearch = (value) => {
        if (value === '') {
            setKeyword('');
            setNumberPage(0);
        }
    };

    return (
        <div className="col-lg-9">
            <div className="product_top_bar">
                <div className="left_dorp d-flex flex-wrap align-items-center gap-2">
                    <select
                        style={{ outline: 'none' }}
                        value={sortValue}
                        onChange={handleSelectSort}
                        className="sorting"
                    >
                        <option value={1}>Sắp xếp</option>
                        <option value={2}>Theo giá tiền</option>
                        <option value={3}>Theo tên</option>
                    </select>
                    <select
                        style={{ outline: 'none' }}
                        value={limitPage}
                        onChange={handleSelectLimitPage}
                        className="show"
                    >
                        <option value={6}>Hiển thị 6</option>
                        <option value={12}>Hiển thị 12</option>
                        <option value={18}>Hiển thị 18</option>
                    </select>
                    <div style={{ display: 'inline-block', marginLeft: '10px', width: '300px', maxWidth: '100%' }}>
                        <FormSearch
                            title="tên sản phẩm"
                            handleOnchange={handleOnchangeSearch}
                            handleSearch={handleSearch}
                        />
                    </div>
                </div>
            </div>

            <div style={{ marginBottom: '10px' }} className="latest_product_inner">
                <div className="row">
                    {dataProduct.length > 0 ? (
                        dataProduct.map((item, index) => {
                            const detail = item.productDetail?.[0];
                            const img = detail?.productImage?.[0]?.image || '';
                            return (
                                <ItemProduct
                                    key={item.id || index}
                                    id={item.id}
                                    width="255px"
                                    height="254px"
                                    type="col-lg-4 col-md-6"
                                    name={item.name}
                                    img={img}
                                    discountPrice={detail?.discountPrice || 0}
                                    price={detail?.originalPrice || 0}
                                />
                            );
                        })
                    ) : (
                        <div className="col-12 text-center py-5 text-muted">
                            Không tìm thấy sản phẩm phù hợp.
                        </div>
                    )}
                </div>
            </div>

            {count > 1 && (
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
            )}
        </div>
    );
}

export default MainShop;
