## Mô tả thay đổi
<!-- Tóm tắt ngắn gọn thay đổi và lý do thực hiện -->

## Loại thay đổi (Conventional Commits / SemVer)
- [ ] `fix:` sửa lỗi tương thích ngược (PATCH)
- [ ] `feat:` tính năng mới tương thích ngược (MINOR)
- [ ] `feat!:` / `BREAKING CHANGE:` thay đổi phá vỡ tương thích ngược (MAJOR)
- [ ] `ci:` / `docs:` / `refactor:` / `test:` / `chore:`

## Bằng chứng kiểm thử
- [ ] Backend unit & integration tests (`cd backend && npm test`)
- [ ] Blockchain contract tests (Ganache)
- [ ] Frontend tests & build (`cd frontend && npm test && npm run build`)
- [ ] Đã đồng bộ `docs/openapi.json` nếu sửa routes trong `backend/src/routes/api.js`

## Kiểm tra Bảo mật (DevSecOps)
- [ ] Không chứa secrets, private key thật, JWT secret hay dữ liệu cá nhân
- [ ] Giữ nguyên RBAC, Helmet headers, rate limiting & kiểm định SHA-256/Blockchain 3 lớp

## Kế hoạch Rollback
<!-- Mô tả cách hoàn nguyên code và DB migration nếu phát sinh sự cố -->
