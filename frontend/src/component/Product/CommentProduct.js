import React from 'react';
import { resolveAvatarUrl } from '../../utils/CommonUtils';

function CommentProduct({ comments = [], onReply }) {
    if (!Array.isArray(comments) || comments.length === 0) {
        return (
            <div className="row">
                <div className="col-lg-12 text-muted py-3">Chưa có bình luận nào.</div>
            </div>
        );
    }

    return (
        <div className="row">
            <div className="col-lg-12">
                <div className="comment_list">
                    {comments.map((item, index) => (
                        <div key={item.id || index} className={`review_item${item.parentId ? ' reply' : ''}`}>
                            <div className="media">
                                <div className="d-flex">
                                    <img
                                        src={resolveAvatarUrl(item.user?.image)}
                                        alt={item.user?.firstName || 'Người dùng'}
                                        style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '50%' }}
                                    />
                                </div>
                                <div className="media-body">
                                    <h4>
                                        {`${item.user?.firstName || ''} ${item.user?.lastName || ''}`.trim() ||
                                            'Khách hàng'}
                                    </h4>
                                    {item.createdAt && <h5>{item.createdAt}</h5>}
                                    {onReply && (
                                        <button
                                            type="button"
                                            className="reply_btn btn btn-link p-0"
                                            onClick={() => onReply(item.id)}
                                        >
                                            Phản hồi
                                        </button>
                                    )}
                                </div>
                            </div>
                            <p>{item.content}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default CommentProduct;
