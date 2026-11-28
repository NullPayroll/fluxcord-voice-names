# Fluxcord Voice Names

An unofficial fork of Fluxcord Core that displays remote
voice channel participants through dynamic bridge bot nicknames.

[![Build and test](https://github.com/NullPayroll/fluxcord-voice-names/actions/workflows/build.yml/badge.svg)](https://github.com/NullPayroll/fluxcord-voice-names/actions/workflows/build.yml)
[![Licence: MIT](https://img.shields.io/badge/Licence-MIT-blue.svg)](LICENSE)

## How it works

| Discord participants | Fluxer participants |
| --- | --- |
| Alice, Bob | Charlie, David |
| Bot nickname: Charlie, David | Bot nickname: Alice, Bob |

## Features

- Bidirectional participant nickname synchronisation.
- Automatic reconciliation approximately every five seconds.
- Alphabetical participant ordering.
- Server nickname and username resolution.
- Bot participant exclusion.
- Nickname truncation to 32 characters.
- Overflow indicators for larger groups.
- Nickname reset when tracked sessions end.
- Retry backoff following failed updates.

## Privacy and limitations

This is experimental software.

- Participant names may become visible outside the bridged voice channel.
- The feature is enabled automatically.
- A bot can have only one nickname per server.
- Ambiguous simultaneous sessions reset the nickname.
- Existing custom bot nicknames are not restored.
- Unexpected shutdowns may leave stale nicknames.
- Fluxer-to-Fluxer-only sessions are not supported by this feature.

Ensure participants understand the visibility implications before deployment.

## Installation

This fork replaces Fluxcord Core, not the separate voice runner.

Follow the [official self-hosting documentation](https://fluxcord.jbcrn.dev/self-hosting)
for configuration and voice runner setup.

Both bridge bots require permission to change their own server nicknames.

### Build from source

Requires Git and Docker with Buildx.

    git clone https://github.com/NullPayroll/fluxcord-voice-names.git
    cd fluxcord-voice-names
    docker build -t fluxcord-voice-names:local .

Use the resulting image in place of Fluxcord Core in your deployment.
Retain existing configuration, networking, persistent data and voice runner settings.

### Container images

Release images will be published to:

`ghcr.io/nullpayroll/fluxcord-voice-names`

Consult Releases and Packages for available versions.
Use a specific release tag for production deployments.

The release workflow targets Linux AMD64 and ARM64.

## Testing

    node --test tests/voice-names.test.cjs

Regression tests cover formatting, participant name resolution,
simulated bidirectional updates, session termination, duplicate
update prevention and retry backoff.

These tests do not connect to live Discord or Fluxer APIs.

## Upstream and attribution

This is an independent, unofficial fork.

- [Original project](https://git.gay/Fluxcord/core)
- [Upstream GitHub mirror](https://github.com/Fluxcord-Bot/core)
- [Official documentation](https://fluxcord.jbcrn.dev/)

The original authors retain copyright over their contributions.
The original MIT licence and Git history are preserved.

Report fork-specific issues in this repository.

---

## Original upstream documentation

# Fluxcord

A set-and-forget Discord <-> Fluxer bridge.

## Features

- Basic message bridging
- Voice bridging
- Edit/Delete bridging
- Reply bridging
- Emoji bridging
- Embed bridging
- Attachment bridging
- Sticker bridging
- Pin bridging
- Bulk deletion bridging
- Thread and forum bridging
- Channel topic and forum tag synchronization
- Typing indicator bridging
- Announcement channel auto-publishing
- Per-server/community opt-in enforcement for users who opted out globally

## Self hosted setup

Check https://fluxcord.jbcrn.dev/self-hosting for self hosting docs

The Discord bot needs the **Message Content** privileged intent enabled.

## Development

Firstly, this requires both Node.js and PNPM installed.

**Do not clone this repo directly.** Instead, clone the Fluxcord Dev repository:

```
git clone https://git.gay/Fluxcord/dev Fluxcord
```

then initialize it:

```bash
cd Fluxcord
pnpm run init
```

If you use VSCode or a fork, you can find a code-workspace file here that can help you with stuff.
