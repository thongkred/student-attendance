import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON body parser
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Hardcoded Google Apps Script config from user
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbywoY7M2MwNxVrS7nBODZelQG6iWTdHOd9UMgsFttx-5_fZnVHnkEpAOhNHSNZPLchPXg/exec";
const GOOGLE_SHEET_ID = "1vXHZsIts2xUVkpGswOFgVA475QBnCjOXmRxx0fdFhRg";

// Get Sheets config
app.get("/api/sheets-config", (req, res) => {
  res.json({
    scriptUrl: GOOGLE_SCRIPT_URL,
    sheetId: GOOGLE_SHEET_ID,
  });
});

// Proxy to Sync with Google Sheets Apps Script
app.post("/api/sheets/sync", async (req, res) => {
  try {
    const payload = {
      sheetId: GOOGLE_SHEET_ID,
      ...req.body, // Contains classroomName, action (like "syncClassrooms", "saveAttendance", etc.), and data
    };

    console.log("Syncing payload with Google Sheets via Apps Script:", JSON.stringify(payload).substring(0, 500) + "...");

    // Send request to Apps Script Web App
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let jsonResponse;
    try {
      jsonResponse = JSON.parse(text);
    } catch {
      jsonResponse = { raw: text };
    }

    res.json({
      success: response.ok,
      status: response.status,
      data: jsonResponse,
    });
  } catch (error: any) {
    console.error("Error proxying to Google Sheets:", error);
    res.status(500).json({
      success: false,
      message: "Failed to connect to Google Sheets proxy",
      error: error.message,
    });
  }
});

// Start full-stack server
async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
