# WEBSITE THƯƠNG MẠI ĐIỆN TỬ TÍCH HỢP GỢI Ý SẢN PHẨM

Đồ án kết thúc học phần **Thực tập công nghiệp** – Khoa Công nghệ Thông tin, Trường Đại học Ngoại ngữ - Tin học TP.HCM (HUFLIT).

* **Sinh viên thực hiện:** Dương Bửu Lân
* **MSSV:** 23DH111846
* **Giảng viên hướng dẫn:** ThS. Cao Tiến Thành

---

## 1. Liên kết Demo & Tài khoản kiểm thử

* **Website Demo (Frontend):** https://tmdt-ecommerce.vercel.app
* **REST API (Backend):** https://tmdt-api-qq9b.onrender.com (Ví dụ kiểm tra kết nối: https://tmdt-api-qq9b.onrender.com/api/categories)
* **Video Demo chức năng:** https://youtu.be/_0WQYNvlrOM


### Tài khoản kiểm thử trên hệ thống Demo
* **Tài khoản Quản trị viên (Admin):**
  * Email: `admin@example.com`
  * Mật khẩu: `Admin@12345`
* **Tài khoản Khách hàng mẫu (Đã có đơn hàng hoàn tất để test đánh giá & gợi ý):**
  * Email: `test@example.com` (hoặc đăng ký tài khoản mới trực tiếp trên web)
  * Mật khẩu: `Admin@12345`

---

## 2. Kiến trúc & Công nghệ sử dụng

Hệ thống được thiết kế theo mô hình kiến trúc 3 tầng (3-tier) và triển khai hoàn toàn trên các nền tảng PaaS:

* **Frontend (Vercel):** React 18, TypeScript, Vite, React Router.
* **Backend (Render):** Node.js (v20), Express, TypeScript, JWT, bcrypt, Zod, Helmet, CORS, express-rate-limit.
* **Database (Supabase):** PostgreSQL 17, thư viện kết nối `node-postgres` (`pg`).

### Cấu trúc thư mục
```text
WEBSITE-TMDT/
├── backend/         # Mã nguồn REST API (Node.js + Express + TypeScript)
├── frontend/        # Mã nguồn giao diện người dùng (React + TypeScript + Vite)
