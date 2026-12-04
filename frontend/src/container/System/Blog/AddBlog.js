import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    createNewBlogrService,
    getDetailBlogByIdService,
    updateBlogService,
    uploadImageService,
} from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';
import { resolveImageUrl } from '../../../utils/CommonUtils';
import MarkdownEditor from '../../../components/common/MarkdownEditor';
import ImageLightbox from '../../../components/common/ImageLightbox';

const AddBlog = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const { data: dataSubject } = useFetchAllcode('SUBJECT');

    const [uploading, setUploading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [inputValues, setInputValues] = useState({
        title: '',
        shortdescription: '',
        image: '',
        contentMarkdown: '',
        contentHTML: '',
        subjectId: '',
    });

    useEffect(() => {
        if (!isEdit && dataSubject.length > 0 && !inputValues.subjectId) {
            setInputValues((prev) => ({ ...prev, subjectId: prev.subjectId || dataSubject[0].code }));
        }
    }, [dataSubject, isEdit, inputValues.subjectId]);

    useEffect(() => {
        if (!id) return;
        getDetailBlogByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({
                    title: res.data.title || '',
                    shortdescription: res.data.shortdescription || '',
                    image: res.data.image || '',
                    contentMarkdown: res.data.contentMarkdown || '',
                    contentHTML: res.data.contentHTML || '',
                    subjectId: res.data.subjectId || '',
                });
            }
        });
    }, [id]);

    const handleImageChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa 5MB');
            return;
        }
        setUploading(true);
        try {
            const res = await uploadImageService(file);
            if (res && res.errCode === 0 && res.url) {
                setInputValues((prev) => ({ ...prev, image: res.url }));
                toast.success('Tải ảnh thành công');
            } else {
                toast.error(res?.errMessage || 'Tải ảnh thất bại');
            }
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = isEdit
            ? await updateBlogService({ ...inputValues, id })
            : await createNewBlogrService(inputValues);
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật bài đăng thành công' : 'Tạo mới bài đăng thành công');
            navigate('/admin/list-blog');
        } else {
            toast.error(res?.errMessage || 'Lưu bài đăng thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý bài đăng</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật bài đăng' : 'Thêm mới bài đăng'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="blogTitle" className="form-label">Tiêu đề bài đăng</label>
                                <input
                                    id="blogTitle"
                                    type="text"
                                    value={inputValues.title}
                                    onChange={(e) => setInputValues((p) => ({ ...p, title: e.target.value }))}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="blogSubject" className="form-label">Chủ đề</label>
                                <select
                                    id="blogSubject"
                                    value={inputValues.subjectId}
                                    onChange={(e) => setInputValues((p) => ({ ...p, subjectId: e.target.value }))}
                                    className="form-select"
                                >
                                    {dataSubject.map((s) => (
                                        <option key={s.code} value={s.code}>{s.value}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="blogImage" className="form-label">Ảnh bìa (tối đa 5MB)</label>
                                <input
                                    id="blogImage"
                                    type="file"
                                    accept="image/*"
                                    className="form-control"
                                    onChange={handleImageChange}
                                    disabled={uploading}
                                />
                            </div>
                            {inputValues.image && (
                                <div className="col-12">
                                    <img
                                        src={resolveImageUrl(inputValues.image)}
                                        alt="Blog preview"
                                        style={{ maxHeight: '180px', cursor: 'pointer', borderRadius: '6px' }}
                                        onClick={() => setIsOpen(true)}
                                    />
                                </div>
                            )}
                            <div className="col-12">
                                <label htmlFor="blogShortDesc" className="form-label">Mô tả ngắn</label>
                                <textarea
                                    id="blogShortDesc"
                                    rows={3}
                                    value={inputValues.shortdescription}
                                    onChange={(e) => setInputValues((p) => ({ ...p, shortdescription: e.target.value }))}
                                    className="form-control"
                                />
                            </div>
                            <div className="col-12">
                                <label className="form-label">Nội dung bài đăng</label>
                                <MarkdownEditor
                                    value={inputValues.contentMarkdown}
                                    onChange={({ text, html }) =>
                                        setInputValues((p) => ({ ...p, contentMarkdown: text, contentHTML: html }))
                                    }
                                />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3" disabled={uploading}>
                            {uploading ? 'Đang tải ảnh...' : 'Lưu thông tin'}
                        </button>
                    </form>
                </div>
            </div>
            {isOpen && inputValues.image && (
                <ImageLightbox mainSrc={inputValues.image} onCloseRequest={() => setIsOpen(false)} />
            )}
        </div>
    );
};

export default AddBlog;
