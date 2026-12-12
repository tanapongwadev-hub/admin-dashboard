"use client";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const rows = [
  { code: "MAT-001", name: "ท่อเหล็กตัวอย่าง", qty: 120 },
  { code: "MAT-002", name: "แผ่นเหล็กตัวอย่าง", qty: 45 },
  { code: "MAT-003", name: "ม้วนเหล็กตัวอย่าง", qty: 8 },
];

export function TableExample() {
  return (
    <Table reorderable>
      <TableHeader>
        <TableRow>
          <TableHead>รหัส</TableHead>
          <TableHead>ชื่อ</TableHead>
          <TableHead>คงเหลือ</TableHead>
          <TableHead pinned>การจัดการ</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.code}>
            <TableCell className="font-mono text-[13px]">{row.code}</TableCell>
            <TableCell>{row.name}</TableCell>
            <TableCell className="tabular-nums">{row.qty.toLocaleString("th-TH")}</TableCell>
            <TableCell pinned>
              <Button type="button" variant="ghost" size="sm">
                ดูรายละเอียด
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
