---
tags: [foundation, reference]
updated: 2026-12-10
---

# Foundation reference

เนื้อหารวมจากเอกสาร Foundation เดิม เก็บไว้ที่เดียวใน vault

## Architecture

Dashboard นี้มีระบบใช้งานจริงอยู่แล้ว ให้รักษา route และ behavior เดิม ดูรายละเอียดเฉพาะ domain ใน `AGENTS.md`. App Router รับผิดชอบ routing, metadata, layout composition, boundaries และ server actions; หลีกเลี่ยง business logic ขนาดใหญ่ใน page. งานใหม่ต้องใช้โครงสร้างเดิมตามกฎ R5 ใน `AGENTS.md`; การเพิ่มหรือเปลี่ยนโครงสร้างต้องได้รับคำสั่งชัดเจนจากผู้ใช้ก่อน. Shared code ไม่พึ่ง features และหลีกเลี่ยง circular imports. โครงสร้างเดิมใน `components/<domain>` และ `lib/api` ยังคงใช้งาน การปรับ dependency เดิมต้องวางแผน migration แยก

Pages และ layouts เป็น Server Components โดยปริยาย ใช้ `use client` เฉพาะจุดที่ต้องใช้ state, event หรือ browser API; แยก server-only integration และ secrets ออกจาก client bundle และใช้ `NEXT_PUBLIC_` เฉพาะข้อมูลที่เปิดเผยได้

## Project structure

โครงสร้างจริงและ route ปัจจุบันอยู่ใน `AGENTS.md`. `src/app` คือ routing และ server actions; `src/components/ui` คือ primitives, `src/components/layout` คือ shell และ `src/components/<domain>` คือ UI ของ domain เดิม; `src/lib/api` คือ backend integration, `src/lib` คือ utilities และ domain helpers, `src/hooks` คือ hooks. `public` เก็บ assets, `docs` เก็บเอกสาร, `scripts` เก็บ tooling และ tests เดิมอยู่ใกล้ source

ใช้ directories ที่มีอยู่และรักษา boundaries เดิม; หากจำเป็นต้องสร้าง ย้าย เปลี่ยนชื่อ หรือลบไฟล์หรือ directory ให้ขอคำสั่งชัดเจนตามกฎ R5 ใน `AGENTS.md` ก่อน

## Development

ติดตั้งด้วย `pnpm install` คัดลอก `.env.local.example` เป็น `.env.local` และกำหนด backend ตาม environment ของทีม จากนั้นใช้ `pnpm dev`. ระบบปัจจุบันต้องใช้ backend และ session สำหรับหน้าที่ป้องกัน

ก่อนเพิ่ม feature อ่าน `AGENTS.md`, conventions และโค้ดใกล้เคียง; วาง route composition ใน app และ domain logic ในตำแหน่งที่เหมาะสม. ก่อนเพิ่ม component หรือ utility ให้ค้นหาของเดิมและแยกเป็น shared เมื่อมี use case ร่วมจริง

คำสั่งตรวจสอบ: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`; `pnpm check` รวมสามคำสั่งแรก. `pnpm format` แก้ทั้ง repository จึงควรใช้กับไฟล์เฉพาะสำหรับงานปกติ

## Conventions

ชื่อ directory และไฟล์ใหม่ใช้ kebab-case ยกเว้น special files ของ Next.js; React component และ types ใช้ PascalCase, function/variable ใช้ camelCase, hook ใช้ `use` นำหน้า, shared constant ใช้ UPPER_SNAKE_CASE และ schema ลงท้าย `Schema`. ไฟล์ใหม่อาจใช้ `name.store.ts`, `name.config.ts`, `name.types.ts`, `name.test.ts` โดยรักษารูปแบบเดิมใน domain ที่แก้ไข

ใช้ `@/*` สำหรับ imports จาก `src`; เรียง React/Next, third-party, internal absolute, relative, styles และหลีกเลี่ยง deep relative imports หรือ barrel ที่ไม่จำเป็น. รักษา TypeScript strict; หลีกเลี่ยง `any`, suppression และ type assertion ที่ไม่มีเหตุผล. ตรวจ secrets และอย่า commit credentials. ใช้ branch `codex/` สำหรับงาน agent ตามคำสั่ง workspace และตรวจ diff ก่อน commit

## Components

`src/components/ui` เก็บ primitive ที่ใช้ร่วมกัน; components เฉพาะ domain เดิมอยู่ใน `src/components/<domain>`. เก็บ UI ตามโครงสร้างเดิม; การย้ายหรือเพิ่มไฟล์ต้องได้รับคำสั่งชัดเจนตาม R5. ตรวจ component เดิมก่อนสร้างใหม่ ใช้ composition ที่เรียบง่าย และอย่าสร้าง abstraction โดยไม่มี use case

## Development plan

ลำดับสำหรับ starter ในอนาคต ไม่ใช่สถานะย้อนหลังของ dashboard ซึ่งมีระบบจริงอยู่แล้ว

1. Phase 01 — Project Foundation
2. Phase 02 — Design System
3. Phase 03 — Layout System
4. Phase 04 — Shared Components
5. Phase 05 — Core Infrastructure
6. Phase 06 — Authentication & Authorization
7. Phase 07 — Business Features
8. Phase 08 — Testing & Deployment

Phase 02–08 สำหรับงานใหม่ต้องได้รับคำสั่งแยก; implementation เดิมยังคงอยู่
