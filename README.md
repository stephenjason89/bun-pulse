# BunPulse

**BunPulse** is a lightweight, high-performance WebSocket server built on Bun, that supports Pusher-compatible WebSocket channels and HTTP event publishing. It works with official Pusher SDKs for public, private and presence channels.

## Features

- 🟢 **Pusher Protocol Compatibility**: Connect official Pusher SDKs for public, private and presence subscriptions, single or batch publishing, and opt-in [client events](docs/client-events.md).
- ⚡  **Built on Bun**: Leverages Bun's high performance for WebSocket connections.
- 🔄 **Real-time Communication**: Seamless real-time messaging and notifications.
- 🔒 **Secure Connections**: HMAC-based authentication for secure WebSocket connections.
- 🛠️ **Minimal Setup**: Get started with just a few lines of code.
- 📝 **Enhanced Logging**: Detailed logging of connection events and broadcasting metrics for better analytics.
- 🔗 **Webhook Support**: Notifies when channels are vacated or occupied, enhancing real-time communication monitoring.

## Table of Contents

- [Installation](#installation)
- [Usage](#usage)
- [Configuration](#configuration)
- [Authentication](#authentication)
- [API Reference](#api-reference)
- [Contributing](#contributing)
- [External Resources](#external-resources)
- [License](#license)

## Installation

To install **BunPulse**, use your preferred package manager:

<details>
  <summary>npm</summary>

```bash
npm install bun-pulse
```
</details> <details> <summary>pnpm</summary>

```bash
pnpm install bun-pulse
```
</details> <details> <summary>bun</summary>

```bash
bun add bun-pulse
```
</details>

Ensure you have **Bun** installed on your system. If you don't have it installed, follow the [Bun installation guide](https://bun.sh/docs/install).

## Usage

Setting up **BunPulse** is quick and easy. Here's how you can start your own WebSocket server compatible with the Pusher protocol.

### Basic Example

Set `PUSHER_APP_KEY` and `PUSHER_APP_SECRET` in the server environment or in a local `.env` file. The browser uses the public key. Keep the secret on your server.

```dotenv
PUSHER_APP_KEY=your-public-app-key
PUSHER_APP_SECRET=your-app-secret
```

```typescript
import { startBunPulse } from 'bun-pulse'

// Starts BunPulse on a custom port (default: 6001)
const server = startBunPulse({ port: 7000 })
```

Run `bun run your-file.ts` to start the server.

### Handling Events and Forwarding Messages

> **Note**: Typically, you won’t need to manually publish events with `server.publish()` since your backend (e.g., Laravel Broadcasting) automatically handles broadcasting events to clients via **BunPulse**. However, if you want to extend functionality or handle specific events (e.g., custom WebSocket events), you can manually manage these cases using `server.publish()`. The returned object is a Bun `Server`, not a Node-style event emitter.

**BunPulse** automatically forwards events from your backend to all connected clients via WebSockets, using the Pusher protocol. It seamlessly handles event broadcasting, connection heartbeats, and secure HMAC-based authentication.

When your backend triggers an event (e.g., via Laravel Broadcasting), BunPulse ensures it is delivered to all clients subscribed to the relevant channel.

### Usage in Laravel Broadcasting

To integrate **BunPulse** with Laravel Broadcasting, configure the `broadcasting.php` file like this:

```php
'pusher' => [
	'driver'  => 'pusher',
	'key'     => env('PUSHER_APP_KEY'),
	'secret'  => env('PUSHER_APP_SECRET'),
	'app_id'  => env('PUSHER_APP_ID'),
	'options' => [
		'cluster'   => env('PUSHER_APP_CLUSTER'),
		'useTLS'    => true,
		'encrypted' => true,
		'host'      => env('WS_HOST', '127.0.0.1'), // bun-pulse host
		'port'      => env('WS_PORT', 6001),        // bun-pulse port
		'scheme'    => env('WS_SCHEME', 'http'),
	],
],
```

Alternatively, other methods to configure BunPulse can be found in the [Pusher documentation](https://pusher.com/docs/channels/channels_libraries/libraries/).

### Frontend: Using Pusher.js

BunPulse also provides a [browser SDK](docs/client-sdk.md) for common channel APIs.

On the frontend, you can use the `pusher-js` package, which works seamlessly with **BunPulse**, or you can use Laravel Echo if you prefer.

#### Example with Pusher.js

```javascript
import Pusher from 'pusher-js'

const pusher = new Pusher(process.env.PUSHER_APP_KEY, {
	cluster: process.env.PUSHER_APP_CLUSTER,
	wsHost: process.env.WS_HOST || '127.0.0.1',
	wsPort: process.env.WS_PORT || 6001,
	forceTLS: false,
	enabledTransports: ['ws', 'wss'],
})

const channel = pusher.subscribe('my-channel')
channel.bind('my-event', (data) => {
	console.log(data.message)
})
```

## Configuration

You can customize **BunPulse** by passing configuration options when starting the server. These options include:

- `*`: All bun websocket server options are supported, see [bun docs](https://bun.sh/docs/api/http#bun-serve) for more info.
- `port`: Specifies the port on which the WebSocket server listens (default: `6001`).
- `webhookUrl`: An optional URL that receives Pusher-compatible channel and presence webhooks.
- `requireHttpAuth`: Require signed Pusher HTTP publishing requests (default: `false`).
- `clientEvents`: Enable authorized [client events](docs/client-events.md) (default: `false`).
- `heartbeat.interval`: The interval in milliseconds for checking connection activity (default: `25000`).
- `heartbeat.timeout`: How long to wait for a protocol ping or pong, in milliseconds (default: `60000`).
- `heartbeat.sendPing`: Whether to send periodic server heartbeat pings (default: `false`). In default mode, the server sends one probe after a timeout without a ping or pong, then allows another timeout for a reply. Both deadlines are checked at `heartbeat.interval`, so a peer that never replies can remain open for roughly 150 seconds with the defaults.

### Example with Custom Config:

```typescript
const server = startBunPulse({
	port: 7000,
	webhookUrl: 'https://myserver.com/api/subscriptions/webhook',
	heartbeat: {
		interval: 20000,
		timeout: 50000,
		sendPing: true
	}
})
```

## Webhooks

When `webhookUrl` is configured, BunPulse sends `channel_occupied`, `channel_vacated`, `member_added`, and `member_removed` events. With `clientEvents: true`, it also sends `client_event` after accepted client events. These hooks include the sending `socket_id`, event name, and JSON-encoded data. Presence events include a `user_id`. See [client events](docs/client-events.md) for authorization, size, and rate limits. Disconnect events wait one second before delivery so a quick reconnect can cancel them.

Each request uses the Pusher webhook format:

```json
{
	"time_ms": 1724472000000,
	"events": [
		{
			"name": "channel_vacated",
			"channel": "private-orders"
		}
	]
}
```

BunPulse signs the exact JSON request body with `PUSHER_APP_SECRET`. The request includes `X-Pusher-Key` and `X-Pusher-Signature` headers. Failed requests are retried with exponential backoff within a five-minute delivery window, including request time. Delivery can repeat or arrive out of order. Retries preserve the signed body and its original `time_ms`. Receivers should handle duplicate requests and use `time_ms` to identify stale transitions when timestamps differ. Events with equal timestamps have no guaranteed relative order.

## Authentication

### HTTP publishing authentication

HTTP publishing accepts unsigned requests by default for existing installations. Enable `requireHttpAuth` before exposing the publishing endpoint to untrusted callers:

```typescript
startBunPulse({ requireHttpAuth: true })
```

This requires `PUSHER_APP_ID`, `PUSHER_APP_KEY`, and `PUSHER_APP_SECRET` at startup. Publishing accepts `POST /apps/{PUSHER_APP_ID}/events` for single events and `POST /apps/{PUSHER_APP_ID}/batch_events` for batches. Both routes require Pusher's signed query parameters. BunPulse verifies the app key, version `1.0`, a timestamp within ten minutes, the exact request body's MD5, and the HMAC signature. Invalid authentication returns `401`; other publishing routes return `404`. Official Pusher server SDKs sign requests automatically. Custom unsigned publishers must add signing or migrate to a server SDK before enabling this option. Restart the server after changing its HTTP credentials.

### Private and presence authorization

Public subscriptions use the application key in the WebSocket URL. For private and presence channels, your authorization endpoint first checks the logged-in user's access and then signs the subscription with the application secret. Return that authorization response to the client.

The official `pusher` server SDK builds the response for you. Install it on the authorization backend and set `PUSHER_APP_ID` alongside the key and secret. After checking access, pass the requested socket ID and channel name:

```typescript
import PusherServer from 'pusher'

const pusher = new PusherServer({
	appId: process.env.PUSHER_APP_ID!,
	key: process.env.PUSHER_APP_KEY!,
	secret: process.env.PUSHER_APP_SECRET!,
	host: '127.0.0.1',
	port: '7000',
	useTLS: false,
})

// Private channel
const privateAuth = pusher.authorizeChannel(socketId, 'private-orders')

// Presence channel. Use the authenticated user's ID and shareable profile data.
const presenceAuth = pusher.authorizeChannel(socketId, 'presence-team', {
	user_id: String(user.id),
	user_info: { name: user.name },
})
```

Private authorization returns `auth` in the form `<app-key>:<HMAC-SHA256 digest>`, signing `<socket-id>:<channel>`. Presence authorization also returns `channel_data` as a JSON string and signs `<socket-id>:<channel>:<channel-data>` using that exact string. The [browser SDK guide](docs/client-sdk.md#authorization) shows how to connect an authorization endpoint.

## API Reference

### `startBunPulse(config?: BunPulseConfig)`

Starts the BunPulse WebSocket server.

**Arguments**:
- `config` (optional): An object containing configuration options such as:
    - `port`: Specifies the port on which the WebSocket server listens (default: `6001`).
    - `webhookUrl`: URL for Pusher-compatible webhook events.
    - `heartbeat`: Optional `{ interval, timeout, sendPing }` heartbeat settings.

**Returns**: The WebSocket server instance.

---

The returned object is Bun's `Server`. It supports `publish()` and `stop()`; it does not have a `server.on()` method. BunPulse installs its own WebSocket callbacks to handle the Pusher protocol.

### `server.publish(channel: string, message: string)`

Publishes an already serialized message to subscribers of a channel. Returns the number of bytes sent, `0` when there are no subscribers, or `-1` when backpressure prevents delivery.

```typescript
server.publish('my-channel', JSON.stringify({
	event: 'my-event',
	channel: 'my-channel',
	data: JSON.stringify({ message: 'Hello' })
}))
```

Backend broadcasting through the HTTP events endpoint is the usual way to publish. Call `server.stop()` when shutting down the server.

## Contributing

We welcome contributions to **BunPulse**! If you're interested in improving the project, fixing bugs, or adding new features, we encourage you to submit a pull request. Below are some areas where contributions would be especially valuable:

### Areas for Improvement:
1. **Enhanced Logging**:
    - **Goal**: Expand logging capabilities to capture and report detailed metrics and events.
    - **What’s Needed**:
        - Implement logging for additional events, including error handling during message processing and publishing.
        - Ensure that logs are structured and sent to Axiom for analytics.
        - Capture relevant data such as payload sizes for messages, response durations, and specific event details.
        - Consider adding logging for connection metrics, such as the number of active connections and their respective channels.

2. **Encrypted Channels**:
   - **Goal**: Add support for end-to-end encryption for `private-encrypted-` prefixed channels using AES-GCM.
   - **What’s Needed**:
      - Implement message encryption/decryption.
      - Manage key sharing securely between the server and clients.

3. **Enhanced Error Handling**:
   - **Goal**: Improve the error reporting and handling for various edge cases, including invalid subscriptions, connection errors, and message handling failures.
   - **What’s Needed**:
      - Define and return more detailed error messages (`pusher:error` events).
      - Add more robust error handling mechanisms for connection issues and HTTP failures.

---

### How to Contribute:
1. **Fork the repository**.
2. **Create a new branch** (`git checkout -b feature/your-feature`).
3. **Make your changes** and add tests if necessary.
4. **Commit your changes** (`git commit -m 'feat: add new feature'`).
5. **Push to your branch** (`git push origin feature/your-feature`).
6. **Open a pull request**.

### Running Tests

To run tests:

```bash
npm run test
```

Please make sure your changes pass the tests before submitting a pull request.

## External Resources

To better understand how **BunPulse** works and how it mirrors the Pusher protocol, here are some helpful resources:

- [Pusher Official Documentation](https://pusher.com/docs) - Learn more about the Pusher protocol, event broadcasting, and real-time communication.
- [WebSockets Overview](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API) - A comprehensive guide to how WebSockets work, provided by MDN.
- [Bun Documentation](https://bun.sh/docs) - Learn about Bun's features, including its high-performance server capabilities.
- [HMAC SHA256 Authentication](https://en.wikipedia.org/wiki/HMAC) - Understand the HMAC-based authentication method used by **BunPulse** for secure WebSocket connections.
- [Axiom Documentation](https://www.axiom.co/docs) - Learn more about using Axiom for logging and analytics.

## License

BunPulse is dual-licensed to promote open-source use while supporting commercial options for hosted services. You may use BunPulse under the **GNU Affero General Public License (AGPL) v3.0** for open-source purposes, or you can obtain a **Commercial License** for proprietary or competitive hosted use.

### License Options

- **AGPL-3.0 License**: This software is licensed under the AGPL-3.0. If you modify and provide BunPulse as a hosted service, you must share your modified source code under the same license.

- **Commercial License**: For proprietary use or if you intend to host BunPulse as a service without sharing your modifications publicly, you may acquire a Commercial License.

**To inquire about a Commercial License**, please contact us at stephenjasonwang@gmail.com.
