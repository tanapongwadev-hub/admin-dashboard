"use client";

import { FormField } from "@/components/ui/form-field";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import type { DepartmentOption, UserDetail, UserRow } from "@/lib/api/users";
import type { RoleSummary } from "@/lib/api/permission-access";
import { createUserAction, updateUserAction } from "@/app/(dashboard)/system/users/actions";

const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "กรอกอีเมลให้ถูกต้อง");

const baseSchema = z.object({
  firstName: z.string().trim().min(1, "กรุณากรอกชื่อ"),
  lastName: z.string().trim().min(1, "กรุณากรอกนามสกุล"),
  email: optionalEmail,
  telephone: z.string().trim(),
  employeeCode: z.string().trim().max(30, "ไม่เกิน 30 ตัวอักษร"),
});

const createFields = {
  username: z
    .string()
    .trim()
    .min(3, "ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร")
    .regex(/^[A-Za-z0-9._-]+$/, "ใช้ได้เฉพาะ a-z, 0-9, จุด, ขีด และขีดล่าง"),
  password: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
  departmentId: z.string().min(1, "กรุณาเลือกแผนก"),
  roleId: z.string().min(1, "กรุณาเลือก role"),
};

const createSchema = baseSchema.extend(createFields);
// Edit hides the create-only fields, so they are not validated there.
const editSchema = baseSchema.extend({
  username: z.string(),
  password: z.string(),
  departmentId: z.string(),
  roleId: z.string(),
});

type CreateValues = z.infer<typeof createSchema>;

const EMPTY: CreateValues = {
  username: "",
  password: "",
  firstName: "",
  lastName: "",
  email: "",
  telephone: "",
  employeeCode: "",
  departmentId: "",
  roleId: "",
};


/**
 * Create (user + first department/role) or edit (name/contact only). The
 * parent remounts it per open session via `key`, so defaults come straight
 * from props without a reset effect.
 */
export function UserFormDialog({
  open,
  onOpenChange,
  user,
  departments,
  roles,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present = edit. The list row has no telephone, so edit starts it blank. */
  user: UserRow | null;
  departments: DepartmentOption[];
  roles: RoleSummary[];
  onSaved: (user: UserDetail) => void;
}) {
  const isEdit = !!user;
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateValues>({
    resolver: zodResolver(isEdit ? editSchema : createSchema),
    defaultValues: user
      ? {
          ...EMPTY,
          firstName: user.firstName ?? "",
          lastName: user.lastName ?? "",
          email: user.email ?? "",
          employeeCode: user.employeeCode ?? "",
        }
      : EMPTY,
    mode: "onChange",
  });

  async function onSubmit(values: CreateValues) {
    const contact = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim() || undefined,
      telephone: values.telephone.trim() || undefined,
      // Edit sends "" so a blanked field clears the code; create omits it.
      employeeCode: values.employeeCode.trim() || (user ? "" : undefined),
    };
    const result = user
      ? await updateUserAction(user.id, contact)
      : await createUserAction({
          ...contact,
          username: values.username.trim(),
          password: values.password,
          assignments: [{ departmentId: values.departmentId, roleId: values.roleId }],
        });
    if (result.status === "error") {
      toast.error(result.message);
      return;
    }
    toast.success(user ? "บันทึกข้อมูลผู้ใช้แล้ว" : `สร้างผู้ใช้ ${result.user.username} แล้ว`);
    onSaved(result.user);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent fullScreenOnMobile size="lg" className="p-0">
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
          <DialogHeader>
            <DialogTitle>{isEdit ? "แก้ไขข้อมูลผู้ใช้" : "เพิ่มผู้ใช้"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? `ชื่อผู้ใช้ ${user?.username ?? ""} เปลี่ยนไม่ได้ แผนกและ role แก้ได้จากเมนู "แผนกและ Role"`
                : "ผู้ใช้ต้องอยู่อย่างน้อยหนึ่งแผนก แผนกกำหนดเมนูที่เห็น role กำหนด action ที่ทำได้"}
            </DialogDescription>
          </DialogHeader>

          <fieldset
            disabled={isSubmitting}
            className="grid min-h-0 flex-1 gap-4 scroll-cue-y overflow-y-auto px-6 py-5 [scrollbar-width:none] sm:grid-cols-2 [&::-webkit-scrollbar]:hidden"
          >
            {!isEdit && (
              <>
                <FormField label="ชื่อผู้ใช้ (ใช้เข้าสู่ระบบ)" error={errors.username?.message}>
                  <Input
                    id="user-username"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    {...register("username")}
                  />
                </FormField>
                <FormField label="รหัสผ่านเริ่มต้น" error={errors.password?.message}>
                  <Input
                    id="user-password"
                    type="password"
                    autoComplete="new-password"
                    {...register("password")}
                  />
                </FormField>
              </>
            )}

            <FormField label="ชื่อ" error={errors.firstName?.message}>
              <Input
                id="user-first-name"
                {...register("firstName")}
              />
            </FormField>
            <FormField label="นามสกุล" error={errors.lastName?.message}>
              <Input
                id="user-last-name"
                {...register("lastName")}
              />
            </FormField>
            <FormField
              label={isEdit ? "อีเมล (เว้นว่าง = คงค่าเดิม)" : "อีเมล (ไม่บังคับ)"}
              error={errors.email?.message}
            >
              <Input
                id="user-email"
                type="email"
                {...register("email")}
              />
            </FormField>
            <FormField label={isEdit ? "เบอร์โทร (เว้นว่าง = คงค่าเดิม)" : "เบอร์โทร (ไม่บังคับ)"}>
              <Input id="user-telephone" type="tel" {...register("telephone")} />
            </FormField>
            <FormField label="รหัสพนักงาน (ไม่บังคับ)" error={errors.employeeCode?.message}>
              <Input
                id="user-employee-code"
                {...register("employeeCode")}
              />
            </FormField>

            {!isEdit && (
              <>
                <FormField id="user-department" label="แผนก" error={errors.departmentId?.message}>
                  {(a11y) => (
                    <Controller
                      control={control}
                      name="departmentId"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger {...a11y}
                          >
                            <SelectValue placeholder="เลือกแผนก" />
                          </SelectTrigger>
                          <SelectContent>
                            {departments.map((department) => (
                              <SelectItem key={department.id} value={department.id}>
                                {department.nameEn} · {department.nameTh}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  )}
                </FormField>
                <FormField id="user-role" label="Role" error={errors.roleId?.message}>
                  {(a11y) => (
                    <Controller
                      control={control}
                      name="roleId"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger {...a11y}
                          >
                            <SelectValue placeholder="เลือก role" />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role.id} value={role.id}>
                                {role.nameTh}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  )}
                </FormField>
              </>
            )}
          </fieldset>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "กำลังบันทึก…" : isEdit ? "บันทึก" : "สร้างผู้ใช้"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
