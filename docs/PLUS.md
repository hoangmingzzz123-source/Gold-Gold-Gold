# Vận hành Sổ Vàng Plus V1

Gói học tập cho một người, 19.000 ₫ trả một lần, không tự gia hạn. Tách gói này khỏi bảng giá và các tính năng miễn phí. Chưa mở bán. Phạm vi mặc định là bản web đầy đủ. Bản Academy tĩnh không có chức năng mua.

## Trải nghiệm và nội dung

- Tại `/#plus`, thử trước một câu hỏi. Chọn dùng thử để mở ba công cụ, bốn đường giá mẫu và bốn câu đố trong 24 giờ trên trình duyệt. Chỉ phiên có quyền trả phí hoặc quà tặng mới tải được Excel qua API, nhận đủ 100 câu và 24 tập bổ sung và có phần chỉnh giá từng tháng. Có thể kết thúc và mở lại. Chế độ này miễn phí, không tạo đơn hay gọi payOS. Cookie thử không có giá trị ở chế độ bán.
- Mua vàng so cùng số vốn ban đầu. Mua hết lô đủ tiền ngay tháng đầu hoặc cho phép chi lũy kế k/12 vốn tại tháng k. Giá trị cuối mỗi kỳ bằng lượng nắm giữ nhân giá thu lại cộng tiền chưa chi. Bốn đường giá hư cấu, không dự báo thị trường. Mô hình chưa tính lãi của tiền mặt hay phí khác.
- Mục tiêu dùng lãi suất năm hiệu dụng quy đổi sang tháng và tiền góp cuối kỳ. Kiểm tra mức góp bằng cách cộng dồn từng tháng. Cú sốc tách giá trị sau biến động khỏi tiền mặt có thể chi ngay. Xem [công cụ lãi kép](https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator) và [tác động của chi phí](https://www.investor.gov/introduction-investing/investing-basics/investment-products/understanding-fees).
- Bài tập có 100 câu chia 10 bộ cùng lượt luyện phần sai. Gồm 16 câu nền, 24 câu vận dụng theo truyện và 60 bài tính theo 15 dạng với 4 bộ dữ liệu. Có thể lưu bản in ba bài hoặc tải Excel có sẵn 6 trang và 221 công thức. Để cập nhật tệp mẫu chạy `python scripts/workbook.py` với openpyxl và kiểm thử lại. Trình duyệt dùng fflate khi người dùng yêu cầu ghi số liệu vào bản sao. Dữ liệu đầu vào không đi qua API. Mở bằng phần mềm hỗ trợ tự tính lại công thức Excel.
- Bản mẫu và mã nguồn ở kho công khai. Việc xác minh quyền chỉ bảo vệ dịch vụ trực tuyến. Nếu bán nội dung độc quyền, quản lý học liệu và tệp gốc riêng trong quy trình triển khai bảo mật, thay các mẫu trước khi đóng gói và không đẩy chúng lên GitHub công khai. Tệp khách đã tải không thể thu hồi từ xa.

## Sổ, báo cáo và phân quyền

- Mở `/#so`. Sổ cơ bản và chức năng lấy lại dữ liệu độc lập với trạng thái gói. Khi vào sổ và khi trở lại thẻ, GET `/api/plus?op=access` chỉ trả cờ quyền, không gửi nội dung sổ. Tính năng tính trên máy có thể bị sửa bởi người kiểm soát trình duyệt. Không coi việc ẩn giao diện là bảo vệ nội dung độc quyền.
- Bản V1 đã mở bằng quà hoặc đơn hợp lệ dùng cùng tính năng mới. Nội dung trọn bộ do API trả về, còn hình là tài nguyên công khai. Bản học tĩnh chỉ phân phối 6 tập đầu. Cần vừa kiểm tra đăng xuất vừa xác minh sổ và sao lưu không phụ thuộc cookie.
- Đã cập nhật phiên bản điều khoản hiển thị và phiên bản khi tạo đơn thành 1.2. Trước khi bán thực tế, rà soát lại cả hai trường, giá, gói và các hồ sơ đang bỏ trống. Ghi lại ngày bản đã duyệt, lưu phiên bản điều khoản theo đơn.
- Xem [phạm vi, giả định và kịch bản nghiệm thu](KE-HOACH-PLUS.md).

## Mã quà tặng cá nhân

- Vào [Nhập mã quà tặng](https://gold-gold-gold-psi.vercel.app/#gift) trên tên miền chính. Dán mã rồi chọn **Mở khóa miễn phí**. Thao tác này không tạo đơn, không liên hệ cổng thanh toán và không ghi nhận doanh thu. Chỉ chấp nhận mã khi không có đơn đang xử lý hoặc quyền đã trả phí trên trình duyệt hiện tại.
- Quyền áp dụng cho V1 trong cả chế độ dùng thử và bán thật. Cùng mã có thể dùng lại trên thiết bị khác. Mã không gắn danh tính, ai có mã đều có quyền. Không dùng làm voucher khuyến mại đại trà hoặc cam kết dùng một lần. Chỉ gửi mã qua kênh riêng. Không đưa mã vào URL, thống kê truy cập, kho Git hay hệ thống ghi log.
- Máy chủ kiểm tra mã qua POST và trả cookie HttpOnly. Trình duyệt giữ cookie quà tặng 30 ngày. Đăng xuất xóa cookie của trình duyệt, không vô hiệu hóa mã hoặc bản sao cookie trên máy khác. Cơ chế này không cần cơ sở dữ liệu và có thể thu hồi đồng loạt bằng đổi giá trị xác minh. Khi cần kiểm soát số lượt dùng, thiết bị hoặc thời hạn phía máy chủ phải bổ sung sổ cấp quyền riêng.
- Mặc định máy chủ chỉ có bản băm xác minh cho một mã tại tên miền chính. Để thay mã hoặc thử ở môi trường khác, chạy riêng `node scripts/issue-gift.mjs` trong terminal không ghi log, giữ kín trường `code`. Chỉ dùng trường `verifier` làm biến môi trường máy chủ `PLUS_GIFT_HASH` rồi triển khai lại. Giá trị `off` tắt mã. Xóa biến sẽ dùng lại cấu hình mặc định ở tên miền chính. Nếu mã bị lộ, thay hoặc xóa cả bản băm mặc định trước khi bỏ biến ghi đè.
- Giới hạn tần suất cho thao tác gift tại hạ tầng. Không đưa nội dung yêu cầu, cookie hoặc mã thật vào theo dõi lỗi. Bài kiểm thử sử dụng mã giả lập riêng.

## Cấu hình trước khi bán

1. Rà soát [hồ sơ thương mại](THUONG-MAI.md) cho bản thị trường, hợp đồng nhà cung cấp dữ liệu, điều kiện hosting thương mại, kiểm soát dữ liệu cá nhân, quyền nội dung, đăng ký hoặc thông báo liên quan, thuế và hóa đơn. Công bố thông tin thật trong `src/operator.json`, gồm nơi và thời hạn lưu đơn, quy trình và thời hạn giải quyết hoàn tiền. Chạy `SOVANG_REVIEW_FILE=/duong-dan-rieng/review.json node scripts/check-commercial.mjs market`. Lệnh chỉ kiểm tra tham chiếu. Chủ dịch vụ cần thẩm định hồ sơ và xác nhận trước khi bán.
2. Dùng môi trường riêng và cơ sở dữ liệu Neon PostgreSQL. Áp dụng `server/plus.sql` bằng vai trò migration. Cấp quyền SELECT, INSERT, UPDATE trên sv_orders và SELECT, INSERT, DELETE trên sv_sessions cho vai trò ứng dụng, không cấp quyền quản trị. Cấu hình sao lưu, phục hồi, thời hạn lưu và xóa phiên hết hạn hằng ngày bằng `DELETE FROM sv_sessions WHERE expires <= now();`. Không dùng chung dữ liệu đơn và khóa giữa môi trường thử và thật.
3. Khai báo bí mật phía máy chủ ở Production. Không dùng tiền tố VITE_, không đưa giá trị thật vào kho, log hay tin nhắn. Bảo vệ tài khoản quản trị bằng xác thực đa yếu tố.

| Tên | Mục đích |
| --- | --- |
| PLUS_MODE | demo cho bản miễn phí. live cho máy chủ xác minh đơn. Thiếu cấu hình bắt buộc ở live sẽ báo lỗi. |
| PUBLIC_ORIGIN | Địa chỉ HTTPS chuẩn, không có dấu / cuối, trùng tên miền nhận thanh toán |
| DATABASE_URL | Chuỗi kết nối Neon của vai trò ứng dụng |
| PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY | Thông tin kênh payOS của đơn vị bán, chỉ dùng trong máy chủ |
| PLUS_SALES | Để trống để chặn đơn mới. Chỉ đặt approved-v1 sau khi duyệt và điền đủ thông tin người bán. |

4. Đăng ký webhook HTTPS trên tên miền chuẩn, đường dẫn `/api/plus?op=webhook`. Kiểm tra phản hồi xác nhận đăng ký. Không bật trang thử hoặc chuyển hướng đăng nhập trên đường dẫn này. Áp dụng giới hạn tần suất tại hạ tầng cho create, restore và sync theo nguồn gọi, tách riêng callback của nhà cung cấp. Giới hạn mềm tạo 120 đơn/giờ toàn dịch vụ trong cơ sở dữ liệu không thay thế chống lạm dụng. Không ghi log nội dung yêu cầu, thông báo ngân hàng hoặc cookie. Bật cảnh báo lỗi, đơn creating tồn đọng và giao dịch chưa khớp.
5. Chạy `pnpm test`, `pnpm run typecheck`, `pnpm build` và `pnpm run build:academy`. Kiểm thử tự động dùng PGlite, SDK payOS và dữ liệu giả. Không chuyển tiền. Kiểm tra riêng webhook, hủy, hết hạn, quay lại từ ứng dụng ngân hàng, khôi phục trên máy khác và quy trình hoàn tiền bằng kênh được chủ dịch vụ cho phép trước khi mở cho khách. Không coi demo nội bộ là sandbox của payOS. Xem [SDK](https://payos.vn/docs/sdks/back-end/node/), [webhook](https://payos.vn/docs/du-lieu-tra-ve/webhook/) và [hướng dẫn thử của payOS](https://payos.vn/payos-co-sandbox-khong-cach-test-thanh-toan-an-toan-truoc-khi-go-live/).

## Thanh toán và xử lý sự cố

- Khách xem giá, lưu riêng mã khôi phục, xác nhận điều khoản, rồi đến trang payOS. Liên kết yêu cầu hết hạn sau 30 phút. Mã khôi phục có 24 byte ngẫu nhiên, máy chủ giữ bản băm. Đây là chìa khóa truy cập. Không gửi cho hỗ trợ. Cookie phiên HttpOnly, Secure, SameSite=Lax có hạn 30 ngày. Hết phiên có thể dùng mã đã lưu trên máy mới. Đăng xuất xóa phiên ở máy đang dùng.
- Máy chủ định giá cố định và ràng buộc một đơn cho mỗi mã. Một mã mới trên thiết bị khác có thể tạo đơn khác. Luôn đối chiếu trước khi trả lại. Trạng thái trên URL quay lại không cấp quyền. Máy chủ xác thực webhook qua SDK, truy vấn payOS, đối chiếu liên kết, mã đơn, giá, số đã trả và phần còn thiếu. Chỉ pending có thể chuyển thành paid. Kiểm tra trạng thái sau khi quay lại cũng truy vấn trực tiếp payOS, phòng webhook đến chậm. Tham khảo [hướng dẫn OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html).
- Nếu bị gián đoạn lúc tạo liên kết, không tạo lại bừa. Tra soát bằng mã đơn ở payOS và cơ sở dữ liệu. Chỉ gắn lại liên kết sau khi xác minh độc lập đúng đơn, tiền và người bán. Đơn thiếu hoặc thừa tiền, thanh toán sau đóng, mất mã, thu trùng hoặc yêu cầu hóa đơn cần người có thẩm quyền xử lý qua kênh riêng. Không coi mã đơn công khai là bằng chứng sở hữu. Nếu cần đổi mã, xác minh chủ đơn, thay bản băm và thu hồi toàn bộ phiên cũ trong cùng giao dịch.
- Đối soát giao dịch và thực hiện hoàn tiền theo chính sách đã công bố qua đơn vị thanh toán. Sau khi hoàn toàn bộ đã được xác nhận, vai trò quản trị cập nhật bằng câu lệnh tham số hóa `UPDATE sv_orders SET status='revoked', revoked=now(), checkout=NULL WHERE code=$1 AND status='paid' RETURNING code;`. Ghi nhận lý do và chứng từ trong hồ sơ riêng. Lệnh này chỉ thu hồi quyền, không chuyển tiền. Webhook lặp không mở lại đơn đã thu hồi.
- Khi cần dừng nhận đơn mới, bỏ PLUS_SALES và triển khai lại, giữ PLUS_MODE=live, cơ sở dữ liệu và khóa đối soát. Kiểm tra liên kết đang chờ trước khi hủy ở payOS. Bảo đảm khách cũ còn quyền, có hỗ trợ và có thể tải lại sổ. Thay đổi giá, thời hạn, điều khoản hoặc sản phẩm cần phiên bản và migration tương ứng, giữ quyền đã mua.
