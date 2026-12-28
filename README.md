# KOF'98 Helper

Cẩm nang cá nhân dạng **Web App / PWA** (Dark Mode phong cách KOF, hoạt động **offline**, tự động kiểm tra & cập nhật dữ liệu từ [98qvtw.com](https://www.98qvtw.com/trang-ch%E1%BB%A7)).

## Tính năng chính

- **Võ sĩ (LR / UR / SR)**: Tìm kiếm tức thì (tên Việt/Trung, kĩ năng, hiệu ứng) & lọc đa tiêu chí (Tư chất, Hệ Đả/Vệ/Kĩ, Mùa giải, Năm ra mắt, Nhãn, Hồn lực, Trạng thái tài khoản).
- **Hồ sơ Võ sĩ chi tiết**: Kĩ năng theo mốc (Nội tại, Nhị/Tứ/Lục Môn SMAX, Vũ khí MAX), Duyên, Nhãn, Duyên ngầm, Hồn lực mặt sau (`1–5⭐️`) và **Ghi chú riêng theo phiên bản server** (không bị ghi đè khi cập nhật).
- **Xây dựng Đội hình (Team Builder)**: 6 vị trí (Hàng trước / Hàng sau) + 3 Viện trợ, tự động kiểm tra Duyên đồng đội (tính cả võ sĩ đã sở hữu), Duyên ngầm, Hệ, Hồn lực, Nhãn và cảnh báo chiến thuật.
- **So sánh Võ sĩ**: Đặt cạnh 2–4 võ sĩ để đối chiếu trực tiếp tư chất, hệ, nhãn, hồn lực và từng bậc kĩ năng.
- **Kiến thức & Tính năng**: Viện trợ (99 võ sĩ, xem nhanh 6 bậc *Trắng → Đỏ*), Tính năng game (lọc theo ngày mở server / cấp độ, có ghi chú riêng), Kiến thức nền tảng và Mùa S2. *(Đã lược bỏ hoàn toàn Thông báo NPH, Thông tin cập nhật & Mẹo vặt.)*
- **Theo dõi Tài khoản & Sao lưu**: Lưu trạng thái sở hữu, số sao, Bát môn, Vũ khí MAX, Hồn lực mặt sau, Huy hiệu/Sách trong **IndexedDB** + Xuất/Nhập file backup JSON.

## Chạy cục bộ

```bash
npm install
npm run dev
```

Đồng bộ dữ liệu mới nhất từ `98qvtw.com`:

```bash
npm run sync
```

Build bản production PWA:

```bash
npm run build
```

## Tự động cập nhật & Deploy lên GitHub Pages

Dự án đã tích hợp sẵn workflow tại `.github/workflows/sync-data.yml`:
1. Tạo repository mới trên GitHub và push toàn bộ thư mục `D:\APP KOF` lên nhánh `main`.
2. Trên GitHub → **Settings → Pages → Build and deployment → Source**: chọn **GitHub Actions**.
3. Trên GitHub → **Settings → Actions → General → Workflow permissions**: chọn **Read and write permissions** (để bot tự commit `public/data/*.json` khi có võ sĩ mới).
4. Workflow sẽ tự chạy mỗi ngày lúc **10:00 (giờ Việt Nam)** để kiểm tra dữ liệu mới từ `98qvtw.com` và deploy PWA. Khi bạn mở app trên máy tính hoặc điện thoại có mạng, app tự kiểm tra `version.json` và đồng bộ dữ liệu mới vào IndexedDB (dữ liệu cá nhân luôn được giữ nguyên).

## Lưu ý về logo

Logo app hiện dùng trực tiếp `public/logo.png` (`1724x2304`, ~6.87 MB). Nếu muốn icon cài ra màn hình chính điện thoại sắc nét và nhẹ nhất, bạn có thể cắt/nén `public/logo.png` về dạng ảnh vuông `512x512` PNG bất kỳ lúc nào.
