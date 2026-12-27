"""Rebuild the optional downloadable practice book with Python and openpyxl."""
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

book = Workbook()
book.remove(book.active)
navy, teal, gold = "202C55", "106656", "FFCA64"
cash = '#,##0;[Red](#,##0);0'
percent = '0.00%;[Red](0.00%);0.00%'


def cell(s, row, col, value, bg="F0F6F6", fg=navy, strong=False, fmt=None):
    c = s.cell(row, col, value)
    c.fill = PatternFill("solid", fgColor=bg)
    c.font = Font(name="Calibri", size=12, bold=strong, color=fg)
    c.alignment = Alignment(vertical="center", wrap_text=True, indent=1)
    if fmt:
        c.number_format = fmt
    s.row_dimensions[row].height = 33


def line(s, row, text, color=navy):
    s.merge_cells(start_row=row, start_column=1, end_row=row, end_column=s.width)
    cell(s, row, 1, text, color, "FFFFFF", True)


def sheet(name, title, widths, hint):
    s = book.create_sheet(name)
    s.width = len(widths)
    s.sheet_view.showGridLines = False
    s.sheet_properties.pageSetUpPr.fitToPage = True
    s.sheet_properties.tabColor = teal
    s.page_setup.orientation = 'landscape'
    s.page_setup.fitToWidth = 1
    s.page_setup.fitToHeight = 0
    for c, width in enumerate(widths, 1):
        s.column_dimensions[get_column_letter(c)].width = width
    line(s, 1, "SỔ VÀNG    /    PLUS   01      ✦      " + title)
    line(s, 2, hint, teal)
    s.freeze_panes = "B4"
    s.print_title_rows = "1:3"
    return s


def labels(s, data):
    for c, value in enumerate(data, 1):
        cell(s, 3, c, value, gold, navy, True)


def entry(s, r, col, value, fmt=cash, maximum=1000000000000, minimum=0):
    cell(s, r, col, value, "FFF3CD", "824406", True, fmt)
    check = DataValidation(type="decimal", operator="between", formula1=str(minimum), formula2=str(maximum), showErrorMessage=True)
    check.error = f"Nhập số từ {minimum} đến {maximum}."
    s.add_data_validation(check)
    check.add(s.cell(r, col))


s = sheet("Bắt đầu", "Năm bước để tự kiểm tra tài chính", [27, 38, 59], "Màu vàng nhạt là ô bạn sửa. Ô xanh nhạt có công thức. Các số có sẵn đều là giả định để học.")
labels(s, ["Trang", "Việc cần làm", "Câu hỏi tự kiểm tra"])
for r, row in enumerate([
        ["01   Dòng tiền", "Điền các khoản thu, chi của 12 tháng.", "Trong tháng tốn kém nhất, bạn còn dư tiền hay phải dùng quỹ dự phòng?"],
        ["02   Sổ vàng", "Nhập các lô còn giữ, giá cửa hàng trả và phí.", "Giá mua lại phải đạt bao nhiêu mới đủ bù giá vốn và các loại phí?"],
        ["03   Mục tiêu", "Đặt số tiền theo giá hôm nay, kỳ hạn, mức góp và lạm phát.", "Nếu lợi suất về 0%, mỗi tháng cần dành thêm bao nhiêu?"],
        ["04   Cú sốc", "Thử thay đổi mức giảm của hai tài sản và nhu cầu rút tiền.", "Nếu phải chi gấp, riêng tiền mặt có đủ mà không phải bán tài sản?"],
        ["05   Mua vàng", "Tự thay 12 mức giá bán theo tháng và chênh lệch.", "Cùng vốn ban đầu, mua ngay khác chia đều thế nào khi giá đảo chiều?"]
], 4):
    for col, value in enumerate(row, 1):
        cell(s, r, col, value, strong=col == 1)
        s.row_dimensions[r].height = 58
line(s, 9, "Hãy lưu một bản riêng trước khi sửa. Tiền tính theo đồng, 3% nhập là 3%. Có thể in từng trang để đối chiếu cuối tháng.")
line(s, 10, "Tệp cá nhân không có macro hoặc kết nối nguồn giá. Không gửi tệp có thông tin tài chính, mã bí mật hay OTP cho người khác.", teal)
line(s, 11, "Công cụ học tập. Không dự báo giá, không cam kết lợi nhuận. Hãy đối chiếu điều kiện thu đổi, lãi suất và chi phí thực tế.")

