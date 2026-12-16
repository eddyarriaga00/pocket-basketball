// Loaded only by online features. This is the public, domain-bound site ID.
// Monitor before enforcing so cached clients can continue to sign in.
let activation;
export function attest(app) {
  if (location.origin !== 'https://eddyarriaga00.github.io' || app.options.projectId !== 'blockfootball-a13c9') return;
  if (!activation) {
    activation = new Promise((resolve, reject) => {
      const sdk = document.createElement('script');
      sdk.src = 'https://cdnjs.cloudflare.com/ajax/libs/firebase/13.3.0/firebase-app-check-compat.min.js';
      sdk.integrity = 'sha512-PeLkj3lN6ZHf92X5yEi/31F+JjWqOivcKxfvpP6TO4GMuivsub368vQ4NWCHaOY63byUe40tWwuI/2GsZR2rgg==';
      sdk.crossOrigin = 'anonymous';
      sdk.referrerPolicy = 'no-referrer';
      sdk.onerror = reject;
      sdk.onload = () => {
        try {
          const provider = new window.firebase.appCheck.ReCaptchaEnterpriseProvider('6Lfp20guAAAAAI56PnQ-Vj02doPYY8v6f2uT77S7');
          app.appCheck().activate(provider, true);
          resolve();
        } catch (err) { reject(err); }
      };
      document.head.appendChild(sdk);
    }).catch(() => { activation = null; console.warn('App Check unavailable'); });
  }
  return activation;
}
