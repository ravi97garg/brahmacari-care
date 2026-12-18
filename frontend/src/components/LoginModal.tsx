import { FormEvent, useState } from 'react';
import { api, setStoredToken } from '../api';

interface SignInFormProps {
  onSuccess: (username: string) => void;
  onCancel?: () => void;
}

export function SignInForm({ onSuccess, onCancel }: SignInFormProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(username.trim(), password);
      setStoredToken(res.accessToken);
      onSuccess(res.username);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {error && <div className="error-box">{error}</div>}
      <form onSubmit={handleSubmit} className="grid" style={{ gap: 10 }}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="toolbar-group" style={{ justifyContent: 'flex-end' }}>
          {onCancel && (
            <button type="button" className="btn" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
      </form>
    </>
  );
}

interface LoginModalProps {
  onClose: () => void;
  onSuccess: (username: string) => void;
}

export function LoginModal({ onClose, onSuccess }: LoginModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>Admin Sign In</h2>
        <p className="note" style={{ marginTop: 0 }}>
          Sign in to mark daily attendance or manage the devotee roster.
        </p>
        <SignInForm onSuccess={onSuccess} onCancel={onClose} />
      </div>
    </div>
  );
}
