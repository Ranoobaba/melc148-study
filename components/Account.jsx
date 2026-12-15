'use client';

import { ClerkProvider, SignIn, useAuth, useClerk, useUser } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import { accountsEnabled, basePath, clerkPublishableKey, syncEnabled } from '@/lib/config';
import { attachAccount, detachAccount, useSyncStatus } from '@/lib/progress';
import { createRemote } from '@/lib/remote';

const appearance = {
  variables: {
    colorPrimary: 'var(--cobalt)',
    colorPrimaryForeground: 'var(--on-cobalt)',
    colorBackground: 'var(--surface)',
    colorForeground: 'var(--ink)',
    colorMutedForeground: 'var(--ink-soft)',
    colorNeutral: 'var(--ink)',
    colorInput: 'var(--glaze)',
    colorInputForeground: 'var(--ink)',
    colorBorder: 'var(--line)',
    colorDanger: 'var(--bole)',
    colorSuccess: 'var(--emerald)',
    fontFamily: 'var(--font-body), system-ui, sans-serif',
    borderRadius: '10px',
  },
};

const SYNC_TEXT = {
  saved: syncEnabled ? 'Progress saved' : 'Saved on this device',
  saving: 'Saving',
  offline: 'Offline, will save when back online',
};

export default function Account({ children }) {
  if (!accountsEnabled) return children;
  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      appearance={appearance}
      afterSignOutUrl={`${basePath}/`}
      signInFallbackRedirectUrl={`${basePath}/`}
      signUpFallbackRedirectUrl={`${basePath}/`}
    >
      <Gate>{children}</Gate>
    </ClerkProvider>
  );
}

function Gate({ children }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const tokenRef = useRef(getToken);
  const [readyFor, setReadyFor] = useState(null);

  useEffect(() => {
    tokenRef.current = getToken;
  }, [getToken]);

  useEffect(() => {
    if (!isSignedIn || !userId) return;
    let live = true;
    const remote = syncEnabled ? createRemote(userId, () => tokenRef.current()) : null;
    attachAccount(userId, remote).then(() => {
      if (live) setReadyFor(userId);
    });
    return () => {
      live = false;
      detachAccount();
      setReadyFor(null);
    };
  }, [isSignedIn, userId]);

  if (!isLoaded) return <Splash text="Loading" />;
  if (!isSignedIn) return <SignInScreen />;
  if (readyFor !== userId) return <Splash text="Loading your progress" />;
  return (
    <>
      <AccountBar />
      {children}
    </>
  );
}

function currentPage() {
  return typeof window === 'undefined' ? `${basePath}/` : window.location.href.split('#')[0];
}

function Splash({ text }) {
  return (
    <main className="page narrow gate">
      <p className="gate-wait" role="status">
        {text}
      </p>
    </main>
  );
}

function SignInScreen() {
  return (
    <main className="page narrow gate">
      <header className="gate-head">
        <h1 className="display">MELC 148 final drill</h1>
        <p>Sign in with your email to save your progress. You will get a 6 digit code, no password needed.</p>
      </header>
      <SignIn routing="hash" withSignUp forceRedirectUrl={currentPage()} signUpForceRedirectUrl={currentPage()} />
    </main>
  );
}

function AccountBar() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const sync = useSyncStatus();
  const email = user?.primaryEmailAddress?.emailAddress;

  return (
    <div className="account-bar">
      <span className={`sync sync-${sync}`} role="status">
        {SYNC_TEXT[sync]}
      </span>
      {email && <span className="account-email">{email}</span>}
      <button type="button" className="linkish" onClick={() => signOut({ redirectUrl: currentPage() })}>
        Sign out
      </button>
    </div>
  );
}
