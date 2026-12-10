/** Remove insignificant fractional zeros without rounding the decimal string. */
export function editableDisbursementQuantity(value: string): string {
  return value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}
