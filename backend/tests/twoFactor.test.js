const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const twoFactorController = require('../controllers/twoFactorController');
const { verifyTwoFactorCode } = require('../services/twoFactor');
const { protect } = require('../middleware/auth');

const createUser = (code, overrides = {}) => ({
  twoFactorCodeHash: crypto.createHash('sha256').update(code).digest('hex'),
  twoFactorCodeExpiresAt: new Date(Date.now() + 60_000),
  twoFactorCodePurpose: 'enable',
  twoFactorCodeAttempts: 0,
  save: async () => {},
  ...overrides,
});

test('a valid 2FA code is accepted once and removed', async () => {
  const user = createUser('123456');

  assert.equal(await verifyTwoFactorCode(user, '123456', 'enable'), true);
  assert.equal(user.twoFactorCodeHash, null);
  assert.equal(user.twoFactorCodePurpose, null);
  assert.equal(await verifyTwoFactorCode(user, '123456', 'enable'), false);
});

test('2FA codes expire, are purpose-bound, and are cleared after five bad attempts', async () => {
  const expiredUser = createUser('123456', {
    twoFactorCodeExpiresAt: new Date(Date.now() - 1),
  });
  assert.equal(await verifyTwoFactorCode(expiredUser, '123456', 'enable'), false);
  assert.equal(expiredUser.twoFactorCodeHash, null);

  const wrongPurposeUser = createUser('123456');
  assert.equal(await verifyTwoFactorCode(wrongPurposeUser, '123456', 'login'), false);
  assert.equal(wrongPurposeUser.twoFactorCodeAttempts, 0);

  const user = createUser('123456');
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(await verifyTwoFactorCode(user, '000000', 'enable'), false);
  }
  assert.equal(user.twoFactorCodeHash, null);
  assert.equal(await verifyTwoFactorCode(user, '123456', 'enable'), false);
});

test('a sign-in challenge token is not accepted as an authenticated session', async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  process.env.JWT_SECRET = 'two-factor-test-secret';
  const challengeToken = jwt.sign(
    { id: 'user-id', purpose: 'two-factor-login' },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  const res = {
    statusCode: null,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; },
  };

  await protect({
    headers: { authorization: `Bearer ${challengeToken}` },
  }, res, () => assert.fail('2FA challenge must not pass session authentication'));

  assert.equal(res.statusCode, 401);
});

test('a valid login code exchanges its challenge for a session with 2FA status', async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindById = User.findById;
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    User.findById = originalFindById;
  });
  process.env.JWT_SECRET = 'two-factor-test-secret';

  const user = {
    _id: 'user-id',
    fullName: 'Test User',
    email: 'test@example.com',
    role: 'parent',
    twoFactorEnabled: true,
    twoFactorCodeHash: crypto.createHash('sha256').update('123456').digest('hex'),
    twoFactorCodeExpiresAt: new Date(Date.now() + 60_000),
    twoFactorCodePurpose: 'login',
    twoFactorCodeAttempts: 0,
    save: async () => {},
  };
  User.findById = () => ({
    select: async () => user,
  });

  const challengeToken = jwt.sign(
    { id: user._id, purpose: 'two-factor-login' },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  const res = {
    statusCode: null,
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; },
  };

  await twoFactorController.verifyLoginCode({
    body: { challengeToken, code: '123456' },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.twoFactorEnabled, true);
  assert.equal(jwt.verify(res.body.token, process.env.JWT_SECRET).role, 'parent');
});
