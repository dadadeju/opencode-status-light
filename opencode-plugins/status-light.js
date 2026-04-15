import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { appendFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const pluginDir = dirname(fileURLToPath(import.meta.url));
const configPath = join(pluginDir, "status-light.config.json");
const senderScript = join(pluginDir, "status-light-serial.ps1");
const logPath = join(pluginDir, "status-light.log");

const defaultConfig = {
  port: "",
  baudRate: 115200,
  productPatterns: [
    "NodeMCU",
    "ESP8266",
    "USB-SERIAL CH340",
    "CH340",
    "CP210",
  ],
};

let currentState = null;
let cachedPort = "";
let warnedMissingPort = false;
const activeSessions = new Set();
const idleDelayMs = 750;
let idleTimer = null;
let sendChain = Promise.resolve();

async function logDebug(message, details = {}) {
  const line = `${new Date().toISOString()} ${message} ${JSON.stringify(details)}\n`;

  try {
    await appendFile(logPath, line, "utf8");
  } catch {
    // Ignore logging failures so the plugin never breaks normal status updates.
  }
}

async function loadConfig() {
  if (!existsSync(configPath)) {
    return defaultConfig;
  }

  try {
    const parsed = JSON.parse(await readFile(configPath, "utf8"));
    return {
      ...defaultConfig,
      ...parsed,
      productPatterns: Array.isArray(parsed.productPatterns) && parsed.productPatterns.length
        ? parsed.productPatterns
        : defaultConfig.productPatterns,
    };
  } catch {
    return defaultConfig;
  }
}

async function detectPort(patterns) {
  const escapedPatterns = patterns
    .map((pattern) => `'${String(pattern).replace(/'/g, "''")}'`)
    .join(", ");

  const script = [
    `$patterns = @(${escapedPatterns})`,
    "$ports = Get-CimInstance Win32_SerialPort -ErrorAction SilentlyContinue",
    "foreach ($port in $ports) {",
    "  foreach ($pattern in $patterns) {",
    '    if (($port.Name -like "*$pattern*") -or ($port.Description -like "*$pattern*")) {',
    "      $port.DeviceID",
    "      return",
    "    }",
    "  }",
    "}",
  ].join("; ");

  const { stdout } = await execFileAsync(
    "powershell",
    ["-NoProfile", "-Command", script],
    { windowsHide: true },
  );

  return stdout.trim();
}

async function resolvePort(config) {
  if (config.port) {
    return config.port;
  }

  if (cachedPort) {
    return cachedPort;
  }

  const detected = await detectPort(config.productPatterns);
  if (detected) {
    cachedPort = detected;
  }
  return detected;
}

async function sendState(nextState) {
  if (currentState === nextState) {
    await logDebug("skip-state", { nextState, currentState });
    return;
  }

  const config = await loadConfig();
  const port = await resolvePort(config);
  await logDebug("send-state", { nextState, currentState, port });
  if (!port) {
    if (!warnedMissingPort) {
      warnedMissingPort = true;
      console.warn("[status-light] No matching COM port found; set plugins/status-light.config.json if needed.");
    }
    await logDebug("missing-port", { nextState });
    return;
  }

  try {
    await execFileAsync(
      "powershell",
      [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        senderScript,
        "-Port",
        port,
        "-State",
        nextState,
        "-BaudRate",
        String(config.baudRate || 115200),
      ],
      { windowsHide: true },
    );
    currentState = nextState;
    warnedMissingPort = false;
    cachedPort = port;
    await logDebug("sent-state", { nextState, port });
  } catch (error) {
    cachedPort = "";
    await logDebug("send-error", {
      nextState,
      port,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

function queueSendState(nextState) {
  sendChain = sendChain
    .catch(() => {})
    .then(() => sendState(nextState));
  return sendChain;
}

function getSessionKey(sessionID) {
  return sessionID || "__global__";
}

function clearIdleTimer() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

function getActiveSessionCount() {
  return activeSessions.size;
}

function markBusy(sessionID) {
  clearIdleTimer();

  const sessionKey = getSessionKey(sessionID);
  activeSessions.add(sessionKey);
  void logDebug("mark-busy", {
    sessionID: sessionKey,
    active: getActiveSessionCount(),
  });
  return queueSendState("BUSY");
}

function markIdle(sessionID) {
  if (sessionID) {
    activeSessions.delete(getSessionKey(sessionID));
  } else {
    activeSessions.clear();
  }

  void logDebug("mark-idle", {
    sessionID: sessionID || "__all__",
    active: getActiveSessionCount(),
  });

  if (getActiveSessionCount() > 0) {
    return Promise.resolve();
  }

  clearIdleTimer();
  void logDebug("schedule-idle", { delayMs: idleDelayMs });
  idleTimer = setTimeout(() => {
    idleTimer = null;
    void logDebug("idle-timer-fired");
    void queueSendState("IDLE");
  }, idleDelayMs);

  return Promise.resolve();
}

export const StatusLightPlugin = async () => {
  await logDebug("plugin-start");
  await queueSendState("IDLE");

  return {
    "chat.message": async (input) => {
      await logDebug("event-chat-message", { sessionID: input.sessionID || "" });
      await markBusy(input.sessionID);
    },
    "command.execute.before": async (input) => {
      await logDebug("event-command-before", { sessionID: input.sessionID || "" });
      await markBusy(input.sessionID);
    },
    "tool.execute.before": async (input) => {
      await logDebug("event-tool-before", { sessionID: input.sessionID || "" });
      await markBusy(input.sessionID);
    },
    event: async ({ event }) => {
      await logDebug("event-generic", {
        type: event.type,
        sessionID: event.properties?.sessionID || "",
      });

      if (event.type === "session.idle") {
        await markIdle(event.properties.sessionID);
      }

      if (event.type === "session.error") {
        await markIdle(event.properties.sessionID || "");
      }
    },
  };
};
