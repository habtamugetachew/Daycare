const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { sendTwoFactorOtp } = require('../utils/emailService');

const CODE_TTL_MS = 5 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

const clearCode = (user) => {
  user.twoFactorCodeHash = null;
  user.twoFactorCodeExpiresAt = null;
  user.twoFactorCodePurpose = null;
  user.twoFactorCodeAttempts = 0;
};

const issueTwoFactorCode = async (user, purpose) => {
  const code = crypto.randomInt(100000, 1000000).toString();
  user.twoFactorCodeHash = crypto.createHash('sha256').update(code).digest('hex');
  user.twoFactorCodeExpiresAt = new Date(Date.now() + CODE_TTL_MS);
  user.twoFactorCodePurpose = purpose;
  user.twoFactorCodeAttempts = 0;
  await user.save();
  await sendTwoFactorOtp(user.email, code, purpose);
};

const verifyTwoFactorCode = async (user, code, purpose) => {
  if (
    user.twoFactorCodePurpose !== purpose ||
    !user.twoFactorCodeHash ||
    !user.twoFactorCodeExpiresAt
  ) {
    return false;
  }

  if (user.twoFactorCodeExpiresAt.getTime() <= Date.now()) {
    clearCode(user);
    await user.save();
    return false;
  }

  if (user.twoFactorCodeAttempts >= MAX_CODE_ATTEMPTS) {
    clearCode(user);
    await user.save();
    return false;
  }

  const submittedHash = crypto.createHash('sha256').update(String(code || '')).digest();
  const storedHash = Buffer.from(user.twoFactorCodeHash, 'hex');
  if (storedHash.length !== submittedHash.length || !crypto.timingSafeEqual(storedHash, submittedHash)) {
    user.twoFactorCodeAttempts += 1;
    if (user.twoFactorCodeAttempts >= MAX_CODE_ATTEMPTS) clearCode(user);
    await user.save();
    return false;
  }

  clearCode(user);
  await user.save();
  return true;
};

const issueLoginChallenge = async (user) => {
  await issueTwoFactorCode(user, 'login');
  const challengeToken = jwt.sign(
    { id: user._id.toString(), purpose: 'two-factor-login' },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  return challengeToken;
};

const verifyLoginChallenge = (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  if (!decoded.id || decoded.purpose !== 'two-factor-login') {
    throw new jwt.JsonWebTokenError('Invalid two-factor challenge.');
  }
  return decoded.id;
};

const generateSessionToken = (user) => jwt.sign(
  { id: user._id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '24h' }
);

module.exports = {
  issueTwoFactorCode,
  verifyTwoFactorCode,
  issueLoginChallenge,
  verifyLoginChallenge,
  generateSessionToken,
};
