import moment from 'moment';
import React from 'react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../../utils/CommonUtils';

function ItemBlog({ data }) {
    if (!data) return null;
    const authorName = data.userData
        ? `${data.userData.firstName || ''} ${data.userData.lastName || ''}`.trim()
        : 'Quản trị viên';
    const commentCount = Array.isArray(data.commentData) ? data.commentData.length : 0;

    return (
        <article className="blog_item">
            <div className="blog_item_img">
                <img
                    style={{ height: '514px', width: '100%', objectFit: 'cover' }}
                    className="card-img rounded-0"
                    src={resolveImageUrl(data.image)}
                    alt={data.title || 'Bài viết'}
                />
                <Link to={`/blog-detail/${data.id}`} className="blog_item_date">
                    <h3>{moment(data.createdAt).format('DD')}</h3>
                    <p>{moment(data.createdAt).format('MMM')}</p>
                </Link>
            </div>
            <div className="blog_details">
                <Link
                    style={{ color: '#797979', fontSize: '18px' }}
                    className="d-inline-block"
                    to={`/blog-detail/${data.id}`}
                >
                    <h2>{data.title}</h2>
                    <p>{data.shortdescription}</p>
                    <ul className="blog-info-link">
                        <li>
                            <i className="ti-user" /> {authorName}
                        </li>
                        <li>
                            <i className="ti-comments" /> {commentCount} Bình luận
                        </li>
                    </ul>
                </Link>
            </div>
        </article>
    );
}

export default ItemBlog;
