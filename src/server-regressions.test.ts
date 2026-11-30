import type { Server, ServerWebSocket } from 'bun'
import type { WebhookEvent, WebSocketData } from './types'
import type { WebhookDispatcher } from './webhook'
import { afterEach, beforeEach, expect, it, mock, spyOn } from 'bun:test'
import PusherServer from 'pusher'
import PusherClient from 'pusher-js'
import BunPulseClient from './client'
import { startBunPulse } from './index'
import { axiom, generateHmacSHA256HexDigest } from './utils'
import { handleEventPublishing, handleWebSocketMessage, initializeWebSocketConnection, unsubscribeFromAllChannels } from './websocket'

const credentials = { appId: 'server-regression-app', key: 'server-regression-key', secret: 'server-regression-secret', host: '127.0.0.1' }
const originalEnv = Object.fromEntries(['PUSHER_APP_ID', 'PUSHER_APP_KEY', 'PUSHER_APP_SECRET'].map(name => [name, process.env[name]]))

beforeEach(() => {
	process.env.PUSHER_APP_ID = credentials.appId
	process.env.PUSHER_APP_KEY = credentials.key
	process.env.PUSHER_APP_SECRET = credentials.secret
})

afterEach(() => {
	mock.restore()
	for (const [name, value] of Object.entries(originalEnv)) {
		if (value === undefined)
			delete process.env[name]
		else
			process.env[name] = value
	}
})

function socket(socketId: string) {
	return {
		data: { socketId, subscribedChannels: [] } as WebSocketData,
		readyState: 1,
		send: mock((_message: string) => {}),
		close: mock(() => {}),
		subscribe: mock((_channel: string) => {}),
		unsubscribe: mock((_channel: string) => {}),
		publish: mock((_channel: string, _message: string) => {}),
	} as unknown as ServerWebSocket<WebSocketData> & { send: ReturnType<typeof mock>, close: ReturnType<typeof mock> }
}

function heartbeatFixture(sendPing = false) {
	let now = 0
	let tick: () => void = () => {}
	spyOn(Date, 'now').mockImplementation(() => now)
	const timer = { heartbeat: true }
	spyOn(globalThis, 'setInterval').mockImplementation(((callback: () => void) => {
		tick = callback
		return timer
	}) as any)
	const clear = spyOn(globalThis, 'clearInterval').mockImplementation(() => {})
	const ws = socket('heartbeat-socket')
	const server = {} as Server
	initializeWebSocketConnection(ws, { interval: 25, timeout: 60, sendPing }, server)
	return { ws, server, clear, timer, tick: (time: number) => {
		now = time
		tick()
	} }
}

it('probes an idle peer before closing and accepts its pong', () => {
	const fixture = heartbeatFixture()
	fixture.tick(25)
	expect(fixture.ws.send).toHaveBeenCalledTimes(1)
	fixture.tick(75)
	expect(fixture.ws.close).not.toHaveBeenCalled()
	expect(fixture.ws.send).toHaveBeenLastCalledWith(JSON.stringify({ event: 'pusher:ping' }))
	handleWebSocketMessage(fixture.ws, JSON.stringify({ event: 'pusher:pong' }), fixture.server)
	fixture.tick(100)
	expect(fixture.ws.close).not.toHaveBeenCalled()
	fixture.tick(150)
	expect(fixture.ws.send).toHaveBeenCalledTimes(3)
	expect(fixture.ws.close).not.toHaveBeenCalled()
})

it('closes a peer that does not answer the idle liveness probe', () => {
	const fixture = heartbeatFixture()
	fixture.tick(75)
	expect(fixture.ws.close).not.toHaveBeenCalled()
	fixture.tick(125)
	expect(fixture.ws.close).not.toHaveBeenCalled()
	fixture.tick(150)
	expect(fixture.ws.close).toHaveBeenCalledTimes(1)
	expect(fixture.clear).toHaveBeenCalledWith(fixture.timer)
})

it('preserves periodic sendPing and its unanswered-peer timeout', () => {
	const fixture = heartbeatFixture(true)
	fixture.tick(25)
	expect(fixture.ws.send).toHaveBeenLastCalledWith(JSON.stringify({ event: 'pusher:ping' }))
	handleWebSocketMessage(fixture.ws, JSON.stringify({ event: 'pusher:pong' }), fixture.server)
	fixture.tick(50)
	expect(fixture.ws.send).toHaveBeenCalledTimes(3)
	fixture.tick(100)
	expect(fixture.ws.close).toHaveBeenCalledTimes(1)
})

it('clears a socket heartbeat immediately during close cleanup', () => {
	const fixture = heartbeatFixture()
	unsubscribeFromAllChannels(fixture.ws, fixture.server)
	expect(fixture.clear).toHaveBeenCalledWith(fixture.timer)
})

