const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadFeature(globals = {}) {
    const source = fs.readFileSync(
        path.join(__dirname, '../utils/VoiceHandler.js'),
        'utf8'
    );

    const marker =
        '// Custom feature: dynamic remote participant nicknames.';

    const offset = source.indexOf(marker);
    assert.ok(offset >= 0, 'Dynamic nickname feature not found');

    const context = vm.createContext(globals);
    vm.runInContext(source.slice(offset), context);

    return context;
}

const context = loadFeature();
const format = context.formatDynamicNickname;

test('Empty channel', () =>
    assert.equal(format([]), null));

test('Single participant', () =>
    assert.equal(format(['Alice']), 'Alice'));

test('Multiple participants', () =>
    assert.equal(format(['Alice', 'Bob']), 'Alice, Bob'));

test('Alphabetical ordering', () =>
    assert.equal(format(['Bob', 'Alice']), 'Alice, Bob'));

test('Whitespace sanitisation', () =>
    assert.equal(format(['  Alice\nSmith  ']), 'Alice Smith'));

test('Empty names', () =>
    assert.equal(format([' ', '']), null));

test('32-character boundary', () =>
    assert.equal(format(['a'.repeat(32)]), 'a'.repeat(32)));

test('Long nickname', () =>
    assert.ok(format(['a'.repeat(100)]).length <= 32));

test('Participant overflow', () => {
    const result = format([
        'AliceLongNickname',
        'BobLongNickname',
        'CharlieLongNickname'
    ]);

    assert.ok(result.length <= 32);
    assert.ok(result.includes(' +'));
});

test('Unicode names', () =>
    assert.ok(format(['😀'.repeat(30)]).length <= 32));

test('Member nickname priority', () =>
    assert.equal(
        context.dynamicMemberName({
            nick: 'Nickname',
            user: { username: 'Username' }
        }),
        'Nickname'
    ));

test('Username fallback', () =>
    assert.equal(
        context.dynamicMemberName({
            user: { username: 'Username' }
        }),
        'Username'
    ));

test('Missing member', () =>
    assert.equal(context.dynamicMemberName(null), null));

function fixture() {
    const discordMember = {
        nickname: null,
        calls: 0,
        fail: false,

        async setNickname(nickname) {
            this.calls++;

            if (this.fail) {
                throw new Error('Simulated permission error');
            }

            this.nickname = nickname;
        }
    };

    const fluxerMember = {
        nick: null,
        calls: 0,

        async edit({ nick }) {
            this.calls++;
            this.nick = nick;
            return { nick };
        }
    };

    const discordClient = {
        user: { id: 'discord-bot' },
        guilds: {
            async fetch() {
                return {
                    members: { me: discordMember }
                };
            }
        }
    };

    const fluxerClient = {
        user: { id: 'fluxer-bot' },
        guilds: {
            async fetch() {
                return {
                    members: { me: fluxerMember }
                };
            }
        }
    };

    const channel = {
        members: new Map([
            ['alice', {
                displayName: 'Alice',
                user: { bot: false }
            }],
            ['bot', {
                displayName: 'Ignored bot',
                user: { bot: true }
            }]
        ])
    };

    const target = {
        instanceId: 'instance',
        fluxerGuildId: 'fluxer-guild',
        fluxerChannelId: 'fluxer-channel'
    };

    const session = {
        guildId: 'discord-guild',
        voiceClient: discordClient,
        stopping: false
    };

    const sessions = new Map([
        ['discord-channel', session]
    ]);

    const voiceStates = new Map([
        ['instance:fluxer-guild:bob', 'fluxer-channel']
    ]);

    const memberCache = new Map([
        ['instance:fluxer-guild:bob', {
            nick: 'Bob',
            user: { bot: false }
        }]
    ]);

    const logs = [];

    const feature = loadFeature({
        sessions,
        fluxerVoiceStates: voiceStates,
        dynamicFluxerMembers: memberCache,
        fluxerClientFor: () => fluxerClient,
        normalizeInstanceId: id => id,
        getSessionTargets: () => [target],
        log: (...args) => logs.push(args.join(' ')),

        _discordClient: {
            guilds: {
                cache: new Map([
                    ['discord-guild', {
                        channels: {
                            cache: new Map([
                                ['discord-channel', channel],
                                ['another-channel', channel]
                            ])
                        }
                    }]
                ])
            }
        }
    });

    return {
        feature,
        discordMember,
        fluxerMember,
        sessions,
        session,
        channel,
        voiceStates,
        memberCache,
        logs
    };
}

test('Synchronises nicknames in both directions', async () => {
    const f = fixture();

    await f.feature.updateDynamicVoiceNicknames();

    assert.equal(f.discordMember.nickname, 'Bob');
    assert.equal(f.fluxerMember.nick, 'Alice');
});

test('Avoids redundant nickname updates', async () => {
    const f = fixture();

    await f.feature.updateDynamicVoiceNicknames();
    await f.feature.updateDynamicVoiceNicknames();

    assert.equal(f.discordMember.calls, 1);
    assert.equal(f.fluxerMember.calls, 1);
});

test('Updates nicknames when participants leave', async () => {
    const f = fixture();

    await f.feature.updateDynamicVoiceNicknames();

    f.channel.members.delete('alice');
    f.voiceStates.clear();

    await f.feature.updateDynamicVoiceNicknames();

    assert.equal(f.discordMember.nickname, null);
    assert.equal(f.fluxerMember.nick, null);
});

test('Resets nicknames when a session ends', async () => {
    const f = fixture();

    await f.feature.updateDynamicVoiceNicknames();

    f.sessions.clear();

    await f.feature.updateDynamicVoiceNicknames();

    assert.equal(f.discordMember.nickname, null);
    assert.equal(f.fluxerMember.nick, null);
});

test('Resets ambiguous shared bot nicknames', async () => {
    const f = fixture();

    await f.feature.updateDynamicVoiceNicknames();

    f.sessions.set('another-channel', f.session);

    await f.feature.updateDynamicVoiceNicknames();

    assert.equal(f.discordMember.nickname, null);
    assert.equal(f.fluxerMember.nick, null);
});

test('Backs off after a failed nickname update', async () => {
    const f = fixture();

    f.discordMember.fail = true;

    await f.feature.updateDynamicVoiceNicknames();
    await f.feature.updateDynamicVoiceNicknames();

    assert.equal(f.discordMember.calls, 1);
    assert.equal(f.fluxerMember.nick, 'Alice');

    assert.ok(
        f.logs.some(line => line.includes('retry in 30s'))
    );
});
