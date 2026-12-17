const User = require('../models/User');
const {
  issueTwoFactorCode,
  verifyTwoFactorCode,
  verifyLoginChallenge,
  generateSessionToken,
} = require('../services/twoFactor');

const getUserWithCode = (userId) => User.findById(userId)
  .select('+twoFactorCodeHash +twoFactorCodeExpiresAt +twoFactorCodePurpose +twoFactorCodeAttempts');

const requestSettingsCode = (purpose) => async (req, res) => {
  try {
    const user = await getUserWithCode(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    if (purpose === 'enable' && user.twoFactorEnabled) {
      return res.status(409).json({ success: false, message: 'Two-factor authentication is already enabled.' });
    }
    if (purpose === 'disable' && !user.twoFactorEnabled) {
      return res.status(409).json({ success: false, message: 'Two-factor authentication is already disabled.' });
    }

    await issueTwoFactorCode(user, purpose);
    return res.status(200).json({ success: true, message: 'A verification code has been sent to your email.' });
  } catch (error) {
    console.error(`[2FA] Unable to send ${purpose} code:`, error.message);
    return res.status(500).json({ success: false, message: 'Unable to send a verification code. Please try again.' });
  }
};

const verifySettingsCode = (purpose) => async (req, res) => {
  try {
    const user = await getUserWithCode(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    if (purpose === 'enable' && user.twoFactorEnabled) {
      return res.status(409).json({ success: false, message: 'Two-factor authentication is already enabled.' });
    }
    if (purpose === 'disable' && !user.twoFactorEnabled) {
      return res.status(409).json({ success: false, message: 'Two-factor authentication is already disabled.' });
    }

    const verified = await verifyTwoFactorCode(user, req.body.code, purpose);
    if (!verified) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    user.twoFactorEnabled = purpose === 'enable';
    await user.save();
    return res.status(200).json({
      success: true,
      twoFactorEnabled: user.twoFactorEnabled,
      message: purpose === 'enable' ? 'Two-factor authentication enabled.' : 'Two-factor authentication disabled.',
    });
  } catch (error) {
    console.error(`[2FA] Unable to verify ${purpose} code:`, error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify the code. Please try again.' });
  }
};

const getChallengeUser = async (challengeToken) => {
  const userId = verifyLoginChallenge(challengeToken);
  return getUserWithCode(userId);
};

const resendLoginCode = async (req, res) => {
  try {
    const user = await getChallengeUser(req.body.challengeToken);
    if (!user || !user.twoFactorEnabled) {
      return res.status(401).json({ success: false, message: 'This sign-in challenge is no longer valid.' });
    }

    await issueTwoFactorCode(user, 'login');
    return res.status(200).json({ success: true, message: 'A new sign-in code has been sent.' });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'This sign-in challenge has expired. Please sign in again.' });
    }
    console.error('[2FA] Unable to resend login code:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to send a sign-in code. Please try again.' });
  }
};

const verifyLoginCode = async (req, res) => {
  try {
    const user = await getChallengeUser(req.body.challengeToken);
    if (!user || !user.twoFactorEnabled || user.isBlocked) {
      return res.status(401).json({ success: false, message: 'This sign-in challenge is no longer valid.' });
    }

    const verified = await verifyTwoFactorCode(user, req.body.code, 'login');
    if (!verified) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    return res.status(200).json({
      success: true,
      token: generateSessionToken(user),
      user: {
        id: user._id,
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone || null,
        role: user.role,
        avatar: user.avatar || null,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'This sign-in challenge has expired. Please sign in again.' });
    }
    console.error('[2FA] Unable to verify login code:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify the code. Please try again.' });
  }
};

module.exports = {
  requestEnableCode: requestSettingsCode('enable'),
  verifyEnableCode: verifySettingsCode('enable'),
  requestDisableCode: requestSettingsCode('disable'),
  verifyDisableCode: verifySettingsCode('disable'),
  resendLoginCode,
  verifyLoginCode,
};
