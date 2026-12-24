# อัปโหลดเกมออนไลน์ Moonveil

## อัปโหลดเข้า GitHub
1. เปิด GitHub Desktop แล้ว Clone repository ของเกมลงเครื่อง
2. คัดลอกไฟล์และโฟลเดอร์ทั้งหมดในชุดนี้ไปไว้ที่รากของ repository ให้ `index.html`, `package.json`, `server.js` และ `render.yaml` อยู่ระดับเดียวกัน
3. Commit แล้วกด Push origin

## Deploy บน Render
1. เข้า Render แล้วเลือก New → Blueprint
2. เลือก GitHub repository ของเกม
3. Render อ่าน `render.yaml` และสร้าง Node web service ให้ กด Apply/Deploy
4. เปิด URL ที่ Render แสดง

เซิร์ฟเวอร์นี้เสิร์ฟหน้าเกมและ API จากโดเมนเดียวกัน ผู้เล่นจึงใช้ลิงก์เดียวกันได้
แพ็กฟรีของ Render อาจพักเมื่อไม่มีคนเข้า และข้อมูลบัญชีที่เก็บในไฟล์เซิร์ฟเวอร์ไม่ถาวร
