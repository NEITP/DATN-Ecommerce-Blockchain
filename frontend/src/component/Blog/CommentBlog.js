import React from 'react';
import { resolveAvatarUrl } from '../../utils/CommonUtils';

function CommentBlog({ img, content, name, date }) {
    return (
        <div className="comment-list">
            <div className="single-comment justify-content-between d-flex">
                <div className="user justify-content-between d-flex">
                    <div className="thumb">
                        <img
                            src={resolveAvatarUrl(img)}
                            alt={name || 'Người dùng'}
                            style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '50%' }}
                        />
                    </div>
                    <div className="desc">
                        <p className="comment">{content}</p>
                        <div className="d-flex justify-content-between">
                            <div className="d-flex align-items-center">
                                <h5>
                                    <span>{name}</span>
                                </h5>
                                <p className="date">{date}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CommentBlog;
