/**
 * StateSync Operational State Schema & Helpers
 */

export const WORKFLOW_STAGES = {
  1: "Data Sources",
  2: "Widget Config",
  3: "Formula Scratchpad",
  4: "Review & Publish",
};

export const FORMULA_VARIABLES = {
  MRR: 14200,
  Churn_Cost: 1850,
  ARR: 170400,
  Growth: 1.18,
  Seats: 420,
};

export const ROLES = ["Viewer", "Editor", "Admin"];

export function detectDeviceMeta() {
  if (typeof navigator === "undefined") {
    return {
      deviceId: "dev-ssr",
      deviceName: "Server Node",
      browser: "Node",
      lastActiveTimestamp: Date.now(),
    };
  }

  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (ua.includes("Edg")) browser = "Edge";
  else if (ua.includes("Chrome")) browser = "Chrome";
  else if (ua.includes("Safari")) browser = "Safari";
  else if (ua.includes("Firefox")) browser = "Firefox";

  let deviceName = "Desktop";
  if (/iPhone|Android.*Mobile/i.test(ua)) deviceName = "Mobile";
  else if (/iPad|Android/i.test(ua)) deviceName = "Tablet";
  else if (/Mac/i.test(ua)) deviceName = "MacBook";
  else if (/Win/i.test(ua)) deviceName = "Windows Desktop";

  let deviceId = null;
  try {
    deviceId = localStorage.getItem("statesync_device_id");
    if (!deviceId) {
      deviceId = `dev-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem("statesync_device_id", deviceId);
    }
  } catch {
    deviceId = `dev-${Math.random().toString(36).slice(2, 8)}`;
  }

  return {
    deviceId,
    deviceName: `${deviceName} ${browser}`,
    browser,
    lastActiveTimestamp: Date.now(),
  };
}

/**
 * Safely evaluates simple arithmetic and spreadsheet-like expressions
 * (supports +, -, *, /, parentheses, and SUM(...), AVG(...), MIN(...), MAX(...)).
 */
export function evaluateFormulaExpression(rawExpr) {
  if (!rawExpr || typeof rawExpr !== "string") return "—";
  const trimmed = rawExpr.trim();
  if (!trimmed) return "—";

  try {
    let normalized = trimmed;
    for (const [varName, varVal] of Object.entries(FORMULA_VARIABLES)) {
      normalized = normalized.replace(
        new RegExp(`\\b${varName}\\b`, "gi"),
        String(varVal)
      );
    }

    normalized = normalized
      .replace(/\bSUM\s*\(([^()]+)\)/gi, (_, args) => {
        const nums = args.split(",").map((n) => Number(n.trim()) || 0);
        return String(nums.reduce((a, b) => a + b, 0));
      })
      .replace(/\bAVG\s*\(([^()]+)\)/gi, (_, args) => {
        const nums = args.split(",").map((n) => Number(n.trim()) || 0);
        return nums.length
          ? String(nums.reduce((a, b) => a + b, 0) / nums.length)
          : "0";
      })
      .replace(/\bMIN\s*\(([^()]+)\)/gi, (_, args) => {
        const nums = args.split(",").map((n) => Number(n.trim()) || 0);
        return nums.length ? String(Math.min(...nums)) : "0";
      })
      .replace(/\bMAX\s*\(([^()]+)\)/gi, (_, args) => {
        const nums = args.split(",").map((n) => Number(n.trim()) || 0);
        return nums.length ? String(Math.max(...nums)) : "0";
      });

    // Allow only numbers, whitespace, operators, decimal points, and parens
    if (!/^[0-9+\-*/().\s]+$/.test(normalized)) {
      return "Invalid expr";
    }

    // eslint-disable-next-line no-new-func
    const result = new Function(`"use strict"; return (${normalized});`)();
    if (typeof result !== "number" || !Number.isFinite(result)) {
      return "Error";
    }
    return Number.isInteger(result) ? String(result) : result.toFixed(2);
  } catch {
    return "Invalid expr";
  }
}

export const INITIAL_OPERATIONAL_STATE = {
  activeApp: "finops", // 'finops' | 'legal' | 'ops'
  workflowStage: 1,
  activeRoute: "/workspace",
  activeTab: "overview",
  scrollPosition: { x: 0, y: 0 },
  openModalId: null,
  selectedWidgetId: null,
  role: "Admin",
  dashboardWidgets: [
    {
      id: "w-continuity",
      title: "State Continuity Health",
      metric: "uptime",
      value: "99.98%",
      chartType: "area",
    },
    {
      id: "w-latency",
      title: "CRDT Merge Latency",
      metric: "p95_ms",
      value: "12ms",
      chartType: "bar",
    },
    {
      id: "w-deltas",
      title: "Offline Deltas Queued",
      metric: "queue_count",
      value: "0",
      chartType: "line",
    },
  ],
  scratchpadFormula: {
    expression: "SUM(14200, 840) / 150",
    result: "100.27",
    editCount: 0,
  },
  unsavedNotes: "",
  legalState: {
    highlightedClauseIds: ["clause-3"],
    comments: {
      "clause-3": "Verify 99.99% uptime SLA penalty cap with procurement.",
    },
    clauseStatuses: {
      "clause-1": "approved",
      "clause-2": "pending",
      "clause-3": "pending",
    },
  },
  opsState: {
    query: "crdt OR sync_latency",
    levelFilter: "ALL",
    selectedLogId: "log-104",
    splitRatio: 56,
  },
  deviceMeta: detectDeviceMeta(),
  vectorClock: {},
};
