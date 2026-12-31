# PROJECT_CONTEXT.md — KOF'98 Helper

Tài liệu tổng hợp toàn bộ kiến trúc, tính năng đã hoàn thiện, quy tắc kỹ thuật, trạng thái dữ liệu và các hạng mục có thể làm tiếp cho dự án **KOF'98 Helper** (`D:\APP KOF`).

> **Bảo mật:** File này tuyệt đối không chứa API key, token hay thông tin nhạy cảm.

---

## 1. Tổng quan dự án

- **Tên hiển thị:** `KOF'98 Helper`
- **Thư mục gốc:** `D:\APP KOF` *(giữ nguyên tên thư mục để không ảnh hưởng đường dẫn)*
- **Repository:** `https://github.com/thienviin/kof98-helper.git` (Public, nhánh `main`)
- **Git config `--local` riêng cho dự án:** `thienviin <vinhhaihuoc09@gmail.com>` *(không ghi đè `--global` toàn máy)*
- **GitHub Pages:** `https://thienviin.github.io/kof98-helper/`
- **Mục đích:** Web App / PWA cá nhân tra cứu võ sĩ, viện trợ, tính năng, xây đội hình, so sánh, tính nguyên liệu nâng cấp Tư chất 15, theo dõi tài khoản và hỏi đáp Trợ lý AI cho game *Quyền Vương 98 / KOF'98 UM OL*.
- **Nguồn dữ liệu chính:** `https://www.98qvtw.com` *(đã loại bỏ hoàn toàn: `thông-báo-nph`, `thông-tin-cập-nhật`, `mẹo-vặt` do khác phiên bản server người dùng chơi)*, bổ sung thêm:
  - 19 võ sĩ cổ điển Tư chất 11 (`N`) & 12 (`R`) kèm ảnh chân dung `.webp` từ SNK Wiki (`scripts/classicFighters.mjs`).
  - Bảng nguyên liệu Sao / Đẳng (23 bậc) / Bát Môn (`15 → 15+`, chi tiết từng ngọc 1–5) từ ảnh người dùng gửi & `kofjav.com`.

---

## 2. Cấu trúc dự án

