// Woo analyst chat cards (Slack, Telegram): turns Woo MCP tool results into cards, plus follow-up buttons.
// The shared engine calls these after every tool result; null means "no card" (the model's text is shown).
import { Card, CardText, Field, Fields, Table, type CardElement } from "chat";

type Json = Record<string, any>;

// Tool output may arrive as parsed JSON, wrapped as { value }, or as MCP text content.
function unwrap(output: unknown): any {
  let out: any = output;
  if (out && typeof out === "object" && "value" in out) out = out.value;
  const text = out?.content?.[0]?.text;
  if (typeof text === "string") {
    try { out = JSON.parse(text); } catch { /* keep as is */ }
  }
  return out;
}

const money = (value: unknown, currency = "USD") => {
  const n = Number(value ?? 0);
  return `${currency === "USD" ? "$" : `${currency} `}${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};
const day = (iso: unknown) => (typeof iso === "string" ? iso.slice(0, 10) : "");

// woo__list_orders → orders table.
function ordersCard(out: unknown): CardElement | null {
  const orders = Array.isArray(out) ? (out as Json[]) : [];
  if (!orders.length) return null;
  return Card({
    title: `Orders (${orders.length})`,
    children: [
      Table({
        headers: ["Order", "Date", "Status", "Total", "Items"],
        rows: orders.map((o) => [`#${o.order}`, day(o.date), String(o.status), money(o.total, o.currency), String(o.items)]),
        pageSize: 10,
      }),
    ],
  });
}

// woo__get_sales_report → totals for the period, plus the best day.
function salesCard(out: unknown): CardElement | null {
  const report: Json | undefined = Array.isArray(out) ? out[0] : (out as Json);
  if (!report || report.total_sales === undefined) return null;
  const days = Object.entries((report.totals ?? {}) as Record<string, Json>);
  const range = days.length ? `${days[0][0]} to ${days[days.length - 1][0]}` : "";
  const best = days.reduce<[string, Json] | null>((top, d) => (!top || Number(d[1].sales) > Number(top[1].sales) ? d : top), null);
  return Card({
    title: `Sales${range ? ` · ${range}` : ""}`,
    children: [
      Fields([
        Field({ label: "Total sales", value: money(report.total_sales) }),
        Field({ label: "Net sales", value: money(report.net_sales) }),
        Field({ label: "Orders", value: String(report.total_orders ?? 0) }),
        Field({ label: "Items", value: String(report.total_items ?? 0) }),
        Field({ label: "Customers", value: String(report.total_customers ?? 0) }),
        Field({ label: "Refunds", value: money(report.total_refunds) }),
      ]),
      ...(best && Number(best[1].sales) > 0 ? [CardText(`Best day: *${best[0]}* · ${money(best[1].sales)} · ${best[1].orders} orders`)] : []),
    ],
  });
}

// woo__get_orders_report → order counts by status (statuses with at least one order).
function statusCard(out: unknown): CardElement | null {
  const report = out as Json;
  if (!report || !Array.isArray(report.statuses)) return null;
  const rows = (report.statuses as Json[]).filter((s) => Number(s.total) > 0);
  return Card({
    title: `Orders by status · ${report.all_orders} total`,
    children: [Fields(rows.map((s) => Field({ label: String(s.name), value: `${s.total} (${s.percent}%)` })))],
  });
}

// woo__get_products_report / customers / coupons → simple counts ([{ name, total }]).
function countsCard(title: string, out: unknown): CardElement | null {
  const rows = Array.isArray(out) ? (out as Json[]) : [];
  if (!rows.length) return null;
  return Card({ title, children: [Fields(rows.map((r) => Field({ label: String(r.name ?? r.slug), value: String(r.total ?? 0) })))] });
}

export function toolCard(toolName: string, output: unknown): CardElement | null {
  const out = unwrap(output);
  switch (toolName) {
    case "woo__list_orders": return ordersCard(out);
    case "woo__get_sales_report": return salesCard(out);
    case "woo__get_orders_report": return statusCard(out);
    case "woo__get_products_report": return countsCard("Products by type", out);
    case "woo__get_customers_report": return countsCard("Customers", out);
    case "woo__get_coupons_report": return countsCard("Coupons by type", out);
    default: return null;
  }
}

// The analyst's tools are read-only, so there are no approval cards.
export function approvalDetails(_toolName: string, _input: unknown): CardElement | null {
  return null;
}

// Follow-up buttons under a card; each one sends its text as the user's next message.
export function toolActions(toolName: string, output: unknown): { label: string; text: string }[] {
  const out = unwrap(output);
  if (toolName === "woo__get_orders_report" && Array.isArray(out?.statuses)) {
    return (out.statuses as Json[])
      .filter((s) => Number(s.total) > 0)
      .slice(0, 3)
      .map((s) => ({ label: `List ${String(s.name).toLowerCase()}`, text: `List the newest ${s.slug} orders` }));
  }
  if (toolName === "woo__get_sales_report") {
    return [
      { label: "Top orders", text: "Show the top 5 orders" },
      { label: "Last month", text: "How were sales last month?" },
    ];
  }
  return [];
}