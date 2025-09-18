# FCM Notifier (Node.js)

A minimal Node.js service to send Firebase Cloud Messaging (FCM) notifications to a device using its FCM registration token.

## Features
- Express API with `POST /send` endpoint
- Firebase Admin SDK initialization with multiple credential sources
- Simple, ready-to-run setup with `.env` configuration

## Prerequisites
- Node.js 18+
- A Firebase project with a Service Account JSON key that has FCM permissions

## Setup
1. Clone or open this project folder `fcm-notifier`.
2. Create your environment file:
   - Copy `.env.example` to `.env`.
   - Either set `GOOGLE_APPLICATION_CREDENTIALS` to the absolute path of your service account JSON, or set `SERVICE_ACCOUNT_JSON` to the JSON content directly. Alternatively, place a `service-account.json` file in the project root (this is gitignored).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the API:
   ```bash
   npm start
   ```
5. Test the endpoint:
   ```bash
   curl -X POST http://localhost:3000/send \
     -H "Content-Type: application/json" \
     -d '{
       "token": "<DEVICE_FCM_TOKEN>",
       "title": "Hello",
       "body": "This is a test",
       "data": { "foo": "bar" }
     }'
   ```

## Endpoint
- `POST /send`
  - Body JSON:
    ```json
    {
      "token": "<string>",
      "title": "<string, optional>",
      "body": "<string, optional>",
      "data": { "k": "v" } // optional map of string->string
    }
    ```
  - Response:
    ```json
    { "success": true, "messageId": "<id>" }
    ```

## Credentials Resolution Order
The service initializes Firebase Admin using the first available method:
1. `GOOGLE_APPLICATION_CREDENTIALS` file path (recommended for local dev)
2. `SERVICE_ACCOUNT_JSON` inline JSON
3. `service-account.json` file in project root
4. Application Default Credentials (if running on GCP/Cloud Run/etc.)

## Notes
- Never commit your service account key to source control. This repo already ignores `.env` and `service-account.json`.
- Ensure that the FCM token you use is current and corresponds to an app instance registered with your Firebase project.
