import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import moment from 'moment';
import DOMPurify from 'dompurify';
import CommentBlog from '../../component/Blog/CommentBlog';
import CommentFormBlog from '../../component/Blog/CommentFormBlog';
import RightBlog from '../../component/Blog/RightBlog';
import {
    getDetailBlogByIdService,
    getAllCategoryBlogService,
    createNewcommentService,
    getAllcommentByBlogIdService,
    getFeatureBlog,
} from '../../services/userService';
import { resolveImageUrl, safeParseUser } from '../../utils/CommonUtils';

function DetailBlog() {
    const [dataSubject, setDataSubject] = useState([]);
    const [dataComment, setDataComment] = useState([]);
    const [dataBlog, setDataBlog] = useState({});
    const [user, setUser] = useState(null);
    const [dataFeatureBlog, setDataFeatureBlog] = useState([]);
    const { id } = useParams();

    const loadComment = useCallback(async (blogId) => {
        const res = await getAllcommentByBlogIdService(blogId);
        if (res && res.errCode === 0) {
            setDataComment(res.data || []);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        window.scrollTo(0, 0);
        setUser(safeParseUser());

        const init = async () => {
            const [catRes, featRes, detailRes] = await Promise.all([
                getAllCategoryBlogService('SUBJECT'),
                getFeatureBlog(6),
                id ? getDetailBlogByIdService(id) : Promise.resolve(null),
            ]);
            if (!isMounted) return;
            if (catRes?.errCode === 0) setDataSubject(catRes.data || []);
            if (featRes?.errCode === 0) setDataFeatureBlog(featRes.data || []);
            if (detailRes?.errCode === 0 && detailRes.data) setDataBlog(detailRes.data);
        };

        init();
        if (id) {
            loadComment(id);
        }

        return () => {
            isMounted = false;
        };
    }, [id, loadComment]);

    const handleAddComment = async (content) => {
        if (!user?.id) {
            toast.error('Hãy đăng nhập để bình luận');
            return;
        }
        const res = await createNewcommentService({
            content,
            blogId: id,
            userId: user.id,
        });
        if (res && res.errCode === 0) {
            toast.success('Đăng bình luận thành công');
            loadComment(id);
        } else {
            toast.error(res?.errMessage || 'Đăng bình luận thất bại');
        }
    };

    const sanitizedContentHtml = useMemo(
        () => DOMPurify.sanitize(dataBlog.contentHTML || ''),
        [dataBlog.contentHTML]
    );

    const authorName = dataBlog.userData
        ? `${dataBlog.userData.firstName || ''} ${dataBlog.userData.lastName || ''}`.trim()
        : 'Quản trị viên';

    return (
        <>
            <section className="banner_area">
                <div className="banner_inner d-flex align-items-center">
                    <div className="container">
                        <div className="banner_content d-md-flex justify-content-between align-items-center">
                            <div className="mb-3 mb-md-0">
                                <h2>Chi tiết bài đăng</h2>
                                <p>Theo dõi bài đăng để nhận thông tin mới nhất</p>
                            </div>
                            <div className="page_link">
                                <Link to="/">Trang chủ</Link>
                                <Link to="/blog">Tin tức</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="blog_area single-post-area section_gap">
                <div className="container">
                    <div className="row">
                        <div className="col-lg-8 posts-list">
                            <div className="single-post">
                                <div className="feature-img">
                                    {dataBlog.image && (
                                        <img
                                            style={{ width: '100%', height: '514px', objectFit: 'cover' }}
                                            className="img-fluid"
                                            src={resolveImageUrl(dataBlog.image)}
                                            alt={dataBlog.title || 'Bài viết'}
                                        />
                                    )}
                                </div>
                                <div className="blog_details">
                                    <h2>{dataBlog.title}</h2>
                                    <ul className="blog-info-link mt-3 mb-4">
                                        <li>
                                            <span>
                                                <i className="ti-user" /> {authorName}
                                            </span>
                                        </li>
                                        <li>
                                            <span>
                                                <i className="ti-comments" /> {dataComment.length} Bình luận
                                            </span>
                                        </li>
                                    </ul>
                                    {dataBlog.shortdescription && (
                                        <div className="quote-wrapper">
                                            <div className="quotes">{dataBlog.shortdescription}</div>
                                        </div>
                                    )}
                                    <div
                                        className="excert"
                                        dangerouslySetInnerHTML={{ __html: sanitizedContentHtml }}
                                    />
                                </div>
                            </div>

                            <div className="comments-area">
                                <h4>{dataComment.length} Bình luận</h4>
                                {dataComment.map((item, index) => {
                                    if (!item.user) return null;
                                    const name = `${item.user.firstName || ''} ${item.user.lastName || ''}`.trim();
                                    return (
                                        <CommentBlog
                                            key={item.id || index}
                                            img={item.user.image}
                                            name={name}
                                            content={item.content}
                                            date={moment(item.createdAt).fromNow()}
                                        />
                                    );
                                })}
                            </div>

                            <CommentFormBlog handleAddComment={handleAddComment} />
                        </div>

                        <RightBlog
                            dataFeatureBlog={dataFeatureBlog}
                            isPage={false}
                            data={dataSubject}
                        />
                    </div>
                </div>
            </section>
        </>
    );
}

export default DetailBlog;
