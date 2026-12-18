// End-to-end checks for the API. Start the server first (npm run dev), then: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { io } from 'socket.io-client';

const API = process.env.API_URL ?? 'http://localhost:5000';

// Outside production the server writes every email it sends to this file (src/utils/sendEmail.js).
// The tests use example.com addresses, which the server never really emails.
const EMAIL_LOG = new URL('../dev-emails.log', import.meta.url);

// The 6-digit code in the newest email sent to this address
const codeSentTo = async (email) => {
  const emails = (await readFile(EMAIL_LOG, 'utf8')).trim().split('\n').map((line) => JSON.parse(line));
  return emails.findLast((sent) => sent.to === email).text.match(/\d{6}/)[0];
};

// A tiny client that remembers its session cookie, like a browser would
const makeClient = () => {
  let cookie = '';
  const request = async (method, path, body) => {
    const res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
  request.cookie = () => cookie; // for the live connection (Socket.IO) tests
  return request;
};

// Waits for one event, e.g. "presence:online", whose data passes the check
const nextEvent = (socket, event, check = () => true) =>
  new Promise((resolve) => {
    const listener = (data) => {
      if (!check(data)) return;
      socket.off(event, listener);
      resolve(data);
    };
    socket.on(event, listener);
  });

// Opens a live connection as this client; socket.presence is the online list it gets first
const connect = (client) =>
  new Promise((resolve, reject) => {
    const socket = io(API, { extraHeaders: { cookie: client.cookie() }, transports: ['websocket'] });
    socket.presence = nextEvent(socket, 'presence:list');
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });

// Signs up with the code from the email; the client is logged in afterwards
const signUp = async (client, name) => {
  const email = `${name}@example.com`;
  const sent = await client('POST', '/api/auth/register', { username: name, email, password: 'password123' });
  assert.equal(sent.status, 200);
  const res = await client('POST', '/api/auth/register/verify', { email, code: await codeSentTo(email) });
  assert.equal(res.status, 201);
  return res.body.user;
};

test('two users can find each other and chat', async () => {
  const id = Date.now().toString().slice(-8);
  const alice = makeClient();
  const bob = makeClient();
  const aliceUser = await signUp(alice, `alice_${id}`);
  const bobUser = await signUp(bob, `bob_${id}`);

  // Alice searches for Bob; other people's emails are never shown
  const search = await alice('GET', `/api/users?search=bob_${id}`);
  assert.equal(search.status, 200);
  assert.equal(search.body.users.length, 1);
  assert.equal(search.body.users[0].username, `bob_${id}`);
  assert.equal(search.body.users[0].email, undefined);

  // Opening the same chat twice gives the same conversation
  const first = await alice('POST', '/api/conversations', { userId: bobUser.id });
  const again = await alice('POST', '/api/conversations', { userId: bobUser.id });
  assert.equal(first.status, 200);
  assert.equal(first.body.conversation.id, again.body.conversation.id);
  const chatId = first.body.conversation.id;

  // Alice sends a message
  const sent = await alice('POST', `/api/conversations/${chatId}/messages`, { text: 'Hi Bob!' });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.message.text, 'Hi Bob!');

  // Bob sees the chat with Alice, and the message in it
  const bobList = await bob('GET', '/api/conversations');
  const chat = bobList.body.conversations.find((c) => c.id === chatId);
  assert.equal(chat.otherUser.username, aliceUser.username);
  assert.equal(chat.lastMessage.text, 'Hi Bob!');

  const bobMessages = await bob('GET', `/api/conversations/${chatId}/messages`);
  assert.deepEqual(bobMessages.body.messages.map((m) => m.text), ['Hi Bob!']);
});

test('chats are private and inputs are checked', async () => {
  const id = Date.now().toString().slice(-8);
  const alice = makeClient();
  const bob = makeClient();
  const eve = makeClient();
  await signUp(alice, `alice2_${id}`);
  const bobUser = await signUp(bob, `bob2_${id}`);
  const eveUser = await signUp(eve, `eve_${id}`);

  const chat = await alice('POST', '/api/conversations', { userId: bobUser.id });
  const chatId = chat.body.conversation.id;

  // Eve is not in the chat: she can't read or write it
  assert.equal((await eve('GET', `/api/conversations/${chatId}/messages`)).status, 404);
  assert.equal((await eve('POST', `/api/conversations/${chatId}/messages`, { text: 'hi' })).status, 404);

  // Bad input
  assert.equal((await alice('POST', `/api/conversations/${chatId}/messages`, { text: '   ' })).status, 400);
  assert.equal((await alice('GET', '/api/conversations/not-an-id/messages')).status, 400);
  assert.equal((await eve('POST', '/api/conversations', { userId: eveUser.id })).status, 400);

  // Logged out: nothing works
  assert.equal((await makeClient()('GET', '/api/conversations')).status, 401);
});

test('passwords are measured in bytes, the way bcrypt counts them', async () => {
  const id = Date.now().toString().slice(-8);
  const res = await makeClient()('POST', '/api/auth/register', {
    username: `ola_${id}`,
    email: `ola_${id}@example.com`,
    password: 'é'.repeat(40), // 40 letters but 80 bytes: bcrypt would quietly drop the end
  });
  assert.equal(res.status, 400);
});