s = sheet("Dòng tiền", "01    /    Theo dõi ngân sách", [14,19,19,17,17,18,19,16], "Ghi thu nhập sau thuế. Đừng đếm tiền chuyển giữa hai ví là thu nhập. Số dư âm hiển thị trong ngoặc.")
labels(s, ["Tháng", "Thu nhập", "Thiết yếu", "Trả nợ", "Khác", "Còn dư", "Dư lũy kế", "Tỷ lệ dư"])
for r in range(4, 16):
    cell(s,r,1,r-3)
    for c,v in enumerate([15000000,7500000,1500000,3000000],2):
        entry(s,r,c,v)
    cell(s,r,6,f"=B{r}-SUM(C{r}:E{r})",fmt=cash)
    cell(s,r,7,f"=SUM(F4:F{r})",fmt=cash)
    cell(s,r,8,f'=IF(B{r}=0,"—",F{r}/B{r})',fmt=percent)
cell(s,16,1,"Tổng",gold)
for c in range(2,7):
    x=get_column_letter(c)
    cell(s,16,c,f"=SUM({x}4:{x}15)",gold,fmt=cash)
cell(s,16,8,'=IF(B16=0,"—",F16/B16)',gold,fmt=percent)
line(s,18,"Dư lũy kế tính từ 0, chưa gồm lãi. Hãy so phần dư với mức góp ở trang Mục tiêu.",teal)

s = sheet("Sổ vàng", "02    /    Lãi lỗ nếu bán lại", [13,13,19,16,19,15,19,19,19], "Nhập từng lô còn giữ theo chỉ. Phí mua và phí bán là tổng mỗi lô, không tính hai lần chênh lệch giá.")
labels(s, ["Lô", "Số chỉ", "Giá mua/chỉ", "Phí mua", "Thu lại/chỉ", "Phí bán", "Vốn", "Lãi / lỗ", "Hòa vốn/chỉ"])
for r in range(4,28):
    cell(s,r,1,r-3)
    for c,v in enumerate([1,13200000,0,12900000,0],2):
        entry(s,r,c,v if r==4 else 0,"0.00" if c==2 else cash)
    cell(s,r,7,f"=B{r}*C{r}+D{r}",fmt=cash)
    cell(s,r,8,f"=B{r}*E{r}-F{r}-G{r}",fmt=cash)
    cell(s,r,9,f'=IF(B{r}=0,"—",ROUNDUP((G{r}+F{r})/B{r},0))',fmt=cash)
cell(s,28,1,"Tổng",gold)
for c in [2,4,6,7,8]:
    x=get_column_letter(c)
    cell(s,28,c,f"=SUM({x}4:{x}27)",gold,fmt="0.00" if c==2 else cash)

s = sheet("Mục tiêu", "03    /    Kế hoạch theo sức mua", [38,23,69], "Giả định góp cuối tháng, lãi suất hiệu dụng sau phí cố định. Kết quả chỉ làm tròn khi hiển thị.")
labels(s,["Khoản", "Số liệu", "Cách đọc"])
for r,(key,val,note) in enumerate([
    ("Mục tiêu hôm nay",100000000,"Chi phí ước tính theo giá hiện tại."),
    ("Tiền đã dành",20000000,"Tách riêng quỹ dự phòng trước khi nhập."),
    ("Góp mỗi tháng",2000000,"Số tiền cố định vào cuối tháng."),
    ("Số tháng",36,"Chọn từ 1 đến 360 tháng tròn."),
    ("Lợi suất năm",0.04,"Ví dụ giả định 4%/năm, sau thuế phí."),
    ("Lạm phát năm",0.03,"Giả định tốc độ tăng chi phí mỗi năm."),
    ("Lợi suất tháng","=(1+B8)^(1/12)-1","Quy đổi tương đương, không chia đơn giản cho 12."),
    ("Đích tương lai","=B4*(1+B9)^(B7/12)","Mức tiền cần có để giữ nguyên sức mua."),
    ("Số dư dự kiến","=FV(B10,B7,-B6,-B5,0)","Cả tiền ban đầu và các lần góp đều sinh lãi."),
    ("Dư hoặc thiếu","=B12-B11","Số âm là phần còn thiếu."),
    ("Cần góp mỗi tháng","=ROUNDUP(MAX(0,-PMT(B10,B7,-B5,B11,0)),0)","Mức góp tối thiểu, làm tròn lên theo đồng."),
    ("Nếu lợi suất 0%","=ROUNDUP(MAX(0,(B11-B5)/(B7)),0)","Mức góp nếu chỉ tích tiền, không có lãi.")],4):
    cell(s,r,1,key)
    if r<=9:
        entry(s,r,2,val,percent if r>=8 else cash,1 if r>=8 else 360 if r==7 else 10**12,1 if r==7 else -0.3 if r==8 else 0)
        if r==7: s.data_validations.dataValidation[-1].type="whole"
    else:
        cell(s,r,2,val,fmt=percent if r==10 else cash)
    cell(s,r,3,note)

