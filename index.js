const express = require("express");
const SellingPartnerAPI = require("amazon-sp-api");

// OPTIONAL: Local testing ke liye .env file use karna ho to uncomment karo:
// require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// 🔐 ENV VARIABLES — Render/GitHub/Local all me yahi se values aayengi
const LWA_CLIENT_ID = process.env.LWA_CLIENT_ID;
const LWA_CLIENT_SECRET = process.env.LWA_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const AWS_SELLING_PARTNER_ROLE = process.env.AWS_SELLING_PARTNER_ROLE;

// Check if any variable is missing
function checkEnv() {
  const missing = [];
  if (!LWA_CLIENT_ID) missing.push("LWA_CLIENT_ID");
  if (!LWA_CLIENT_SECRET) missing.push("LWA_CLIENT_SECRET");
  if (!REFRESH_TOKEN) missing.push("REFRESH_TOKEN");
  if (!AWS_ACCESS_KEY_ID) missing.push("AWS_ACCESS_KEY_ID");
  if (!AWS_SECRET_ACCESS_KEY) missing.push("AWS_SECRET_ACCESS_KEY");
  if (!AWS_SELLING_PARTNER_ROLE) missing.push("AWS_SELLING_PARTNER_ROLE");
  return missing;
}

app.get("/fba-inventory", async (req, res) => {
  const missing = checkEnv();
  if (missing.length) {
    console.error("Missing env vars:", missing.join(", "));
    return res.status(500).json({
      error: "Missing environment variables: " + missing.join(", "),
    });
  }

  try {
    const sp = new SellingPartnerAPI({
      region: "eu", // India = EU region
      refresh_token: REFRESH_TOKEN,
      credentials: {
        SELLING_PARTNER_APP_CLIENT_ID: LWA_CLIENT_ID,
        SELLING_PARTNER_APP_CLIENT_SECRET: LWA_CLIENT_SECRET,
        AWS_ACCESS_KEY_ID,
        AWS_SECRET_ACCESS_KEY,
        AWS_SELLING_PARTNER_ROLE,
      },
      options: {
        auto_request_tokens: true,
        auto_request_throttled: true,
      },
    });

    const response = await sp.callAPI({
      operation: "getInventorySummaries",
      endpoint: "fbaInventory",
      query: {
        details: true,
        granularityType: "Marketplace",
        granularityId: "A21TJRUUN4KGV", // Amazon.in
        marketplaceIds: ["A21TJRUUN4KGV"],
      },
    });

    const items = (response.inventorySummaries || []).map((x) => ({
      asin: x.asin,
      sku: x.sellerSku,
      fnSku: x.fnSku,
      productName: x.productName || "",
      condition: x.condition || "",
      fulfillableQuantity: x.inventoryDetails?.fulfillableQuantity ?? 0,
      totalQuantity: x.totalQuantity ?? 0,
      reservedTotal:
        x.inventoryDetails?.reservedQuantity?.totalReservedQuantity ?? 0,
      lastUpdatedTime: x.lastUpdatedTime || "",
    }));

    res.json({ items });
  } catch (err) {
    console.error("API ERROR:", err);
    res.status(500).json({
      error: err.message || "Error fetching inventory",
    });
  }
});

app.listen(PORT, () => {
  console.log(`FBA Inventory API running on http://localhost:${PORT}`);
});