function recorder() {
	const sent: WebhookEvent[] = []
	const pending = new Map<string, WebhookEvent>()
	const dispatcher: WebhookDispatcher = { send: event => sent.push(event), schedule: (key, event) => pending.set(key, event), cancel: key => pending.delete(key) }
	return { sent, pending, dispatcher }
}

function join(ws: ServerWebSocket<WebSocketData>, server: Server, channel: string, userId: string, dispatcher?: WebhookDispatcher) {
	const channel_data = JSON.stringify({ user_id: userId, user_info: { name: userId } })
	const auth = `${credentials.key}:${generateHmacSHA256HexDigest(`${ws.data.socketId}:${channel}:${channel_data}`, credentials.secret)}`
	handleWebSocketMessage(ws, JSON.stringify({ event: 'pusher:subscribe', data: { channel, auth, channel_data } }), server, dispatcher)
}

function presence(ws: ReturnType<typeof socket>) {
	const message = ws.send.mock.calls.map(([message]) => JSON.parse(message)).findLast(message => message.event === 'pusher_internal:subscription_succeeded')
	return JSON.parse(message.data).presence
}

it('isolates same-named presence rosters, connection counts and occupancy transitions per server', async () => {
	const servers = [0, 1].map(() => ({ publish: mock(() => {}) }) as unknown as Server)
	const peers = [socket('shared-id'), socket('shared-id')]
	const hooks = [recorder(), recorder()]
	const channel = 'presence-server-isolation'
	const telemetry = spyOn(axiom, 'log').mockImplementation(() => {})
	try {
		for (let index = 0; index < servers.length; index++) {
			join(peers[index], servers[index], channel, `member-${index}`, hooks[index].dispatcher)
			expect(presence(peers[index])).toEqual({ count: 1, ids: [`member-${index}`], hash: { [`member-${index}`]: { name: `member-${index}` } } })
			expect(hooks[index].sent).toEqual([{ name: 'channel_occupied', channel }, { name: 'member_added', channel, user_id: `member-${index}` }])
			await handleEventPublishing(new Request('http://localhost/events', {
				method: 'POST',
				body: JSON.stringify({ name: 'count-check', channel, data: '{}' }),
			}), servers[index])
			expect(telemetry).toHaveBeenLastCalledWith('pusher_channel:broadcast', expect.objectContaining({ broadcast: expect.objectContaining({ connections: 1 }) }))
		}
		unsubscribeFromAllChannels(peers[0], servers[0], hooks[0].dispatcher)
		expect([...hooks[0].pending.values()]).toEqual([{ name: 'member_removed', channel, user_id: 'member-0' }, { name: 'channel_vacated', channel }])
		join(peers[1], servers[1], channel, 'member-1', hooks[1].dispatcher)
		expect(presence(peers[1]).count).toBe(1)
		expect(presence(peers[1]).ids).toEqual(['member-1'])
		expect(hooks[1].pending.size).toBe(0)
	}
	finally {
		for (let index = 0; index < servers.length; index++)
			unsubscribeFromAllChannels(peers[index], servers[index], hooks[index].dispatcher)
	}
})

it('preserves prototype-like authorized member IDs in the complete presence roster', () => {
	const server = { publish: mock(() => {}) } as unknown as Server
	const peers = ['__proto__', 'constructor', 'ordinary-member'].map(socket)
	try {
		for (const peer of peers)
			join(peer, server, 'presence-roster', peer.data.socketId)
		const roster = presence(peers[2])
		expect(roster.count).toBe(3)
		expect(roster.ids).toEqual(['__proto__', 'constructor', 'ordinary-member'])
		for (const id of roster.ids) {
			expect(Object.hasOwn(roster.hash, id)).toBe(true)
			expect(roster.hash[id]).toEqual({ name: id })
		}
	}
	finally {
		for (const peer of peers)
			unsubscribeFromAllChannels(peer, server)
	}
})

it('validates every batch entry before delivering any events', async () => {
	const server = { publish: mock(() => {}) } as unknown as Server
	const response = await handleEventPublishing(new Request(`http://localhost/apps/${credentials.appId}/batch_events`, {
		method: 'POST',
		body: JSON.stringify({ batch: [{ name: 'update', channel: 'batch-first', data: '{}' }, { name: 'update', channel: 'batch-second' }] }),
	}), server)
	expect(response.status).toBe(400)
	expect(server.publish).not.toHaveBeenCalled()
})

async function waitFor(condition: () => boolean) {
	const deadline = Date.now() + 2000
	while (!condition()) {
		if (Date.now() > deadline)
			throw new Error('Timed out waiting for local server operation')
		await Bun.sleep(5)
	}
}