```text
D:\APP KOF
├── .github/
│   └── workflows/
│       └── sync-data.yml              # Auto-sync hàng ngày + build & deploy GitHub Pages
├── public/
│   ├── data/
│   │   ├── version.json               # Manifest phiên bản, counts & SHA-256 hashes
│   │   ├── fighters.json              # 228 võ sĩ (TC 15 / 14 / 13 / 12 / 11)
│   │   ├── strikers.json              # 99 viện trợ + quy tắc thi triển
│   │   ├── features.json              # 35 tính năng game (gắn ảnh local ./images/features/)
│   │   ├── knowledge.json             # 5 bài kiến thức (Chỉ số, Nhãn, HH-Sách, ĐT, Suy yếu)
│   │   ├── season.json                # Dữ liệu Mùa giải S2
│   │   └── events.json                # Thông báo sự kiện chính thức từ 98kof-us (đã dịch VI)
│   ├── images/                        # Ảnh cục bộ (offline-ready, không lỗi 403)
│   │   ├── fighters/                  # 209 avatar 98qvtw (=w240) + 19 ảnh classic-*.webp
│   │   ├── strikers/                  # 99 avatar viện trợ (=w240)
│   │   ├── features/                  # 35 ảnh tính năng (7 ảnh EN + 28 ảnh bục sạch 98qvtw)
│   │   └── orochi-power/              # 48 ảnh chụp gốc Sức mạnh Orochi từ game (8 × 6)
│   └── logo.png                       # Logo & PWA icon (1724x2304, ~6.87 MB)
├── scripts/
│   ├── sync.mjs                       # Scraper đồng bộ 98qvtw.com + tải ảnh cục bộ + merge classic
│   ├── sync-events.mjs                # Scraper & dịch tự động sự kiện từ 98kof-us.game-bean.com
│   └── classicFighters.mjs            # Dữ liệu cố định 19 võ sĩ Tư chất 11 (N) & 12 (R)
├── src/
│   ├── components/
│   │   ├── Layout.tsx                 # Sidebar desktop, mobile header/bottom nav, offline status, AI drawer
│   │   ├── FighterAvatar.tsx          # Avatar kèm viền theo tư chất + badge số 15/14/13/12/11 + hệ
│   │   ├── ConfirmDialog.tsx          # Modal xác nhận Dark Mode (Esc / click nền để hủy)
│   │   ├── LrUpgradeCalculator.tsx    # Máy tính nguyên liệu Tư chất 15 (Sao / Đẳng / Bát Môn)
│   │   ├── OrochiPowerShowcase.tsx    # Cây thiên phú 8 nguyên tố + 48 ảnh gốc + Lightbox
│   │   ├── TeamOrochiPanel.tsx        # Panel tích hợp buff Orochi theo vị trí Ô 1–6 trong Đội hình
│   │   ├── CloudSyncCard.tsx          # Giao diện Đồng bộ đa thiết bị Real-time (Sync Key / Firebase)
│   │   ├── AiChatDrawer.tsx           # Nút nổi "Hỏi AI" + khung chat RAG + badge provider/model & 429
│   │   └── AiConfigCard.tsx           # Cấu hình Multi-Provider AI, key riêng, bật/tắt & thứ tự 429
│   ├── data/
│   │   ├── lrUpgradeCosts.ts          # Hằng số nâng sao, tăng đẳng 23 bậc & Bát Môn 8 cửa (15 → 15+)
│   │   └── orochiPower.ts             # Dữ liệu 8 nguyên tố × 6 thiên phú + lưu nhánh build cục bộ
│   ├── db/
│   │   └── database.ts                # Dexie.js (IndexedDB): tách riêng wiki cache và dữ liệu cá nhân
│   ├── pages/
│   │   ├── FightersPage.tsx           # Danh sách võ sĩ, lọc đa tiêu chí, ghim yêu thích theo sức mạnh
│   │   ├── FighterDetailPage.tsx      # Hồ sơ chi tiết, tóm tắt kĩ năng mở/đóng, tab Nguyên liệu & Ghi chú
│   │   ├── TeamBuilderPage.tsx        # 6 slot chính + 3 viện trợ, kiểm tra duyên/duyên ngầm/hệ/hồn lực/Orochi
│   │   ├── ComparePage.tsx            # So sánh trực tiếp 2–4 võ sĩ
│   │   ├── KnowledgePage.tsx          # Viện trợ / Tính năng (chia 3 nhóm có ảnh) / Kiến thức / Mùa S2
│   │   ├── FeatureDetailPage.tsx      # Trang đọc chi tiết tính năng + tích hợp OrochiPowerShowcase
│   │   ├── EventsPage.tsx             # Tab Sự kiện: đọc chi tiết trong app, gạt VI/EN, offline cache
│   │   └── AccountPage.tsx            # Tiến độ tài khoản, Cloud Sync, Backup JSON, Cấu hình AI
│   ├── services/
│   │   ├── syncService.ts             # Tự động check ./data/version.json và tải diff vào IndexedDB
│   │   ├── firebaseConfig.ts          # Đọc cấu hình Firebase từ .env (VITE_FIREBASE_*) hoặc localStorage
│   │   ├── cloudSyncService.ts        # Đồng bộ 2 chiều real-time (Firestore onSnapshot, SHA-256 docId)
│   │   └── aiService.ts               # Multi-provider AI (Gemini + OpenAI-compatible), 429 fallback, RAG
│   ├── store/
│   │   └── useAppStore.ts             # Zustand store quản lý state app, roster, teams, compare, toast
│   ├── types.ts                       # Kiểu dữ liệu + APTITUDE_LABEL/SHORT/NUM + ROLE_META/RARITY_META
│   ├── utils/
│   │   ├── teamAnalysis.ts            # Phân tích đội hình + PARTNER_ALIASES xử lý lệch tên từ 98qvtw
│   │   └── skillSummary.ts            # Rút gọn kĩ năng dài thành tag + bullet ý chính (offline)
│   ├── index.css                      # Design tokens Dark Mode KOF + Tailwind v4 @layer components
│   ├── App.tsx                        # HashRouter + màn hình chờ thương hiệu KOF'98 Helper
│   ├── main.tsx                       # Entry point + đăng ký Service Worker (virtual:pwa-register)
│   └── vite-env.d.ts                  # Type declarations cho Vite & vite-plugin-pwa
├── .gitignore                         # Chặn node_modules, dist, .env*, *.pem, *.key, *.log
├── index.html                         # Title "KOF'98 Helper", favicon/apple-touch-icon ./logo.png
├── package.json                       # Scripts: dev, build, preview, sync, sync:quick, sync:events
├── tsconfig.json
├── vite.config.ts                     # base './', HashRouter, VitePWA + Workbox runtimeCaching
└── README.md
```

