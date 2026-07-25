// src/app/api/health/route.js
import { NextResponse } from "next/server";
import { queryDb } from "@/lib/db-pool";

export async function GET() {
  try {
    // Check database connection
    await queryDb("SELECT 1");

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || "development",
      database: "connected",
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        database: "disconnected",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
