# Sổ Vàng 2.0

Bảng giá vàng, sổ tích lũy nhẫn Phú Quý, công cụ tính chi phí và theo dõi cổ phiếu Việt Nam. React 19, TypeScript, Vite, Tailwind CSS 4. Font chữ và hình minh họa được phục vụ trong ứng dụng.

[Các mốc V1.1–V1.6](docs/V1.6.md) gồm so giá, hòa vốn từng lô, Hana, mô phỏng góp đều, lịch nhắc, gộp sổ mã hóa và giao diện tối.

## Mèo Thần Tài

Vào **Hôm nay → Mèo Thần Tài** hoặc mở `/#meo-than-tai`. Chăm Bông, thử Nhớ nhịp, mở 9 tạo hình và 4 khung cảnh. [Cài widget mèo](docs/THIET-BI.md#mèo-thần-tài) hoặc lấy [MeoThanTai.js](public/MeoThanTai.js). Web và Scriptable lưu tiến độ riêng tại máy.

Mã dùng chung cho hai bản ở `src/cat/`. Sau khi sửa trò chơi, ảnh `public/bong.webp` hoặc mẫu `scripts/MeoThanTai.template`, chạy `npm run build:cat` rồi `npm test`. Đưa tệp đã tạo `public/MeoThanTai.js` vào cùng commit. Bản học tập không phân phối trò chơi hay widget.

## Hôm nay và thiết bị cá nhân

Xem [hướng dẫn cài web app, widget, nhập CSV/TSV và sao lưu mã hóa](docs/THIET-BI.md). Màn hình `/#hom-nay` có thẻ giá, canh giá tại máy, ba máy tính, luyện tập bằng vốn giả định, thử thách và năm bạn đồng hành. Web không tự gửi lệnh. Widget tùy chọn dùng Scriptable, tách khỏi sổ cá nhân.

Bản phát triển cần thử trên thiết bị thật và hoàn tất [bảng kiểm phát hành](docs/THUONG-MAI.md). Không dùng sổ thật ở bản xem trước. Các liên kết đến tên miền chính bên dưới có thể chạy phiên bản trước.

## Truyện và bản thử nghiệm

Mở [Hana & Bông](https://gold-gold-gold-psi.vercel.app/#manga) trong **Kiến thức**. Sáu tập có 18 khung tranh, lời thoại bằng chữ và câu hỏi tự kiểm tra. Điểm chỉ nằm trong phần học đang mở. Xem [hồ sơ chuẩn bị thương mại hóa tại Việt Nam](docs/THUONG-MAI.md) trước khi mở dịch vụ có phí. Mặc định chỉ mở dùng thử và không thu tiền.

- `pnpm build` tạo bản đầy đủ. `pnpm run build:academy` tạo bản học tập tĩnh tại `dist-academy/` không dùng bảng giá, API hay bộ nhớ trình duyệt để lưu thông tin. Phân phối riêng nội dung thư mục này, không kèm máy chủ hoặc thư mục API của bản đầy đủ.
- `pnpm run check:commercial` kiểm tra tham chiếu hồ sơ của bản học tập. Dùng `node scripts/check-commercial.mjs market` cho bản thị trường. Lệnh báo còn thiếu khi chưa khai báo thông tin và hồ sơ. Đây là kiểm tra riêng trước thương mại hóa, không phải bước bắt buộc để chạy thử.

## Sổ Vàng Plus · V1

Mở [Plus](https://gold-gold-gold-psi.vercel.app/#plus) từ thanh đầu trang. Gói dự kiến **19.000 ₫ mua một lần**, không gia hạn. Bản thử 24 giờ có 4 đường giá vàng trong 12 tháng, tính ngược mức góp, đo rủi ro thanh khoản và 4 câu mẫu. Bản đầy đủ cho phép nhập giá từng tháng, đọc 30 tập, làm 100 câu có lời giải, ôn câu sai và tải sổ Excel 6 trang có công thức. Nếu có quà tặng, [nhập mã cá nhân](https://gold-gold-gold-psi.vercel.app/#gift) để mở trọn bộ V1 với giá 0 ₫. Tùy chọn điền số liệu vào sổ chạy ngay trên thiết bị.

Xem [hướng dẫn vận hành và kiểm thử Plus](docs/PLUS.md) trước khi cấu hình payOS hoặc mở bán. Bản tĩnh học tập vẫn độc lập.

## Sổ giao dịch và báo cáo

Mở [Sổ của tôi](https://gold-gold-gold-psi.vercel.app/#so) hoặc vào Tích lũy. Ghi từng chiếc nhẫn hoặc lô cổ phiếu, thêm giá thu lại trong ngày và phí. Miễn phí ghi sổ, tính giá vốn bình quân, ẩn số liệu, mã hóa và sao lưu. Mặc định chưa lưu, tải lại trang sẽ mất nội dung. Trước khi rời máy, vào **Bảo mật → Bật lưu mã hóa → Bảo mật → Tải bản sao mã hóa**. Nếu mất mật khẩu thì không thể khôi phục. Không dùng mã Plus làm mật khẩu.

V1 đầy đủ có thêm so tổ hợp bán vàng, báo cáo tháng và XIRR nếu đủ dữ liệu, mục tiêu và lịch nhắc, nhật ký giả định, so 1.000 đường giá. Giá trong sổ do bạn nhập. Ứng dụng không gửi thông báo giá nền. Gợi ý Phú Quý vẫn dựa trên **kế hoạch nhập riêng**. Xem [kế hoạch, cách kiểm thử và giới hạn](docs/KE-HOACH-PLUS.md).

## Tab Gợi ý

Chọn Vàng hoặc Cổ phiếu, Mua hoặc Bán, loại vàng hoặc mã cổ phiếu và số lượng. Bấm **Xem gợi ý** với vàng hoặc **Xem mô phỏng** với cổ phiếu để tải báo giá cho lựa chọn này. **Xem chi tiết** mở nguồn, thời điểm, phép tính và lý do. Có thể chỉnh kế hoạch Phú Quý hoặc chuyển sang bảng giá đã chọn. Dùng **Kiểm tra lại** để tải giá mới. Ứng dụng không đặt lệnh.

- Nhẫn tròn Phú Quý dùng kế hoạch bên dưới. Khi bán, so sánh giá cửa hàng mua lại với tổng vốn đã nhập chia số chỉ đang giữ. Chưa trừ phí bán. Chỉ xem là đạt khi có đủ số lượng và hai bảng cùng hãng khớp giá và giờ trong hạn.
- Vàng khác so sánh giá cùng chiều với trung bình 7 ngày liền trước. Giờ chung của bảng không xác nhận riêng sản phẩm.
- Cổ phiếu dùng trung bình 20 giá đóng cửa điều chỉnh trước ngày hiện tại theo giờ Việt Nam. Chỉ sử dụng nếu đủ 20 phiên có dữ liệu trong 45 ngày và phiên cuối cách hôm nay tối đa 7 ngày. Báo giá phải cùng ngày và còn hạn theo cài đặt, tối đa 15 phút. Giá theo phiên không cho biết lệnh có khớp hay không.
- Các khoảng trên là quy ước so sánh của ứng dụng. Với cổ phiếu, ứng dụng hiển thị mức lệch trung bình và thời điểm kiểm tra dữ liệu, không chỉ định thời điểm mua hay bán. Trong mô phỏng lịch sử, lọc mua ở mức bằng hoặc thấp hơn trung bình, lọc bán ở mức bằng hoặc cao hơn. Mốc có thể không trùng bước giá thực tế. Kiểm tra giá chờ bán khi mua, giá chờ mua khi bán và thuế phí. Dữ liệu quá hạn chỉ dùng minh họa. Các mốc này không dự báo giá hoặc bảo đảm lợi nhuận.

## Thời điểm và xu hướng

Mở **Gợi ý → Xem chi tiết → Công thức và sai số** để xem các giá đầu vào, phép thế số và kết quả kiểm tra. Có thể đổi chiều mua hoặc bán ở **Thời điểm và xu hướng** dưới biểu đồ vàng hoặc **So sánh và mô phỏng** dưới biểu đồ cổ phiếu. Kế hoạch tích lũy dùng chung phép tính. Mốc kiểm tra lại phụ thuộc vào hạn báo giá, điều kiện giá, ngân sách và số lượng đã mua.

- Theo [phương pháp Drift, Hyndman & Athanasopoulos](https://otexts.com/fpp3/toolbox.html), giá dự báo sau h kỳ bằng giá cuối cộng h × (giá cuối − giá đầu) ÷ (n − 1). Dùng n giá đã hoàn tất trước hôm nay theo giờ Việt Nam. Vàng dùng 7 ngày để ước tính 3 ngày sau mốc cuối, theo giá cửa hàng bán ra khi người dùng mua và mua vào khi người dùng bán. Cổ phiếu dùng 20 giá đóng cửa điều chỉnh để ước tính sau 5 phiên có dữ liệu. Mốc quy về giá giao dịch được tính bằng trung bình điều chỉnh nhân giá giao dịch chia giá điều chỉnh cùng phiên. Chỉ dùng khi có cả hai giá.
- [Kiểm định cuốn chiếu](https://otexts.com/fpp3/tscv.html) tiến từng mốc, giữ nguyên n và h. Tính [MAE](https://otexts.com/fpp3/accuracy.html) bằng trung bình trị tuyệt đối của chênh lệch giữa dự báo và giá thực tế. So với giữ nguyên giá cuối trên cùng các kỳ. Không nối qua khoảng trống trên 1 ngày với vàng hoặc trên 7 ngày với cổ phiếu. Tỷ lệ đúng chiều chỉ tính những lần Drift dự báo thay đổi, giá thực tế đi ngang được tính là sai chiều. Các kỳ có thể chồng nhau, khác phép thử giao dịch bên dưới.
- Ứng dụng chọn các khoảng thời gian và chỉ nêu chiều khi có ít nhất 10 lần kiểm tra cho vàng hoặc 30 cho cổ phiếu, MAE thấp hơn đối chứng và biên độ dự báo vượt MAE. Khi chưa đạt, giá theo Drift chỉ để minh họa. Với vàng, chỉ đề nghị cân nhắc đợi giá tốt hơn khi chênh lệch với báo giá hiện tại cũng vượt MAE theo hướng có lợi. Mô hình không tự duyệt giao dịch, không bảo đảm tỷ lệ chính xác hay lợi nhuận.
- Chạy `node scripts/check-forecast.mjs http://127.0.0.1:8443` khi máy chủ đang chạy để kiểm tra 8 mã mặc định. Có thể thêm ngày theo dạng `YYYY-MM-DD` để chỉ lấy các mốc trước ngày đó. Nguồn cung cấp tối đa 250 bản ghi gần đây và có thể điều chỉnh lại dữ liệu quá khứ.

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

Sau khi build, cũng có thể chạy trực tiếp `node start.mjs` rồi mở http://127.0.0.1:4173. Server cục bộ chỉ lắng nghe loopback. Dev và preview của Vite gắn cùng ba API qua middleware.

Trên Vercel dùng preset Vite, thư mục gốc dự án, lệnh build `pnpm build`, đầu ra `dist` và giữ ba Node Functions trong `api/`. Chỉ tải thư mục dist lên máy chủ tĩnh sẽ thiếu API. Sau khi triển khai, kiểm tra `/api/phu-quy` cùng `/api/market?kind=gold` và `/api/plus` trả JSON. Không cần API key để tải giá.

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
- Mục tiêu mẫu có thể chỉnh sửa trong Tích lũy. Giới hạn giá là điều kiện nhỏ hơn nghiêm ngặt. Mức ưu tiên và chênh tối đa có tính cả dấu bằng. Xét 1 chỉ mỗi lần, hoặc nửa chỉ cuối khi chỉ còn thiếu 0,5 chỉ. Cần có mục tiêu còn thiếu và ngân sách đủ trước phí. Thiếu dữ liệu, sai đơn vị, giá nhập tay, giá cũ, kho lưu, hai bảng không cùng thời điểm hay lỗi tải đều chặn gợi ý mua. Không chấm điểm dự đoán.
- Mô phỏng đặt 1 chỉ mỗi 7 ngày từ đầu khoảng có dữ liệu đầy đủ. Tính thanh lý toàn bộ vào ngày cuối theo giá mua vào. Không giả định mức phí, lãi tiền nhàn rỗi hoặc khả năng thực hiện trong từng ngày. Mô phỏng độc lập với sổ tích lũy.
- [RSI](https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/rsi) khởi tạo bằng 14 biến động đầu, sau đó làm mượt Wilder. Không gán 50 cho chuỗi phẳng. [SMA200](https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/sma) chỉ tính khi có 200 mốc. Không thay cửa sổ 200 bằng 30 ngày. Phạm vi biểu đồ cổ phiếu chỉ thay đổi phần nhìn. Chỉ báo dùng tối đa 250 bản ghi đã tải. Không dùng để phát lệnh giao dịch.
- Khoảng lịch sử vàng bỏ hôm nay để tránh trộn giá chưa chốt. Nguồn trả 30 ngày có cả hôm nay có thể hiển thị 29/30. Không nội suy dữ liệu bị thiếu.

## Dữ liệu cá nhân

Mở **Cài đặt** hoặc [Quyền riêng tư](https://gold-gold-gold-psi.vercel.app/#bao-mat) để xem và tải bản sao JSON hoặc xóa dữ liệu Sổ Vàng đã lưu trên trình duyệt. Bản sao tại Quyền riêng tư chỉ gồm kế hoạch và hạn giá. Tùy chọn lưu kế hoạch, đáp án manga Plus và hạn giá mặc định tắt. Các mục này có thể đọc được nếu dùng chung trình duyệt. Sổ giao dịch được sao lưu riêng bằng mật khẩu. Bỏ chọn rồi áp dụng để xóa từng mục. Giá nhập tay ở bảng giá chỉ nằm trong bộ nhớ trang. Ứng dụng dọn cấu hình cũ landosol-settings khi mở. Hãy thu hồi khóa API từng dùng ở phiên bản cũ.

Việc chọn bài học chạy trên thiết bị, không nhập khóa API cá nhân. Khi người dùng chủ động cho phép và bấm tải tỷ giá trên bản đầy đủ, trình duyệt gọi thẳng ExchangeRate-API một lần, không gửi giá trị ô nhập. Có thể nhập tay để bỏ qua. Kênh yêu cầu riêng và thời hạn lưu nhật ký cần được chủ ứng dụng xác nhận. Xem [Điều khoản](https://gold-gold-gold-psi.vercel.app/#dieu-khoan), [Rủi ro](https://gold-gold-gold-psi.vercel.app/#rui-ro) và [Hỗ trợ](https://gold-gold-gold-psi.vercel.app/#ho-tro).

## Kiểm tra

Các kiểm thử Node dùng dữ liệu giả lập, không cần mạng. Xác minh thực tế bằng cách đổi sản phẩm, ngày, kiểm tra hai cột giá với bảng gốc, thử giá thủ công, mất mạng, sửa kế hoạch và bỏ lưu. Cần thử lại các nguồn từ môi trường triển khai vì giới hạn truy cập theo vùng có thể khác nhau.

## Kiểm tra lịch sử

Mở **Xem chi tiết → Kiểm tra lịch sử** ở kết quả cổ phiếu hoặc vàng ngoài Phú Quý. Phần dưới biểu đồ cũng có lựa chọn này, riêng nhẫn Phú Quý chọn 14 hoặc 30 ngày để kiểm tra hai ngưỡng giá mua. Khi bán nhẫn Phú Quý, ứng dụng so với giá vốn cá nhân, không gán xác suất lãi.

- Cổ phiếu dùng dữ liệu đóng cửa điều chỉnh, kể cả giá so với trung bình trong phiên khi nguồn cung cấp. Tổng tiền ước tính dùng giá giao dịch chưa điều chỉnh. Không so lẫn hai loại giá. Kiểm tra lịch sử dùng toàn bộ tối đa 250 bản ghi, độc lập với khoảng nhìn của biểu đồ. Vàng khác dùng hai chiều giá trong cùng sản phẩm.
- Xét lần đầu sau 20 phiên cổ phiếu hoặc 7 ngày vàng. Ngưỡng Phú Quý cố định nên có thể xét từ ngày đầu. Trung bình không chứa ngày xét. Giả định thực hiện ở mốc kế tiếp, đối chiếu sau 5 phiên hoặc 7 ngày. Lần xét kế tiếp cách lần trước 6 phiên hoặc 8 ngày. Bỏ kỳ thiếu ngày vàng, ngày trùng, kỳ có khoảng trống trên 7 ngày giữa các phiên cổ phiếu hoặc chưa có giá kết thúc. Không thể loại hết phiên thiếu nếu nguồn bỏ ngày giao dịch.
- Mua thuận lợi khi giá bán lại cao hơn giá đã mua. Bán thuận lợi khi bán sớm được nhiều tiền hơn chờ. Với vàng, dùng giá cửa hàng bán ra để mua và mua vào để thanh lý. Khi xét bán sớm, cả hai thời điểm đều dùng giá cửa hàng mua vào. Tính chênh lệch tương đối trên giá lúc thực hiện. Hòa không tính là thuận lợi. Chưa trừ thuế, phí, trượt giá. Mô phỏng không xác nhận được thanh khoản, ngân sách, xác minh nguồn trong quá khứ hoặc trạng thái giao dịch thực tế.
- Mẫu đối chứng gồm mọi kỳ hợp lệ trên cùng lịch. Chỉ hiện phần trăm khi có từ 20 lần đạt mốc, đây là quy ước hiển thị. Kết quả quá khứ không phải xác suất sinh lời. Các mã cùng thị trường có thể biến động cùng chiều. Xem thêm [Investor.gov](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-47).

Để kiểm tra 8 mã mặc định, chạy `pnpm dev` rồi `node --experimental-strip-types scripts/check-history.mjs` trong cửa sổ khác. Có thể truyền địa chỉ trang đang chạy làm đối số đầu. Kết quả thay đổi khi nguồn cập nhật.

## Hình minh họa và chuyển động

Sáu tệp story-1.webp đến story-6.webp chứa 72 khung minh họa mới, mỗi hàng là một tập. Bốn cảnh chợ vàng, kho tích lũy, đài quan sát và thư viện dùng ảnh WebP riêng. Hai tệp poses.webp và items.webp chứa 9 biểu cảm cùng 16 vật phẩm. Guide hiển thị lời thoại động bằng chữ. Mỗi thẻ cổ phiếu có đá quý trang trí theo mã. Xem dấu và số phần trăm để biết chiều biến động. Giao diện tuân theo cài đặt giảm chuyển động của thiết bị.
