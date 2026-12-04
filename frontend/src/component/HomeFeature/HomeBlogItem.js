import React from 'react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../../utils/CommonUtils';

function HomeBlogItem({ data }) {
    if (!data) return null;
    const authorName = data.userData
        ? `${data.userData.firstName || ''} ${data.userData.lastName || ''}`.trim()
        : 'Admin';
    const commentCount = Array.isArray(data.commentData) ? data.commentData.length : 0;

    return (
        <div className="col-lg-4 col-md-6">
            <div className="single-blog">
                <div className="thumb">
                    <Link to={`/blog-detail/${data.id}`}>
                        <img
                            style={{ width: '100%', height: '243px', objectFit: 'cover', cursor: 'pointer' }}
                            className="img-fluid"
                            src={resolveImageUrl(data.image)}
                            alt={data.title}
                        />
                    </Link>
                </div>
                <div className="short_details">
                    <div className="meta-top d-flex gap-3">
                        <span>{authorName}</span>
                        <span>
                            <i className="ti-comments-smiley me-1" />
                            {commentCount} Bình luận
                        </span>
                    </div>
                    <Link className="d-block" to={`/blog-detail/${data.id}`}>
                        <h4>{data.title}</h4>
                    </Link>
                    <div className="text-wrap">
                        <p>{data.shortdescription || data.description}</p>
                    </div>
                    <Link className="blog_btn" to={`/blog-detail/${data.id}`}>
                        Xem thêm
                        <span className="ml-2 ti-arrow-right" />
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default HomeBlogItem;