test('signing up needs the code we email, and the account only exists after it', async () => {
  const id = Date.now().toString().slice(-8);
  const email = `lee_${id}@example.com`;
  const lee = makeClient();
  const ivy = makeClient();
  await signUp(ivy, `ivy_${id}`);
  const ivyFinds = async () => (await ivy('GET', `/api/users?search=lee_${id}`)).body.users.length;
  const register = (changes) =>
    lee('POST', '/api/auth/register', { username: `lee_${id}`, email, password: 'password123', ...changes });

  // Details that break the rules are refused before any email goes out
  assert.equal((await register({ username: 'no spaces!' })).status, 400);

  const sent = await register();
  assert.equal(sent.status, 200);
  assert.equal(sent.body.email, email);
  assert.equal((await register()).status, 429); // one code email a minute per address
  assert.equal((await lee('GET', '/api/auth/me')).status, 401); // not logged in yet
  assert.equal(await ivyFinds(), 0); // and nobody can find the account

  const done = await lee('POST', '/api/auth/register/verify', { email, code: await codeSentTo(email) });
  assert.equal(done.status, 201);
  assert.equal(done.body.user.username, `lee_${id}`);
  assert.equal((await lee('GET', '/api/auth/me')).status, 200);
  assert.equal(await ivyFinds(), 1);
});

test('logging in takes the password, then the code we email', async () => {
  const id = Date.now().toString().slice(-8);
  const email = `kim_${id}@example.com`;
  await signUp(makeClient(), `kim_${id}`);

  const kim = makeClient();
  const sent = await kim('POST', '/api/auth/login', { email, password: 'password123' });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.email, email);
  assert.equal((await kim('GET', '/api/auth/me')).status, 401); // the password alone doesn't log in

  // A wrong code is refused. Each one counts against the login limit (10 per 15 minutes per address),
  // so running the tests more than 10 times in 15 minutes needs a server restart (type rs in its terminal).
  assert.equal((await kim('POST', '/api/auth/login/verify', { email, code: 'wrong' })).status, 401);

  const code = await codeSentTo(email);
  const done = await kim('POST', '/api/auth/login/verify', { email, code });
  assert.equal(done.status, 200);
  assert.equal(done.body.user.username, `kim_${id}`);
  assert.equal((await kim('GET', '/api/auth/me')).status, 200);

  // A code works only once
  assert.equal((await makeClient()('POST', '/api/auth/login/verify', { email, code })).status, 400);
});

test('you can change your username and bio, within the rules', async () => {
  const id = Date.now().toString().slice(-8);
  const pat = makeClient();
  await signUp(pat, `pat_${id}`);
  await signUp(makeClient(), `sam_${id}`);

  const saved = await pat('PATCH', '/api/users/me', { username: ` Pat2_${id} `, bio: 'Hi, I am Pat' });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.user.username, `pat2_${id}`); // trimmed and lowercased
  assert.equal(saved.body.user.bio, 'Hi, I am Pat');
  assert.equal((await pat('GET', '/api/auth/me')).body.user.username, `pat2_${id}`);

  // Usernames stay unique, 5 to 20 letters, numbers or _; a bio is at most 150 characters
  assert.equal((await pat('PATCH', '/api/users/me', { username: `sam_${id}` })).status, 409);
  assert.equal((await pat('PATCH', '/api/users/me', { username: 'abc' })).status, 400);
  assert.equal((await pat('PATCH', '/api/users/me', { username: 'no spaces!' })).status, 400);
  assert.equal((await pat('PATCH', '/api/users/me', { bio: 'x'.repeat(151) })).status, 400);
  assert.equal((await pat('PATCH', '/api/users/me', { bio: 42 })).status, 400);
});

