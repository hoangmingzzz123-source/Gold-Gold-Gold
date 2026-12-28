# Sổ Vàng trên điện thoại và máy tính

Bản phát triển ngày 28/12/2026. Thử bằng dữ liệu giả. Tính năng chỉ có trên máy chủ đã cập nhật nhánh này. Không có giao dịch thật, kết nối tài khoản đầu tư hoặc dịch vụ quản lý tiền.

## Mở nhanh

1. Trên iPhone hoặc iPad, mở website qua HTTPS bằng Safari. Chọn Chia sẻ → Thêm vào MH chính → bật Mở dưới dạng ứng dụng web nếu có → Thêm. Xem [hướng dẫn Apple](https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios).
2. Trên Safari cho Mac hỗ trợ ứng dụng web, chọn Tệp → Thêm vào Dock. Trên Android, mở menu Chrome → Thêm vào màn hình chính hoặc Cài đặt ứng dụng.
3. Mở biểu tượng khi có mạng. Vào **Hôm nay → Cài đặt & widget** để kiểm tra bộ nhớ đệm. Nếu máy mở trang Gợi ý, nhấn Hôm nay. Có thể mở trực tiếp đường dẫn `/#hom-nay` ở đúng tên miền.
4. Để dùng khi mất mạng, giữ dữ liệu trang. Máy tính, bài luyện tập mẫu và sổ cơ bản dùng được khi có đủ tệp giao diện. Trình duyệt có thể thu hồi bộ nhớ. Giá trực tuyến, lịch sử, nội dung từ API và xác thực Plus cần kết nối. Đóng các cửa sổ của bản cũ rồi mở lại khi có cập nhật.

**Trước khi đổi máy, đổi tên miền hoặc cài lên màn hình chính**, vào Sổ của tôi → Bảo mật. Bật lưu mã hóa, tải bản sao và giữ mật khẩu riêng. Khôi phục từ tệp ở nơi mới và kiểm tra số lượng lô, số dư, mục tiêu, nhật ký trước khi bỏ bản cũ. Bản cài và trình duyệt có thể không cùng kho dữ liệu. Hãy dùng tệp trên thiết bị, tránh thư mục đồng bộ đám mây nếu cần giữ hoàn toàn tại máy. Không đưa mật khẩu lên GitHub hoặc gửi cho hỗ trợ.

## Widget màn hình chính iOS