it('keeps the remaining socket heartbeat running and closes it after an unanswered probe', async () => {
	const server = startBunPulse({ hostname: '127.0.0.1', port: 0, heartbeat: { interval: 20, timeout: 80 } })
	const clients: { ws: WebSocket, messages: any[], closed: boolean }[] = []
	try {
		for (let index = 0; index < 2; index++) {
			const ws = new WebSocket(`ws://127.0.0.1:${server.port}/app/${credentials.key}`)
			const client = { ws, messages: [] as any[], closed: false }
			clients.push(client)
			ws.addEventListener('message', event => client.messages.push(JSON.parse(String(event.data))))
			ws.addEventListener('close', () => client.closed = true)
			await waitFor(() => client.messages.length > 0)
		}
		clients[0].ws.close()
		await waitFor(() => clients[0].closed)
		await waitFor(() => clients[1].messages.some(message => message.event === 'pusher:ping') || clients[1].closed)
		expect(clients[1].messages.filter(message => message.event === 'pusher:ping')).toHaveLength(1)
		expect(clients[1].closed).toBe(false)
		await waitFor(() => clients[1].closed)
	}
	finally {
		for (const { ws } of clients)
			ws.close()
		server.stop(true)
	}
})

it('exits promptly after one socket closes with the default heartbeat interval', async () => {
	const script = `
		import { startBunPulse } from ${JSON.stringify(new URL('./index.ts', import.meta.url).pathname)};
		const server = startBunPulse({ hostname: '127.0.0.1', port: 0 });
		const ws = new WebSocket('ws://127.0.0.1:' + server.port + '/app/' + process.env.PUSHER_APP_KEY);
		await new Promise(resolve => ws.addEventListener('message', resolve, { once: true }));
		const closed = new Promise(resolve => ws.addEventListener('close', resolve, { once: true }));
		ws.close();
		await closed;
		await Bun.sleep(20);
		server.stop(true);
	`
	const child = Bun.spawn([process.execPath, '--eval', script], { stdout: 'pipe', stderr: 'pipe', env: { ...process.env, AXIOM_API_KEY: '' } })
	let timeout: ReturnType<typeof setTimeout> | undefined
	try {
		const result = await Promise.race([
			child.exited,
			new Promise<string>(resolve => timeout = setTimeout(() => resolve('heartbeat timer retained'), 1500)),
		])
		expect(result).toBe(0)
	}
	finally {
		clearTimeout(timeout)
		if (child.exitCode === null)
			child.kill()
		await child.exited
	}
})

it('keeps presence and occupancy independent across two native local servers', async () => {
	const received: { instance: string, event: WebhookEvent }[] = []
	const receiver = Bun.serve({
		hostname: '127.0.0.1',
		port: 0,
		async fetch(req) {
			const payload = await req.json() as { events: WebhookEvent[] }
			for (const event of payload.events)
				received.push({ instance: new URL(req.url).pathname, event })
			return new Response('{}')
		},
	})
	const servers = [0, 1].map(index => startBunPulse({ hostname: '127.0.0.1', port: 0, webhookUrl: `http://127.0.0.1:${receiver.port}/${index}` }))
	const clients: { ws: WebSocket, messages: any[] }[] = []
	const channel = 'presence-native-isolation'
	try {
		for (let index = 0; index < servers.length; index++) {
			const ws = new WebSocket(`ws://127.0.0.1:${servers[index].port}/app/${credentials.key}`)
			const messages: any[] = []
			clients.push({ ws, messages })
			ws.addEventListener('message', event => messages.push(JSON.parse(String(event.data))))
			await waitFor(() => messages.length > 0)
			const socketId = JSON.parse(messages[0].data).socket_id
			const auth = new PusherServer(credentials).authorizeChannel(socketId, channel, { user_id: `member-${index}`, user_info: { name: `member-${index}` } })
			ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { channel, ...auth } }))
			await waitFor(() => messages.some(message => message.event === 'pusher_internal:subscription_succeeded'))
			const acknowledgement = messages.find(message => message.event === 'pusher_internal:subscription_succeeded')
			expect(JSON.parse(acknowledgement.data).presence).toEqual({ count: 1, ids: [`member-${index}`], hash: { [`member-${index}`]: { name: `member-${index}` } } })
		}
		await waitFor(() => received.filter(({ event }) => event.name === 'channel_occupied').length === 2)
		clients[0].ws.close()
		servers[0].stop(true)
		await waitFor(() => received.some(({ instance, event }) => instance === '/0' && event.name === 'channel_vacated'))
		expect(received.filter(({ instance, event }) => instance === '/1' && event.name === 'channel_vacated')).toEqual([])
		clients[1].ws.send(JSON.stringify({ event: 'pusher:ping' }))
		await waitFor(() => clients[1].messages.some(message => message.event === 'pusher:pong'))
		clients[1].ws.close()
		await waitFor(() => received.some(({ instance, event }) => instance === '/1' && event.name === 'channel_vacated'))
		const expectedNames: WebhookEvent['name'][] = ['channel_occupied', 'channel_vacated', 'member_added', 'member_removed']
		for (const instance of ['/0', '/1']) {
			expect(received.filter(item => item.instance === instance).map(({ event }) => event.name).sort()).toEqual(expectedNames.sort())
		}
	}
	finally {
		for (const { ws } of clients)
			ws.close()
		for (const server of servers)
			server.stop(true)
		// Let deferred removal hooks finish before stopping their local receiver.
		await Bun.sleep(1100)
		receiver.stop(true)
	}
}, 10000)

