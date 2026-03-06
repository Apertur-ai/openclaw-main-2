import { NextRequest, NextResponse } from "next/server";
import { getInstance, loadFromFile } from "@/lib/instance-store";

export async function GET(request: NextRequest) {
  const instanceId = request.nextUrl.searchParams.get("instanceId");
  if (!instanceId) {
    return NextResponse.json(
      { error: "instanceId is required" },
      { status: 400 }
    );
  }

  loadFromFile();
  const instance = getInstance(instanceId);
  if (!instance) {
    return NextResponse.json({ error: "Instance not found" }, { status: 404 });
  }

  return NextResponse.json({
    status: instance.status,
    errorMessage: instance.errorMessage,
    setupUrl:
      instance.status === "ready"
        ? `/setup?instance=${instanceId}`
        : undefined,
  });
}
