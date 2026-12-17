# Xã hội và vòng lặp giữa loài

Các hành vi chạy trên máy chủ cùng nhịp 5 phút, có seed và được lưu lại. Người chơi xem ở **Xã hội & sinh thái**, chọn chính sách và bật/tắt di cư. Gene vẫn quyết định tập tính từng đàn; chính sách hợp tác không vô hiệu hóa gene hung hăng.

```mermaid
flowchart LR
  R[Tài nguyên ô] --> F[Ăn và tích trữ]
  F --> S[Chia sẻ và nuôi con]
  S --> B[Sinh sản và lớn lên]
  B --> C[Thiếu chỗ hoặc thiếu ăn]
  C --> M[Di cư sang ô bên cạnh]
  M --> E[Gặp loài khác]
  E --> H[Hợp tác hoặc cạnh tranh]
  H --> F
  E --> P[Săn mồi]
  P --> X[Xác hữu cơ]
  X --> D[Loài ăn xác]
  D --> B
```

Một nhóm là các cá thể cùng loài trên một ô. Thủ lĩnh được chọn theo SOC, INT, cấp, anh hùng và gene thủ lĩnh. Khi gene đơn độc hoặc không lãnh đạo chiếm đa số, nhóm không bị ép có thủ lĩnh. Khi thủ lĩnh mất hay rời ô, đàn bầu lại ở nhịp sau. Số lao động, canh gác và chăm con trong báo cáo chỉ đếm cá thể còn sống tại đúng ô sau khi di cư.

Gene chia sẻ, chăm con, tổ xã hội hoặc gắn kết cao cho phép phân phối lại dự trữ: con cho giữ ít nhất 24 nhịp ăn, con nhận được bổ sung tối đa 8 nhịp; con non có người chăm được ưu tiên 12 nhịp. Tổng thức ăn được giữ nguyên. Gene phản bội không tham gia cho thức ăn. Ký sinh lấy từ vật chủ, chỉ chuyển được 80%, làm quan hệ xấu đi.

Phân công lao động tăng hiệu quả thu gỗ/đá tối đa 25%. Quan hệ giao dịch được biểu hiện bằng trao đổi chuyên môn và hiệu quả lao động; chưa có thị trường định giá hàng hóa riêng cho từng loài. Đàn từ năm con có gene hợp tác săn được tăng khả năng săn; canh gác và che chở làm con mồi khó bị bắt hơn. Đàn kiến/ong có nữ hoàng trưởng thành có khả năng sinh con sẽ tạm ngừng sinh sản ở các cá thể khác, giữ nguyên lựa chọn bật/tắt sinh sản của người chơi sau nhịp.

Các nhóm gặp nhau trên cùng ô hoặc ô kề cạnh. Thiện cảm tăng qua tiếp xúc hòa bình; thiếu thức ăn chung nguồn và gene hung hăng tăng căng thẳng. Quan hệ tốt giảm tối đa 70% khả năng săn lẫn nhau, không cấp miễn nhiễm tuyệt đối. Săn thành công được ghi thành cạnh có hướng trong mạng thức ăn và làm xấu quan hệ. Xác chỉ tồn tại theo luật ô/Hố Xác, rồi trở thành thức ăn cho loài ăn xác.

Khi đói từ ba nhịp hoặc ô chật hơn 90%, đàn được phép chuyển một phần sang ô kề còn sức chứa và có nguồn ăn. Mỗi nhịp tối đa 10% đàn, không quá 16 con và phải chừa ít nhất bốn con. Một cá thể nghỉ ít nhất 12 nhịp giữa hai lần di cư; chuyển vì chật ô chỉ diễn ra khi thật sự giảm mật độ, tránh đi qua lại liên tục. Cá thể bảo vệ, anh hùng và con non đang được chăm không tự di cư. Không tự mở đất hay chuyển sang lãnh thổ người chơi khác.

Khi chuẩn bị chiến đấu, sĩ khí của nhóm có từ năm quân tăng tối đa 10% sức đánh; gene Kết bầy chiến, Tôn kính anh hùng, Giữ lãnh thổ và Tượng Tổ Tiên có phần thưởng riêng, tổng tăng xã hội tối đa 30%. Đây là chỉ số tạm trong đội hình, không ghi chồng lên chỉ số gene gốc. Client phát lại đúng bộ chỉ số đã được máy chủ chốt.

Chi phí tính toán dựa vào số cá thể và nhóm: mỗi nhóm tối đa ba quan hệ hoạt động trong một nhịp, tính cả quan hệ đến và đi. Không duyệt mọi cặp cá thể hoặc mọi cặp loài. Giữ tối đa 4.096 quan hệ và 120 sự kiện mỗi lãnh thổ; thứ tự thay thế quan hệ được lưu cùng dữ liệu để khởi động lại không đổi mô phỏng. Thức ăn, quan hệ và báo cáo đều dùng số nguyên. Các hệ số hiện là bản cân bằng đầu tiên, cần tiếp tục đánh giá bằng các lần nuôi dài hạn.

