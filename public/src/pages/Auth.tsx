import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser, registerUser, loginWithGoogle, completeProfile, resetPassword, logout } from '../lib/store';
import type { Role, ApprovalStatus } from '../lib/store';

import { useAuth } from '../components/AuthProvider';

export const Auth: React.FC = () => {
  const { user: currentUser, loading: authLoading, setUser } = useAuth();
  const [isLoginView, setIsLoginView] = useState(true);
  
  // Shared Auth State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Signup Specific State
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('MEMBER');
  const [primarySkillsInput, setPrimarySkillsInput] = useState('');
  const [secondarySkillsInput, setSecondarySkillsInput] = useState('');
  const [initialActivityPoints, setInitialActivityPoints] = useState(0);
  const [initialRewardPoints, setInitialRewardPoints] = useState(0);
  const [signupSuccess, setSignupSuccess] = useState(false);

  const navigate = useNavigate();

  // Redirect if already approved or pending approval
  useEffect(() => {
    if (!authLoading && currentUser) {
      if (currentUser.approvalStatus === 'APPROVED') {
        navigate(currentUser.role === 'CAPTAIN' ? '/captain' : '/member', { replace: true });
      } else if (currentUser.approvalStatus === 'PENDING') {
        logout().then(() => {
          setErrorMsg('Your account is pending approval by the Captain.');
          setLoading(false);
          setUser(null);
        });
      } else if (currentUser.approvalStatus === 'PENDING_SKILLS') {
        setLoading(false);
      }
    }
  }, [currentUser, authLoading, navigate, setUser]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    
    try {
      if (isLoginView) {
        const userDoc = await loginUser(email, password);
        
        if (userDoc) {
          if (userDoc.approvalStatus === 'APPROVED') {
            setUser(userDoc);
            navigate(userDoc.role === 'CAPTAIN' ? '/captain' : '/member', { replace: true });
          } else if (userDoc.approvalStatus === 'PENDING') {
            await logout();
            setErrorMsg('Your account is pending approval by the Captain.');
            setLoading(false);
          } else if (userDoc.approvalStatus === 'PENDING_SKILLS') {
            setUser(userDoc);
            setLoading(false);
          }
        }
      } else {
        let primarySkills: string[] = [];
        let secondarySkills: string[] = [];
        
        if (role === 'MEMBER') {
          primarySkills = primarySkillsInput.split(',').map(s => s.trim()).filter(s => s);
          secondarySkills = secondarySkillsInput.split(',').map(s => s.trim()).filter(s => s);
          
          if (primarySkills.length !== 2) {
            throw new Error('Please provide exactly 2 Primary Skills separated by a comma.');
          }
          if (secondarySkills.length !== 2) {
            throw new Error('Please provide exactly 2 Secondary Skills separated by a comma.');
          }
        }
        
        const newUser = await registerUser(
          email, 
          password, 
          name, 
          role, 
          primarySkills, 
          secondarySkills, 
          initialActivityPoints, 
          initialRewardPoints
        );
        
        if (role === 'CAPTAIN') {
          setUser(newUser); // Pre-emptively set user context
          navigate('/captain/dashboard', { replace: true });
        } else {
          await logout();
          setSignupSuccess(true);
          setLoading(false);
        }
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      setErrorMsg(err?.message || 'Authentication failed.');
      setLoading(false); // Only set loading false if there was an error
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      sessionStorage.setItem('googleAuthIntent', isLoginView ? 'LOGIN' : 'REGISTER');
      await loginWithGoogle();
      // Page will redirect
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Google Auth failed.');
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setErrorMsg('');
    setLoading(true);

    try {
      let primarySkills: string[] = [];
      let secondarySkills: string[] = [];

      if (role === 'MEMBER') {
        primarySkills = primarySkillsInput.split(',').map(s => s.trim()).filter(s => s);
        secondarySkills = secondarySkillsInput.split(',').map(s => s.trim()).filter(s => s);

        if (primarySkills.length !== 2 || secondarySkills.length !== 2) {
          throw new Error('Please provide exactly 2 skills for each category.');
        }
      }

      await completeProfile(currentUser.id, primarySkills, secondarySkills, initialActivityPoints, initialRewardPoints, role);
      
      const isCaptain = role === 'CAPTAIN';
      const updatedUser = { ...currentUser, approvalStatus: (isCaptain ? 'APPROVED' : 'PENDING') as ApprovalStatus, primarySkills, secondarySkills, role };
      setUser(updatedUser);
      
      if (isCaptain) {
        navigate('/captain/dashboard', { replace: true });
        setLoading(false);
      } else {
        setSignupSuccess(true);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to complete profile.');
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setErrorMsg('Please enter your email address in the field above first.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      await resetPassword(email);
      alert('Password reset link sent! Check your email inbox.');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const isPendingSkills = currentUser?.approvalStatus === 'PENDING_SKILLS';


  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card-header">
          <div className="sh-flex-center sh-mb-6">
            <img src="/logo.png" alt="Fight Club Logo" style={{ width: '80px', height: '80px', objectFit: 'contain' }} />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            {isPendingSkills ? 'Complete Your Profile' : (isLoginView ? 'Welcome Back' : 'Create an Account')}
          </h1>
          <p className="sh-card-description">
            {isPendingSkills ? 'Tell us about your expertise.' : 'Internal Team Accountability Platform'}
          </p>
        </div>
        
        <div className="auth-card-content">
          
          {errorMsg && (
            <div className="sh-mb-4" style={{ padding: '0.75rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--destructive)', borderRadius: 'var(--radius)', fontSize: '0.875rem' }}>
              {errorMsg}
            </div>
          )}

          {signupSuccess && (
            <div className="sh-mb-6" style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--success)', borderRadius: 'var(--radius)' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Registration Successful!</h3>
              <p style={{ fontSize: '0.875rem' }}>Your account is pending Captain approval. You will be able to sign in once approved.</p>
            </div>
          )}

          {!signupSuccess && (
            <>
              {isPendingSkills ? (
                <form onSubmit={handleCompleteProfile}>
                  <div className="sh-mb-6">
                    <label className="sh-label">Role</label>
                    <select className="sh-select" value={role} onChange={(e) => setRole(e.target.value as Role)} required>
                      <option value="MEMBER">Team Member</option>
                      <option value="CAPTAIN">Team Captain</option>
                    </select>
                  </div>

                  {role === 'MEMBER' && (
                    <>
                      <div className="sh-mb-4">
                        <label className="sh-label">Primary Skills (Exactly 2, comma separated)</label>
                        <input type="text" className="sh-input" value={primarySkillsInput} onChange={(e) => setPrimarySkillsInput(e.target.value)} required placeholder="e.g. React, Node.js" />
                      </div>
                      <div className="sh-mb-4">
                        <label className="sh-label">Secondary Skills (Exactly 2, comma separated)</label>
                        <input type="text" className="sh-input" value={secondarySkillsInput} onChange={(e) => setSecondarySkillsInput(e.target.value)} required placeholder="e.g. Python, UI Design" />
                      </div>
                      <div className="sh-mb-4">
                        <label className="sh-label">Initial Activity Points</label>
                        <input type="number" className="sh-input" value={initialActivityPoints} onChange={(e) => setInitialActivityPoints(Number(e.target.value))} required min="0" />
                      </div>
                      <div className="sh-mb-6">
                        <label className="sh-label">Initial Reward Points</label>
                        <input type="number" className="sh-input" value={initialRewardPoints} onChange={(e) => setInitialRewardPoints(Number(e.target.value))} required min="0" />
                      </div>
                    </>
                  )}
                  
                  <button type="submit" disabled={loading} className="sh-button sh-button-primary sh-w-full">
                    {loading ? 'Submitting...' : 'Complete Registration'}
                  </button>
                </form>
              ) : (
                <>
                  <form onSubmit={handleEmailAuth}>
                    {!isLoginView && (
                      <div className="sh-mb-4">
                        <label className="sh-label">Full Name</label>
                        <input type="text" className="sh-input" value={name} onChange={(e) => setName(e.target.value)} required={!isLoginView} placeholder="e.g. Tyler Durden" />
                      </div>
                    )}

                    <div className="sh-mb-4">
                      <label className="sh-label">Email Address</label>
                      <input type="email" className="sh-input" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@company.com" />
                    </div>

                    <div className="sh-mb-6">
                      <div className="sh-flex-between sh-items-center sh-mb-1">
                        <label className="sh-label" style={{ marginBottom: 0 }}>Password</label>
                        {isLoginView && (
                          <button type="button" onClick={handleResetPassword} className="link-primary" style={{ fontSize: '0.75rem', fontWeight: 500, textDecoration: 'underline' }}>
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div style={{ position: 'relative' }}>
                        <input 
                          type={showPassword ? "text" : "password"} 
                          className="sh-input" 
                          value={password} 
                          onChange={(e) => setPassword(e.target.value)} 
                          required 
                          placeholder="" 
                          style={{ paddingRight: '2.5rem' }}
                        />
                        <button 
                          type="button" 
                          onClick={() => setShowPassword(!showPassword)}
                          style={{ 
                            position: 'absolute', 
                            right: '0.75rem', 
                            top: '50%', 
                            transform: 'translateY(-50%)', 
                            background: 'none', 
                            border: 'none', 
                            cursor: 'pointer',
                            color: 'var(--muted-foreground)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 0
                          }}
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    {!isLoginView && (
                      <div className="sh-mb-6">
                        <label className="sh-label">Role</label>
                        <select className="sh-select" value={role} onChange={(e) => setRole(e.target.value as Role)} required>
                          <option value="MEMBER">Team Member</option>
                          <option value="CAPTAIN">Team Captain</option>
                        </select>
                      </div>
                    )}
                    
                    {!isLoginView && role === 'MEMBER' && (
                      <>
                        <div className="sh-mb-4">
                          <label className="sh-label">Primary Skills (Exactly 2, comma separated)</label>
                          <input type="text" className="sh-input" value={primarySkillsInput} onChange={(e) => setPrimarySkillsInput(e.target.value)} required placeholder="e.g. React, Node.js" />
                        </div>
                        <div className="sh-mb-4">
                          <label className="sh-label">Secondary Skills (Exactly 2, comma separated)</label>
                          <input type="text" className="sh-input" value={secondarySkillsInput} onChange={(e) => setSecondarySkillsInput(e.target.value)} required placeholder="e.g. Python, UI Design" />
                        </div>
                        <div className="sh-mb-4">
                          <label className="sh-label">Initial Activity Points</label>
                          <input type="number" className="sh-input" value={initialActivityPoints} onChange={(e) => setInitialActivityPoints(Number(e.target.value))} required min="0" />
                        </div>
                        <div className="sh-mb-6">
                          <label className="sh-label">Initial Reward Points</label>
                          <input type="number" className="sh-input" value={initialRewardPoints} onChange={(e) => setInitialRewardPoints(Number(e.target.value))} required min="0" />
                        </div>
                      </>
                    )}

                    <button type="submit" disabled={loading} className="sh-button sh-button-primary sh-w-full" style={{ marginBottom: '1rem' }}>
                      {loading ? 'Processing...' : (isLoginView ? 'Sign In' : 'Sign Up')}
                    </button>
                  </form>

                  <div className="divider">
                    <span>or</span>
                  </div>

                  <button type="button" onClick={handleGoogleAuth} disabled={loading} className="sh-button sh-button-outline sh-w-full">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '0.75rem' }}>
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    {isLoginView ? 'Sign in with Google' : 'Sign up with Google'}
                  </button>

                  <div className="divider">
                    <span style={{ color: 'var(--muted-foreground)' }}>{isLoginView ? "New to Fight Club?" : "Already a member?"}</span>
                  </div>
                  
                  <div className="auth-footer">
                    <button type="button" onClick={() => { setIsLoginView(!isLoginView); setSignupSuccess(false); setErrorMsg(''); }} className="sh-button sh-button-secondary sh-w-full">
                      {isLoginView ? 'Create an Account' : 'Sign in to your Account'}
                    </button>
                  </div>
                </>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
};

