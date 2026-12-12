/* eslint-disable react-hooks/incompatible-library -- Subscription-based RHF/TanStack components explicitly opt out of React Compiler via "use no memo" below. */
"use client";

import { FormField } from "@/components/ui/form-field";
import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/ui/field-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MenuIconPicker } from "@/components/menus/menu-icon-picker";
import {
  createMenuAction,
  updateMenuAction,
  type MenuMutationResult,
} from "@/app/(dashboard)/system/menus/actions";
import { MAX_FLAT_DEPTH, type FlatMenuNode } from "@/lib/menu-tree";
import type { MenuNodeType } from "@/lib/api/menus";

const ROOT_VALUE = "__root__";

const schema = z.object({
  code: z.string().trim().min(1, "กรุณากรอกรหัสเมนู").max(50, "รหัสต้องไม่เกิน 50 ตัวอักษร"),
  nameTh: z.string().trim().min(1, "กรุณากรอกชื่อภาษาไทย").max(100, "ชื่อต้องไม่เกิน 100 ตัวอักษร"),
  nameEn: z.string().trim().min(1, "กรุณากรอกชื่อภาษาอังกฤษ").max(100, "ชื่อต้องไม่เกิน 100 ตัวอักษร"),
  path: z.string().trim().max(255, "พาธต้องไม่เกิน 255 ตัวอักษร"),
  icon: z.string().trim().max(50, "ชื่อไอคอนต้องไม่เกิน 50 ตัวอักษร"),
  parentId: z.string(),
  menuType: z.enum(["MAIN", "SUB", "BUTTON"]),
  isVisible: z.boolean(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

function defaults(menu?: FlatMenuNode | null): FormValues {
  return {
    code: menu?.code ?? "",
    nameTh: menu?.nameTh ?? "",
    nameEn: menu?.nameEn ?? "",
    path: menu?.path ?? "",
    icon: menu?.icon ?? "",
    parentId: menu?.parentId ?? ROOT_VALUE,
    menuType: menu?.menuType ?? "MAIN",
    isVisible: menu?.isVisible ?? true,
    isActive: menu?.isActive ?? true,
  };
}


export function MenuFormDialog({
  open,
  onOpenChange,
  menu,
  items,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menu?: FlatMenuNode | null;
  items: FlatMenuNode[];
  onSaved: (result: Extract<MenuMutationResult, { status: "success" }>) => void;
}) {
  "use no memo"; // Subscription-based library APIs must keep their live reads.

  const isEdit = Boolean(menu);
  const hasChildren = menu ? items.some((item) => item.parentId === menu.id) : false;
  const eligibleParents = items.filter(
    (item) => item.depth < MAX_FLAT_DEPTH && item.menuType !== "BUTTON"
  );
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults(menu),
    mode: "onChange",
  });

  React.useEffect(() => {
    if (open) reset(defaults(menu));
  }, [menu, open, reset]);

  const selectedParentId = watch("parentId");

  async function onSubmit(values: FormValues) {
    if (hasChildren && values.menuType === "BUTTON") {
      toast.error("เมนูที่มีเมนูย่อยไม่สามารถเปลี่ยนเป็นชนิดปุ่มได้");
      return;
    }

    const common = {
      code: values.code.toUpperCase(),
      nameTh: values.nameTh,
      nameEn: values.nameEn,
      path: values.path,
      icon: values.icon,
      menuType: values.menuType as MenuNodeType,
    };

    const result = isEdit
      ? await updateMenuAction(menu!.id, {
          ...common,
          isVisible: values.isVisible,
          isActive: values.isActive,
        })
      : await createMenuAction({
          ...common,
          menuType: values.parentId === ROOT_VALUE ? values.menuType : "SUB",
          parentId: values.parentId === ROOT_VALUE ? undefined : values.parentId,
          sortOrder: items.filter(
            (item) => item.parentId === (values.parentId === ROOT_VALUE ? null : values.parentId)
          ).length,
        });

    if (result.status === "success") {
      toast.success(isEdit ? "อัปเดตเมนูแล้ว" : "สร้างเมนูแล้ว", {
        description: `${values.nameTh} พร้อมใช้งานในโครงสร้างเมนู`,
      });
      onSaved(result);
      onOpenChange(false);
      return;
    }
    if (result.status === "refresh_required") {
      toast.success(result.message);
      window.location.reload();
      return;
    }
    toast.error(result.message);
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isSubmitting && onOpenChange(nextOpen)}>
      <DialogContent fullScreenOnMobile size="lg" className="p-0">
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
          <DialogHeader>
            <DialogTitle>{isEdit ? "แก้ไขเมนู" : "เพิ่มเมนู"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "ปรับชื่อ เส้นทาง ไอคอน และสถานะ โดยไม่เปลี่ยนตำแหน่งใน tree"
                : "สร้างจุดนำทางใหม่ แล้วเลือกตำแหน่งเริ่มต้นใน tree"}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 scroll-cue-y overflow-y-auto px-6 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FormField
                label="รหัสเมนู"
                required
                error={errors.code?.message}
                hint="ต้องไม่ซ้ำ ระบบจะบันทึกเป็นตัวพิมพ์ใหญ่"
              >
                <Input
                  id="menu-code"
                  placeholder="MATERIAL_VIEW"
                  autoComplete="off"
                  {...register("code")}
                />
              </FormField>

              <FormField
                id="menu-type"
                label="ชนิดเมนู"
                required
                hint="เมนูใต้ parent ใหม่จะถูกกำหนดเป็นเมนูย่อยอัตโนมัติ"
              >
                {(a11y) => (
                  <Controller
                    name="menuType"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange} disabled={!isEdit && selectedParentId !== ROOT_VALUE}>
                        <SelectTrigger {...a11y}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MAIN" disabled={isEdit ? menu!.depth > 0 : selectedParentId !== ROOT_VALUE}>เมนูหลัก</SelectItem>
                          <SelectItem value="SUB" disabled={isEdit ? menu!.depth === 0 : selectedParentId === ROOT_VALUE}>เมนูย่อย</SelectItem>
                          <SelectItem value="BUTTON" disabled={hasChildren}>ปุ่มคำสั่ง</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
              </FormField>

              <FormField label="ชื่อภาษาไทย" required error={errors.nameTh?.message}>
                <Input id="menu-name-th" placeholder="วัตถุดิบ" {...register("nameTh")} />
              </FormField>

              <FormField label="ชื่อภาษาอังกฤษ" required error={errors.nameEn?.message}>
                <Input id="menu-name-en" placeholder="Materials" {...register("nameEn")} />
              </FormField>

              {!isEdit && (
                <FormField
                  id="menu-parent"
                  label="ตำแหน่งเริ่มต้น"
                  hint="ขั้นตอนนี้สร้างรายการเมนูเท่านั้น ผู้ใช้ทั่วไปจะเห็นเมนูหลังจากได้รับ permission ที่เกี่ยวข้อง"
                  className="sm:col-span-2"
                >
                  {(a11y) => (
                    <Controller
                      name="parentId"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={(value) => {
                            field.onChange(value);
                            setValue("menuType", value === ROOT_VALUE ? "MAIN" : "SUB", { shouldValidate: true });
                          }}
                        >
                          <SelectTrigger {...a11y}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={ROOT_VALUE}>ระดับบนสุด</SelectItem>
                            {eligibleParents.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {`${"— ".repeat(item.depth + 1)}${item.nameTh}`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  )}
                </FormField>
              )}

              <FormField
                label="เส้นทาง"
                error={errors.path?.message}
                hint="เว้นว่างได้สำหรับเมนูที่ใช้จัดกลุ่ม"
              >
                <Input id="menu-path" placeholder="/materials" autoComplete="off" {...register("path")} />
              </FormField>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="menu-icon">ไอคอน</Label>
                <Controller
                  name="icon"
                  control={control}
                  render={({ field }) => (
                    <MenuIconPicker
                      id="menu-icon"
                      value={field.value}
                      onChange={field.onChange}
                      ariaInvalid={Boolean(errors.icon)}
                      ariaDescribedBy={errors.icon ? "menu-icon-error" : "menu-icon-hint"}
                    />
                  )}
                />
                <FieldError id="menu-icon-error" message={errors.icon?.message} />
                {!errors.icon && <p id="menu-icon-hint" className="text-xs text-fg-muted">เลือกไอคอนที่จะแสดงในแถบเมนู</p>}
              </div>

              {isEdit && (
                <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                  <Controller
                    name="isVisible"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface-2 px-4 py-3">
                        <div><p className="text-sm font-medium text-fg">แสดงในแถบเมนู</p><p className="text-xs text-fg-muted">ซ่อนได้โดยไม่ปิดการใช้งาน</p></div>
                        <Switch aria-label="แสดงในแถบเมนู" checked={field.value} onCheckedChange={field.onChange} />
                      </div>
                    )}
                  />
                  <Controller
                    name="isActive"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface-2 px-4 py-3">
                        <div><p className="text-sm font-medium text-fg">เปิดใช้งาน</p><p className="text-xs text-fg-muted">ปิดไว้ได้โดยไม่ลบข้อมูล</p></div>
                        <Switch aria-label="เปิดใช้งานเมนู" checked={field.value} onCheckedChange={field.onChange} />
                      </div>
                    )}
                  />
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>ยกเลิก</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "สร้างเมนู"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
