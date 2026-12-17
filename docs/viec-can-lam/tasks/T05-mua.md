# T05 — Mùa ảnh hưởng tài nguyên và sinh sản

**Đọc:** `thiet-ke/06-moi-truong.md` §5. Hàm `seasonAt()` đã có trong `shared/src/time.ts`.

## Làm
1. Thêm trang **Mùa** trong Excel (qua `design/nguon`): hệ số cho từng tài nguyên và sinh vật:
   - Xuân: CO hồi ×1.5, tỉ lệ sinh +30%
   - Hạ: SANG ×1.3, NUOC hồi ×0.7, nhiệt +1, FOOD +10%
   - Thu: CO tối đa ×1.2, XAC hồi nhanh, kinh nghiệm +10%
   - Đông: CO hồi ×0.3, nhiệt −1 (BANG_GIA −2, mất toàn bộ CO), tỉ lệ sinh −50%, đói nhanh
2. Bước hồi ô và bước sinh sản nhân hệ số mùa (số nguyên ×100). Nhiệt mùa cộng vào nhiệt ô trước khi gọi `tileFit`.
3. Bỏ sát thương nóng/lạnh riêng của mùa (giờ đã đi qua `tileFit`).

## Xong khi
- `pnpm sim` in thêm cột mùa và cho thấy dân số giảm vào đông, hồi vào xuân.
- Loài có Lớp mỡ dày / Ngủ đông sống qua đông tốt hơn loài không có (test so sánh).
- Không loài mẫu nào tuyệt chủng vào mùa đông trong bộ 20 seed của T02.
