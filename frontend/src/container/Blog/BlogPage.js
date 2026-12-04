import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import ReactPaginate from 'react-paginate';
import ItemBlog from '../../component/Blog/ItemBlog';
import RightBlog from '../../component/Blog/RightBlog';
import { PAGINATION } from '../../utils/constant';
import { getAllBlog, getAllCategoryBlogService, getFeatureBlog } from '../../services/userService';

function BlogPage() {
    const [dataBlog, setDataBlog] = useState([]);
    const [dataFeatureBlog, setDataFeatureBlog] = useState([]);
    const [dataSubject, setDataSubject] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [subjectId, setSubjectId] = useState('');
    const [keyword, setKeyword] = useState('');

    const fetchData = useCallback(async (code, searchKeyword, page = 0) => {
        const arrData = await getAllBlog({
            subjectId: code,
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
            keyword: searchKeyword,
        });
        if (arrData && arrData.errCode === 0) {
            setDataBlog(arrData.data || []);
            setCount(Math.ceil((arrData.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
        const init = async () => {
            const [catRes, featRes] = await Promise.all([
                getAllCategoryBlogService('SUBJECT'),
                getFeatureBlog(6),
            ]);
            if (catRes?.errCode === 0) setDataSubject(catRes.data || []);
            if (featRes?.errCode === 0) setDataFeatureBlog(featRes.data || []);
        };
        init();
        fetchData('', '', 0);
    }, [fetchData]);

    const handleChangePage = async (selectedItem) => {
        const nextPage = selectedItem.selected;
        setNumberPage(nextPage);
        await fetchData(subjectId, keyword, nextPage);
        window.scrollTo(0, 0);
    };

    const handleClickCategory = (code) => {
        setSubjectId(code);
        setNumberPage(0);
        fetchData(code, keyword, 0);
    };

    const handleSearchBlog = (text) => {
        setKeyword(text);
        setNumberPage(0);
        fetchData(subjectId, text, 0);
    };

    const handleOnchangeSearch = (value) => {
        if (value === '') {
            setKeyword('');
            setNumberPage(0);
            fetchData(subjectId, '', 0);
        }
    };

    return (
        <>
            <section className="banner_area">
                <div className="banner_inner d-flex align-items-center">
                    <div className="container">
                        <div className="banner_content d-md-flex justify-content-between align-items-center">
                            <div className="mb-3 mb-md-0">
                                <h2>Tin tức</h2>
                                <p>Hãy theo dõi những bài viết để nhận được thông tin mới nhất</p>
                            </div>
                            <div className="page_link">
                                <Link to="/">Trang chủ</Link>
                                <Link to="/blog">Tin tức</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="blog_area section_gap">
                <div className="container">
                    <div className="row">
                        <div className="col-lg-8 mb-5 mb-lg-0">
                            <div className="blog_left_sidebar">
                                {dataBlog.length > 0 ? (
                                    dataBlog.map((item, index) => (
                                        <ItemBlog key={item.id || index} data={item} />
                                    ))
                                ) : (
                                    <div className="text-center py-5 text-muted">
                                        Chưa có bài viết nào phù hợp.
                                    </div>
                                )}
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

                        <RightBlog
                            handleOnchangeSearch={handleOnchangeSearch}
                            handleSearchBlog={handleSearchBlog}
                            dataFeatureBlog={dataFeatureBlog}
                            isPage={true}
                            handleClickCategory={handleClickCategory}
                            data={dataSubject}
                        />
                    </div>
                </div>
            </section>
        </>
    );
}

export default BlogPage;