s = sheet("Cú sốc", "04    /    Khi cần rút tiền gấp", [32,24,21,23,22], "Định giá trước cú sốc theo số tiền thực có thể thu về. Mức thay đổi dùng dấu âm nếu giảm.")
labels(s,["Nhóm tài sản","Trước cú sốc","Thay đổi","Sau cú sốc","Lãi / lỗ"])
for r,(asset,value,change) in enumerate([("Tiền mặt",12000000,0),("Vàng",26000000,-0.10),("Cổ phiếu",10000000,-0.25)],4):
    cell(s,r,1,asset)
    entry(s,r,2,value)
    if r>4: entry(s,r,3,change,percent,1,-1)
    else: cell(s,r,3,0,fmt=percent)
    cell(s,r,4,f"=B{r}*(1+C{r})",fmt=cash)
    cell(s,r,5,f"=D{r}-B{r}",fmt=cash)
cell(s,7,1,"Tổng",gold)
for c in [2,4,5]:
    x=get_column_letter(c)
    cell(s,7,c,f"=SUM({x}4:{x}6)",gold,fmt=cash)
cell(s,9,1,"Chi gấp")
entry(s,9,2,18000000)
cell(s,10,1,"Thiếu tiền mặt")
cell(s,10,2,"=MAX(0,B9-D4)",fmt=cash)
cell(s,11,1,"Sau chi gấp")
cell(s,11,2,"=D7-B9",fmt=cash)
line(s,13,"Giá trị tài sản khác tiền sẵn dùng. Chưa mô phỏng thời gian khớp lệnh, chờ thanh toán hoặc thay đổi phí.",teal)
s = sheet("Mua vàng", "05    /    Mua ngay hay chia đều", [14,20,18,17,14,16,19,20,20], "Sửa giá bán giả định theo tháng. Tiền dư không lãi. Giá mua lại = giá bán − chênh lệch. Đơn vị đồng và chỉ.")
for col,label,val in [(1,"Vốn",40000000),(3,"Chênh/chỉ",300000),(5,"Lô (chỉ)",0.5)]:
    cell(s,3,col,label,strong=True)
    entry(s,3,col+1,val,"0.00" if col==5 else cash,1 if col==5 else 5000000 if col==3 else 10**12,0.5 if col==5 else 0)
cell(s,3,7,"Mua ngay (chỉ)",strong=True)
cell(s,3,8,"=INT(B3/(B6*F3))*F3",fmt="0.00")
for col,v in enumerate(["Tháng","Giá bán/chỉ","Thu lại/chỉ","Được chi","Mua thêm","Tổng chỉ","Tiền mặt","Chia đều","Mua ngay"],1):
    cell(s,5,col,v,gold,navy,True)
for r,val in enumerate([13200,12900,11800,10500,10900,11300,11700,12000,12600,12900,13100,13200],6):
    cell(s,r,1,r-5)
    entry(s,r,2,val*1000,cash,10**10,5000001)
    cell(s,r,3,f"=B{r}-$D$3",fmt=cash)
    cell(s,r,4,"=INT(B3/12)" if r==6 else f"=INT($B$3*A{r}/12)-($B$3-G{r-1})",fmt=cash)
    cell(s,r,5,f"=INT(D{r}/(B{r}*$F$3))*$F$3",fmt="0.00")
    cell(s,r,6,f"=SUM(E6:E{r})",fmt="0.00")
    cell(s,r,7,("=B3" if r==6 else f"=G{r-1}")+f"-E{r}*B{r}",fmt=cash)
    cell(s,r,8,f"=G{r}+F{r}*C{r}",fmt=cash)
    cell(s,r,9,f"=$B$3+$H$3*(C{r}-$B$6)",fmt=cash)
line(s,19,"Các cột D đến G theo cách chia đều. Hai cột cuối tính giá trị nếu bán hết, gồm tiền dư. Lô mô phỏng từ 0,5 đến 1 chỉ.",teal)
book.save(Path(__file__).resolve().parents[1]/"server"/"so-vang.xlsx")
