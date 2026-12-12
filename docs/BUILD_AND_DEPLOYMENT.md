# HƯỚNG DẪN BUILD, CHẠY CỤC BỘ & TRIỂN KHAI — HUẾ: MIỀN KÝ ỨC

## 1. Yêu cầu môi trường
- **Node.js:** v20 LTS trở lên (đã kiểm chứng trên Node.js v26.15.0).
- **Trình duyệt:** Chrome / Microsoft Edge / Firefox phiên bản hiện đại có hỗ trợ WebGL hoặc Canvas 2D.

## 2. Cài đặt & Chạy phát triển cục bộ
```bash
npm install
npm run dev
```
Mở trình duyệt tại địa chỉ Vite hiển thị (mặc định `http://localhost:5173`).

## 3. Kiểm thử tự động (Unit Tests & Playwright E2E)
```bash
# Kiểm thử đơn vị (Vitest)
npm run test:unit

# Kiểm thử trình duyệt tự động toàn bộ 10 kịch bản (Playwright)
npx playwright test
```

## 4. Đóng gói bản Phát hành (Production Build)
```bash
npm run build
```
Lệnh trên sẽ kiểm tra kiểu TypeScript nghiêm ngặt (`tsc --noEmit`) và tạo bản đóng gói tĩnh tối ưu trong thư mục `dist/`.

Để chạy thử bản Production cục bộ:
```bash
npm run preview
```

## 5. Hướng dẫn Triển khai (Deployment — Chỉ thực hiện khi có phê duyệt)
Vì toàn bộ ứng dụng là **Static Web App (SPA + Phaser 3 + IndexedDB cục bộ)**, không cần máy chủ backend hay cơ sở dữ liệu bên ngoài:
1. **Triển khai trên máy chủ mạng LAN trường học / Nginx / Apache:** Copy toàn bộ nội dung thư mục `dist/` vào web root. Trò chơi chạy hoàn toàn offline trong phòng máy trường học.
2. **Triển khai lên nền tảng Static Hosting (Vercel / Netlify / GitHub Pages):**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Lưu ý: Không tự động xuất bản ra dịch vụ ngoài khi chưa được chủ dự án cho phép.
