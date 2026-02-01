// netlify/functions/get-orders.js
const fs = require("fs");
const path = require("path");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
};

function jsonResponse(data, statusCode = 200) {
  return {
    statusCode,
    headers: corsHeaders,
    body: JSON.stringify(data),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return jsonResponse({ ok: true });
  }

  if (event.httpMethod !== "GET" && event.httpMethod !== "POST") {
    return jsonResponse({ success: false, message: "Method not allowed" }, 405);
  }

  try {
    const ordersFile = path.join(process.cwd(), "backend/orders.json");
    let orders = [];

    if (fs.existsSync(ordersFile)) {
      const content = fs.readFileSync(ordersFile, "utf-8").trim();

      if (content) {
        try {
          const parsed = JSON.parse(content);

          // Handle different file formats
          if (Array.isArray(parsed)) {
            orders = parsed;
          } else if (parsed.orders && Array.isArray(parsed.orders)) {
            orders = parsed.orders;
          } else if (parsed.success && Array.isArray(parsed.orders)) {
            orders = parsed.orders;
          }
        } catch (e) {
          console.error("Error parsing orders file:", e);
          // Return empty array if file is corrupted
          orders = [];
        }
      }
    } else {
      // Create empty file if doesn't exist
      const dir = path.dirname(ordersFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(ordersFile, JSON.stringify([], null, 2));
    }

    // Sort by date descending (newest first)
    orders.sort((a, b) => new Date(b.order_date) - new Date(a.order_date));

    return jsonResponse({
      success: true,
      orders: orders,
      total: orders.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Get orders error:", error);
    return jsonResponse(
      { success: false, message: "Internal server error: " + error.message },
      500,
    );
  }
};