---

## 3. Trạng thái dữ liệu & commit hiện tại

- **Commit mới nhất trên `main`:** `9add0f2` (`feat: add 19 Apt 11/12 classic fighters with portraits, standardize TC 11-15 labels, add ConfirmDialog`)
- **Working tree:** sạch (không có thay đổi chưa commit).
- **Số liệu trong `public/data/version.json` (`2026-12-28T07:28:50.985Z`):**
  - **228 võ sĩ:** `147` Tư chất 15 (`LR`) · `26` Tư chất 14 (`UR`) · `36` Tư chất 13 (`SR`) · `16` Tư chất 12 (`R`) · `3` Tư chất 11 (`N`)
  - **99 viện trợ** (kèm quy tắc thi triển & 6 bậc *Trắng → Đỏ*)
  - **35 tính năng** (18 Lực chiến · 9 Chế độ chơi · 8 Tính năng khác; 35/35 có ảnh local)
  - **5 bài kiến thức** + **1 trang Mùa giải S2**
  - **Duyên còn thiếu sau khi thêm 19 võ sĩ cổ điển & alias:** `0` (`[]`)
- **Auto-sync GitHub Actions:** đã xác nhận chạy thực tế và tạo các commit `68c2c6c`, `a9a7c63`, `5940fd5` từ `github-actions[bot]`.

---

## 4. Các tính năng đã hoàn thiện

1. **Danh sách & Tra cứu Võ sĩ (`FightersPage.tsx`):**
   - Tìm kiếm toàn văn (tên Việt/Trung, nguồn, hồn lực, nhãn, nội dung kĩ năng).
   - Lọc đa tiêu chí: Tư chất (`TC 15 / 14 / 13 / 12 / 11`), Hệ (`Đả / Vệ / Kĩ`), Mùa giải, Năm ra mắt, Nhãn, Hồn lực, Trạng thái tài khoản.
   - **Ghim & sắp xếp Yêu thích (♥):** luôn đẩy lên đầu, xếp theo độ mạnh giảm dần (`Sao → Bát môn → Đẳng → VK MAX → Hồn lực mặt sau → Tư chất`) rồi `tick trước → tick sau` (`favoritedAt`).
2. **Hồ sơ Võ sĩ Chi tiết (`FighterDetailPage.tsx`):**
   - Tab **Kĩ năng:** có nút **`Tóm tắt / Ẩn tóm tắt`** trên từng kĩ năng dài và nút **`Chế độ tóm tắt nhanh`** cho toàn bộ danh sách (rút gọn offline bằng `skillSummary.ts`).
   - Tab **Duyên & Nhãn**, **Hồn lực sau**, **Giới thiệu**, **Cá nhân & Ghi chú** (theo dõi sao, bát môn, đẳng, VK MAX, huy hiệu/sách, ghi chú khác biệt phiên bản server).
   - Tab **Nguyên liệu (`LrUpgradeCalculator.tsx`):** tính chính xác cho tướng **Tư chất 15**:
     - Nâng sao (`3→4: 80`, `4→5: 180`, `5→6: 280`, `6→7: 420`, tổng `960`).
     - Tăng đẳng 23 bậc (`Trắng → Đỏ +4`): `Thuốc`, `NL Chính`, `NL Phụ (×2)`.
     - Bát Môn 8 cửa (`15 → 15+`, từng ngọc `1–5`): gọi động **`Mảnh <tên võ sĩ>`** và **`Mảnh vạn năng`**, kèm điều kiện mở môn, chỉ số, đá TT, rương HH/Sách, vũ khí và vàng.
     - Có nút lưu nhanh `Sao` / `Đẳng` / `Môn` về hồ sơ cá nhân.
