-- Trang bị cho từng cá thể (mục 19). Định nghĩa món đồ ở config/equipment.json, KHÔNG ở DB.
-- equip: mã món đang đeo, mỗi ô (vũ khí, giáp, mũ, bùa, yên) tối đa một món, vd '{TB005,TB023}'.
-- Đồ chưa đeo nằm trong bảng inventory (item_code = mã TB…). Con chết: đồ về inventory, chết trong trận thì có thể vỡ.
ALTER TABLE individuals ADD COLUMN equip text[] NOT NULL DEFAULT '{}';
