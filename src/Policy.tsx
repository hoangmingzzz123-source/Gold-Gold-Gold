import { useEffect, useState } from "react";
import { Download, ShieldCheck, Trash2, ExternalLink } from "lucide-react";
import { Modal } from "./Dialogs";
import { clearLocal, currentLocal } from "./privacy";
import { money } from "./finance";
import operator from "./operator.json";

const academy = import.meta.env.MODE === "academy";
const names = {
  "bao-mat": "Quyền riêng tư",
  "dieu-khoan": "Điều khoản",
  "rui-ro": "Rủi ro",
  "ho-tro": "Hỗ trợ",
};
type Page = keyof typeof names;
const version = "1.6 · 28/12/2026";
function page() {
  const key = window.location.hash.slice(1);
  return Object.hasOwn(names, key) ? (key as Page) : null;
}

function Device() {
  const [ask, confirm] = useState(false);
  const [error, fail] = useState("");
  const stored = currentLocal();
  const g = stored?.goal;
  function download() {
    try {
      const { goal, ttl } = readForDownload();
      const data = { version: 1, units: { money: "VND", weight: "chỉ", ttl: "phút" }, goal, ttl };
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "so-vang-du-lieu-da-luu.json";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      fail("Không tải được bản sao. Hãy kiểm tra quyền lưu tệp và bộ nhớ trình duyệt.");
    }
  }
  function readForDownload() {
    const data = currentLocal();
    if (!data || (!data.goal && !data.ttl)) throw Error();
    return data;
  }
  async function erase() {
    let cleared = false;
    try {
      cleared = clearLocal(window.localStorage);
      const result = await fetch("/api/plus?op=logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        signal: AbortSignal.timeout(8000),
      });
      if (result.ok && cleared) {
        window.location.reload();
        return;
      }
    } catch {}
    fail(
      cleared
        ? "Đã xóa bản lưu cục bộ. Đóng tất cả thẻ ngay để xóa dữ liệu tạm. Hãy đăng xuất Plus khi có mạng hoặc xóa dữ liệu trang trong trình duyệt."
        : "Chưa xác nhận xóa hết. Vào cài đặt trình duyệt để xóa dữ liệu trang này rồi đóng các thẻ Sổ Vàng.",
    );
  }
  return (
    <section className="device">
      <h3>
        <ShieldCheck /> Dữ liệu đã lưu trên máy
      </h3>
      {stored === null ? (
        <p>Không truy cập được bộ nhớ trình duyệt.</p>
      ) : (
        <>
          {stored.damaged && <p role="alert">Một mục bị lỗi. Bản tải chỉ gồm các trường hợp lệ.</p>}
          <p>
            {g ? "Đã lưu kế hoạch tích lũy." : "Chưa có kế hoạch đã lưu."}{" "}
            {stored.ttl
              ? "Hạn giá vàng đã lưu là " + stored.ttl + " phút."
              : "Chưa lưu tùy chọn hạn giá."}
          </p>
          {g && (
            <details>
              <summary>Xem số liệu đã lưu</summary>
              <p>
                Mục tiêu {g.target} chỉ · Đã mua {g.held === null ? "chưa nhập" : g.held + " chỉ"}
              </p>
              <p>
                Ngân sách {g.budget === null ? "chưa nhập" : money(g.budget)} · Tổng vốn{" "}
                {g.cost === null ? "chưa nhập" : money(g.cost)}
              </p>
              <p>
                Giá dưới {money(g.limit)}, ưu tiên đến {money(g.priority)}, chênh tối đa{" "}
                {money(g.gap)} mỗi chỉ.
              </p>
            </details>
          )}
          {(g || stored.ttl) && (
            <small>Tệp này chỉ gồm kế hoạch tích lũy và hạn giá. Tệp không mã hóa.</small>
          )}
        </>
      )}
      <p>
        Sao lưu sổ riêng tại <a href="#so">Sổ của tôi</a> → Bảo mật. Tệp này không bao gồm tiến độ
        học.
      </p>
      {ask ? (
        <div className="erase">
          <b>Xóa dữ liệu Sổ Vàng trên trình duyệt này?</b>
          <p>
            Sao lưu sổ và giữ mã khôi phục hoặc mã quà tặng trước. Bạn sẽ đăng xuất Plus, mất sổ mã
            hóa trên máy, đáp án manga đã lưu, kế hoạch, ngưỡng canh giá, thử thách, tiến độ nuôi
            mèo, cài đặt và dữ liệu đang nhập trong thẻ này. Trang sẽ tải lại. Không xóa đơn hàng,
            tệp đã tải, nhật ký máy chủ hay dữ liệu trên thiết bị khác.
          </p>
          <div className="row wrap">
            <button className="borderBtn" onClick={() => confirm(false)}>
              Hủy
            </button>
            <button className="borderBtn danger" onClick={erase}>
              Xác nhận xóa
            </button>
          </div>
        </div>
      ) : (
        <div className="row wrap">
          {(g || stored?.ttl) && (
            <button className="borderBtn" onClick={download}>
              <Download /> Tải bản sao
            </button>
          )}
          <button className="borderBtn danger" onClick={() => confirm(true)}>
            <Trash2 /> Xóa dữ liệu trên máy
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function Identity() {
  return (
    <section>
      <h3>Đơn vị vận hành và liên hệ</h3>
      <p>{operator.operator || "Bản thử nghiệm chưa công bố đầy đủ thông tin đơn vị vận hành."}</p>
      {operator.registration && <p>Mã đăng ký · {operator.registration}</p>}
      {operator.address && <p>Địa chỉ · {operator.address}</p>}
      {operator.phone && <p>Điện thoại · {operator.phone}</p>}
      {operator.supportEmail ? (
        <p>
          Hỗ trợ và quyền dữ liệu ·{" "}
          <a href={"mailto:" + operator.supportEmail}>{operator.supportEmail}</a>
        </p>
      ) : (
        <p>Chưa công bố kênh tiếp nhận riêng. Đừng gửi thông tin cá nhân qua diễn đàn công khai.</p>
      )}
    </section>
  );
}

function Privacy() {
  return (
    <>
      {academy ? (
        <section>
          <h3>Học trên thiết bị</h3>
          <p>
            Bản học tập dùng hình có sẵn và tính trực tiếp trên trình duyệt. Ứng dụng không lưu câu
            trả lời, giá nhập tay hay điểm đọc truyện sau khi tải lại. Không có kết nối tới nguồn
            giá hoặc dịch vụ AI trong bản này.
          </p>
          <p>
            Khi tải trang, nhà cung cấp hạ tầng có thể xử lý IP, thời gian, đường dẫn và thông tin
            thiết bị để phân phối nội dung, bảo mật và xử lý lỗi, có thể ở nước ngoài.{" "}
            {operator.logRetention || "Vị trí và thời hạn lưu nhật ký chưa được xác nhận."} Các
            trang nguồn chỉ mở khi bạn chọn liên kết và áp dụng chính sách riêng của họ.
          </p>
        </section>
      ) : (
        <>
          <p>
            Kế hoạch, số liệu điền vào Excel và phép tính nằm trên thiết bị. Khi dùng các tính năng
            trực tuyến, trang vẫn cần trao đổi dữ liệu kỹ thuật để kết nối và tải giá.
          </p>
          <Device />
          <section>
            <h3>Thông tin bạn nhập</h3>
            <p>
              Số lượng, giá nhập tay, ngân sách, giá vốn, mục tiêu, phí, lựa chọn bài học và câu trả
              lời được dùng để tính hoặc hiển thị trên trang. Ứng dụng không gửi các trường này đến
              máy chủ. Tải lại trang sẽ đặt lại phần chưa lưu.
            </p>
            <p>
              Chỉ khi bạn chọn lưu, trình duyệt mới giữ kế hoạch, đáp án manga Plus hoặc hạn giá
              trong localStorage để dùng lần sau, đến khi bạn bỏ lưu hoặc xóa dữ liệu. Dữ liệu này
              không mã hóa riêng. Người dùng chung hồ sơ trình duyệt có thể đọc được.
            </p>
            <p>
              Sổ giao dịch, mục tiêu riêng và nhật ký chỉ tồn tại trong thẻ hiện tại đến khi bạn bật
              lưu mã hóa hoặc khôi phục tệp. Khi đó trình duyệt lưu bản mã hóa trong localStorage
              đến khi bị xóa. Sổ tự khóa sau 5 phút không thao tác. Chúng tôi không nhận mật khẩu,
              không có bản sao và không thể đặt lại mật khẩu. Xóa dữ liệu trang hoặc mất máy có thể
              làm mất sổ. Đăng xuất Plus không xóa sổ. Hãy khóa sổ trước khi rời máy. Tệp CSV, bản
              in và lịch nhắc không được ứng dụng mã hóa.
            </p>
            <p>
              Bạn có thể sửa kế hoạch trong Tích lũy, bỏ chọn lưu rồi áp dụng, hoặc xóa ở trên. Hãy
              đóng các thẻ khác khi dùng máy chung. Nếu từng dùng khóa API ở phiên bản cũ, hãy thu
              hồi hoặc đổi khóa tại nhà cung cấp.
            </p>
          </section>
          <section>
            <h3>Tiện ích trên thiết bị</h3>
            <p>
              Mèo Thần Tài lưu tên mèo, lượt chăm, sao, trang phục và cảnh đã chọn tại trình duyệt,
              không mã hóa. Không nhập thông tin cá nhân vào tên mèo. Trò chơi không gửi tiến độ lên
              máy chủ và không dùng dữ liệu sổ. Bản sao sổ không gồm tiến độ mèo. Xóa dữ liệu trang
              sẽ xóa tiến độ web. Widget mèo lưu riêng trong Scriptable. Tim và sao chỉ dùng trong
              trò chơi, không đổi ra tiền hay quyền lợi Plus.
            </p>
            <p>
              Khi gộp sổ, ứng dụng mở tệp trên máy, chỉ ghi các mục bạn xác nhận và giữ mật khẩu của
              sổ hiện tại. Việc chuyển tệp giữa hai máy do bạn thực hiện. Khi chọn ứng dụng lưu trữ
              hoặc lịch có đồng bộ đám mây, dữ liệu có thể rời thiết bị theo cài đặt của dịch vụ đó.
              Tệp lịch góp chỉ có lịch hẹn chung, không kèm số tiền.
            </p>
            <p>
              Hana dùng quy tắc và dữ liệu giá, không gửi sổ đến dịch vụ AI. Ngày nhắc hàng tháng,
              kỳ đã xem và ngưỡng chênh riêng lưu cùng tùy chọn canh giá khi bạn bật ghi nhớ. Giao
              diện sáng hoặc tối và trạng thái hướng dẫn lần đầu được lưu trên trình duyệt khi bạn
              chọn. Có thể xóa ở phần dữ liệu trên máy.
            </p>
            <p>
              Tệp CSV, TSV, lô tài sản, số dư tiết kiệm, ngưỡng, bài tính và quyết định luyện tập
              được xử lý trên máy. Không liên kết tài khoản ngân hàng hoặc công ty chứng khoán.
              Ngưỡng, ngân sách canh giá, nhân vật và tiến độ thử thách chỉ lưu khi bật ghi nhớ,
              tách khỏi sổ mã hóa và không được mã hóa riêng. Bỏ chọn để xóa bản lưu.
            </p>
            <p>
              Trình duyệt có thể lưu giao diện, mã và hình ảnh để mở lại khi mất mạng. Bộ nhớ đệm
              của ứng dụng không chứa phản hồi API. Xóa dữ liệu trang trong trình duyệt để xóa cả bộ
              nhớ đệm. Bản cài, tên miền khác và trình duyệt có thể giữ kho dữ liệu riêng. Kiểm tra
              nơi lưu và chế độ sao lưu đám mây của hệ điều hành khi xuất tệp.
            </p>
            <p>
              Widget tùy chọn chạy qua Scriptable, ứng dụng bên thứ ba có chính sách riêng. Mã
              widget chỉ tải bảng giá công khai, không đọc sổ. Máy chủ vẫn nhận yêu cầu mạng khi
              widget làm mới. Nếu bạn sao chép điều kiện mua sang Scriptable, tham số có thể chứa
              ngưỡng giá suy ra từ ngân sách hoặc trạng thái hoàn thành. Tham số không mã hóa, có
              thể xuất hiện trong bộ nhớ tạm dùng chung giữa các thiết bị. Widget chỉ so giá ngay
              trên thiết bị. Khi mua hoặc sửa kế hoạch, hãy cập nhật thủ công. Xóa dữ liệu web không
              xóa tham số. Hãy xóa tham số, gỡ widget và xóa script trong Scriptable để ngừng dùng.
            </p>
          </section>
          <section>
            <h3>Phiên Plus và đơn hàng</h3>
            <p>
              Khi chọn thử, cookie cần thiết ghi nhớ chế độ thử trong 24 giờ. Không tạo đơn, không
              kết nối payOS. Kết thúc thử hoặc đăng xuất trong Plus để bỏ cookie.
            </p>
            <p>
              Khi bạn nhập mã quà tặng, máy chủ đối chiếu mã với bản băm đã đăng ký. Trình duyệt lưu
              cookie truy cập trong 30 ngày hoặc tới khi đăng xuất. Mã gốc không được lưu vào cơ sở
              dữ liệu đơn hàng. Hãy giữ kín mã để mở lại quyền trên máy khác.
            </p>
            <p>
              Nếu mở bán, mã khôi phục được tạo trên máy và gửi khi đặt đơn hoặc khôi phục. Máy chủ
              lưu bản băm, mã đơn, số tiền, thời gian, phiên bản điều khoản, liên kết và trạng thái
              giao dịch trong cơ sở dữ liệu Neon để cấp quyền, đối soát và hỗ trợ. Cookie phiên tối
              đa 30 ngày. Đăng xuất chỉ kết thúc phiên trên máy này.
            </p>
            <p>
              Khi đặt đơn, payOS nhận mã đơn, số tiền, tên gói và địa chỉ quay lại. Ngân hàng và
              payOS có thể xử lý dữ liệu giao dịch theo chính sách riêng. Máy chủ nhận thông báo
              thanh toán để kiểm tra, không ghi toàn bộ thông báo hay số tài khoản vào bảng đơn
              hàng. Đừng nhập OTP hoặc thông tin thẻ trên Sổ Vàng.
            </p>
            <p>
              {operator.orderRetention ||
                "Chưa mở bán khi chưa công bố thời hạn và nơi lưu dữ liệu đơn hàng."}{" "}
              Bạn có thể bỏ qua Plus và dùng các mục miễn phí. Để yêu cầu truy cập, sửa hoặc xóa dữ
              liệu thuộc phạm vi xử lý, xem <a href="#ho-tro">hỗ trợ</a>. Một số chứng từ có thể cần
              lưu theo luật.
            </p>
          </section>
          <section>
            <h3>Khi tải trang và bảng giá</h3>
            <p>
              Máy chủ và hạ tầng Vercel có thể xử lý IP, trình duyệt, thời gian, đường dẫn, tham số
              truy vấn và mã phản hồi để phục vụ trang, bảo vệ hệ thống và xử lý lỗi. Mã cổ phiếu,
              mã vàng hoặc ngày cần tra có thể xuất hiện trong nhật ký và được máy chủ dùng để hỏi
              nguồn giá. Yêu cầu không chuyển tiếp IP trình duyệt đến nguồn giá qua mã ứng dụng.
            </p>
            <p>
              Bảng giá có thể tải tự động khi mở tab và cập nhật định kỳ. Trang không dùng tài
              khoản, cookie quảng cáo, công cụ theo dõi hành vi hay chức năng bán thông tin cá nhân.
            </p>
            <p>
              Dữ liệu kết nối có thể được xử lý ở nước ngoài.{" "}
              {operator.logRetention ||
                "Thời gian lưu nhật ký và vị trí xử lý cụ thể của môi trường thử nghiệm chưa được xác nhận."}{" "}
              <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer">
                Chính sách của Vercel <ExternalLink />
              </a>
            </p>
          </section>
          <section>
            <h3>Kết nối tùy chọn</h3>
            <p>
              Khi bạn cho phép và bấm tải tỷ giá, trình duyệt hỏi trực tiếp ExchangeRate-API về USD.
              Dịch vụ có thể nhận IP, nguồn truy cập và thông tin trình duyệt ngoài Việt Nam. Mức
              giá bạn nhập không đi kèm. Mỗi lần tải cần chọn lại. Bạn có thể nhập tay để bỏ qua kết
              nối này.
            </p>
            <p>
              Mở liên kết bên ngoài sẽ chuyển sang trang có chính sách riêng.{" "}
              <a
                href="https://www.exchangerate-api.com/terms#privacy"
                target="_blank"
                rel="noreferrer"
              >
                Điều khoản và quyền riêng tư của nguồn tỷ giá <ExternalLink />
              </a>
            </p>
          </section>
        </>
      )}
      <section>
        <h3>Quyền và lựa chọn</h3>
        <p>
          Bạn có thể yêu cầu được biết, truy cập, nhận bản sao, chỉnh sửa, xóa, hạn chế, phản đối xử
          lý hoặc rút lại sự đồng ý, khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường theo luật.
          Việc rút lại không làm mất hiệu lực của xử lý hợp pháp trước đó. Một số yêu cầu có thể bị
          giới hạn theo quy định.
        </p>
        <p>
          Chỉ nhập dữ liệu của mình. Nếu nghi ngờ thông tin bị lộ, hãy ngừng sử dụng trên thiết bị
          đó, nếu có bản lưu hãy xóa rồi xem <a href="#ho-tro">hướng dẫn liên hệ</a>.
        </p>
      </section>
      <Identity />
    </>
  );
}
function Terms() {
  return (
    <>
      <section>
        <h3>Phạm vi sử dụng</h3>
        <p>
          Sổ Vàng dành cho người trưởng thành tại Việt Nam muốn tự học và tính thử. Ứng dụng không
          nhận vốn đầu tư, giữ tài sản, chuyển lệnh, môi giới, mua bán vàng hay quản lý danh mục.
        </p>
        {!academy && (
          <p>
            Canh giá chỉ so điều kiện bạn tự đặt khi trang đang hiển thị. Widget có thể cập nhật
            trễ. Hãy đối chiếu giờ và giá tại nguồn. Việc nhập tệp chỉ ghi vào sổ riêng, không đồng
            bộ liên tục. Bài tập dùng vốn giả định, không gửi lệnh, không hứa hẹn độ chính xác hay
            lợi nhuận.
          </p>
        )}
        <p>
          {academy
            ? "Bản học tập này miễn phí, không có đặt hàng hay thanh toán."
            : "Các tính năng cơ bản miễn phí. Nếu màn hình Plus ghi dùng thử, bạn không bị thu tiền và phiên thử không tự chuyển thành đơn."}{" "}
          Bạn có thể dừng sử dụng và <a href="#bao-mat">xem quyền dữ liệu</a>.
        </p>
      </section>
      {!academy && (
        <section>
          <h3>Sổ Vàng Plus · V1</h3>
          <p>
            Người được tặng mã hợp lệ có thể mở trọn gói V1 với giá 0 ₫, không cần thẻ, không tạo
            đơn hay phát sinh gia hạn. Mã cá nhân có thể dùng lại khi đổi máy. Không chia sẻ mã, kể
            cả với bộ phận hỗ trợ.
          </p>
          <p>
            Khi mở bán, tổng giá 19.000 ₫ cho một người, trả một lần qua payOS, không tự gia hạn.
            Quyền dùng bản V1 trực tuyến không đặt hạn định kỳ, gồm công cụ thực hành, mô phỏng giả
            định, so phương án thu tiền, báo cáo, mục tiêu, nhật ký, 30 tập truyện (gồm 6 tập miễn
            phí), 100 câu thực hành (gồm câu ôn truyện) và sổ Excel tải về để sử dụng cá nhân. Không
            bao gồm các phiên bản sau. Cần trình duyệt hiện đại, Internet và phần mềm bảng tính
            tương thích để mở tệp.
          </p>
          <p>
            Kiểm tra giá, thông tin người bán và lưu mã khôi phục trước khi xác nhận. Bạn có thể hủy
            trước khi trả. Máy chủ mở quyền khi xác minh đủ tiền. Nếu chưa thấy, quay lại Plus để
            kiểm tra đơn hoặc khôi phục bằng mã riêng. Không chia sẻ mã, bán lại hoặc phân phối lại
            gói.
          </p>
          <p>
            Nếu đã trả trùng, không nhận quyền hoặc nội dung không đúng mô tả, gửi mã đơn và thời
            điểm qua <a href="#ho-tro">kênh hỗ trợ riêng</a>. Người bán đối soát, sửa lỗi hoặc hoàn
            phần thu thừa, hoàn tiền khi không cung cấp được gói và giải quyết các trường hợp khác
            theo quy định. Khi hoàn toàn bộ phí, quyền trực tuyến của đơn đó kết thúc.{" "}
            {operator.refundPolicy ||
              "Thời hạn phản hồi và quy trình hoàn tiền phải được công bố trước khi mở bán."}
          </p>
        </section>
      )}
      <section>
        <h3>Số liệu và quyết định</h3>
        <p>
          Bạn có thể chủ động nhập các thông số. Kết quả là phép tính và ví dụ học tập. Hãy đọc{" "}
          <a href="#rui-ro">nguồn và giới hạn</a>, đối chiếu thông tin gốc và hỏi tổ chức có giấy
          phép phù hợp khi cần tư vấn.
        </p>
      </section>
      <section>
        <h3>Quyền sử dụng và an toàn</h3>
        <p>
          Chỉ sử dụng hợp pháp. Không giả mạo Sổ Vàng, can thiệp hoạt động, thu thập dữ liệu của
          người khác hoặc bán lại dữ liệu và hình ảnh khi chưa có quyền. Tên thương hiệu thuộc chủ
          sở hữu tương ứng. Việc dẫn nguồn không hàm ý hợp tác hay bảo chứng.
        </p>
        <p>
          Tranh minh họa có sử dụng AI. Nhân vật và tình huống trong truyện là hư cấu. Các con số
          minh họa không phải báo giá.
        </p>
      </section>
      <section>
        <h3>Thay đổi và giải quyết vấn đề</h3>
        <p>
          Dữ liệu hoặc tính năng có thể tạm gián đoạn. Phiên bản và ngày cập nhật được ghi trên
          trang này. Không áp dụng thay đổi hồi tố để tước quyền đã phát sinh. Nếu mở dịch vụ có
          phí, điều kiện và chi phí phải được cung cấp để bạn xem và lựa chọn riêng trước khi mua.
        </p>
        <p>
          Pháp luật Việt Nam áp dụng. Bạn có thể{" "}
          <a href="#ho-tro">phản ánh, yêu cầu thương lượng</a> hoặc sử dụng phương thức giải quyết
          tranh chấp theo luật. Các điều khoản này không loại trừ trách nhiệm bắt buộc hay quyền hợp
          pháp của người tiêu dùng.
        </p>
      </section>
      <Identity />
    </>
  );
}
function Risks() {
  return (
    <>
      {academy ? (
        <p>
          Truyện sử dụng số liệu giả định. Phép quy đổi chỉ xét khối lượng và tỷ giá bạn nhập. Không
          có báo giá trực tuyến.
        </p>
      ) : (
        <section>
          <h3>Đọc đúng báo giá</h3>
          <p>
            Giá vàng được đối chiếu với Phú Quý hoặc lấy từ Vàng Today và giavang.now. Hai trang của
            một hãng không phải hai nguồn độc lập. Khi bạn mua, cửa hàng bán ra. Khi bạn bán, cửa
            hàng mua vào. Chênh lệch và điều kiện thu đổi ảnh hưởng số tiền nhận lại.
          </p>
          <p>
            Cổ phiếu dùng dữ liệu VNDIRECT. Giá điều chỉnh phục vụ so sánh, giá giao dịch dùng để
            tính tiền. Mức hiển thị có thể trễ, khác bước giá hoặc không khớp được. Giá quy đổi từ
            USD chỉ là tham khảo.
          </p>
        </section>
      )}
      <section>
        <h3>Giới hạn mô phỏng</h3>
        {!academy && (
          <p>
            Các mốc vàng mặc định là ví dụ có thể sửa. So sánh cổ phiếu và kịch bản Drift dùng dữ
            liệu lịch sử. Không có tín hiệu chắc chắn hay cam kết tỷ lệ dự báo đúng. Các kỳ thử có
            thể chồng nhau. Tỷ lệ đúng chiều không phải xác suất kiếm lời.
          </p>
        )}
        <p>
          Bạn có thể mất vốn. Tính cả thuế, phí, chênh lệch và thanh khoản trước khi lựa chọn. Không
          chuyển tiền cho người tự xưng là nhân viên của ứng dụng.
        </p>
      </section>
    </>
  );
}
function Support() {
  return (
    <>
      <Identity />
      <section>
        <h3>Yêu cầu về dữ liệu hoặc khiếu nại</h3>
        <p>
          Xem <a href="#bao-mat">quyền riêng tư và dữ liệu</a>. Với sự cố dịch vụ, ghi lại thời gian
          theo giờ Việt Nam, tính năng, vấn đề và mong muốn xử lý. Chỉ gửi qua kênh riêng đã được
          công bố những thông tin tối thiểu cần thiết để xác minh và phản hồi. Không gửi mật khẩu,
          mã khôi phục, mã quà tặng, OTP, số tài khoản hoặc ảnh giấy tờ.
        </p>
        <p>
          Việc đọc hướng dẫn này không tạo yêu cầu. Bạn có thể liên hệ cơ quan có thẩm quyền để được
          bảo vệ quyền lợi, không cần chờ Sổ Vàng mở kênh hỗ trợ.
        </p>
      </section>
      <section>
        <h3>Lỗi kỹ thuật công khai</h3>
        <p>
          Chỉ mô tả lỗi bằng ví dụ giả. Không đăng dữ liệu cá nhân hoặc chi tiết lỗ hổng lên GitHub.
        </p>
        <a
          href="https://github.com/hoangmingzzz123-source/Gold-Gold-Gold/issues"
          target="_blank"
          rel="noreferrer"
        >
          Trang lỗi công khai <ExternalLink />
        </a>
      </section>
    </>
  );
}
export default function Policy({ returnHash = "" }: { returnHash?: string }) {
  const [key, set] = useState(page);
  useEffect(() => {
    const update = () => set(page());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  if (!key) return null;
  const Body = { "bao-mat": Privacy, "dieu-khoan": Terms, "rui-ro": Risks, "ho-tro": Support }[key];
  function close() {
    history.replaceState(history.state, "", location.pathname + location.search + returnHash);
    set(null);
  }
  return (
    <Modal key={key} title={names[key]} close={close}>
      <div className="policy">
        <small>
          Sổ Vàng · {academy && "Miễn phí · "}{" "}
          <span className="whitespace-nowrap">Bản {version}</span>
        </small>
        <div className="policyMenu">
          {Object.entries(names).map(([slug, title]) => (
            <a key={slug} href={"#" + slug} aria-current={slug === key ? "page" : undefined}>
              {title}
            </a>
          ))}
        </div>
        <Body />
        <button className="borderBtn" onClick={close}>
          Đóng và trở lại
        </button>
      </div>
    </Modal>
  );
}