3. **Xây dựng Đội hình (`TeamBuilderPage.tsx`):**
   - 6 slot chính (3 trước / 3 sau) + 3 viện trợ; lưu/nhân bản/xóa nhiều đội hình (`PVP / PVE / Boss / Khác`).
   - Tự kiểm tra Duyên đồng đội (tính cả võ sĩ đã sở hữu), Duyên ngầm, cân bằng Hệ, Hồn lực, Nhãn và điều kiện kích hoạt Viện trợ; có `PARTNER_ALIASES` xử lý lệch tên/lỗi chính tả từ `98qvtw.com`.
4. **So sánh Võ sĩ (`ComparePage.tsx`):** đặt cạnh 2–4 võ sĩ đối chiếu trực tiếp tư chất, hệ, nhãn, hồn lực, duyên ngầm và từng bậc kĩ năng.
5. **Kiến thức & Tính năng (`KnowledgePage.tsx`, `FeatureDetailPage.tsx`):**
   - **Viện trợ:** tìm kiếm, lọc hệ, chọn nhanh bậc màu *Trắng → Đỏ*, xem quy tắc thi triển.
   - **Tính năng:** chia rõ 3 nhóm (**Tính năng lực chiến**, **Chế độ chơi**, **Tính năng khác**) có thumbnail cục bộ, chip đếm số lượng, lọc theo ngày mở server & cấp độ. Bấm vào thẻ mở **trang chi tiết riêng** (`/feature/:id`) có mục lục nhanh, ghi chú cá nhân và điều hướng trước/tiếp.
   - **Kiến thức (5 bài)** & **Mùa giải S2**.
6. **Tài khoản, Sao lưu & Xác nhận thao tác (`AccountPage.tsx`, `ConfirmDialog.tsx`):**
   - Thống kê sở hữu theo đủ 5 mức tư chất (`TC 15 → TC 11`), chỉnh nhanh sao/môn/VK MAX/trạng thái.
   - Xuất/Nhập file backup JSON (chỉ chứa dữ liệu cá nhân, **không** chứa API key).
   - `ConfirmDialog` Dark Mode bảo vệ toàn bộ thao tác xóa/ghi đè (xóa đội hình, lưu đè đội hình, xóa bảng so sánh, xóa ghi chú, bỏ theo dõi, tải lại cache, khôi phục backup, xóa API key, xóa lịch sử chat).
7. **Trợ lý AI Multi-Provider & Dự phòng `429` (`aiService.ts`, `AiConfigCard.tsx`, `AiChatDrawer.tsx`):**
   - Hỗ trợ **Google Gemini** (mặc định **`gemini-3.5-flash-lite`**; tự migrate từ `gemini-2.5-flash` cũ), **Groq**, **OpenRouter** (gợi ý sẵn model `:free`), **OpenAI**, **DeepSeek**, và **Custom (OpenAI-compatible)**.
   - Bật/tắt **tự động fallback khi gặp lỗi `429`** + chọn thứ tự ưu tiên (mặc định `Gemini → Groq → OpenRouter`).
   - RAG cục bộ tự trích võ sĩ, viện trợ, tính năng, kiến thức/Mùa S2, nguyên liệu TC 15, danh sách võ sĩ đã sở hữu và đội hình đã lưu.
   - Hiện rõ badge `Provider · model` trả lời + thông báo chuyển dự phòng nếu có.
8. **Tab Sự kiện (`EventsPage.tsx`, `scripts/sync-events.mjs`, `public/data/events.json`):**
   - Tự động cào danh sách và toàn bộ nội dung chi tiết từ `https://98kof-us.game-bean.com/t2/178/3576.html` mỗi ~6 giờ (tránh lỗi CORS trên GitHub Pages).
   - Tự động dịch sang tiếng Việt (ưu tiên `GEMINI_API_KEY` nếu có trong GitHub Secrets, fallback Google Translate miễn phí), cache theo `id`, lỗi mạng/rate-limit vẫn giữ nguyên dữ liệu cũ.
   - Modal đọc toàn bộ nội dung ngay trong app, gạt nhanh **Tiếng Việt / English**, huy hiệu **Mới**, tìm kiếm theo tiêu đề và lưu offline (`NetworkFirst` + `localStorage`).
