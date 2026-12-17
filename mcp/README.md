# MCP

MCP servers this agent uses. Code: agent/connections/.

| Connection | Server | Tools | Auth |
|---|---|---|---|
| woo | Woo MCP server on Coolify (repo amoga-ai/woo-mcp-server), /mcp | get_sales_report, list_orders, get_orders_report, get_products_report, get_customers_report, get_coupons_report (all read-only) | Bearer token: WOO_MCP_TOKEN (runtime env) |

The model sees the tools as woo__<tool>. The URL and token never reach the model.