for (const requireHttpAuth of [false, true]) {
	it(`delivers an official two-entry triggerBatch with socket exclusion in ${requireHttpAuth ? 'signed' : 'legacy'} mode`, async () => {
		const server = startBunPulse({ hostname: '127.0.0.1', port: 0, requireHttpAuth })
		const sdk = new PusherServer({ ...credentials, host: '127.0.0.1', port: String(server.port), useTLS: false, timeout: 2000 })
		const clients: { ws: WebSocket, messages: any[] }[] = []
		try {
			for (let index = 0; index < 2; index++) {
				const ws = new WebSocket(`ws://127.0.0.1:${server.port}/app/${credentials.key}`)
				const messages: any[] = []
				clients.push({ ws, messages })
				ws.addEventListener('message', event => messages.push(JSON.parse(String(event.data))))
				await waitFor(() => messages.some(message => message.event === 'pusher:connection_established'))
				for (const channel of ['batch-first', 'batch-second'])
					ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { channel } }))
				await waitFor(() => messages.filter(message => message.event === 'pusher_internal:subscription_succeeded').length === 2)
			}
			const socketId = JSON.parse(clients[0].messages[0].data).socket_id
			expect((await sdk.triggerBatch([
				{ name: 'batch-one', channel: 'batch-first', data: { sequence: 1 }, socket_id: socketId },
				{ name: 'batch-two', channel: 'batch-second', data: { sequence: 2 } },
			])).status).toBe(200)
			await waitFor(() => clients[1].messages.filter(message => message.event.startsWith('batch-')).length === 2 && clients[0].messages.some(message => message.event === 'batch-two'))
			await Bun.sleep(20)
			expect(clients[0].messages.filter(message => message.event.startsWith('batch-')).map(message => message.event)).toEqual(['batch-two'])
			expect(clients[1].messages.filter(message => message.event.startsWith('batch-')).map(message => [message.event, message.channel, JSON.parse(message.data)])).toEqual([
				['batch-one', 'batch-first', { sequence: 1 }],
				['batch-two', 'batch-second', { sequence: 2 }],
			])
			if (requireHttpAuth) {
				const url = `http://127.0.0.1:${server.port}/apps/${credentials.appId}/batch_events`
				expect((await fetch(url, { method: 'POST', body: JSON.stringify({ batch: [] }) })).status).toBe(401)
				expect((await fetch(`${url}/other`, { method: 'POST', body: '{}' })).status).toBe(404)
			}
		}
		finally {
			for (const { ws } of clients)
				ws.close()
			server.stop(true)
		}
	})
}

for (const sdk of ['bundled', 'official']) {
	it(`keeps the ${sdk} SDK socket alive under steady updates with default sendPing`, async () => {
		const server = startBunPulse({ hostname: '127.0.0.1', port: 0, heartbeat: { interval: 80, timeout: 240 } })
		const options = { wsHost: '127.0.0.1', wsPort: server.port, forceTLS: false, cluster: 'mt1', enabledTransports: ['ws' as const], disableStats: true }
		const client = sdk === 'bundled' ? new BunPulseClient(credentials.key, options) : new PusherClient(credentials.key, options)
		let publisher: ReturnType<typeof setInterval> | undefined
		try {
			await waitFor(() => client.connection.state === 'connected')
			const socketId = client.connection.socket_id
			const channel = client.subscribe('steady-updates')
			let deliveries = 0
			channel.bind('update', () => deliveries++)
			await waitFor(() => channel.subscribed)
			publisher = setInterval(() => server.publish('steady-updates', JSON.stringify({ event: 'update', channel: 'steady-updates', data: '{}' })), 15)
			await Bun.sleep(1000)
			expect(deliveries).toBeGreaterThan(20)
			expect(client.connection.state).toBe('connected')
			expect(client.connection.socket_id).toBe(socketId)
		}
		finally {
			clearInterval(publisher)
			client.disconnect()
			server.stop(true)
		}
	})
}
