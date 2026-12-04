import React from 'react';
import HeaderContent from '../Content/HeaderContent';
import HomeBlogItem from './HomeBlogItem';

function HomeBlog({ data = [] }) {
    return (
        <section className="blog-area section-gap">
            <div className="container">
                <HeaderContent mainContent="Blog mới đăng" infoContent="Những bài blog mới nhất" />
                <div className="row">
                    {Array.isArray(data) &&
                        data.length > 0 &&
                        data.map((item, index) => (
                            <HomeBlogItem key={item.id || index} data={item} />
                        ))}
                </div>
            </div>
        </section>
    );
}

export default HomeBlog;
