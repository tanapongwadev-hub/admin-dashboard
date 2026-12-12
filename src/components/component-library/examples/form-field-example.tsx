"use client";

import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  code: z
    .string()
    .min(1, "กรุณากรอกรหัสวัสดุ")
    .regex(/^MAT-\d{3}$/i, "รูปแบบต้องเป็น MAT-000"),
  name: z.string().min(1, "กรุณากรอกชื่อวัสดุ"),
  type: z.string().min(1, "กรุณาเลือกประเภท"),
  quantity: z
    .string()
    .min(1, "กรุณากรอกจำนวน")
    .refine((value) => Number(value) > 0, "จำนวนต้องมากกว่า 0"),
  receivedDate: z.string(),
  note: z.string().max(200, "ไม่เกิน 200 ตัวอักษร"),
  source: z.enum(["external", "internal"]),
  printQr: z.boolean(),
  active: z.boolean(),
});

type Values = z.infer<typeof schema>;

const defaultValues: Values = {
  code: "",
  name: "",
  type: "",
  quantity: "",
  receivedDate: "",
  note: "",
  source: "external",
  printQr: true,
  active: true,
};

export function FormFieldExample() {
  const [saved, setSaved] = React.useState(false);
  const { register, control, handleSubmit, reset, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onTouched",
  });
  const note = useWatch({ control, name: "note" });
  const errors = formState.errors;
  const errorCount = Object.keys(errors).length;

  return (
    <form
      noValidate
      className="@container w-full"
      onChange={() => setSaved(false)}
      onSubmit={handleSubmit(() => setSaved(true))}
    >
      <div className="grid gap-4 @lg:grid-cols-2">
        <FormField label="รหัสวัสดุ" required hint="MAT ตามด้วยตัวเลข 3 หลัก" error={errors.code?.message}>
          <Input placeholder="MAT-000" {...register("code")} />
        </FormField>
        <FormField label="ชื่อวัสดุ" required error={errors.name?.message}>
          <Input placeholder="เช่น ท่อเหล็ก 25 มม." {...register("name")} />
        </FormField>
        <FormField label="ประเภท" required error={errors.type?.message}>
          {(field) => (
            <Controller
              control={control}
              name="type"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <Select value={value} onValueChange={onChange}>
                  <SelectTrigger ref={ref} onBlur={onBlur} {...field}>
                    <SelectValue placeholder="เลือกประเภท" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pipe">ท่อเหล็ก (PIPE)</SelectItem>
                    <SelectItem value="sheet">แผ่นเหล็ก (SHEET)</SelectItem>
                    <SelectItem value="coil">ม้วนเหล็ก (COIL)</SelectItem>
                    <SelectItem value="pcs">ชิ้นส่วน (PCS)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
        <FormField label="จำนวน" required error={errors.quantity?.message}>
          <Input inputMode="decimal" placeholder="0" suffix="ชิ้น" {...register("quantity")} />
        </FormField>
        <FormField label="วันที่รับ">
          {(field) => (
            <Controller
              control={control}
              name="receivedDate"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <DatePicker ref={ref} value={value} onChange={onChange} onBlur={onBlur} {...field} />
              )}
            />
          )}
        </FormField>
        <FormField label="หมายเหตุ" hint={`${note.length} / 200`} error={errors.note?.message} className="@lg:col-span-2">
          <Textarea maxLength={200} {...register("note")} />
        </FormField>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-fg">แหล่งที่มา</legend>
          <Controller
            control={control}
            name="source"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={field.onChange} className="flex flex-wrap gap-4">
                <Label className="flex items-center gap-2 font-normal">
                  <RadioGroupItem value="external" /> ภายนอก
                </Label>
                <Label className="flex items-center gap-2 font-normal">
                  <RadioGroupItem value="internal" /> ภายใน
                </Label>
              </RadioGroup>
            )}
          />
        </fieldset>
        <div className="flex flex-col justify-end gap-3">
          <Controller
            control={control}
            name="printQr"
            render={({ field }) => (
              <Label className="flex items-center gap-2 font-normal">
                <Checkbox checked={field.value} onCheckedChange={(next) => field.onChange(next === true)} />
                พิมพ์ QR หลังบันทึก
              </Label>
            )}
          />
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <Label className="flex items-center gap-2 font-normal">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                ใช้งานอยู่
              </Label>
            )}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
        <p role="status" className={`mr-auto text-sm font-semibold ${saved ? "text-success-fg" : "text-danger-fg"}`}>
          {saved ? "บันทึกแล้ว (ตัวอย่าง)" : errorCount ? `ยังมี ${errorCount} ช่องต้องแก้` : ""}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            reset();
            setSaved(false);
          }}
        >
          ล้าง
        </Button>
        <Button type="submit">บันทึก</Button>
      </div>
    </form>
  );
}