Thẻ giá trong web có sẵn. Widget ngoài màn hình chính dùng [Scriptable](https://apps.apple.com/vn/app/scriptable/id1405459188) của bên thứ ba. Bạn có thể bỏ qua bước này. Ứng dụng web không tự cài tiện ích WidgetKit.

1. Mở Hôm nay → Cài đặt & widget → Sao chép mã. Hoặc mở [SoVangWidget.js](../public/SoVangWidget.js) trong kho mã và sao chép phần mã nguồn.
2. Trong Scriptable, tạo script mới tên **Sổ Vàng**. Dán, kiểm tra và chạy thử. Script dùng một yêu cầu GET đến `https://gold-gold-gold-psi.vercel.app/api/phu-quy` và đường dẫn mở website chính. Không cần cấp quyền danh bạ, ảnh, tài khoản ngân hàng hay cung cấp mật khẩu.
3. Nhấn giữ màn hình chính, thêm tiện ích Scriptable cỡ nhỏ hoặc vừa. Sửa tiện ích, chọn script **Sổ Vàng**. Kiểm tra khi chạm mở đúng website. Safari có thể mở thay cho biểu tượng đã cài. Đường dẫn chính chỉ hiển thị trang Hôm nay sau khi cập nhật bản chính.
4. Khi ngừng dùng, gỡ tiện ích và xóa script. Nếu đổi nguồn giá, đọc và thay script thủ công.

Giá bán là giá tiệm bán cho bạn, giá mua là giá tiệm mua lại. Thẻ hiển thị đồng/chỉ, chênh hai chiều và giờ Việt Nam. Mỗi lần tải, script chỉ dùng báo giá hợp lệ của nhẫn Phú Quý 999.9, khớp giá và giờ giữa hai bảng cùng hãng, trong ngày và dưới 30 phút. Script đề nghị làm mới sau 15 phút. iOS có thể giữ ảnh cũ lâu hơn, kể cả qua ngày. Kiểm tra giờ niêm yết tại nguồn trước khi sử dụng.

## Canh giá và luyện tập

- Canh giá chạy trên thiết bị khi web hiển thị, kiểm tra lại mỗi 5 phút và khi quay lại. Một quy tắc gồm chiều, ngưỡng, chênh tối đa, lượng và ngân sách mua tùy chọn. Giá tiệm bán phải thấp hơn ngưỡng mua. Giá tiệm mua phải từ ngưỡng bán trở lên. Áp dụng hạn cài đặt, tối đa 30 phút và cùng ngày Việt Nam. Không tự đặt lệnh, gửi push hoặc theo dõi khi đóng web.
- Luyện tập dùng 100 triệu đồng giả định. Chọn hành động tại mốc hiện tại và tính theo giá ở mốc kế tiếp. Giá trị ròng giả định bán hết trừ phí. So sánh với dùng tối đa vốn mua tại mốc thứ hai rồi giữ. Mức giảm sâu nhất là mức giảm tương đối lớn nhất từ một đỉnh trước đó. Biểu đồ dùng tối đa 31 mốc có dữ liệu, không nhất thiết là các ngày liên tiếp. Không dùng kết quả để suy ra xác suất thắng trong tương lai.
- Máy tính dùng lãi hiệu dụng năm quy đổi về tháng cho tích lũy, lãi danh nghĩa năm chia 12 cho khoản vay cố định. Trong so sánh vàng, dành trước phí hai chiều, phần tiền dư không sinh lãi. Xem [FV](https://support.microsoft.com/vi-vn/excel/functions/fv-function) và [PMT](https://support.microsoft.com/vi-vn/excel/functions/pmt-function).
- Các thử thách và nhân vật không yêu cầu mua bán. Tùy chọn ghi nhớ lưu cả ngưỡng canh giá và ngân sách chưa mã hóa ngoài sổ. Để trống tùy chọn khi dùng chung máy.

## Nhập sổ từ ứng dụng khác

Xuất danh sách lô **đang giữ** hoặc số dư bằng CSV hay TSV UTF-8. Nếu chỉ có Excel, dùng phần mềm bảng tính trên máy để lưu thành CSV. Loại bỏ cột số tài khoản, họ tên, số điện thoại và ghi chú riêng tư. Tránh tệp tổng hợp có dòng cộng cuối bảng, lịch sử lệnh, báo cáo lãi lỗ hoặc đơn giá tính bằng nghìn đồng.

Vào **Sổ của tôi → Nhập từ ứng dụng khác**. Có thể tải mẫu, chọn tệp tối đa 2 MB, 500 dòng dữ liệu, 80 cột. Chọn loại chung nếu tệp chỉ chứa một loại. Ghép tên cột, xem trước và đối chiếu đơn vị, phí, ngày, số lượng, nơi mua và các dòng trùng trước khi xác nhận. Dòng lỗi chặn cả lượt nhập. Không ghi đè tệp gốc.

| Trường mẫu | Nội dung |
| --- | --- |
| asset | gold, stock hoặc saving |
| name, shop | Tên tài sản hoặc mã và đơn vị. Đặt tên riêng cho từng khoản tiết kiệm tại cùng nơi |
| date | Ngày mua hoặc chốt số dư, dạng DD/MM/YYYY hoặc YYYY-MM-DD |
| qty | Vàng theo bước 0,5 chỉ, cổ phiếu theo số nguyên. Không phân cách hàng nghìn |
| ask, fee | Đơn giá mua và tổng phí cả lô theo đồng. Bỏ trống phí được hiểu là 0 |
| amount | Chỉ dành cho số dư tiết kiệm theo đồng |
| side | Nếu có cột chiều giao dịch, ghép cột để phát hiện dòng bán |

Nhập lại đối chiếu số lần xuất hiện của từng lô trùng loại, tên, nơi mua, ngày, lượng, giá và phí, kể cả lô đã bán. Thay đổi một trường có thể tạo lô mới. Số dư cùng tên và đơn vị chỉ được thay bằng ngày mới hơn, không tính vào lãi đầu tư. Không tự xóa tài sản thiếu trong tệp. Đây là chuyển dữ liệu thủ công một chiều. Không kết nối API của ngân hàng hoặc công ty chứng khoán. Muốn chuyển trọn sổ Sổ Vàng, dùng bản sao mã hóa.

## Dữ liệu và kiểm tra trước khi chia sẻ

Tệp, ngân sách, danh mục, lượng, bài tính và thao tác mô phỏng được xử lý tại máy. Máy chủ vẫn có thể nhận IP, thông tin trình duyệt, thời điểm truy cập và mã hoặc ngày tra cứu khi bạn tải dữ liệu thị trường. Kiểm tra quyền Plus và kích hoạt quà tặng là các luồng riêng. Đọc Quyền riêng tư trong web. Xóa dữ liệu trang ở từng trình duyệt và từng bản cài khi cần. Tệp xuất và bản sao của hệ điều hành được quản lý riêng.

- Chạy `pnpm build` và `pnpm start` để thử trên localhost. Bản thử trên điện thoại cần HTTPS và đúng tên miền. Không nhập sổ thật vào URL xem trước ngắn hạn.
- Trên thiết bị thật, thử màn hình hẹp, xoay ngang, chia đôi iPad, phóng chữ, giảm chuyển động, bàn phím số, VoiceOver, mất mạng và đổi ngày. Kiểm tra lại tệp sao lưu sau khôi phục. Kiểm thử mô phỏng không thay được bước này.
- Xem [hồ sơ phát hành](THUONG-MAI.md) trước khi chia sẻ hoặc mở tính năng thương mại.
