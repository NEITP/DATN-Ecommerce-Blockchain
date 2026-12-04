import moment from 'moment';
import React from 'react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../../utils/CommonUtils';

function SpecialItemBlog({ data }) {
    if (!data) return null;
    return (
        <div className="media post_item">
            <img
                style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '5px' }}
                src={resolveImageUrl(data.image)}
                alt={data.title || 'post'}
            />
            <div className="media-body">
                <Link to={`/blog-detail/${data.id}`}>
                    <h3>{data.title}</h3>
                </Link>
                <p>{moment(data.createdAt).format('DD/MM/YYYY HH:mm')}</p>
            </div>
        </div>
    );
}

export default SpecialItemBlog;