test('group chats: the admin manages the group, anyone can leave', async () => {
  const id = Date.now().toString().slice(-8);
  const [ann, ben, cat, dan] = [makeClient(), makeClient(), makeClient(), makeClient()];
  const annUser = await signUp(ann, `ann_${id}`);
  const benUser = await signUp(ben, `ben_${id}`);
  const catUser = await signUp(cat, `cat_${id}`);
  const danUser = await signUp(dan, `dan_${id}`);
  const newGroup = (body) => ann('POST', '/api/conversations/groups', body);

  // Bad input
  assert.equal((await newGroup({ name: ' ', userIds: [benUser.id] })).status, 400);
  assert.equal((await newGroup({ name: 'Trip', userIds: [] })).status, 400);
  assert.equal((await newGroup({ name: 'Trip', userIds: [annUser.id] })).status, 400);
  assert.equal((await newGroup({ name: 'Trip', userIds: ['000000000000000000000000'] })).status, 404);

  // Ann makes a group with Ben and Cat, and is its admin
  const created = await newGroup({ name: 'Trip', userIds: [benUser.id, catUser.id] });
  assert.equal(created.status, 201);
  const group = created.body.conversation;
  assert.equal(group.isGroup, true);
  assert.equal(group.name, 'Trip');
  assert.equal(group.adminId, annUser.id);
  assert.deepEqual(group.members.map((m) => m.username), [`ann_${id}`, `ben_${id}`, `cat_${id}`]);

  // Everyone in it sees the messages, and who wrote them; Dan isn't in it
  await ben('POST', `/api/conversations/${group.id}/messages`, { text: 'Hello all' });
  const catMessages = await cat('GET', `/api/conversations/${group.id}/messages`);
  assert.deepEqual(catMessages.body.messages.map((m) => [m.senderName, m.text]), [[`ben_${id}`, 'Hello all']]);
  const catChat = (await cat('GET', '/api/conversations')).body.conversations.find((c) => c.id === group.id);
  assert.equal(catChat.lastMessage.senderName, `ben_${id}`);
  assert.equal((await dan('GET', `/api/conversations/${group.id}/messages`)).status, 404);

  // Only the admin renames, adds and removes
  assert.equal((await ben('PATCH', `/api/conversations/${group.id}`, { name: 'Mine' })).status, 403);
  assert.equal((await ben('POST', `/api/conversations/${group.id}/members`, { userIds: [danUser.id] })).status, 403);
  assert.equal((await ben('DELETE', `/api/conversations/${group.id}/members/${catUser.id}`)).status, 403);

  const renamed = await ann('PATCH', `/api/conversations/${group.id}`, { name: 'Road trip' });
  assert.equal(renamed.body.conversation.name, 'Road trip');
  const added = await ann('POST', `/api/conversations/${group.id}/members`, { userIds: [danUser.id] });
  assert.equal(added.body.conversation.members.length, 4);
  assert.equal((await dan('GET', `/api/conversations/${group.id}/messages`)).status, 200);
  const removed = await ann('DELETE', `/api/conversations/${group.id}/members/${catUser.id}`);
  assert.equal(removed.body.conversation.members.length, 3);
  assert.equal((await cat('GET', `/api/conversations/${group.id}/messages`)).status, 404);

  // The admin leaves: of the people left, Ben joined first, so he is the admin now
  const left = await ann('DELETE', `/api/conversations/${group.id}/members/${annUser.id}`);
  assert.equal(left.status, 200);
  assert.equal(left.body.conversation, null);
  const benChat = (await ben('GET', '/api/conversations')).body.conversations.find((c) => c.id === group.id);
  assert.equal(benChat.adminId, benUser.id);
  assert.deepEqual(benChat.members.map((m) => m.username), [`ben_${id}`, `dan_${id}`]);

  // Only Ben and Dan are in the group now, but their private chat is still a different one
  const benDan = await ben('POST', '/api/conversations', { userId: danUser.id });
  assert.notEqual(benDan.body.conversation.id, group.id);
  assert.equal(benDan.body.conversation.isGroup, false);
});

test('online status only reaches people you chat with, and logging out closes the live connection', { timeout: 10000 }, async () => {
  const id = Date.now().toString().slice(-8);
  const [liv, max, zoe] = [makeClient(), makeClient(), makeClient()];
  const livUser = await signUp(liv, `liv_${id}`);
  const maxUser = await signUp(max, `max_${id}`);
  await signUp(zoe, `zoe_${id}`); // a stranger: shares no chat with Liv or Max
  await liv('POST', '/api/conversations', { userId: maxUser.id });

  const livSocket = await connect(liv);
  const zoeSocket = await connect(zoe);
  assert.deepEqual(await zoeSocket.presence, []); // Zoe has no contacts to see
  const zoeHeard = [];
  zoeSocket.onAny((event) => zoeHeard.push(event));

  // Max comes online: Liv, who chats with him, hears it; Zoe doesn't
  const livHears = nextEvent(livSocket, 'presence:online', (userId) => userId === maxUser.id);
  const maxSocket = await connect(max);
  await livHears;
  await new Promise((resolve) => setTimeout(resolve, 300)); // give a wrong message time to arrive
  assert.deepEqual(zoeHeard, []);

  // Liv logs out: the server closes her live connection, and Max sees her go offline
  const livClosed = nextEvent(livSocket, 'disconnect');
  const maxHears = nextEvent(maxSocket, 'presence:offline', (userId) => userId === livUser.id);
  await liv('POST', '/api/auth/logout');
  assert.equal(await livClosed, 'io server disconnect');
  await maxHears;

  maxSocket.disconnect();
  zoeSocket.disconnect();
});

test('while developing, the backend accepts our app from a local-network address, and no other site', async () => {
  // The browser only lets a page read the answer when this header names the page's address
  const allows = async (origin) =>
    (await fetch(`${API}/health`, { headers: { Origin: origin } })).headers.get('access-control-allow-origin') === origin;

  assert.equal(await allows('http://192.168.0.163:5173'), true); // a phone on the same Wi-Fi
  assert.equal(await allows('http://10.0.0.7:5173'), true);
  assert.equal(await allows('http://172.20.10.2:5173'), true); // an iPhone hotspot
  assert.equal(await allows('http://192.168.0.163:3000'), false); // not our app's port
  assert.equal(await allows('http://evil.example:5173'), false); // not the local network
});
