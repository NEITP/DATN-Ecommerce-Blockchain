import React, { useEffect, useState } from 'react';
import FormSearch from '../Search/FormSearch';
import ItemCategory from './ItemCategory';
import SpecialItemBlog from './SpecialItemBlog';

function RightBlog(props) {
    const [dataCategory, setDataCategory] = useState([]);
    const [activeLinkId, setActiveLinkId] = useState('');
    const [dataFeatureBlog, setDataFeatureBlog] = useState([]);

    useEffect(() => {
        if (Array.isArray(props.data)) {
            setDataCategory(props.data);
        }
        if (Array.isArray(props.dataFeatureBlog)) {
            setDataFeatureBlog(props.dataFeatureBlog);
        }
    }, [props.data, props.dataFeatureBlog]);

    const handleClickCategory = (code) => {
        setActiveLinkId(code);
        props.handleClickCategory?.(code);
    };

    const handleSearchBlog = (keyword) => {
        props.handleSearchBlog?.(keyword);
    };

    const handleOnchangeSearch = (keyword) => {
        props.handleOnchangeSearch?.(keyword);
    };

    return (
        <div className="col-lg-4">
            <div className="blog_right_sidebar">
                {props.isPage === true && (
                    <>
                        <aside className="single_sidebar_widget search_widget">
                            <FormSearch
                                title="tiêu đề"
                                handleOnchange={handleOnchangeSearch}
                                handleSearch={handleSearchBlog}
                            />
                        </aside>

                        <aside className="single_sidebar_widget post_category_widget">
                            <h4 className="widget_title">Danh mục</h4>
                            <ul className="list cat-list">
                                <ItemCategory
                                    activeLinkId={activeLinkId}
                                    handleClickCategory={handleClickCategory}
                                    data={{ value: 'Tất cả', code: '', countPost: 'ALL' }}
                                />
                                {dataCategory.map((item, index) => (
                                    <ItemCategory
                                        activeLinkId={activeLinkId}
                                        handleClickCategory={handleClickCategory}
                                        key={item.code || index}
                                        data={item}
                                    />
                                ))}
                            </ul>
                        </aside>
                    </>
                )}

                <aside className="single_sidebar_widget popular_post_widget">
                    <h3 className="widget_title">Bài viết nổi bật</h3>
                    {dataFeatureBlog.length > 0 &&
                        dataFeatureBlog.map((item, index) => (
                            <SpecialItemBlog key={item.id || index} data={item} />
                        ))}
                </aside>
            </div>
        </div>
    );
}

export default RightBlog;
