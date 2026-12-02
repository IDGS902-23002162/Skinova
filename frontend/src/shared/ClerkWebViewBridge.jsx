import { useAuth } from '@clerk/react';
import { useEffect } from 'react';

export default function ClerkWebViewBridge() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    const requestToken = async () => {
      const bridge = window.SkinovaClerk;
      if (!bridge?.postMessage) return;

      if (!isLoaded || !isSignedIn) {
        bridge.postMessage(JSON.stringify({ type: 'signed_out' }));
        return;
      }

      try {
        const token = await getToken({ skipCache: true });
        bridge.postMessage(JSON.stringify(
          token ? { type: 'token', token } : { type: 'token_unavailable' }
        ));
      } catch {
        bridge.postMessage(JSON.stringify({ type: 'token_unavailable' }));
      }
    };

    window.addEventListener('skinova:request-clerk-token', requestToken);
    window.SkinovaClerk?.postMessage?.(
      JSON.stringify({ type: 'bridge_ready' })
    );

    return () => {
      window.removeEventListener('skinova:request-clerk-token', requestToken);
    };
  }, [getToken, isLoaded, isSignedIn]);

  return null;
}
