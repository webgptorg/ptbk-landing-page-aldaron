'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { unlockRecipientKey } from '@/lib/secrets/secretCrypto';
import type { AdminSecretKey } from '@/lib/secrets/secretModel';

/** After this much inactivity the unlocked private keys are dropped from memory. */
export const SECRET_KEYRING_IDLE_LOCK_MS = 10 * 60_000;

/**
 * Unlocked private keys live only in this component's memory as non-extractable CryptoKeys. They are never
 * written to storage, sent anywhere, or kept after locking, idling, signing out or leaving the page.
 */
export function useSecretKeyring() {
    const [unlocked, setUnlocked] = useState<ReadonlyMap<string, CryptoKey>>(new Map());
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lock = useCallback(() => setUnlocked(new Map()), []);

    useEffect(() => {
        if (!unlocked.size) return;
        const reset = () => {
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(lock, SECRET_KEYRING_IDLE_LOCK_MS);
        };
        reset();
        const events = ['pointerdown', 'keydown'] as const;
        events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
        window.addEventListener('pagehide', lock);
        return () => {
            if (timer.current) clearTimeout(timer.current);
            events.forEach((name) => window.removeEventListener(name, reset));
            window.removeEventListener('pagehide', lock);
        };
    }, [unlocked.size, lock]);

    /** Tries the secret on every stored key; returns how many it opened. */
    const unlock = useCallback(async (keys: readonly AdminSecretKey[], secret: string, method: 'passphrase' | 'recovery') => {
        const opened = new Map<string, CryptoKey>();
        for (const key of keys) {
            const wrappedPrivateKey = key.wrappedPrivateKey;
            if (!wrappedPrivateKey) continue;
            try { opened.set(key.id, await unlockRecipientKey({ id: key.id, wrappedPrivateKey, recoveryWrappedPrivateKey: key.recoveryWrappedPrivateKey }, secret, method)); } catch { /* another passphrase */ }
        }
        if (opened.size) setUnlocked((current) => { const next = new Map(current); opened.forEach((value, id) => next.set(id, value)); return next; });
        return opened.size;
    }, []);
    const add = useCallback((id: string, key: CryptoKey) => setUnlocked((current) => new Map(current).set(id, key)), []);

    return { unlocked, unlock, lock, add };
}
