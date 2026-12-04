import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    createNewReviewService,
    getAllReviewByProductIdService,
    ReplyReviewService,
    deleteReviewService,
    uploadImageService,
} from '../../services/userService';
import { resolveAvatarUrl, resolveImageUrl, safeParseUser } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';
import ImageLightbox from '../../components/common/ImageLightbox';
import ReviewModal from './ReviewModal';
import './ReviewProduct.scss';

const STAR_LEVELS = [5, 4, 3, 2, 1];
const STAR_CHOICES = [1, 2, 3, 4, 5];

function ReviewProduct() {
    const { id } = useParams();
    const objectUrlRef = useRef(null);
    const [user] = useState(() => safeParseUser());
    const [activeStar, setActiveStar] = useState(0);
    const [content, setContent] = useState('');
    const [image, setImage] = useState('');
    const [imageReview, setImageReview] = useState('');
    const [uploading, setUploading] = useState(false);
    const [dataReview, setDataReview] = useState([]);
    const [countStar, setCountStar] = useState({
        star5: 0,
        star4: 0,
        star3: 0,
        star2: 0,
        star1: 0,
        average: 0,
        quantity: 0,
    });
    const [isOpen, setIsOpen] = useState(false);
    const [lightboxSrc, setLightboxSrc] = useState('');
    const [isOpenModal, setIsOpenModal] = useState(false);
    const [parentId, setParentId] = useState('');

    const loadAllReview = useCallback(async () => {
        if (!id) return;
        const res = await getAllReviewByProductIdService(id);
        if (res && res.errCode === 0) {
            const list = Array.isArray(res.data) ? res.data : [];
            const topLevel = list.filter((item) => !item.parentId && item.star);
            const star5 = topLevel.filter((item) => Number(item.star) === 5).length;
            const star4 = topLevel.filter((item) => Number(item.star) === 4).length;
            const star3 = topLevel.filter((item) => Number(item.star) === 3).length;
            const star2 = topLevel.filter((item) => Number(item.star) === 2).length;
            const star1 = topLevel.filter((item) => Number(item.star) === 1).length;
            const quantity = star5 + star4 + star3 + star2 + star1;
            const weightedSum = star5 * 5 + star4 * 4 + star3 * 3 + star2 * 2 + star1 * 1;
            const average = quantity > 0 ? weightedSum / quantity : 0;

            setDataReview(list);
            setCountStar({ star5, star4, star3, star2, star1, average, quantity });
            setContent('');
            setImage('');
            setImageReview('');
            setActiveStar(0);
            setIsOpenModal(false);
            setParentId('');
        }
    }, [id]);

    useEffect(() => {
        loadAllReview();
    }, [loadAllReview]);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const openPreviewImage = (url) => {
        if (!url) return;
        setLightboxSrc(url);
        setIsOpen(true);
    };

    const handleOnChangeImage = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa là 5MB');
            return;
        }
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
        }
        const objectUrl = URL.createObjectURL(file);
        objectUrlRef.current = objectUrl;
        setImageReview(objectUrl);

        setUploading(true);
        try {
            const res = await uploadImageService(file);
            if (res && res.errCode === 0 && res.url) {
                setImage(res.url);
                setImageReview(res.url);
            } else {
                toast.error(res?.errMessage || 'Tải ảnh thất bại');
            }
        } finally {
            setUploading(false);
        }
    };

    const handleSaveComment = async () => {
        if (!user?.id) {
            toast.error('Vui lòng đăng nhập để đánh giá!');
            return;
        }
        if (!activeStar) {
            toast.error('Bạn chưa chọn số sao!');
            return;
        }
        if (!content.trim()) {
            toast.error('Nội dung không được để trống!');
            return;
        }
        const response = await createNewReviewService({
            productId: id,
            content: content.trim(),
            image,
            userId: user.id,
            star: activeStar,
        });
        if (response && response.errCode === 0) {
            toast.success('Đăng đánh giá thành công!');
            await loadAllReview();
        } else {
            toast.error(response?.errMessage || 'Đăng đánh giá thất bại');
        }
    };

    const closeModal = () => {
        setIsOpenModal(false);
        setParentId('');
    };

    const handleOpenModal = (reviewId) => {
        setParentId(reviewId);
        setIsOpenModal(true);
    };

    const sendDataFromReViewModal = async (replyContent) => {
        if (!user?.id) return;
        const res = await ReplyReviewService({
            content: replyContent,
            productId: id,
            userId: user.id,
            parentId,
        });
        if (res && res.errCode === 0) {
            toast.success('Phản hồi thành công!');
            await loadAllReview();
        } else {
            toast.error(res?.errMessage || 'Phản hồi thất bại');
        }
    };

    const handleDeleteReply = async (replyId) => {
        const res = await deleteReviewService({
            data: { id: replyId },
        });
        if (res && res.errCode === 0) {
            toast.success('Xóa phản hồi thành công!');
            await loadAllReview();
        } else {
            toast.error(res?.errMessage || 'Xóa phản hồi thất bại');
        }
    };

    const isAdminOrStaff = user?.roleId === USER_ROLE.ADMIN || user?.roleId === USER_ROLE.STAFF;

    return (
        <div className="row">
            <div className="col-lg-12">
                <div className="row total_rate">
                    <div className="col-6">
                        <div className="box_total">
                            <h5>Sao trung bình</h5>
                            <h4>{countStar.quantity > 0 ? Math.round(countStar.average * 10) / 10 : 0}</h4>
                            <h6>({countStar.quantity} lượt đánh giá)</h6>
                        </div>
                    </div>
                    <div className="col-6">
                        <div className="rating_list">
                            <h3>{countStar.quantity} lượt đánh giá</h3>
                            <ul className="list">
                                {STAR_LEVELS.map((level) => (
                                    <li key={level}>
                                        <span>
                                            {level}{' '}
                                            {Array.from({ length: level }).map((_, idx) => (
                                                <i key={idx} className="fa fa-star" />
                                            ))}{' '}
                                            Có {countStar[`star${level}`]} lượt đánh giá
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="review_list">
                    {user && (
                        <div className="review_item">
                            <div className="form-group">
                                <label style={{ color: '#333', fontSize: '16px', fontWeight: '600' }}>
                                    Viết đánh giá của bạn
                                </label>
                                <textarea
                                    name="content"
                                    value={content}
                                    onChange={(event) => setContent(event.target.value)}
                                    rows="3"
                                    className="form-control"
                                    placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..."
                                />
                            </div>
                            <div className="content-review">
                                <div className="content-left">
                                    <label style={{ marginBottom: 0, cursor: 'pointer' }} htmlFor="cmtImg">
                                        <i className="fas fa-camera" />
                                    </label>
                                    <input
                                        type="file"
                                        id="cmtImg"
                                        accept="image/jpeg,image/png,image/webp"
                                        hidden
                                        onChange={handleOnChangeImage}
                                    />
                                    {STAR_CHOICES.map((starNum) => (
                                        <div
                                            key={starNum}
                                            className={activeStar === starNum ? 'box-star active' : 'box-star'}
                                            onClick={() => setActiveStar(starNum)}
                                            title={`${starNum} sao`}
                                        >
                                            {Array.from({ length: starNum }).map((_, idx) => (
                                                <i key={idx} className="fa fa-star" />
                                            ))}
                                        </div>
                                    ))}
                                </div>
                                <div className="content-right">
                                    <button
                                        type="button"
                                        disabled={uploading}
                                        onClick={handleSaveComment}
                                        className="btn btn-primary"
                                    >
                                        <i className="fas fa-pencil-alt me-1" />
                                        {uploading ? 'Đang tải ảnh...' : 'Gửi đánh giá'}
                                    </button>
                                </div>
                            </div>
                            {imageReview && (
                                <div
                                    style={{ backgroundImage: `url(${resolveImageUrl(imageReview)})` }}
                                    className="preview-cmt-img mt-2"
                                />
                            )}
                        </div>
                    )}

                    {dataReview.map((item, index) => {
                        if (item.parentId) return null;
                        const reviewerName =
                            `${item.user?.firstName || ''} ${item.user?.lastName || ''}`.trim() || 'Khách hàng';
                        const starCount = Math.max(0, Math.min(5, Number(item.star) || 0));

                        return (
                            <div key={item.id || index} className="review_item">
                                <div className="media">
                                    <div className="d-flex">
                                        <img
                                            className="img-avatar"
                                            src={resolveAvatarUrl(item.user?.image)}
                                            alt={reviewerName}
                                        />
                                    </div>
                                    <div className="media-body">
                                        <h4>{reviewerName}</h4>
                                        {Array.from({ length: starCount }).map((_, sIdx) => (
                                            <i key={sIdx} className="fa fa-star" />
                                        ))}
                                        {isAdminOrStaff && (
                                            <button
                                                type="button"
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => handleOpenModal(item.id)}
                                                className="reply_btn btn btn-sm btn-outline-secondary"
                                            >
                                                Phản hồi
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div style={{ marginLeft: '88px' }}>
                                    <p style={{ paddingTop: '0px' }}>{item.content}</p>
                                    {item.image && (
                                        <img
                                            onClick={() => openPreviewImage(item.image)}
                                            className="img-cmt"
                                            style={{ cursor: 'pointer' }}
                                            src={resolveImageUrl(item.image)}
                                            alt="Ảnh đánh giá"
                                        />
                                    )}
                                    {Array.isArray(item.childComment) &&
                                        item.childComment.map((reply, rIdx) => {
                                            const replyName =
                                                `${reply.user?.firstName || ''} ${reply.user?.lastName || ''}`.trim() ||
                                                'Quản trị viên';
                                            return (
                                                <div key={reply.id || rIdx} className="box-reply-comment">
                                                    <div className="media">
                                                        <div className="d-flex">
                                                            <img
                                                                className="img-avatar"
                                                                src={resolveAvatarUrl(reply.user?.image)}
                                                                alt={replyName}
                                                            />
                                                        </div>
                                                        <div className="media-body">
                                                            <div className="d-flex justify-content-between align-items-center">
                                                                <h4>{replyName}</h4>
                                                                {isAdminOrStaff && (
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-sm btn-link text-danger p-0"
                                                                        onClick={() => handleDeleteReply(reply.id)}
                                                                    >
                                                                        Xóa
                                                                    </button>
                                                                )}
                                                            </div>
                                                            <p>{reply.content}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {isOpen && (
                <ImageLightbox mainSrc={lightboxSrc} onCloseRequest={() => setIsOpen(false)} />
            )}

            <ReviewModal
                isOpenModal={isOpenModal}
                closeModal={closeModal}
                sendDataFromReViewModal={sendDataFromReViewModal}
            />
        </div>
    );
}

export default ReviewProduct;
