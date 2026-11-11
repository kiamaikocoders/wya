
import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { adminConsoleUrl, getAdminSiteOrigin, isLocalDevHost } from '@/lib/site-origins';
import { getAllowedPasswordResetRedirectUrl } from '@/lib/get-redirect-url';
import { getRequestPasswordResetUrl } from '@/lib/supabase-functions-url';
import { markPendingWebRecovery, RESET_PASSWORD_PATH } from '@/lib/auth-recovery';
import { onboardingNotifications } from '@/lib/onboarding-notifications';
import {
  ATTENDEE_TERMS_VERSION,
  MEDIA_CONSENT_VERSION,
  PRIVACY_POLICY_VERSION,
} from '@/legal/policy-versions';
import type { AttendeeSignupConsents } from '@/lib/signup-consent';
import { isUndefinedColumnError } from '@/lib/supabase-schema-compat';
import { getPostLoginPath } from '@/lib/post-auth-navigation';

export interface User {
  id: string;
  name: string;
  email: string;
  user_type: 'attendee' | 'admin' | 'organizer';
  created_at: string;
  bio?: string;
  profile_picture?: string;
  avatar_url?: string;
  full_name?: string;
  username?: string;
  preferences?: {
    interests?: string[];
    [key: string]: any;
  };
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    email: string,
    password: string,
    name: string,
    consents: AttendeeSignupConsents,
    options?: { avatarFile?: File; displayName?: string }
  ) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  /** True when password succeeded but authenticator code is still required. */
  mfaRequired: boolean;
  completeMfaLogin: () => Promise<void>;
  cancelMfaLogin: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  refreshAuth: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  sendMagicLink: (email: string) => Promise<void>;
  changeEmail: (newEmail: string) => Promise<void>;
  verifyEmail: (token: string, tokenHash?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [pendingMfaUserId, setPendingMfaUserId] = useState<string | null>(null);
  const [pendingMfaEmail, setPendingMfaEmail] = useState<string | null>(null);
  const [pendingMfaIsAdmin, setPendingMfaIsAdmin] = useState(false);
  const navigate = useNavigate();

  // Refresh authentication state from Supabase
  const refreshAuth = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Session error:', sessionError);
        setLoading(false);
        return;
      }
      
      if (session) {
        // Session exists: set minimal user immediately (no network), then fetch profile.
        setUser((prev) => ({
          id: session.user.id,
          name: prev?.name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'User',
          email: session.user.email || '',
          user_type: prev?.user_type || 'attendee',
          created_at: prev?.created_at || session.user.created_at || new Date().toISOString(),
          bio: prev?.bio,
          profile_picture: prev?.profile_picture,
          avatar_url: prev?.avatar_url,
          full_name: prev?.full_name,
          username: prev?.username,
          preferences: prev?.preferences,
        }));

        // Fetch profile data to determine admin status before unblocking UI
        try {
          const [profileResult, adminResult] = await Promise.all([
            supabase
              .rpc('get_my_profile')
              .select('id, full_name, username, avatar_url, bio, created_at, account_status, account_status_reason')
              .single(),
            supabase.rpc('is_admin'),
          ]);
          let { data: profile, error: profileError } = profileResult;
          const profileIsAdmin = adminResult.data === true;

          if (profileError && isUndefinedColumnError(profileError, 'account_status')) {
            ({ data: profile, error: profileError } = await supabase
              .rpc('get_my_profile')
              .select('id, full_name, username, avatar_url, bio, created_at')
              .single());
          }

          // PGRST116 = no rows; treat as "profile missing"
          if (profileError && profileError.code !== 'PGRST116') {
            console.warn('Profile fetch error:', profileError);
            // Continue with minimal user data
          } else if (!profile) {
            // Best-effort profile creation
            const { error: createError } = await supabase
              .from('profiles')
              .insert({
                id: session.user.id,
                full_name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'User',
                username: session.user.email?.split('@')[0] || 'user',
              });

            if (createError) {
              console.warn('Profile creation failed:', createError);
            } else {
              // Profile created, set admin status to false (new user)
              setIsAdmin(false);
            }
          } else {
            const acct =
              'account_status' in profile && profile.account_status != null
                ? profile.account_status
                : 'active';
            if (acct === 'deactivated' && !profileIsAdmin) {
              const ok =
                typeof window !== 'undefined' &&
                window.confirm(
                  'This account is deactivated. Reactivate to continue using WYA? Your username is still reserved.',
                );
              if (!ok) {
                await supabase.auth.signOut();
                setUser(null);
                setIsAdmin(false);
                setLoading(false);
                return;
              }
              const { error: reactivateErr } = await supabase.rpc('reactivate_own_account');
              if (reactivateErr) {
                await supabase.auth.signOut();
                setUser(null);
                setIsAdmin(false);
                toast.error(reactivateErr.message || 'Could not reactivate account');
                setLoading(false);
                return;
              }
              toast.success('Account reactivated');
            } else if (acct !== 'active' && !profileIsAdmin) {
              await supabase.auth.signOut();
              setUser(null);
              setIsAdmin(false);
              toast.error(
                acct === 'suspended'
                  ? 'Your account has been suspended. Contact support if you believe this is a mistake.'
                  : acct === 'banned'
                    ? 'Your account access has been revoked.'
                    : 'This account is no longer available.'
              );
              setLoading(false);
              return;
            }

            // Profile exists, update user and admin status
            const userType: User['user_type'] = profileIsAdmin ? 'admin' : 'attendee';

            setUser((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                name: profile.full_name || prev.name,
                user_type: userType,
                created_at: profile.created_at || prev.created_at,
                bio: profile.bio ?? prev.bio,
                profile_picture: profile.avatar_url ?? prev.profile_picture,
                avatar_url: profile.avatar_url ?? prev.avatar_url,
                full_name: profile.full_name ?? prev.full_name,
                username: profile.username ?? prev.username,
              };
            });

            setIsAdmin(profileIsAdmin);
          }
        } catch (err) {
          console.warn('Profile fetch failed:', err);
          // Continue with minimal user data, assume not admin
          setIsAdmin(false);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    } catch (error) {
      console.error('Error refreshing auth:', error);
      setUser(null);
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  };

  // Track if user is new (for welcome messages)
  const [isNewUser, setIsNewUser] = useState(false);
  const [lastLoginTime, setLastLoginTime] = useState<string | null>(null);

  // Set up auth state listener
  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id);
        if (event === 'PASSWORD_RECOVERY' && typeof window !== 'undefined') {
          const path = window.location.pathname;
          if (!path.startsWith(RESET_PASSWORD_PATH) && !path.startsWith('/auth/')) {
            navigate(RESET_PASSWORD_PATH, { replace: true });
          }
        }
        if (session) {
          // Check if this is a new user (SIGNED_UP event)
          if (event === 'SIGNED_UP') {
            setIsNewUser(true);
          } else if (event === 'SIGNED_IN') {
            setIsNewUser(false);
            // Apply stashed signup photo as soon as we have a session (confirm or login).
            void import('@/lib/pending-signup-avatar')
              .then(({ flushPendingSignupAvatar }) =>
                flushPendingSignupAvatar(session.user.id, session.user.email ?? undefined)
              )
              .then((flushed) => {
                if (!flushed?.publicUrl) return;
                setUser((prev) =>
                  prev
                    ? {
                        ...prev,
                        avatar_url: flushed.publicUrl,
                        profile_picture: flushed.publicUrl,
                        ...(flushed.displayName
                          ? { full_name: flushed.displayName, name: flushed.displayName }
                          : {}),
                      }
                    : prev
                );
              })
              .catch((err) => console.warn('Failed to flush pending signup avatar:', err));

            // Check last login time (non-blocking - run in background)
            supabase
              .rpc('get_my_profile')
              .select('last_login')
              .single()
              .then(
                ({ data: profile }) => {
                  setLastLoginTime(profile?.last_login || null);
                },
                (err) => console.warn('Failed to fetch last_login:', err)
              );
            
            // Update last login time (non-blocking)
            supabase
              .from('profiles')
              .update({ last_login: new Date().toISOString() })
              .eq('id', session.user.id)
              .then(
                () => {},
                (err) => console.warn('Failed to update last_login:', err)
              );
          }

          // Don't fetch profile here to avoid deadlock
          // Just update basic user data
          setUser({
            id: session.user.id,
            name: session.user.user_metadata?.name || '',
            email: session.user.email || '',
            user_type: 'attendee', // Default, will be updated in refreshAuth
            created_at: session.user.created_at || new Date().toISOString(),
            full_name: session.user.user_metadata?.full_name || '',
            username: session.user.email?.split('@')[0] || ''
          });
          
          // Defer profile fetch with setTimeout to avoid deadlock
          // Don't await - let it run in background
          setTimeout(() => {
            refreshAuth().catch(err => {
              console.warn('Background refreshAuth failed:', err);
            });
          }, 100);
        } else {
          setUser(null);
          setIsAdmin(false);
          setIsNewUser(false);
          setLastLoginTime(null);
        }
      }
    );

    // THEN check for existing session
    refreshAuth();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const finishLoginNavigation = async (opts: {
    userId: string;
    email: string;
    isAdminUser: boolean;
  }) => {
    try {
      const { flushPendingSignupAvatar } = await import('@/lib/pending-signup-avatar');
      const flushed = await flushPendingSignupAvatar(opts.userId, opts.email);
      if (flushed?.publicUrl) {
        setUser((prev) =>
          prev
            ? {
                ...prev,
                avatar_url: flushed.publicUrl,
                profile_picture: flushed.publicUrl,
                ...(flushed.displayName
                  ? { full_name: flushed.displayName, name: flushed.displayName }
                  : {}),
              }
            : prev
        );
      }
    } catch (err) {
      console.warn('Failed to flush pending signup avatar on login:', err);
    }

    if (opts.isAdminUser && !isLocalDevHost()) {
      window.location.assign(adminConsoleUrl('/admin'));
      return;
    }
    const postLoginPath = opts.isAdminUser ? '/admin' : getPostLoginPath();
    navigate(postLoginPath);

    Promise.resolve(supabase.rpc('get_my_profile').select('full_name, last_login').single())
      .then(({ data: profile }) => {
        const userName = profile?.full_name || opts.email.split('@')[0];
        const isReturningUser = !!profile?.last_login;

        if (isReturningUser) {
          onboardingNotifications.sendWelcomeBackNotification(opts.userId, userName).catch((err) => {
            console.warn('Welcome back notification failed:', err);
          });
        } else {
          onboardingNotifications.sendWelcomeNotification(opts.userId, userName).catch((err) => {
            console.warn('Welcome notification failed:', err);
          });
          setTimeout(() => {
            onboardingNotifications.initializeOnboarding(opts.userId, userName).catch((err) => {
              console.warn('Onboarding initialization failed:', err);
            });
          }, 1000);
        }

        toast.success(`Welcome back, ${userName}! 👋`);
      })
      .catch((err) => {
        console.warn('Profile fetch failed, showing generic welcome:', err);
        toast.success('Welcome back! 👋');
      });

    setTimeout(() => {
      if (window.location.pathname === '/login') {
        window.location.href = postLoginPath;
      }
    }, 300);
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      
      if (error) throw error;

      const [lockResult, adminResult] = await Promise.all([
        supabase.rpc('get_my_profile').select('account_status, username').maybeSingle(),
        supabase.rpc('is_admin'),
      ]);
      let { data: lockProfile, error: lockErr } = lockResult;
      const isAdminUser = adminResult.data === true;

      if (lockErr && isUndefinedColumnError(lockErr, 'account_status')) {
        ({ data: lockProfile, error: lockErr } = await supabase
          .rpc('get_my_profile')
          .select('username')
          .maybeSingle());
        if (lockProfile) {
          lockProfile = { ...lockProfile, account_status: 'active' as const };
        }
      }

      if (!lockErr && lockProfile) {
        const acct =
          'account_status' in lockProfile && lockProfile.account_status != null
            ? lockProfile.account_status
            : 'active';
        if (acct === 'deactivated' && !isAdminUser) {
          const ok =
            typeof window !== 'undefined' &&
            window.confirm(
              'This account is deactivated. Reactivate to continue using WYA? Your username is still reserved.',
            );
          if (!ok) {
            await supabase.auth.signOut();
            throw new Error('Account is deactivated');
          }
          const { error: reactivateErr } = await supabase.rpc('reactivate_own_account');
          if (reactivateErr) {
            await supabase.auth.signOut();
            throw new Error(reactivateErr.message || 'Could not reactivate account');
          }
          toast.success('Account reactivated');
        } else if (acct !== 'active' && !isAdminUser) {
          await supabase.auth.signOut();
          const msg =
            acct === 'suspended'
              ? 'Your account has been suspended. Contact support if you believe this is a mistake.'
              : acct === 'banned'
                ? 'Your account access has been revoked.'
                : 'This account is no longer available.';
          toast.error(msg);
          throw new Error(msg);
        }
      }

      const { needsMfaChallenge } = await import('@/lib/mfa-service');
      if (await needsMfaChallenge()) {
        setPendingMfaUserId(data.user.id);
        setPendingMfaEmail(email);
        setPendingMfaIsAdmin(isAdminUser);
        setMfaRequired(true);
        return;
      }

      await finishLoginNavigation({
        userId: data.user.id,
        email,
        isAdminUser,
      });
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error(error.message || 'Login failed');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const completeMfaLogin = async () => {
    if (!pendingMfaUserId || !pendingMfaEmail) {
      throw new Error('No pending MFA login');
    }
    setLoading(true);
    try {
      const userId = pendingMfaUserId;
      const email = pendingMfaEmail;
      const isAdminUser = pendingMfaIsAdmin;
      setMfaRequired(false);
      setPendingMfaUserId(null);
      setPendingMfaEmail(null);
      setPendingMfaIsAdmin(false);
      await finishLoginNavigation({ userId, email, isAdminUser });
    } finally {
      setLoading(false);
    }
  };

  const cancelMfaLogin = async () => {
    setMfaRequired(false);
    setPendingMfaUserId(null);
    setPendingMfaEmail(null);
    setPendingMfaIsAdmin(false);
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
  };

  const adminLogin = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const { data: adminFlag } = await supabase.rpc('is_admin');

      if (adminFlag !== true) {
        await supabase.auth.signOut();
        throw new Error('Unauthorized: Admin access required');
      }

      setIsAdmin(true);
      toast.success('Admin login successful!');
      if (!isLocalDevHost() && window.location.origin !== getAdminSiteOrigin()) {
        window.location.assign(adminConsoleUrl('/admin'));
      } else {
        navigate('/admin');
      }
    } catch (error: any) {
      console.error('Admin login error:', error);
      toast.error(error.message || 'Admin login failed');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (
    email: string,
    password: string,
    name: string,
    consents: AttendeeSignupConsents,
    options?: { avatarFile?: File; displayName?: string }
  ) => {
    setLoading(true);
    try {
      const now = new Date().toISOString();
      const displayName = options?.displayName?.trim() || name;
      // Create user with Supabase auth
      // The database trigger (handle_new_user) will automatically create the profile
      const emailRedirectTo = `${window.location.origin}/auth/callback`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: displayName,
            username: email.split('@')[0],
            phone: consents.phone?.trim() || undefined,
            date_of_birth: consents.dateOfBirth,
            terms_version_accepted: ATTENDEE_TERMS_VERSION,
            terms_accepted_at: now,
            privacy_version_accepted: PRIVACY_POLICY_VERSION,
            privacy_accepted_at: now,
            marketing_consent: consents.marketingOptIn,
            ...(consents.marketingOptIn ? { marketing_consent_at: now } : {}),
            location_consent: consents.locationOptIn,
            ...(consents.locationOptIn ? { location_consent_at: now } : {}),
            location: consents.location?.trim() || undefined,
            latitude: consents.latitude ?? undefined,
            longitude: consents.longitude ?? undefined,
            organizer_content_sharing_opt_in: consents.organizerSharingOptIn,
            media_consent: consents.mediaRecordingPromotionalConsent,
            media_consent_at: now,
            media_consent_version: MEDIA_CONSENT_VERSION,
          }
        }
      });
      
      if (error) throw error;
      
      // Profile is automatically created by database trigger (handle_new_user)
      // Avatar requires auth storage RLS — upload now if session exists, else stash for email confirm
      // (IndexedDB on this origin; emailRedirectTo keeps confirm on the same origin).
      if (data.user && options?.avatarFile) {
        const { stashPendingSignupAvatar } = await import('@/lib/pending-signup-avatar');
        if (data.session) {
          try {
            const { storageService } = await import('@/lib/storage-service');
            const uploaded = await storageService.uploadAvatar(options.avatarFile, data.user.id);
            const { error: avatarUpdateError } = await supabase
              .from('profiles')
              .update({
                avatar_url: uploaded.publicUrl,
                ...(options.displayName?.trim()
                  ? { full_name: options.displayName.trim() }
                  : {}),
              })
              .eq('id', data.user.id);
            if (avatarUpdateError) throw avatarUpdateError;
          } catch (avatarErr) {
            console.warn('Immediate avatar upload failed; stashing for later:', avatarErr);
            await stashPendingSignupAvatar(
              data.user.id,
              options.avatarFile,
              options.displayName,
              email
            );
          }
        } else {
          await stashPendingSignupAvatar(
            data.user.id,
            options.avatarFile,
            options.displayName,
            email
          );
        }
      }

      // Send welcome notification (will be sent after email confirmation)
      if (data.user) {
        const userName = displayName || email.split('@')[0];
        // Store flag to send welcome notification after email confirmation
        localStorage.setItem('pending_welcome', JSON.stringify({
          userId: data.user.id,
          userName: userName
        }));
      }
      
      // Redirect to email confirmation pending page
      navigate('/email-confirmation-pending', { 
        state: { email: email } 
      });
      
      toast.success('Account created! Please check your email for verification.');
      
      return;
    } catch (error: any) {
      console.error('Signup error:', error);
      toast.error(error.message || 'Signup failed');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setIsAdmin(false);
      setMfaRequired(false);
      setPendingMfaUserId(null);
      setPendingMfaEmail(null);
      setPendingMfaIsAdmin(false);
      toast.success('Logged out successfully');
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to log out');
    }
  };
  
  const updateUser = async (userData: Partial<User>) => {
    if (!user) {
      throw new Error('No user logged in');
    }
    
    try {
      const updates = {
        full_name: userData.name,
        avatar_url: userData.profile_picture,
        bio: userData.bio,
        updated_at: new Date().toISOString()
      };
      
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);
        
      if (error) throw error;
      
      // Update local user state
      setUser({ ...user, ...userData });
      toast.success('Profile updated successfully');
    } catch (error: any) {
      console.error('Error updating user:', error);
      toast.error(error.message || 'Error updating profile');
      throw error;
    }
  };

  const forgotPassword = async (email: string) => {
    setLoading(true);
    try {
      markPendingWebRecovery();
      const redirectTo = getAllowedPasswordResetRedirectUrl();
      const rateLimitedUrl = getRequestPasswordResetUrl();
      if (rateLimitedUrl) {
        const res = await fetch(rateLimitedUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), redirectTo }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data?.error ?? (res.status === 429 ? 'Too many attempts. Try again in an hour.' : 'Failed to send reset email.');
          toast.error(msg);
          return;
        }
        toast.success('If an account exists, you will receive a reset link.');
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) throw error;
      toast.success('Password reset email sent! Check your inbox.');
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error('Unknown error');
      console.error('Forgot password error:', err.message);
      toast.error('Failed to send password reset email. Please try again.');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (token: string, newPassword: string) => {
    setLoading(true);
    try {
      // Supabase handles token verification automatically when user clicks the reset link
      // We just need to update the password
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
      
      toast.success('Password reset successfully!');
    } catch (error: any) {
      console.error('Reset password error:', error);
      toast.error(error.message || 'Failed to reset password');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const sendMagicLink = async (email: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        }
      });
      
      if (error) throw error;
      
      toast.success('Magic link sent! Check your email.');
    } catch (error: any) {
      console.error('Send magic link error:', error);
      toast.error(error.message || 'Failed to send magic link');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const changeEmail = async (newEmail: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      });
      
      if (error) throw error;
      
      toast.success('Verification email sent to your new email address');
    } catch (error: any) {
      console.error('Change email error:', error);
      toast.error(error.message || 'Failed to change email');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async (token: string, tokenHash?: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash || token,
        type: 'email'
      });
      
      if (error) throw error;
      
      if (!data.user) {
        throw new Error('Email verification failed');
      }
      
      toast.success('Email verified successfully');
      await refreshAuth();
    } catch (error: any) {
      console.error('Verify email error:', error);
      toast.error(error.message || 'Failed to verify email');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    login,
    signup,
    adminLogin,
    logout,
    loading,
    isAuthenticated: !!user && !mfaRequired,
    isAdmin,
    mfaRequired,
    completeMfaLogin,
    cancelMfaLogin,
    updateUser,
    refreshAuth,
    forgotPassword,
    resetPassword,
    sendMagicLink,
    changeEmail,
    verifyEmail,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
