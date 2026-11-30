## [2.4.1](https://github.com/stephenjason89/bun-pulse/compare/v2.4.0...v2.4.1) (2026-11-30)

### 🐛 Bug Fixes

* harden BunPulse protocol and release workflows ([2fd6d51](https://github.com/stephenjason89/bun-pulse/commit/2fd6d515526425236813c0cfa9413b6d5d302738))
* **webhooks:** honor successful delivery acknowledgements ([c133067](https://github.com/stephenjason89/bun-pulse/commit/c13306785ef3471f7e0f5f33855a248de24d2d08))

## [2.4.0](https://github.com/stephenjason89/bun-pulse/compare/v2.3.0...v2.4.0) (2026-10-04)

### 🚀 Features

* add browser client for Pusher channel APIs ([786e777](https://github.com/stephenjason89/bun-pulse/commit/786e777e8ffe90775768cc7810f00d8eadeac693))

### 🐛 Bug Fixes

* **client:** enter failed state directly on terminal protocol errors ([5b387f8](https://github.com/stephenjason89/bun-pulse/commit/5b387f80e81e4325efad41e358f77838adeec955))
* **client:** respect lifecycle callback cancellation ([788d299](https://github.com/stephenjason89/bun-pulse/commit/788d29997f0fec750e32745b2a50108b9ddba829))

## [2.3.0](https://github.com/stephenjason89/bun-pulse/compare/v2.2.0...v2.3.0) (2026-10-04)

### 🚀 Features

* **webhooks:** deliver accepted client events ([d7634ce](https://github.com/stephenjason89/bun-pulse/commit/d7634cebf38de62b72df62d3101cb967ff3ba4ab))

## [2.2.0](https://github.com/stephenjason89/bun-pulse/compare/v2.1.1...v2.2.0) (2026-10-04)

### 🚀 Features

* enable authorized client events explicitly ([f395575](https://github.com/stephenjason89/bun-pulse/commit/f395575798440647ef1ddc7f38276aab24a40622))

### 🛠️ Refactoring

* simplify client event subscription lookup ([b6d8eb5](https://github.com/stephenjason89/bun-pulse/commit/b6d8eb5eea08db843487576a387efbc6eb1acd2c))

## [2.1.1](https://github.com/stephenjason89/bun-pulse/compare/v2.1.0...v2.1.1) (2026-10-04)

### 🐛 Bug Fixes

* retain subscription state per channel ([cb46db3](https://github.com/stephenjason89/bun-pulse/commit/cb46db38659eb435d56b18baffcc105647020599))

## [2.1.0](https://github.com/stephenjason89/bun-pulse/compare/v2.0.5...v2.1.0) (2026-10-04)

### 🚀 Features

* require signed HTTP publishing when enabled ([e15389f](https://github.com/stephenjason89/bun-pulse/commit/e15389f3a8e885b82d970cb157876e55d0b9bbbe))

## [2.0.5](https://github.com/stephenjason89/bun-pulse/compare/v2.0.4...v2.0.5) (2026-10-04)

### 🐛 Bug Fixes

* reject malformed publish requests with bad request ([7c5a0e0](https://github.com/stephenjason89/bun-pulse/commit/7c5a0e0855ef9f1e4a6a1110acf3295a723aec86))

## [2.0.4](https://github.com/stephenjason89/bun-pulse/compare/v2.0.3...v2.0.4) (2026-10-03)

### 🐛 Bug Fixes

* compare subscription signatures in constant time ([5e19de2](https://github.com/stephenjason89/bun-pulse/commit/5e19de2754c5c18f51ef4a3ab9527784a227919b))
* preserve exact signature token string encoding ([0ba1a02](https://github.com/stephenjason89/bun-pulse/commit/0ba1a02d90220b88db7f3482c1f666deb46809d0))
* use compatible byte arrays for signature comparison ([bfc3bb1](https://github.com/stephenjason89/bun-pulse/commit/bfc3bb10f9698e6e180eecefd5bdef1ab40e863e))

### 📚 Documentation

* correct server API and heartbeat configuration ([02d8b2f](https://github.com/stephenjason89/bun-pulse/commit/02d8b2f0fbbd8a0f64898d126546099eeb652067))

### ✅ Testing

* verify Pusher SDK compatibility in CI ([d9b86d2](https://github.com/stephenjason89/bun-pulse/commit/d9b86d25e03c1b4b0d14787f241f63e16c4fd343))

## [2.0.3](https://github.com/stephenjason89/bun-pulse/compare/v2.0.2...v2.0.3) (2026-10-03)

### 🐛 Bug Fixes

* honor socket exclusion in HTTP broadcasts ([3ab92ec](https://github.com/stephenjason89/bun-pulse/commit/3ab92ec1bd2e3dcc76db0763f0d8d7d2326eecfb))
* preserve connections during subscription failures ([8b7ed10](https://github.com/stephenjason89/bun-pulse/commit/8b7ed10cc031a0d5522430e69aaf19bc718b8657))
* scope excluded sockets to their server instance ([6d3268d](https://github.com/stephenjason89/bun-pulse/commit/6d3268dd26a387ba76c56226d96c31ff255b2989))

## [2.0.2](https://github.com/stephenjason89/bun-pulse/compare/v2.0.1...v2.0.2) (2026-10-03)

### 🐛 Bug Fixes

* **deps:** update bumped minor version of packages ([b762650](https://github.com/stephenjason89/bun-pulse/commit/b762650cec901c7c3f3071deddab3ab96e0e55e1))

## [2.0.1](https://github.com/stephenjason89/bun-pulse/compare/v2.0.0...v2.0.1) (2026-09-20)

### 🐛 Bug Fixes

* enforce pusher protocol validation ([#18](https://github.com/stephenjason89/bun-pulse/issues/18)) ([b7bc086](https://github.com/stephenjason89/bun-pulse/commit/b7bc086d8ba38a39275b511d296cb98f8c40d41a))
* validate startup and preserve presence ids ([#17](https://github.com/stephenjason89/bun-pulse/issues/17)) ([2b4f589](https://github.com/stephenjason89/bun-pulse/commit/2b4f589847b518397389fbfe49cef4770fdc6b55))

## [2.0.0](https://github.com/stephenjason89/bun-pulse/compare/v1.5.2...v2.0.0) (2026-08-25)

### ⚠ BREAKING CHANGES

* Replace subscriptionVacancyUrl with webhookUrl.

### 🚀 Features

* add Pusher-compatible webhooks ([220f264](https://github.com/stephenjason89/bun-pulse/commit/220f26477fc9e3496c6d4e5716f251b2d3337fec))

## [1.5.2](https://github.com/stephenjason89/bun-pulse/compare/v1.5.1...v1.5.2) (2026-04-26)

### 🐛 Bug Fixes

* improve channel subscription cleanup ([c75713b](https://github.com/stephenjason89/bun-pulse/commit/c75713b6f4597fad8643ba8c6dd40856827d330d))

## [1.5.1](https://github.com/stephenjason89/bun-pulse/compare/v1.5.0...v1.5.1) (2024-12-03)

### 🐛 Bug Fixes

* disable axiomClient gracefully when no API key is provided ([ada6e53](https://github.com/stephenjason89/bun-pulse/commit/ada6e531ffda723f6f1cba9fd4e172880c2e6732))

### 📦 Chores

* include .env.example and support AXIOM_DATASET customization ([6bbfed3](https://github.com/stephenjason89/bun-pulse/commit/6bbfed32185c6532ae2392386c528179dd916c05))
* **release:** 1.5.1-beta.1 [skip ci] ([8d2d7ad](https://github.com/stephenjason89/bun-pulse/commit/8d2d7ad5c287becb779b5d7f174b5b307af0613f))
* updated releaserc ([110b1b8](https://github.com/stephenjason89/bun-pulse/commit/110b1b83e80faf3d255d23c09ead137ed73bf4be))

## [1.5.1-beta.1](https://github.com/stephenjason89/bun-pulse/compare/v1.5.0...v1.5.1-beta.1) (2024-12-03)

### 🐛 Bug Fixes

* disable axiomClient gracefully when no API key is provided ([ada6e53](https://github.com/stephenjason89/bun-pulse/commit/ada6e531ffda723f6f1cba9fd4e172880c2e6732))

### 📦 Chores

* include .env.example and support AXIOM_DATASET customization ([6bbfed3](https://github.com/stephenjason89/bun-pulse/commit/6bbfed32185c6532ae2392386c528179dd916c05))
* updated releaserc ([110b1b8](https://github.com/stephenjason89/bun-pulse/commit/110b1b83e80faf3d255d23c09ead137ed73bf4be))

# [1.5.0](https://github.com/stephenjason89/bun-pulse/compare/v1.4.0...v1.5.0) (2024-11-07)


### Bug Fixes

* fire `channel_vacated` webhook solely for empty presence channels ([4ec5954](https://github.com/stephenjason89/bun-pulse/commit/4ec5954216c6f9f6e755d90b990f000e1ebe1283))
* update subscription logic to trigger notifyChannelVacancy for empty public and private channels ([e0e09ae](https://github.com/stephenjason89/bun-pulse/commit/e0e09ae517a30a080842c3ea0fbcdd06a7cdd1aa))


### Features

* add signature authentication to notifyChannelVacancy webhook ([d89be6d](https://github.com/stephenjason89/bun-pulse/commit/d89be6dc3987b53617c17c1969fa9cb663e72ccb))
* added Bun.serve options support to startBunPulse ([145f8f8](https://github.com/stephenjason89/bun-pulse/commit/145f8f81ce7e86c4336baba7092457dcf9dfe9c7))
* implement delay for channel vacated webhook ([7812a99](https://github.com/stephenjason89/bun-pulse/commit/7812a9932a2873b4a745324025df935d5c2e7876))
* implemented presence channel ([a6657d0](https://github.com/stephenjason89/bun-pulse/commit/a6657d0a4a42a5cfd3b1ec976c9cb87ea54a7803))
* initial implementation of WebSocket server with Pusher protocol support ([1736228](https://github.com/stephenjason89/bun-pulse/commit/173622816bfc3bf85d775ebdb90ab073c7ba64c1))
* integrate axiom logging for webSocket events ([3aafcf3](https://github.com/stephenjason89/bun-pulse/commit/3aafcf36dc68f8af273dfc40231c8b5e634e466a))
* support multiple connections per user in presence channels ([71b9678](https://github.com/stephenjason89/bun-pulse/commit/71b96785408563d27320550e41d3fee245dcbb92))
* supported public channels ([858e40d](https://github.com/stephenjason89/bun-pulse/commit/858e40d8adb7528b7200ae5e3415223c601bbf04))
* used bun CryptoHasher instead of node:crypto alternative ([0375ad5](https://github.com/stephenjason89/bun-pulse/commit/0375ad521393ee355d54d8e1e4ec5205793ff012))
* **utils:** add utilities for generating socket IDs, HMAC SHA-256 hex digests, & consola message logger ([45b1573](https://github.com/stephenjason89/bun-pulse/commit/45b157345e66bd2edc1fc64dc61f2b11b2fdd143))
