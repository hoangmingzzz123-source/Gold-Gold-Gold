// Entirely fictional paths. Values are selling prices in thousands of VND per chỉ.
export const workbook = {
  paths: [
    [
      "Tăng dần",
      [13200, 13350, 13400, 13500, 13700, 13600, 13800, 14050, 14300, 14500, 14900, 15200],
    ],
    [
      "Giảm dần",
      [13200, 13100, 12900, 12700, 12800, 12500, 12300, 12000, 11950, 11700, 11500, 11200],
    ],
    [
      "Rơi rồi hồi",
      [13200, 12900, 11800, 10500, 10900, 11300, 11700, 12000, 12600, 12900, 13100, 13200],
    ],
    [
      "Sốt rồi hạ",
      [13200, 13700, 14400, 15600, 16100, 15300, 15100, 14700, 14000, 13800, 13600, 13200],
    ],
  ],
  // topic, question, options, answer index and worked solution
  cases: [
    [
      "Giao dịch vàng",
      "Bông mua 2 chỉ với giá 13,2 triệu/chỉ. Tiệm thu lại 12,9 triệu/chỉ ngay lúc đó. Bán ngay mất bao nhiêu, chưa kể phí?",
      ["300.000 ₫", "600.000 ₫", "Không mất tiền"],
      1,
      "Mỗi chỉ mất 13,2 − 12,9 = 0,3 triệu. Nhân hai chỉ là 600.000 ₫. Đừng trừ chênh lệch thêm lần nữa.",
    ],
    [
      "Giao dịch vàng",
      "Hana mua 1,5 chỉ giá 13 triệu/chỉ. Tổng phí hai chiều là 90.000 ₫. Tiệm phải trả bao nhiêu mỗi chỉ để vừa hòa vốn?",
      ["13.060.000 ₫", "13.090.000 ₫", "13.135.000 ₫"],
      0,
      "Chi phí chung chia theo lượng vàng. 90.000 ÷ 1,5 = 60.000 ₫/chỉ. Cộng vào giá mua để có giá thu lại cần thiết.",
    ],
    [
      "Giao dịch vàng",
      "Có 12 triệu tiền sẵn dùng, mỗi chỉ giá 13 triệu và tiệm chỉ bán bội số 0,5 chỉ. Mua tối đa bao nhiêu?",
      ["0,92 chỉ", "1 chỉ", "0,5 chỉ"],
      2,
      "Nửa chỉ hết 6,5 triệu. Phần 5,5 triệu còn lại chưa đủ nửa chỉ tiếp theo. Mô phỏng chia lẻ vô hạn sẽ cho kết quả khác.",
    ],
    [
      "Giao dịch vàng",
      "Bông mua 1 chỉ giá 12 triệu rồi 2 chỉ giá 13,5 triệu/chỉ. Giá vốn bình quân mỗi chỉ trước phí là bao nhiêu?",
      ["12,75 triệu", "13 triệu", "13,5 triệu"],
      1,
      "Tổng vốn là 12 + 2 × 13,5 = 39 triệu. Chia cho 3 chỉ. Bình quân hai mức giá bỏ qua lượng mua khác nhau.",
    ],
    [
      "Kế hoạch",
      "Sau 2 năm lạm phát đều 5%/năm, món đồ giá 20 triệu hôm nay cần bao nhiêu?",
      ["22 triệu", "21 triệu", "22,05 triệu"],
      2,
      "Giá năm thứ hai tăng trên nền 21 triệu của năm đầu. Kết quả là 20 × 1,05² = 22,05 triệu.",
    ],
    [
      "Kế hoạch",
      "Đã có 6 triệu, cần 30 triệu sau 12 tháng, lợi suất và lạm phát đều bằng 0. Cần góp mỗi tháng bao nhiêu?",
      ["2 triệu", "2,5 triệu", "3 triệu"],
      0,
      "Mục tiêu trừ tiền đã có là 24 triệu. Chia đều cho 12 lần góp cuối tháng sẽ được 2 triệu.",
    ],
    [
      "Kế hoạch",
      "Lợi suất sau phí là 8%/năm, giá cả tăng 5%. Sức mua tăng chính xác gần mức nào nhất?",
      ["3,00%", "2,86%", "13%"],
      1,
      "Chia giá trị mới cho mức giá mới. 1,08 ÷ 1,05 − 1 ≈ 2,86%. Phép trừ hai tỷ lệ chỉ là xấp xỉ.",
    ],
    [
      "Kế hoạch",
      "Tháng đầu và tháng thứ hai đều góp 1 triệu vào cuối tháng, lãi 1%/tháng. Số dư ngay sau lần góp thứ hai?",
      ["2.030.100 ₫", "2.020.000 ₫", "2.010.000 ₫"],
      2,
      "Lần đầu sinh lãi một tháng. Lần hai chưa có lãi. Tổng là 1.000.000 × 1,01 + 1.000.000.",
    ],
    [
      "Rủi ro",
      "Một khoản giảm từ 10 xuống 8 triệu. Cần tăng bao nhiêu từ đáy để quay lại 10 triệu?",
      ["25%", "20%", "12,5%"],
      0,
      "Thiếu 2 triệu trên nền còn lại 8 triệu. 2 ÷ 8 = 25%. Hai tỷ lệ tăng và giảm có mẫu số khác nhau.",
    ],
    [
      "Rủi ro",
      "Có 12 triệu tiền mặt và 28 triệu tài sản khác. Cần trả 18 triệu ngay hôm nay. Còn thiếu bao nhiêu tiền mặt?",
      ["0 ₫", "6 triệu", "18 triệu"],
      1,
      "Tài sản chưa chuyển thành tiền chưa thể dùng ngay. Phần thiếu là 18 − 12 = 6 triệu. Kiểm tra cả thời gian thanh toán.",
    ],
    [
      "Rủi ro",
      "Danh mục có 60% vàng giảm 10% và 40% tiền mặt không đổi. Tổng giá trị giảm bao nhiêu?",
      ["10%", "4%", "6%"],
      2,
      "Chỉ 60% danh mục chịu cú sốc. 0,6 × (−10%) + 0,4 × 0% = −6%. Giả sử không phát sinh giao dịch.",
    ],
    [
      "Rủi ro",
      "Từ 100 lên 120, xuống 90 rồi hồi về 110. Mức sụt giảm lớn nhất từ đỉnh trước đó là bao nhiêu?",
      ["25%", "10%", "30%"],
      0,
      "Đỉnh là 120, đáy sau đỉnh là 90. Mức giảm là (120 − 90) ÷ 120. Lãi cuối kỳ 10% vẫn đi cùng giai đoạn giảm sâu.",
    ],
    [
      "Đọc kết quả",
      "Bán 100 cổ phiếu giả định giá 50.000 ₫, tổng phí và thuế giả định 0,25% trên giá trị bán. Tiền về?",
      ["5.000.000 ₫", "4.987.500 ₫", "4.975.000 ₫"],
      1,
      "Giá trị bán 5 triệu, chi phí 5 triệu × 0,0025 = 12.500 ₫. Con số trong bài không phải biểu phí thực tế.",
    ],
    [
      "Đọc kết quả",
      "Một thử nghiệm đúng 8 trong 10 lần trên dữ liệu đã dùng để chọn quy tắc. Có thể hứa đúng 80% lần tới?",
      ["Có, đã đủ 10 lần", "Có, nếu tăng vốn", "Chưa đủ căn cứ"],
      2,
      "Mẫu nhỏ và việc chọn quy tắc ngay trên mẫu làm kết quả dễ lạc quan. Cần dữ liệu chưa dùng để chọn quy tắc, so sánh mốc chuẩn và tính chi phí.",
    ],
    [
      "Đọc kết quả",
      "Mười lần thử có 8 lần lãi 100.000 ₫ và 2 lần lỗ 500.000 ₫. Kết quả chung trước phí?",
      ["Lỗ 200.000 ₫", "Lãi 800.000 ₫", "Lãi 300.000 ₫"],
      0,
      "8 × 100.000 − 2 × 500.000 = −200.000 ₫. Tỷ lệ đúng cao vẫn có thể đi kèm lỗ nếu mỗi lần thua mất quá nhiều.",
    ],
    [
      "Đọc kết quả",
      "Hai đường giá cùng xuất phát và kết thúc ở 13,2 triệu/chỉ. Mua định kỳ có luôn nhận cùng số chỉ?",
      ["Luôn bằng nhau", "Còn tùy giá giữa kỳ và lô mua", "Luôn có lãi"],
      1,
      "Đổi giữa Rơi rồi hồi và Sốt rồi hạ trong bài vàng. Các lần mua ở giữa dùng cùng ngân sách nhưng mức giá và phần tiền dư khác nhau.",
    ],
  ],
};
import { stories } from "./academy.mjs";
workbook.stories = stories;
// Follow-up problems are independent of the in-story quizzes. No chapter is a prerequisite.
const review = [
  [
    "Giữ lại nhẫn 2 chỉ, còn hai chiếc 0,5 chỉ và một chiếc 1 chỉ. Giá thu 12 triệu/chỉ, không phí. Số món ít nhất để thu 12 triệu?",
    "Một món",
    "Hai món",
    "Một nhẫn 1 chỉ là đủ. Cũng có thể dùng hai nhẫn nhỏ, nhưng phải bán hai món.",
  ],
  [
    "Mặt dây mua 6 triệu gồm tiền công. Hôm nay tiệm trả 5,7 triệu sau mọi khoản trừ. Bán ngay lỗ bao nhiêu?",
    "300.000 đồng",
    "Chưa biết vì thiếu tiền công",
    "Tiền công đã nằm trong 6 triệu. So tổng vốn với số thực nhận, không trừ công thêm lần nữa.",
  ],
  [
    "Mua nhẫn hết 10 triệu, phí mua 50.000 đồng. Bán 10,2 triệu, phí bán 30.000 đồng. Lãi?",
    "120.000 đồng",
    "200.000 đồng",
    "(10.200.000 − 30.000) − (10.000.000 + 50.000) = 120.000 đồng.",
  ],
  [
    "Cùng một loại nhẫn, nơi A trả 129 triệu/lượng. Nơi B trả 13 triệu/chỉ. Không có phí. Nơi nào trả cao hơn?",
    "Nơi B",
    "Nơi A",
    "Một lượng bằng 10 chỉ. Nơi A trả 12,9 triệu/chỉ, thấp hơn nơi B 100.000 đồng/chỉ.",
  ],
  [
    "Mục tiêu 9 triệu, đã để riêng 3 triệu. Không lãi. Sau ba lần góp đều mỗi lần một triệu, còn thiếu?",
    "3 triệu",
    "6 triệu",
    "Đã có 3 triệu và góp thêm 3 triệu. Mục tiêu 9 triệu trừ 6 triệu còn thiếu 3 triệu.",
  ],
  [
    "Vốn một triệu, lãi 10%/năm, rút hết lãi cuối mỗi năm và không tiêu. Sau hai năm tổng gốc và lãi đã rút?",
    "1,2 triệu",
    "1,21 triệu",
    "Vốn tính lãi năm hai vẫn là một triệu vì không tái đầu tư lãi năm đầu.",
  ],
  [
    "Tài sản tăng 8%, cùng giỏ hàng cũng tăng 8%. Sức mua cuối kỳ?",
    "Giữ nguyên",
    "Tăng 8%",
    "Lợi suất thực bằng 1,08 / 1,08 − 1 = 0, nếu chỉ xét giỏ hàng đã nêu.",
  ],
  [
    "Một chiếc nhẫn trị giá 12 triệu được tính đủ cho cả du lịch lẫn học phí. Tổng giá trị đã bị đếm thừa bao nhiêu?",
    "12 triệu",
    "24 triệu",
    "Bảng cộng ra 24 triệu nhưng thực tế chỉ có 12 triệu. Chênh lệch là 12 triệu.",
  ],
  [
    "Đầu kỳ 10 triệu. Bán thu ròng 3 triệu, không mua. Tài sản còn giữ cuối kỳ 8 triệu. Lãi hay lỗ?",
    "Lãi 1 triệu",
    "Lỗ 2 triệu",
    "Tổng giá trị còn lại và tiền bán là 11 triệu, cao hơn đầu kỳ 1 triệu.",
  ],
  [
    "Mua hai thẻ mỗi thẻ 100 xu. Bán một được 80 xu, thẻ đang giữ ước được 130 xu. Tổng lãi lỗ hai thẻ trước phí?",
    "Lãi 10 xu",
    "Lỗ 20 xu",
    "Một thẻ lỗ 20 xu đã chốt, một thẻ lãi 30 xu tạm tính. Cộng hai khoản được 10 xu.",
  ],
  [
    "Danh mục đi từ 100 lên 150, giảm về 120 rồi lên 160, không góp rút. Mức giảm lớn nhất tại các mốc?",
    "20%",
    "0%",
    "Đáy sau đỉnh 150 là 120. (150 − 120) / 150 = 20%. Đỉnh mới không xóa lần giảm trước.",
  ],
  [
    "Cần 6 triệu hôm nay, có 4 triệu tiền mặt và 5 triệu phải tuần sau mới nhận. Còn thiếu hôm nay?",
    "2 triệu",
    "Dư 3 triệu",
    "Khoản chưa về không chi được hôm nay. Mốc thời gian quyết định khoản thiếu.",
  ],
  [
    "Cổ phiếu tăng ba phiên. Bạn bè rủ vay để mua ngay. Thông tin này có đủ để kết luận sẽ trả được nợ từ lãi?",
    "Chưa đủ",
    "Đủ vì đã tăng liên tiếp",
    "Ba phiên trước không xác định giá bán sau này. Tiền vay vẫn phải trả theo hợp đồng.",
  ],
  [
    "Theo dõi 20 thử nghiệm. Chỉ công bố 4 lượt tốt nhất. Có thể lấy trung bình của 4 lượt làm trung bình của cả 20 lượt?",
    "Không",
    "Có",
    "Thiếu kết quả 16 lượt, còn bốn lượt được chọn theo chính kết quả nên mẫu có thiên lệch.",
  ],
  [
    "Mỗi lần đúng lãi 1 xu, sai lỗ 4 xu. Đúng 80 trong 100 lần, chưa tính phí. Kết quả?",
    "Hòa vốn",
    "Lãi 60 xu",
    "80 × 1 − 20 × 4 = 0. Thêm chi phí dương thì kết quả sẽ âm.",
  ],
  [
    "Trong mô phỏng, P10 là 30 triệu. Có chắc sẽ không bao giờ nhận ít hơn 30 triệu?",
    "Không",
    "Có",
    "Phân vị thứ 10 không phải giá trị thấp nhất, và dữ liệu mô phỏng không bảo đảm kết quả thực.",
  ],
  [
    "Nắm 200 cổ phiếu đủ quyền, cổ tức tiền mặt 700 đồng mỗi cổ phiếu. Trước thuế nhận được?",
    "140.000 đồng",
    "70.000 đồng",
    "Lấy 200 cổ phiếu nhân 700 đồng, không nhân thêm với thị giá.",
  ],
  [
    "Một cổ phiếu giá 90.000 đồng tách thành ba. Nếu chỉ xét phép tách, tổng giá lý thuyết ba cổ phiếu?",
    "90.000 đồng",
    "270.000 đồng",
    "Ba cổ phiếu giá lý thuyết 30.000 đồng mỗi cổ phiếu. Phần sở hữu không tự tăng.",
  ],
  [
    "Tiệm bán bánh doanh thu 5 triệu, tổng chi phí 4 triệu. Lợi nhuận bằng bao nhiêu phần trăm doanh thu?",
    "20%",
    "25%",
    "Lợi nhuận một triệu chia doanh thu năm triệu. Chia cho chi phí là một tỷ lệ khác.",
  ],
  [
    "Khách nợ 900.000 đồng, trả trước 300.000 đồng cho khoản đã ghi nhận. Số phải thu còn lại?",
    "600.000 đồng",
    "900.000 đồng",
    "Tiền về tăng 300.000 đồng đồng thời giảm số phải thu tương ứng.",
  ],
  [
    "Gói A trả 400.000 đồng mỗi tháng trong 10 tháng, gói B trả 350.000 đồng trong 12 tháng. Không có khoản khác. Tổng danh nghĩa nào thấp hơn?",
    "Gói A",
    "Gói B",
    "A tổng 4 triệu, B tổng 4,2 triệu. Chênh 200.000 đồng trước khi xét thời điểm trả.",
  ],
  [
    "Lãi đơn theo tháng, 6 triệu với 4%/năm trong 3 tháng. Lãi giả định?",
    "60.000 đồng",
    "240.000 đồng",
    "6.000.000 × 0,04 × 3/12 = 60.000 đồng. Mức 240.000 đồng là lãi cả năm.",
  ],
  [
    "Tài khoản tự xưng hỗ trợ yêu cầu chuyển tiền để kích hoạt mã quà miễn phí. Nên làm gì?",
    "Dừng và tự kiểm tra kênh chính thức",
    "Chuyển tiền để giữ mã",
    "Quà 0 đồng không yêu cầu chuyển tiền. Không chia sẻ mã hoặc ảnh chứa mã.",
  ],
  [
    "Đổi mật khẩu sổ sau khi đã xuất một bản sao. Mở bản cũ dùng mật khẩu nào?",
    "Mật khẩu lúc xuất",
    "Mật khẩu mới",
    "Đổi mật khẩu trên trình duyệt không sửa tệp đã tải. Hãy tạo bản sao mới và cất riêng mật khẩu.",
  ],
];
review.forEach(([question, right, wrong, why], i) => {
  const index = [1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0][i % 11];
  workbook.cases.push([
    stories[i].theme,
    question,
    index ? [wrong, right] : [right, wrong],
    index,
    why,
  ]);
});
// Four rounds of practical problems. Mix topics and answer positions.
const fmt = (n) => n.toLocaleString("vi-VN");
for (const n of [2, 3, 4, 5]) {
  function add(topic, prompt, value, a, b, formula, unit = " ₫") {
    const options = [a, b],
      i = (n * 5 + workbook.cases.length * 7 + Math.floor(workbook.cases.length / 3)) % 3;
    options.splice(i, 0, value);
    workbook.cases.push([
      topic,
      prompt,
      options.map((x) => fmt(x) + unit),
      i,
      formula + " = " + fmt(value) + unit + ".",
    ]);
  }
  add(
    "Giá vốn",
    n + " nhẫn nửa chỉ giá 13 triệu/chỉ. Phí 40.000 đồng cho cả lần mua. Tổng vốn?",
    n * 65e5 + 4e4,
    n * 65e5,
    n * 654e4,
    n + " × 0,5 × 13 triệu + 40.000",
  );
  add(
    "Thu ròng",
    n + " chỉ được thu 12 triệu/chỉ. Khấu trừ 20.000 đồng/chỉ và 50.000 đồng phí chung. Thực nhận?",
    n * 1198e4 - 5e4,
    n * 12e6 - 5e4,
    n * 1198e4,
    n + " × (12 triệu − 20.000) − 50.000",
  );
  add(
    "Hòa vốn",
    "Mua " +
      n +
      " chỉ, mỗi chỉ 12 triệu, tổng phí hai chiều 600.000 đồng. Cần giá mua lại bao nhiêu mỗi chỉ để hòa vốn?",
    12e6 + 6e5 / n,
    126e5,
    12e6,
    "12 triệu + 600.000 chia cho " + n + " chỉ",
  );
  add(
    "Tiền dư",
    "Có " +
      n * 10 +
      " triệu, chỉ mua nhẫn một chỉ giá 13 triệu, không phí. Mua tối đa xong dư bao nhiêu?",
    (n * 10e6) % 13e6,
    13e6,
    n * 10e6,
    "Vốn ban đầu trừ " + Math.floor((n * 10) / 13) + " × 13 triệu",
  );
  add(
    "Cổ phiếu",
    "Mua " + n * 100 + " cổ phiếu giá 30.000 đồng, phí giả định 0,15%. Riêng phí mua bao nhiêu?",
    n * 4500,
    n * 450,
    n * 45000,
    n * 100 + " × 30.000 × 0,0015",
  );
  add(
    "Cổ tức",
    "Có " + n * 100 + " cổ phiếu đủ quyền nhận 800 đồng/cổ phiếu. Cổ tức trước thuế?",
    n * 8e4,
    n * 8e3,
    800,
    n * 100 + " cổ phiếu × 800 đồng mỗi cổ phiếu",
  );
  add(
    "Tháng vừa qua",
    "Đầu tháng 25 triệu, mua thêm " +
      n +
      " triệu, thu từ bán 1 triệu. Cuối kỳ còn tài sản 28 triệu. Kết quả sau khi tách dòng tiền?",
    (4 - n) * 1e6,
    3e6,
    (2 - n) * 1e6,
    "(28 − 25 − " + n + " + 1) × một triệu",
  );
  add(
    "Dự phòng",
    "Chi thiết yếu " + n + " triệu/tháng. Muốn quỹ đủ 4 tháng, đã có 3 triệu. Cần thêm?",
    (4 * n - 3) * 1e6,
    4 * n * 1e6,
    (4 * n + 3) * 1e6,
    "Chi bốn tháng trừ số đã có, tức (" + n + " × 4 − 3) triệu",
  );
  add(
    "Lãi đơn",
    "Gửi giả định 12 triệu với lãi đơn 6%/năm trong " + n + " tháng, theo tháng. Tiền lãi?",
    6e4 * n,
    72e4,
    6e3 * n,
    "12 triệu × 6% × " + n + " tháng / 12",
  );
  add(
    "Hụt từ đỉnh",
    "Từ đỉnh 20 triệu giảm " + n + " triệu, không góp rút. Mức giảm theo % đỉnh?",
    n * 5,
    n,
    100 - n * 5,
    n + " triệu chia cho đỉnh 20 triệu, đổi ra %",
    "%",
  );
  add(
    "Trung bình mẫu",
    "Trong 10 lượt, " + n + " lượt được 30 xu, còn lại mất 10 xu mỗi lượt. Bình quân mỗi lượt?",
    4 * n - 10,
    3 * n,
    (4 * n - 10) * 10 + 1,
    "Bình quân (" + n + " × 30 − " + (10 - n) + " × 10) / 10",
    " xu",
  );
  add(
    "Phân bổ",
    "Tài sản 40 triệu, vàng chiếm " + n * 4 + " triệu. Tỷ trọng vàng?",
    n * 10,
    n * 4,
    100 - n * 5,
    n * 4 + " triệu chia 40 triệu rồi đổi ra %",
    "%",
  );
  add(
    "Sức mua",
    "Giỏ hàng hiện giá 2 triệu, giả định đắt thêm " + n + "% sau một năm. Chi phí mới?",
    2e6 + n * 2e4,
    n * 2e4,
    2e6 + n * 2e3,
    "Hai triệu × (1 + " + n + "/100)",
  );
  add(
    "Đọc báo cáo",
    "Doanh thu 12 triệu, tiền nguyên liệu " + n + " triệu, các chi phí còn lại 6 triệu. Lãi?",
    (6 - n) * 1e6,
    (12 - n) * 1e6,
    6e6,
    "Lấy doanh thu trừ tất cả chi phí, (12 − " + n + " − 6) triệu",
  );
  add(
    "Chia tách",
    "Có 120 cổ phiếu. Mỗi cổ phiếu cũ được tách thành " + n + " cổ phiếu mới. Tổng số sau tách?",
    120 * n,
    120 / n,
    120 * (n + 1),
    "120 cổ phiếu ban đầu nhân với " + n,
    " CP",
  );
}