9. **Sức mạnh Orochi nâng cấp & tích hợp Đội hình (`orochiPower.ts`, `OrochiPowerShowcase.tsx`, `TeamOrochiPanel.tsx`):**
   - Tích hợp nguyên gốc 48 ảnh chụp trong game (`public/images/orochi-power/` — 8 nguyên tố × 6 thiên phú), giữ chính xác 100% chữ và chỉ số (kể cả điểm khác biệt bản Global ở `Wind·VI` & `Thunder·II`).
   - Cây thiên phú 3 tầng có Lightbox phóng to (ESC / `←` `→`), chọn nhánh **Trái / Phải / Cả 2 (Quyền trượng)** và tự đồng bộ trực tiếp sang tab **Đội hình** theo từng vị trí `Ô 1–6` và toàn đội (`Ám` / `Tử`).
   - Nút **Orochi Power** và **Mở tính năng Orochi Power ↗** chuyển thẳng từ Đội hình sang đúng nguyên tố trong trang chi tiết tính năng.
10. **Đồng bộ đa thiết bị Real-time bằng Sync Key (`cloudSyncService.ts`, `firebaseConfig.ts`, `CloudSyncCard.tsx`):**
    - Dùng **Firebase Firestore** (gói miễn phí) + `onSnapshot` để đồng bộ **2 chiều real-time** giữa điện thoại và máy tính khi dùng chung 1 mã Sync Key (`KOF-XXXX-XXXX-XXXX-XXXX`, 16 ký tự ngẫu nhiên 80-bit entropy).
    - **Bảo mật & chống đoán mò:** băm **SHA-256** mã Sync Key làm `docId` trong collection `kof98_sync/{docId}`; Firestore Security Rules chỉ cho phép `get`/`create`/`update` đúng `docId` 64 ký tự hex và chặn `list` (`allow list: if false`).
    - **Dữ liệu đồng bộ:** `userRoster`, `savedTeams`, `featureNotes`, `orochiBuild` (`kof98_helper_orochi_build_v1`) và `eventsLang` (`kof98_helper_events_lang`). Tự động loại bỏ giá trị `undefined` trước khi ghi Firestore (`JSON.parse(JSON.stringify(...))`).
    - **Tuyệt đối loại trừ API key AI:** `kof98_helper_ai_config_v1` (Gemini, Groq, OpenRouter...) không bao giờ được đẩy lên Firestore.
    - **Chống xung đột & vòng lặp:** gắn `updatedAt` (ms) + `deviceId`, debounce `650ms` trước khi push, bỏ qua snapshot của chính thiết bị hiện tại và dùng cờ `isApplyingRemote` khi áp dụng dữ liệu từ Cloud; khi offline vẫn lưu cục bộ bình thường và đánh dấu chờ đẩy lại ngay khi có mạng.
    - **Cấu hình linh hoạt:** hỗ trợ dán trực tiếp `firebaseConfig` (JSON hoặc JS object) ngay trong tab **Tài khoản → nút Firebase** (lưu `localStorage`), hoặc cấu hình cố định qua `.env` (mẫu tại `.env.example`) và **GitHub Repository Variables (`vars.VITE_FIREBASE_*`)** khi build/deploy GitHub Pages.

---

## 5. Các quy tắc kỹ thuật bắt buộc

- **An toàn cho repo Public & GitHub Pages:**
  - Tuyệt đối **không** hardcode API key, không tạo `.env` chứa key, không đưa API key vào JSON backup export.
  - Mọi API key & cấu hình AI chỉ lưu cục bộ trong `localStorage` (`kof98_helper_ai_config_v1`), tách biệt hoàn toàn theo từng provider.
