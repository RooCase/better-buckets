// Deployment settings. Both are optional; see docs/payments.md.
// Without them, donations still open on Every.org with your total filled in,
// and you confirm by returning to the app (or tapping "I donated it").
window.BB_CONFIG = {
  // Partner Webhook token from https://www.every.org/developer
  webhookToken: "",
  // Base URL of the deployed Cloudflare Worker in /worker, no trailing slash
  workerUrl: ""
};
