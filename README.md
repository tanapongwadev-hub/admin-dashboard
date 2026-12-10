# Admin Dashboard

ระบบ Admin Dashboard สำหรับจัดการวัสดุ การผลิต การขาย และข้อมูลระบบ ใช้ Next.js App Router, React, TypeScript และ Tailwind CSS. โครงการเชื่อมต่อ cps-api และมี authentication อยู่แล้ว; รายละเอียดปัจจุบันอยู่ใน [AGENTS.md](AGENTS.md).

## เริ่มต้น

ต้องมี Node.js และ pnpm ที่รองรับ Next.js รุ่นใน `package.json` และ backend cps-api สำหรับข้อมูลจริง

```bash
pnpm install
# คัดลอก .env.local.example เป็น .env.local แล้วกำหนดค่าตาม environment
pnpm dev
```

เปิด http://localhost:3000 ซึ่ง redirect ไป dashboard; หน้าที่ป้องกันต้องมี session

## คำสั่ง

`pnpm build` สร้าง production build และ `pnpm start` เริ่ม production server. `pnpm lint`, `pnpm format:check`, `pnpm typecheck` และ `pnpm test` ตรวจคุณภาพ; `pnpm check` รวม lint, format และ typecheck. `pnpm lint:fix` และ `pnpm format` แก้ไฟล์โดยอัตโนมัติ

## โครงสร้างและคู่มือ

`src/app` เก็บ routes; `src/components` เก็บ UI; `src/lib` เก็บ integrations และ utilities; `docs` เก็บคู่มือ. อ่าน [Foundation ใน vault](vault/Foundation%20reference.md) และ [ดัชนีความรู้](vault/Welcome.md).