- **PWA & đường dẫn tương đối (subpath `/kof98-helper/`):**
  - `vite.config.ts` giữ `base: './'`, `start_url: './'`, `scope: './'`, `src: './logo.png'`.
  - Dùng `HashRouter` để không bị 404 khi F5 trên GitHub Pages.
  - Dùng đường dẫn tương đối `./data/*.json`, `./images/...`, `./logo.png`.
  - Workbox precache chỉ chứa app shell (~`636 KiB`). `data/*.json` dùng `NetworkFirst`, `images/*` & `logo.png` dùng `CacheFirst`, `maximumFileSizeToCacheInBytes: 10 * 1024 * 1024`.
- **Tách dữ liệu Wiki & Dữ liệu Cá nhân (IndexedDB / Dexie):**
  - Auto-sync (`syncService.ts`) chỉ được cập nhật bảng wiki (`fighters`, `strikers`, `features`, `knowledge`, `kv:season/manifest/strikerRules`).
  - **Không bao giờ** ghi đè `userRoster`, `savedTeams`, `kv:featureNotes` khi sync.
  - Khi thêm trường mới vào `UserFighterState` hoặc `VersionManifest`, luôn để optional (`?`) để tương thích ngược dữ liệu cũ & backup JSON.
- **Ảnh cục bộ (tránh HTTP 403 từ Google Sites):**
  - Ảnh từ `lh7-us.googleusercontent.com/sitesv-images-rt` hết hạn theo token ngắn hạn → `scripts/sync.mjs` luôn tải về `public/images/` (`=w240` cho avatar, `=w420` cho tính năng) và giữ lại file local đã tồn tại (bảo toàn ảnh tùy chỉnh của người dùng).
- **Quy ước đặt tên hiển thị (UI vs dữ liệu nội bộ):**
  - Key nội bộ trong JSON/TS vẫn giữ `'LR' | 'UR' | 'SR' | 'R' | 'N'` để tương thích sync & backup.
  - Nhãn hiển thị trên UI luôn dùng **`Tư chất 15 / 14 / 13 / 12 / 11`** (hoặc `TC 15..11`, số `15..11` qua `APTITUDE_LABEL / SHORT / NUM` trong `src/types.ts`).
  - Nguyên liệu Bát Môn luôn hiển thị **`Mảnh <tên võ sĩ>`** và **`Mảnh vạn năng`**.
- **GitHub Actions (`.github/workflows/sync-data.yml`):**
  - Quyền: `contents: write`, `pages: write`, `id-token: write`.
  - Chạy tự động `03:00 UTC` (đồng bộ cả `98qvtw.com` + sự kiện `98kof-us`), thêm lịch `0 9,15,21 * * *` (chỉ cập nhật sự kiện ~6 giờ/lần), khi `workflow_dispatch`, hoặc khi `push` lên `main`.
  - Một job `sync-and-build` duy nhất thực hiện `npm run sync` → `npm run sync:events` (tùy chọn `secrets.GEMINI_API_KEY` để dịch sát nghĩa hơn) → commit/push `public/data` & `public/images` với `[skip ci]` → chạy ngay `npm run build` (nhận 6 biến công khai `vars.VITE_FIREBASE_*` từ GitHub Repository Variables) → `upload-pages-artifact` → `deploy-pages`.
  - Khi local có thay đổi cùng lúc bot vừa push, luôn `git fetch origin && git rebase -X theirs origin/main` và đối chiếu lại SHA-256 hashes trong `public/data/version.json` trước khi push.
