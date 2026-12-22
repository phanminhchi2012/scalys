# Scalys

Website bán thú cưng bò sát, phụ kiện và dịch vụ chăm sóc.

- **Backend:** Java 21, Spring Boot, Spring Security, JPA/Hibernate, Flyway, PostgreSQL
- **Frontend:** React, Vite
- **Triển khai:** Render (API), Cloudflare Pages (giao diện), Neon (database và lưu trữ ảnh/video)

Web demo: https://scalys.pages.dev

## Chức năng

**Khách hàng:** xem, tìm và lọc sản phẩm; giỏ hàng; thanh toán COD, VNPay, ZaloPay (sandbox); giữ pet bằng cọc 10% trong 7 ngày; đặt dịch vụ; tra cứu đơn; tài khoản riêng hoặc đăng nhập Google; mã khuyến mãi; gửi liên hệ và yêu cầu bảo hành kèm video.

**Quản trị:** tổng quan doanh thu; quản lý sản phẩm, tồn kho, đơn hàng, khuyến mãi, liên hệ, bảo hành, người dùng; nhật ký hoạt động. Tài khoản `STAFF` không được xem nhật ký, tạo khuyến mãi hoặc quản lý nhân viên.

## Chạy trên máy

Cần JDK 21, Node.js 22 và PostgreSQL.

1. Tạo database trống `scalys` và một tài khoản có quyền tạo bảng.
2. Chép `local-dev.properties.example` thành `local-dev.properties` rồi điền thông tin database và tài khoản quản trị. Các mục VNPay, ZaloPay, Google và email là tùy chọn.
3. Chạy backend: `.\mvnw.cmd spring-boot:run` (cổng 2012). Flyway tự tạo bảng và nạp dữ liệu mẫu.
4. Chạy giao diện trong `frontend/`: `npm install`, sau đó `npm run dev`. Mở http://127.0.0.1:2003.

Không đưa `local-dev.properties` lên Git.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `src/main/java/.../controllers` | Tiếp nhận HTTP, trả lỗi |
| `src/main/java/.../services` | Nghiệp vụ đơn hàng, thanh toán, khuyến mãi, tài khoản |
| `src/main/java/.../repositories`, `models`, `dtos` | Truy cập dữ liệu, bảng, dữ liệu vào/ra |
| `src/main/resources/db/migration` | Lược đồ database (Flyway) |
| `frontend/src/pages`, `components`, `services` | Trang, thành phần giao diện, gọi API |
| `frontend/functions` | Chuyển tiếp API từ Cloudflare Pages sang Render |

Sơ đồ dữ liệu: [ERD.md](ERD.md). Khi đổi database, thêm migration phiên bản mới, không sửa bản đã chạy.

## Triển khai

- **Render:** Web Service dùng `Dockerfile`, profile `demo`. Danh sách biến môi trường có trong `render.yaml`; giá trị bí mật chỉ nhập trên Render.
- **Cloudflare Pages:** thư mục gốc `frontend`, lệnh `npm ci && npm run build`, đầu ra `dist`. Nếu đổi địa chỉ Render, sửa `backendOrigin` trong `frontend/functions/[[path]].js`.
- Push lên nhánh `main` thì cả hai tự triển khai lại.

## Kiểm thử

- Backend: `.\mvnw.cmd test` (dùng database trong `local-dev.properties`)
- Giao diện: `node --test tests/*.mjs src/utils/*.test.mjs` trong `frontend/`
