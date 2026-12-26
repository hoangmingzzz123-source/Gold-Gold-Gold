# Sổ Vàng 2.0

Bảng giá vàng, sổ tích lũy nhẫn Phú Quý, công cụ tính chi phí và theo dõi cổ phiếu Việt Nam. React 19, TypeScript, Vite, Tailwind CSS 4. Font chữ và hình minh họa được phục vụ trong ứng dụng.

## Tab Gợi ý

Chọn Vàng hoặc Cổ phiếu, Mua hoặc Bán, loại vàng hoặc mã cổ phiếu và số lượng. Bấm **Xem gợi ý** để tải báo giá cho lựa chọn này. **Xem chi tiết** mở nguồn, thời điểm, phép tính và lý do. Có thể chỉnh kế hoạch Phú Quý hoặc chuyển sang bảng giá đã chọn. Dùng **Kiểm tra lại** để tải giá mới. Ứng dụng không đặt lệnh.

- Nhẫn tròn Phú Quý dùng kế hoạch bên dưới. Khi bán, so sánh giá cửa hàng mua lại với tổng vốn đã nhập chia số chỉ đang giữ. Chưa trừ phí bán. Chỉ xem là đạt khi có đủ số lượng và hai bảng cùng hãng khớp giá và giờ trong hạn.
- Vàng khác so sánh giá cùng chiều với trung bình 7 ngày liền trước. Giờ chung của bảng không xác nhận riêng sản phẩm.
- Cổ phiếu dùng trung bình 20 giá đóng cửa điều chỉnh trước ngày hiện tại theo giờ Việt Nam. Chỉ sử dụng nếu đủ 20 phiên có dữ liệu trong 45 ngày và phiên cuối cách hôm nay tối đa 7 ngày. Báo giá phải cùng ngày và còn hạn theo cài đặt, tối đa 15 phút. Giá theo phiên không cho biết lệnh có khớp hay không.
- Các khoảng trên là quy ước so sánh của ứng dụng. Mốc mua là mức bằng hoặc thấp hơn trung bình, mốc bán là mức bằng hoặc cao hơn. Mốc có thể không trùng bước giá thực tế. Kiểm tra giá chờ bán khi mua, giá chờ mua khi bán và thuế phí. Dữ liệu quá hạn chỉ dùng minh họa. Các mốc này không dự báo giá hoặc bảo đảm lợi nhuận.

## Khởi động

