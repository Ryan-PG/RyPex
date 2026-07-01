import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { AuthResponse, User } from '../types.js';

interface LoginProps {
  onAuthSuccess: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onAuthSuccess }) => {
  const { t, direction } = useLanguage();
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegistering ? { email, password, name } : { email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json() as AuthResponse;

      if (!response.ok) {
        throw new Error(data.error || t.errorMessage);
      }

      if (!data.user) {
        throw new Error(t.errorMessage);
      }

      onAuthSuccess(data.user);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4">
      <div className="w-full max-w-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h2 className="font-mono text-xl font-bold tracking-widest text-neutral-950 dark:text-white uppercase">
            {t.appName}
          </h2>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            {isRegistering ? t.register : t.welcome}
          </p>
        </div>

        {error && (
          <div className="mb-6 border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 p-4 text-xs font-mono text-neutral-900 dark:text-neutral-100">
            [ERROR] {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {isRegistering && (
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                {t.name}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-neutral-300 dark:border-neutral-700 bg-transparent px-4 py-3 text-sm text-neutral-900 dark:text-white focus:border-black dark:focus:border-white focus:outline-none transition-colors"
                style={{ direction: direction === 'rtl' ? 'rtl' : 'ltr' }}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
              {t.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-transparent px-4 py-3 text-sm text-neutral-900 dark:text-white focus:border-black dark:focus:border-white focus:outline-none transition-colors"
              style={{ direction: 'ltr' }}
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
              {t.password}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-transparent px-4 py-3 text-sm text-neutral-900 dark:text-white focus:border-black dark:focus:border-white focus:outline-none transition-colors"
              style={{ direction: 'ltr' }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 py-3 text-xs font-mono uppercase tracking-widest hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? '...' : (isRegistering ? t.register : t.login)}
          </button>
        </form>

        <div className="mt-8 text-center text-xs">
          <button
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
            }}
            className="font-mono text-neutral-500 hover:text-black dark:hover:text-white underline underline-offset-4"
          >
            {isRegistering ? t.alreadyHaveAccount : t.dontHaveAccount}
          </button>
        </div>
      </div>
    </div>
  );
};
