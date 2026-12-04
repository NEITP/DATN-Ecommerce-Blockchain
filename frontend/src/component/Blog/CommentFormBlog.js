import React, { useState } from 'react';

function CommentFormBlog({ handleAddComment }) {
    const [content, setContent] = useState('');

    const onSubmit = (e) => {
        if (e) e.preventDefault();
        const trimmed = content.trim();
        if (!trimmed) return;
        handleAddComment?.(trimmed);
        setContent('');
    };

    return (
        <div className="comment-form">
            <h4>Hãy để lại lời bình luận của bạn</h4>
            <form className="form-contact comment_form" onSubmit={onSubmit} id="commentForm">
                <div className="row">
                    <div className="col-12">
                        <div className="form-group">
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                className="form-control w-100"
                                name="comment"
                                id="comment"
                                cols={30}
                                rows={6}
                                placeholder="Lời bình luận"
                            />
                        </div>
                    </div>
                </div>
                <div className="form-group">
                    <button type="submit" className="main_btn">
                        Gửi lời bình luận
                    </button>
                </div>
            </form>
        </div>
    );
}

export default CommentFormBlog;