Dùng Node 22.13+ hoặc Node 24 và pnpm 10.34.3.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Các bước kiểm tra và chạy bản dựng

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm start
```

Sau khi build, cũng có thể chạy trực tiếp `node start.mjs` rồi mở http://127.0.0.1:4173. Server cục bộ chỉ lắng nghe loopback. Dev và preview của Vite gắn cùng hai API qua middleware.

Trên Vercel dùng preset Vite, thư mục gốc dự án, lệnh build `pnpm build`, đầu ra `dist` và giữ hai Node Functions trong `api/`. Chỉ tải thư mục dist lên máy chủ tĩnh sẽ thiếu API. Sau khi triển khai, kiểm tra `/api/phu-quy` và `/api/market?kind=gold` trả JSON. Không cần API key để tải giá.

## Nguồn và đơn vị

| Dữ liệu | Xử lý | Giới hạn |
| --- | --- | --- |
| [Phú Quý](https://phuquygroup.vn/) và [bảng bán lẻ](https://banggia.phuquygroup.vn/) | Chỉ đọc Nhẫn tròn Phú Quý 999.9 theo đồng/chỉ, cột bán lẻ, giờ VN. | Hai trang cùng hãng, không độc lập. Không xác nhận còn hàng hay giá tại từng chi nhánh. Cấu trúc HTML thay đổi có thể làm gián đoạn cập nhật. |
| [Vàng Today](https://www.vang.today/en/api) và [nguồn dự phòng](https://giavang.now/) | Đọc danh sách data và bản đồ prices. Chia giá trong nước cho 10 để đổi lượng ra chỉ. | Loại XAUUSD khỏi bảng. Nếu chỉ có timestamp chung thì ghi rõ. PQHN24NTT và PQHNVM giữ tên PNJ như tài liệu nguồn. |
| [VNDIRECT](https://api-finfo.vndirect.com.vn/v4/stock_prices?q=code:FPT&size=1) | close cho bảng, adClose cho biểu đồ. Đổi nghìn đồng sang đồng. pctChange theo điểm phần trăm hiển thị của nguồn. | Giá của phiên hiện tại có thể chưa chốt. Lịch sử chỉ lấy phiên trước ngày hiện tại, không tự điền các phiên thiếu. |
| [ExchangeRate-API](https://www.exchangerate-api.com/) | VND cho 1 USD, dùng khi quy đổi vàng quốc tế. | Tỷ giá tham khảo trong vòng 48 giờ, không phải giá mua bán ngoại tệ tại quầy. |

Bảng vàng tự tải lại mỗi 5 phút khi trang hiển thị. Giới hạn tuổi giá mặc định 30 phút, xét theo lúc niêm yết, không xét theo giờ tải. Hạn dùng là ngưỡng loại trừ. Giá tại đúng thời điểm hết hạn được coi là cũ. Máy cần đặt đồng hồ đúng. Khi trang nguồn bị lỗi, xem nhãn cảnh báo và đối chiếu trực tiếp.

## Cách tính và gợi ý

- Giá mua vàng của người dùng là giá cửa hàng bán ra. Giá thanh lý là giá cửa hàng mua vào. Lỗ khi giao dịch ngay bằng tiền mua trừ tiền bán cộng tổng phí. Tỷ lệ lỗ chia cho tiền mua trước phí. Tỷ lệ giá mua lại cần tăng để hòa vốn chia cho tiền bán trước phí. Giả định tổng phí nhập vào là cố định.
- [Quy đổi](https://dost.haiphong.gov.vn/quan-ly-do-luong/h-o-lng-kim-hoan-1432.html) dùng 3,75 g/chỉ, 10 chỉ/lượng, 31,1034768 g/oz troy.
- Mục tiêu mẫu có thể chỉnh sửa trong Tích lũy. Giới hạn giá là điều kiện nhỏ hơn nghiêm ngặt. Mức ưu tiên và chênh tối đa có tính cả dấu bằng. Chỉ xét 1 chỉ khi còn mục tiêu và biết ngân sách đủ trước phí. Thiếu dữ liệu, sai đơn vị, giá nhập tay, giá cũ, kho lưu, hai bảng không cùng thời điểm hay lỗi tải đều chặn gợi ý mua. Không chấm điểm dự đoán.
- Mô phỏng đặt 1 chỉ mỗi 7 ngày từ đầu khoảng có dữ liệu đầy đủ. Tính thanh lý toàn bộ vào ngày cuối theo giá mua vào. Không giả định mức phí, lãi tiền nhàn rỗi hoặc khả năng thực hiện trong từng ngày. Mô phỏng độc lập với sổ tích lũy.
- [RSI](https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/rsi) khởi tạo bằng 14 biến động đầu, sau đó làm mượt Wilder. Không gán 50 cho chuỗi phẳng. [SMA200](https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/sma) chỉ tính khi có 200 mốc. Không thay cửa sổ 200 bằng 30 ngày. Phạm vi biểu đồ cổ phiếu chỉ thay đổi phần nhìn. Chỉ báo dùng tối đa 250 bản ghi đã tải. Không dùng để phát lệnh giao dịch.
- Khoảng lịch sử vàng bỏ hôm nay để tránh trộn giá chưa chốt. Nguồn trả 30 ngày có cả hôm nay có thể hiển thị 29/30. Không nội suy dữ liệu bị thiếu.

## Dữ liệu cá nhân

Tùy chọn lưu kế hoạch mặc định tắt. Nếu bật, trình duyệt lưu trên thiết bị và không mã hóa. Bỏ chọn rồi áp dụng để xóa bản lưu. Xóa khóa cấu hình cũ landosol-settings khi mở trang trên cùng origin. Nên đổi khóa API từng lưu ở bản trước. Giá nhập tay và khóa AI hiện tại chỉ nằm trong phiên trang. AI chỉ nhận chủ đề và tiêu đề bài học khi bấm chọn bài, dùng khóa cá nhân gửi trực tiếp từ trình duyệt đến nhà cung cấp đã chọn. Không dùng khóa chung của hệ thống trong frontend. AI không thể sửa giá, ngưỡng hoặc gợi ý. Khi không có khóa, ứng dụng chọn bài cục bộ.

## Kiểm tra

Các kiểm thử Node dùng dữ liệu giả lập, không cần mạng. Xác minh thực tế bằng cách đổi sản phẩm, ngày, kiểm tra hai cột giá với bảng gốc, thử giá thủ công, mất mạng, sửa kế hoạch và bỏ lưu. Cần thử lại các nguồn từ môi trường triển khai vì giới hạn truy cập theo vùng có thể khác nhau.
