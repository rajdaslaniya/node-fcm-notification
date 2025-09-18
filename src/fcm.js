import fs from "fs";
import path from "path";
import url from "url";
import admin from "firebase-admin";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let initialized = false;

function loadServiceAccountFromEnvOrFile() {
  // 1) Prefer GOOGLE_APPLICATION_CREDENTIALS path to a JSON key file
  const credsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credsPath && fs.existsSync(credsPath)) {
    const json = JSON.parse(fs.readFileSync(credsPath, "utf8"));
    return json;
  }

  // 2) Next, try SERVICE_ACCOUNT_JSON env var (raw JSON string)
  const inlineJson = process.env.SERVICE_ACCOUNT_JSON;
  if (inlineJson) {
    return JSON.parse(inlineJson);
  }

  // 3) Finally, try a local file named service-account.json in project root
  const projectRoot = path.resolve(__dirname, "..");
  const defaultPath = path.join(projectRoot, "service-account.json");
  if (fs.existsSync(defaultPath)) {
    const json = JSON.parse(fs.readFileSync(defaultPath, "utf8"));
    return json;
  }

  return null;
}

export function initFirebase() {
  if (initialized) return admin.app();

  // If already initialized elsewhere, reuse it
  try {
    const existing = admin.app();
    initialized = true;
    return existing;
  } catch (_) {
    // Not initialized yet
  }

  const svcAccount = loadServiceAccountFromEnvOrFile();
  const projectIdFromEnv =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.GCLOUD_PROJECT ||
    (svcAccount && (svcAccount.project_id || svcAccount.projectId)) ||
    undefined;

  if (svcAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(svcAccount),
      projectId: projectIdFromEnv,
    });
  } else {
    // As a last resort, try application default credentials (e.g., GCP environment)
    // On local machines without ADC, this may fail to fetch metadata project ID.
    try {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: projectIdFromEnv,
      });
    } catch (e) {
      const hint = [
        "Failed to initialize Firebase Admin with Application Default Credentials.",
        "Provide credentials by either:",
        "- Setting GOOGLE_APPLICATION_CREDENTIALS to a service account JSON path, or",
        "- Setting SERVICE_ACCOUNT_JSON to the JSON string, or",
        "- Placing service-account.json in the project root.",
        projectIdFromEnv
          ? undefined
          : "- Optionally set FIREBASE_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) to help resolve project ID.",
      ]
        .filter(Boolean)
        .join("\n");
      throw new Error(
        hint + (e?.message ? `\nOriginal error: ${e.message}` : "")
      );
    }
  }

  initialized = true;
  return admin.app();
}

/**
 * Send an FCM notification to a single device token.
 * @param {string} token - Device FCM registration token
 * @param {{title?: string, body?: string}} notification - Notification payload
 * @param {Record<string,string>} data - Optional custom data
 * @returns {Promise<admin.messaging.MessagingTopicResponse | admin.messaging.MessagingDevicesResponse | any>}
 */
export async function sendNotification(token, notification = {}, data = {}) {
  initFirebase();

  const message = {
    token,
    data:
      notification.title || notification.body
        ? {
            title: notification.title || undefined,
            body: notification.body || undefined,
            url: notification.url || undefined,
            type: "NOTIFICATION_CLICK",
          }
        : undefined,
    // data: data && Object.keys(data).length ? Object.fromEntries(
    //   Object.entries(data).map(([k, v]) => [String(k), String(v)])
    // ) : undefined,
    // android: {
    //   priority: 'high',
    //   notification: {
    //     channelId: 'default',
    //     sound: 'default',
    //   },
    // },
    // apns: {
    //   payload: {
    //     aps: {
    //       sound: 'default',
    //     },
    //   },
    // },
  };

  const res = await admin.messaging().send(message);
  return res;
}
