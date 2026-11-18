import { POOL_LABELS } from "@/lib/planning-utils"
import { dayWord, formatDays } from "@/lib/planning-view"
import type { PoolType } from "./heatmap-context"

/** Deduction order of a range plan (matches the server): stored, then normal, then extra. */
const ORDER: PoolType[] = ["stored", "normal", "extra"]

const inOrder = (selected: PoolType[]) => ORDER.filter((p) => selected.includes(p))

/** The selected pools in the order the server draws from them. */
export const deductionOrder = inOrder

/** "13 dagar", "1 dag", "2,5 dagar". */
export function countLabel(n: number): string {
  return `${formatDays(n)} ${dayWord(n)}`
}

/** The plan button's text: names what it will charge, or just "Planera" when there is nothing new to charge. */
export function planButtonLabel(newCost: number, hasValidRange: boolean): string {
  return hasValidRange && newCost > 0 ? `Planera ${countLabel(newCost)}` : "Planera"
}

/** Tells which pools a range is drawn from, in the order the server uses them. */
export function deductionNote(selected: PoolType[]): string {
  const pools = inOrder(selected).map((p) => POOL_LABELS[p])
  if (pools.length <= 1) return `Dras från ${pools[0] ?? POOL_LABELS.normal}.`
  return `Dras i ordning: ${pools.join(", sedan ")}.`
}

/** Body of the "not enough days" alert. `extraHint` adds the suggestion to also use the Extra pool. */
export function overdrawText(needed: number, available: number, selected: PoolType[], extraHint: boolean): string {
  const names = inOrder(selected).map((p) => POOL_LABELS[p])
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} och ${names[names.length - 1]}` : (names[0] ?? "")
  const base = `Du behöver ${formatDays(needed)} men det finns bara ${formatDays(available)} kvar i ${list}.`
  return extraHint ? `${base} Välj kortare period eller lägg till Extra.` : base
}
