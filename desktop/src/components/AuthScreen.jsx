import React, { useState } from 'react';
import { Mail, Phone, User, Lock, KeyRound, ArrowLeft, CheckCircle2, AlertCircle, ShieldCheck, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { authAPI } from '../services/api';
import PulseLogo from './PulseLogo';

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [twoFactorUserId, setTwoFactorUserId] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [recoverContact, setRecoverContact] = useState('');
  const [recoverStep, setRecoverStep] = useState(1);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!identifier.trim() || !password) {
      setError('Enter your username, email, or phone number and password.');
      return;
    }
    try {
      setLoading(true);
      const res = await authAPI.login(identifier.trim(), password);
      if (res.data.requires2FA) {
        setTwoFactorUserId(res.data.userId);
        setMode('2fa');
        setInfo(`2FA code sent. (Dev Code: ${res.data.devCodeHint})`);
        return;
      }
      onAuthenticated(res.data.token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Sign in failed. Is the server running on port 5050?');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const res = await authAPI.verify2FA(twoFactorUserId, twoFactorCode.trim());
      onAuthenticated(res.data.token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!displayName.trim() || !username.trim() || !regPassword) {
      setError('Display name, username, and password are required.');
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setError('Please provide at least one Email address or Phone number for recovery and friend search.');
      return;
    }
    try {
      setLoading(true);
      const res = await authAPI.register({
        displayName: displayName.trim(),
        username: username.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        password: regPassword,
      });
      onAuthenticated(res.data.token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestRecovery = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      setLoading(true);
      const res = await authAPI.requestRecovery(recoverContact.trim());
      setRecoverStep(2);
      setInfo(`Recovery code sent via ${res.data.channel}. (Dev Code: ${res.data.devCodeHint})`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not find account.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      setLoading(true);
      await authAPI.resetPassword({
        contact: recoverContact.trim(),
        code: recoveryCode.trim(),
        newPassword,
      });
      setMode('login');
      setRecoverStep(1);
      setRecoveryCode('');
      setNewPassword('');
      setInfo('Password updated! You can now sign in with your new password.');
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1f281a] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#fdfcf9] rounded-[28px] shadow-2xl border-2 border-[#1f281a] p-8 text-[#181b15]">
        <div className="flex flex-col items-center text-center mb-7">
          <PulseLogo className="w-14 h-14 mb-3 rounded-2xl shadow-md" />
          <h1 className="text-2xl font-extrabold text-[#181b15] tracking-tight">
            {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Join SparkRoom' : mode === '2fa' ? 'Verify Login' : 'Recover Account'}
          </h1>
          <p className="text-xs text-[#6c7065] mt-1">
            {mode === 'login' && 'Login to continue your journey'}
            {mode === '2fa' && 'Enter the 6-digit verification code'}
            {mode === 'register' && 'Create your SparkRoom ID (Email or Phone required)'}
            {mode === 'recover' && 'Reset password via registered Email or Phone'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div className="flex items-center gap-2.5 bg-[#f4f1ea] border border-[#1f281a]/40 rounded-full p-1.5 pr-4">
              <div className="w-9 h-9 rounded-full bg-[#1f281a] text-white flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Email, Username, or Phone"
                className="flex-1 bg-transparent text-sm text-[#181b15] placeholder-[#6c7065] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 bg-[#f4f1ea] border border-[#1f281a]/40 rounded-full p-1.5 pr-4">
              <div className="w-9 h-9 rounded-full bg-[#1f281a] text-white flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="flex-1 bg-transparent text-sm text-[#181b15] placeholder-[#6c7065] focus:outline-none"
              />
              <button type="button" onClick={() => setShowPass(!showPass)} className="text-[#6c7065] hover:text-[#181b15]">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex justify-end px-1">
              <button
                type="button"
                onClick={() => { setMode('recover'); setError(''); setInfo(''); }}
                className="text-xs font-semibold text-[#f25c3b] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-full text-sm shadow-md flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <span>{loading ? 'Signing in...' : 'Login'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-center text-xs text-[#6c7065] pt-2">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); setInfo(''); }}
                className="text-[#f25c3b] font-semibold hover:underline"
              >
                Sign Up
              </button>
            </p>
          </form>
        )}

        {mode === '2fa' && (
          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div className="flex items-center gap-2.5 bg-[#f3f6fc] border border-slate-200 rounded-full p-1.5 pr-4">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="6-Digit Code"
                className="flex-1 bg-transparent text-sm text-slate-800 focus:outline-none"
              />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 bg-blue-600 text-white font-semibold rounded-full text-sm shadow-md">
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>
            <button type="button" onClick={() => { setMode('login'); setError(''); setInfo(''); }} className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-slate-800">
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Display Name *" className="w-full px-3.5 py-2.5 bg-[#f3f6fc] border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username *" className="w-full px-3.5 py-2.5 bg-[#f3f6fc] border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
            </div>

            <div className="p-3 rounded-2xl bg-[#f3f6fc] border border-blue-100 space-y-2">
              <p className="text-[11px] font-semibold text-blue-600">
                Provide Email or Phone (for recovery &amp; search):
              </p>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500" />
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500" />
              </div>
            </div>

            <input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Password (min 6 characters) *" className="w-full px-3.5 py-2.5 bg-[#f3f6fc] border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500" />

            <button type="submit" disabled={loading} className="w-full py-3 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-full text-sm shadow-md">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            <p className="text-center text-xs text-[#6c7065] pt-1">
              Already have an account?{' '}
              <button type="button" onClick={() => { setMode('login'); setError(''); setInfo(''); }} className="text-[#f25c3b] font-semibold hover:underline">
                Sign In
              </button>
            </p>
          </form>
        )}

        {mode === 'recover' && (
          <div className="space-y-4">
            {recoverStep === 1 ? (
              <form onSubmit={handleRequestRecovery} className="space-y-3.5">
                <input type="text" value={recoverContact} onChange={(e) => setRecoverContact(e.target.value)} placeholder="Registered Email or Phone" className="w-full px-4 py-2.5 bg-[#f3f6fc] border border-slate-200 rounded-full text-sm focus:outline-none focus:border-blue-500" />
                <button type="submit" disabled={loading} className="w-full py-3 bg-blue-600 text-white font-semibold rounded-full text-sm shadow-md">
                  {loading ? 'Sending code...' : 'Send Recovery Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input type="text" value={recoveryCode} onChange={(e) => setRecoveryCode(e.target.value)} placeholder="6-Digit Code" className="w-full pl-10 pr-3 py-2.5 bg-[#f3f6fc] border border-slate-200 rounded-full text-sm focus:outline-none" />
                </div>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password" className="w-full px-4 py-2.5 bg-[#f3f6fc] border border-slate-200 rounded-full text-sm focus:outline-none" />
                <button type="submit" disabled={loading} className="w-full py-3 bg-blue-600 text-white font-semibold rounded-full text-sm shadow-md">
                  {loading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            )}
            <button type="button" onClick={() => { setMode('login'); setRecoverStep(1); setError(''); setInfo(''); }} className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-slate-800">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