- **Giao diện (UI/UX & CSS):**
  - **Quy tắc UI/UX bắt buộc (`lucianlabs`):** Mỗi khi cập nhật, thêm, xóa hoặc chỉnh sửa bất kỳ thành phần giao diện/trải nghiệm nào, phải tham khảo và áp dụng các mẫu/nguyên tắc UI/UX từ `https://lucianlabs.dev/en/uxui-prompt/` (ưu tiên component gọn nhẹ không phụ thuộc thư viện nặng, hỗ trợ Dark Mode, responsive mobile/desktop, tương tác pointer/touch/keyboard mượt mà, phân cấp thị giác rõ ràng và hiệu ứng tinh tế có hỗ trợ reduced-motion).
  - **Nguyên tắc ảnh chụp trong game:** Giữ nguyên 100% độ chính xác của chữ và chỉ số trong ảnh chụp từ game (chỉ crop/đóng khung/tối ưu hiển thị theo UI `lucianlabs`, không dùng AI vẽ lại ảnh thay thế làm sai lệch thông tin).
  - Dark Mode KOF (nền `#07080D`, nhấn vàng đồng `#D4A843` / `#FFE39A` & đỏ `#E04038`, màu hệ Đả/Vệ/Kĩ rõ ràng), số liệu dùng `tabular-nums`.
  - **Quan trọng với Tailwind v4:** mọi class custom (`.kof-card`, `.kof-btn-primary`, `.kof-chip`, `.kof-nav-active`...) phải nằm **bên trong `@layer components { ... }`** trong `src/index.css` để không ghi đè các utility như `fixed`, `absolute`, `relative`.
  - Không cài thêm thư viện UI nặng; ưu tiên Tailwind + CSS thuần + `lucide-react`.
- **Lệnh shell trên Windows:**
  - Dùng `npm.cmd` thay cho `npm` (PowerShell ExecutionPolicy chặn `npm.ps1`).
  - Khi sửa code, kiểm tra build bằng `npm.cmd run build` (`tsc -b && vite build`). Trên môi trường Windows sandbox bị lỗi `EPERM realpath` với Vite thì cần chạy bước build/push/fetch ngoài sandbox.

---

## 6. Việc đang làm dở & Hướng nâng cấp tiếp (Backlog)

Hiện **không có task dở dang hay bug tồn đọng** — toàn bộ mã nguồn đã build sạch (`0` lỗi) và đã push lên GitHub (`9add0f2`). Các mục tối ưu nhẹ có thể cân nhắc làm thêm sau này:

1. **Tối ưu dung lượng `public/logo.png`:** hiện là ảnh dọc `1724x2304` (~`6.87 MB`). Nên cắt/nén thành icon vuông `512x512` (và `192x192`) PNG để icon cài ra màn hình chính điện thoại nhẹ hơn và chuẩn tỉ lệ `maskable`.
2. **Sửa 4 võ sĩ TC 15 còn `role: "unknown"`** khi crawl từ `98qvtw.com` (đã ghi nhận trước đó: `hikage`, `robert-xiv`, `shermie-sấm-sét-cuồng-nộ`, `elisabeth` — có thể kiểm tra lại trực tiếp trong `public/data/fighters.json`).
3. **Cập nhật nội dung mô tả `bio` trong `scripts/classicFighters.mjs`:** hiện phần text tiểu sử vẫn còn vài cụm `(N)` / `(R)` — có thể đổi nốt thành `Tư chất 11` / `Tư chất 12` cho đồng bộ hoàn toàn.
4. **Dọn file thừa không còn dùng:** `public/favicon.svg`, `public/icon-192.svg`, `public/icon-512.svg` (đã chuyển sang `public/logo.png`) và thêm `tsconfig.tsbuildinfo` vào `.gitignore` nếu không muốn track file cache TypeScript.
5. **Tối ưu bundle JS (>500 kB warning):** hiện chunk `dist/assets/index-*.js` ~`567 kB` (gzip `167 kB`); có thể dùng `React.lazy` tách route `TeamBuilderPage`, `KnowledgePage`, `ComparePage`, `AccountPage` để tải lần đầu nhanh hơn.
6. **Kiểm tra định kỳ danh sách model AI miễn phí:** OpenRouter `:free`, Groq và Gemini đôi khi đổi/ngừng model cũ (như `gemini-2.5-flash` đã chuyển sang `gemini-3.5-flash-lite`) → cập nhật gợi ý trong `src/services/aiService.ts` khi cần.
7. **Tính năng mở rộng tùy chọn:** máy tính tổng nguyên liệu cho cả đội hình (không chỉ từng võ sĩ), bảng kiểm tra `Kiến thức` dạng thẻ tìm kiếm nhanh, hoặc đồng bộ dữ liệu cá nhân qua GitHub Gist riêng.
