// netlify/functions/order.js
const fs = require("fs");
const path = require("path");

exports.handler = async function (event, context) {
  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
      body: "",
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  try {
    const orderData = JSON.parse(event.body);

    // Validate required fields
    const requiredFields = [
      "customerName",
      "customerEmail",
      "customerPhone",
      "customerLocation",
      "items",
    ];

    for (const field of requiredFields) {
      if (!orderData[field]) {
        return {
          statusCode: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
          body: JSON.stringify({
            success: false,
            error: `Missing required field: ${field}`,
          }),
        };
      }
    }

    // Generate unique order ID
    const orderId =
      orderData.orderId ||
      `NWV-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Create order object
    const order = {
      order_id: orderId,
      order_date: orderData.orderDate || new Date().toISOString(),
      customer_name: orderData.customerName,
      customer_email: orderData.customerEmail,
      customer_phone: orderData.customerPhone,
      customer_location: orderData.customerLocation,
      special_instructions: orderData.specialInstructions || "",
      items: orderData.items,
      total_amount: orderData.total || 0,
      status: "pending",
      timestamp: Date.now(),
    };

    console.log("📦 New Order Received:", orderId);

    // Save order to file
    const ordersFile = path.join(process.cwd(), "backend/orders.json");
    let orders = [];

    try {
      // Read existing orders
      if (fs.existsSync(ordersFile)) {
        const content = fs.readFileSync(ordersFile, "utf-8").trim();

        // Parse content - handle both array and object formats
        if (content) {
          try {
            const parsed = JSON.parse(content);
            if (Array.isArray(parsed)) {
              orders = parsed;
            } else if (parsed.orders && Array.isArray(parsed.orders)) {
              orders = parsed.orders; // Extract from API response format
            } else if (parsed.success && Array.isArray(parsed.orders)) {
              orders = parsed.orders; // Extract from success response
            }
          } catch (e) {
            console.log("File corrupted, starting fresh");
            orders = [];
          }
        }
      } else {
        // Create directory if it doesn't exist
        const dir = path.dirname(ordersFile);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
      }

      // Add new order
      orders.push(order);

      // Save back to file - ALWAYS save as pure array
      fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
      console.log("✅ Order saved. Total orders:", orders.length);
    } catch (fileError) {
      console.error("❌ Error saving to file:", fileError);
      // Fallback: create fresh file with this order
      fs.writeFileSync(ordersFile, JSON.stringify([order], null, 2));
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        success: true,
        message: "Order received successfully",
        orderId: orderId,
        order: order,
      }),
    };
  } catch (error) {
    console.error("❌ Order processing error:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        success: false,
        error: error.message,
      }),
    };
  }
};
