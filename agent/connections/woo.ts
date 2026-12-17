// Woo MCP connection: the read-only WooCommerce reports server on our Coolify.
// Tools reach the model as woo__<tool>. The token comes from WOO_MCP_TOKEN at runtime; the model never sees it.
import { defineMcpClientConnection } from "eve/connections";

export default defineMcpClientConnection({
  url: process.env.WOO_MCP_URL || "https://gahghvvcswfujwi1mr3yugor.72.60.234.126.sslip.io/mcp",
  description:
    "WooCommerce store reports (read-only): sales totals by day/week/month/year, order counts by status, " +
    "top or newest orders with line items, and product, customer and coupon counts.",
  auth: {
    principalType: "app",
    getToken: async () => ({ token: process.env.WOO_MCP_TOKEN ?? "" }),
  },
  tools: {
    allow: [
      "get_sales_report",
      "get_orders_report",
      "get_products_report",
      "get_customers_report",
      "get_coupons_report",
      "list_orders",
    ],
  },
});