"use client";

import { DataTableFilterDrawer } from "@/components/ui/data-table";
import type { FilterDropdownOption } from "@/components/ui/filter-dropdown";
import {
  TRANSACTION_TYPE_LABELS,
  type MaterialTraceabilityFilterState,
} from "@/lib/filters/material-traceability-filters";
export function MaterialTraceabilityAdvancedFilters({
  filters,
  onApply,
  materialOptions,
}: {
  materialOptions: FilterDropdownOption[];
  filters: MaterialTraceabilityFilterState;
  onApply: (next: MaterialTraceabilityFilterState) => void;
}) {
  return (
    <DataTableFilterDrawer
      title="ตัวกรองการสอบกลับวัสดุ"
      fields={[
        { key: "dateFrom", label: "ตั้งแต่วันที่", type: "date", maxKey: "dateTo", group: "ช่วงเวลา" },
        { key: "dateTo", label: "ถึงวันที่", type: "date", minKey: "dateFrom", group: "ช่วงเวลา" },
        {
          key: "transactionType",
          label: "ประเภทรายการ",
          type: "select",
          group: "ประเภทและสถานะ",
          options: Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => ({ value, label })),
        },
        {
          key: "status",
          label: "สถานะเอกสาร",
          type: "select",
          group: "ประเภทและสถานะ",
          options: [
          { value: "draft", label: "ร่าง" },
          { value: "confirmed", label: "ยืนยันแล้ว" },
          { value: "cancelled", label: "ยกเลิก" },
        ],
        },
        {
          key: "materialType",
          label: "ประเภทวัสดุ",
          type: "select",
          group: "ประเภทและสถานะ",
          options: ["PC", "OF", "OF_MAT"].map((value) => ({ value, label: value.replace("_", "-") })),
        },
        {
          key: "shape",
          label: "รูปทรง",
          type: "select",
          group: "ประเภทและสถานะ",
          options: ["PCS", "PIPE", "SHEET", "COIL"].map((value) => ({ value, label: value })),
        },
        materialOptions.length > 0
          ? {
              key: "materialCode",
              label: "รหัสวัสดุ",
              type: "select",
              searchable: true,
              group: "วัสดุ",
              options: materialOptions,
              allLabel: "วัสดุทั้งหมด",
            }
          : { key: "materialCode", label: "รหัสวัสดุ", type: "text", group: "วัสดุ" },
        { key: "materialName", label: "ชื่อวัสดุ", type: "text", group: "วัสดุ" },
        { key: "supplierId", label: "รหัสซัพพลายเออร์", type: "text", group: "วัสดุ" },
        { key: "internalLotNo", label: "ล็อตภายใน", type: "text", group: "ล็อตและ QR", placeholder: "CCI-26J07-001" },
        { key: "supplierLotNo", label: "ล็อตซัพพลายเออร์", type: "text", group: "ล็อตและ QR" },
        { key: "mainQr", label: "MAIN QR", type: "text", group: "ล็อตและ QR" },
        { key: "subQr", label: "SUB QR", type: "text", group: "ล็อตและ QR" },
        { key: "receivingNo", label: "เลขที่รับเข้า", type: "text", group: "เอกสารและผู้ทำรายการ" },
        { key: "disbursementNo", label: "เลขที่จ่ายออก", type: "text", group: "เอกสารและผู้ทำรายการ" },
        { key: "departmentId", label: "รหัสแผนก", type: "text", group: "เอกสารและผู้ทำรายการ" },
        { key: "productionOrder", label: "ใบสั่งผลิต", type: "text", group: "เอกสารและผู้ทำรายการ" },
        { key: "referenceNo", label: "เลขอ้างอิง", type: "text", group: "เอกสารและผู้ทำรายการ" },
        { key: "operator", label: "ผู้ทำรายการ", type: "text", group: "เอกสารและผู้ทำรายการ", placeholder: "username" },
      ]}
      values={{
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        transactionType: filters.transactionType,
        status: filters.status,
        materialType: filters.materialType,
        shape: filters.shape,
        materialCode: filters.materialCode,
        materialName: filters.materialName,
        supplierId: filters.supplierId,
        internalLotNo: filters.internalLotNo,
        supplierLotNo: filters.supplierLotNo,
        mainQr: filters.mainQr,
        subQr: filters.subQr,
        receivingNo: filters.receivingNo,
        disbursementNo: filters.disbursementNo,
        departmentId: filters.departmentId,
        productionOrder: filters.productionOrder,
        referenceNo: filters.referenceNo,
        operator: filters.operator,
      }}
      onApply={(next) =>
        onApply({
          ...filters,
          ...(Object.fromEntries(
            Object.entries(next).map(([key, value]) => [key, value ?? ""]),
          ) as Partial<MaterialTraceabilityFilterState>),
        })
      }
    />
  );
}
