"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type State = "normal" | "focus" | "filled" | "error" | "disabled";

const states: Array<{ key: State; label: string }> = [
  { key: "normal", label: "ปกติ" },
  { key: "focus", label: "กำลังพิมพ์" },
  { key: "filled", label: "กรอกแล้ว" },
  { key: "error", label: "ผิดพลาด" },
  { key: "disabled", label: "ปิดใช้งาน" },
];

// Specimens only: these force the focus look that a real field gets by itself.
const focused = "border-primary ring-2 ring-ring/40";
const focusedChoice = "ring-2 ring-ring";

function specimen(state: State, label: string, values: { typing: string; filled: string; wrong: string }) {
  const value =
    state === "focus" ? values.typing : state === "error" ? values.wrong : state === "normal" ? "" : values.filled;
  return {
    value,
    readOnly: true,
    tabIndex: -1,
    disabled: state === "disabled",
    className: state === "focus" ? focused : undefined,
    "aria-invalid": state === "error" || undefined,
    "aria-label": `${label} ${states.find((item) => item.key === state)?.label}`,
  };
}

const rows: Array<{ title: string; message: string; render: (state: State) => React.ReactNode }> = [
  {
    title: "ข้อความ",
    message: "รูปแบบไม่ถูกต้อง",
    render: (state) => (
      <Input placeholder="เช่น MAT-001" {...specimen(state, "ข้อความ", { typing: "MAT-0", filled: "MAT-001", wrong: "MA1" })} />
    ),
  },
  {
    title: "ตัวเลขและหน่วย",
    message: "ต้องมากกว่า 0",
    render: (state) => (
      <Input suffix="ชิ้น" placeholder="0" {...specimen(state, "จำนวน", { typing: "12", filled: "120", wrong: "-5" })} />
    ),
  },
  {
    title: "หลายบรรทัด",
    message: "กรุณากรอกเหตุผล",
    render: (state) => (
      <Textarea
        placeholder="รายละเอียดเพิ่มเติม"
        {...specimen(state, "หมายเหตุ", { typing: "รับของ", filled: "รับของครบ", wrong: "" })}
      />
    ),
  },
  {
    title: "รายการเลือก",
    message: "กรุณาเลือกประเภท",
    render: (state) => (
      <Select value={state === "normal" || state === "error" ? "" : "pipe"} disabled={state === "disabled"}>
        <SelectTrigger
          tabIndex={-1}
          aria-label={`ประเภท ${states.find((item) => item.key === state)?.label}`}
          aria-invalid={state === "error" || undefined}
          className={state === "focus" ? focused : undefined}
        >
          <SelectValue placeholder="เลือก" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="pipe">ท่อเหล็ก</SelectItem>
        </SelectContent>
      </Select>
    ),
  },
  {
    title: "Date",
    message: "กรุณาเลือกวันที่",
    render: (state) => (
      <DatePicker
        value={state === "normal" || state === "error" ? "" : "2026-12-12"}
        onChange={() => {}}
        placeholder="เลือก"
        tabIndex={-1}
        disabled={state === "disabled"}
        className={state === "focus" ? focused : undefined}
        aria-label={`Date ${states.find((item) => item.key === state)?.label}`}
        aria-invalid={state === "error" || undefined}
      />
    ),
  },
  {
    title: "Date range",
    message: "กรุณาเลือกช่วงวันที่",
    render: (state) => (
      <DateRangePicker
        value={state === "normal" || state === "error" ? { from: "", to: "" } : { from: "2026-12-01", to: "2026-12-12" }}
        onChange={() => {}}
        placeholder="เลือก"
        tabIndex={-1}
        disabled={state === "disabled"}
        className={state === "focus" ? focused : undefined}
        aria-label={`Date range ${states.find((item) => item.key === state)?.label}`}
        aria-invalid={state === "error" || undefined}
      />
    ),
  },
  {
    title: "Date time",
    message: "กรุณาเลือกวันและเวลา",
    render: (state) => (
      <DateTimePicker
        value={state === "normal" || state === "error" ? "" : "2026-12-12T13:30"}
        onChange={() => {}}
        placeholder="เลือก"
        tabIndex={-1}
        disabled={state === "disabled"}
        className={state === "focus" ? focused : undefined}
        aria-label={`Date time ${states.find((item) => item.key === state)?.label}`}
        aria-invalid={state === "error" || undefined}
      />
    ),
  },
];

const choiceStates = [
  { label: "ยังไม่เลือก", checked: false },
  { label: "เลือกแล้ว", checked: true },
  { label: "โฟกัส", checked: false, focus: true },
  { label: "ผิดพลาด", checked: false, error: true },
  { label: "ปิดใช้งาน", checked: true, disabled: true },
];

const choiceRows = [
  { title: "ช่องติ๊ก", kind: "checkbox" },
  { title: "ตัวเลือกเดียว", kind: "radio" },
  { title: "สวิตช์", kind: "switch" },
] as const;

export function FieldStatesExample() {
  return (
    <div className="w-full space-y-6">
      <Table containerClassName="rounded-lg border border-border bg-surface" className="min-w-[60rem] table-fixed [&_td]:px-2 [&_th]:px-2">
        <TableHeader>
          <TableRow>
            <TableHead>ชนิด</TableHead>
            {states.map((state) => (
              <TableHead key={state.key}>{state.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.title}>
              <TableCell className="font-semibold">{row.title}</TableCell>
              {states.map((state) => (
                <TableCell key={state.key} className="space-y-1 align-top">
                  {row.render(state.key)}
                  {state.key === "error" && <FieldError message={row.message} icon />}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Table containerClassName="rounded-lg border border-border bg-surface" className="min-w-[40rem]">
        <TableHeader>
          <TableRow>
            <TableHead>ชนิด</TableHead>
            {choiceStates.map((state) => (
              <TableHead key={state.label}>{state.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {choiceRows.map((row) => (
            <TableRow key={row.kind}>
              <TableCell className="font-semibold">{row.title}</TableCell>
              {choiceStates.map((state) => {
                const props = {
                  tabIndex: -1,
                  disabled: state.disabled,
                  className: state.focus ? focusedChoice : undefined,
                  "aria-invalid": state.error || undefined,
                  "aria-label": `${row.title} ${state.label}`,
                };
                return (
                  <TableCell key={state.label}>
                    {row.kind === "checkbox" && <Checkbox checked={state.checked} {...props} />}
                    {row.kind === "radio" && (
                      <RadioGroup value={state.checked ? "on" : ""} aria-label={`${row.title} ${state.label}`}>
                        <RadioGroupItem value="on" {...props} />
                      </RadioGroup>
                    )}
                    {row.kind === "switch" && <Switch checked={state.checked} {...props} />}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
