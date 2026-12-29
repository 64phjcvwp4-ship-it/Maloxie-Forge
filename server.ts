import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';
const GUMROAD_TIMEOUT_MS = 10_000;

interface AllowedProduct {
  id: string;
  label: string;
  isSubscription: boolean;
  maxUses: number;
}

interface GumroadPurchase {
  email?: unknown;
  refunded?: unknown;
  chargebacked?: unknown;
  subscription_failed_at?: unknown;
  subscription_ended_at?: unknown;
  subscription_cancelled_at?: unknown;
}

interface GumroadVerifyResponse {
  success?: unknown;
  uses?: unknown;
  purchase?: GumroadPurchase | null;
  message?: unknown;
}

const ALLOWED_PRODUCTS: readonly AllowedProduct[] = [
  { id: 'IwPWs0_3LFq7ElSfSNe_jg==', label: 'Maloxie Forge', isSubscription: false, maxUses: 3 },
  { id: 'dZWTbmLNHnCwENImfaXOdA==', label: 'All-Access Monthly', isSubscription: true, maxUses: 21 },
];

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  if (ipHits.size > 5_000) {
    for (const [key, list] of ipHits) {
      const fresh = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) ipHits.delete(key);
      else ipHits.set(key, fresh);
    }
  }
  return false;
}

class GumroadUnreachableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GumroadUnreachableError';
  }
}

async function callGumroadVerify(
  productId: string,
  licenseKey: string,
  incrementUsesCount: boolean,
): Promise<GumroadVerifyResponse> {
  const body = new URLSearchParams({
    product_id: productId,
    license_key: licenseKey,
    increment_uses_count: incrementUsesCount ? 'true' : 'false',
  });

  let response: Response;
  try {
    response = await fetch(GUMROAD_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(GUMROAD_TIMEOUT_MS),
    });
  } catch {
    throw new GumroadUnreachableError('Unable to reach Gumroad verification service.');
  }

  if (response.status >= 500) {
    throw new GumroadUnreachableError('Gumroad verification service is temporarily unavailable.');
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      return { success: false };
    }
    throw new GumroadUnreachableError('Invalid response received from Gumroad.');
  }

  if (!data || typeof data !== 'object') {
    return { success: false };
  }
  return data as GumroadVerifyResponse;
}

function evaluatePurchaseForProduct(
  product: AllowedProduct,
  data: GumroadVerifyResponse,
  isActivation: boolean,
): { valid: true; email: string | null } | { valid: false; reason: string } {
  const purchase = data.purchase && typeof data.purchase === 'object' ? data.purchase : {};

  if (purchase.refunded === true) {
    return { valid: false, reason: 'This license key has been refunded and is no longer active.' };
  }
  if (purchase.chargebacked === true) {
    return {
      valid: false,
      reason: 'This license key is disabled due to a payment chargeback.',
    };
  }

  if (product.isSubscription) {
    const failedAt = purchase.subscription_failed_at;
    if (failedAt !== null && failedAt !== undefined && failedAt !== '') {
      return {
        valid: false,
        reason: 'Your subscription payment failed. Please update your billing details on Gumroad.',
      };
    }
    const endedAt = purchase.subscription_ended_at;
    if (endedAt !== null && endedAt !== undefined && endedAt !== '') {
      const endedMs = new Date(String(endedAt)).getTime();
      if (Number.isNaN(endedMs) || endedMs <= Date.now()) {
        return {
          valid: false,
          reason: 'Your subscription has ended. Renew on Gumroad to continue using Maloxie Forge.',
        };
      }
    }
  }

  if (typeof data.uses === 'number') {
    if (isActivation && data.uses >= product.maxUses) {
      return { valid: false, reason: 'Activation limit reached for this license key.' };
    }
    if (!isActivation && data.uses > product.maxUses) {
      return { valid: false, reason: 'Activation limit reached for this license key.' };
    }
  }

  const email = typeof purchase.email === 'string' && purchase.email.trim() ? purchase.email.trim() : null;
  return { valid: true, email };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/verify-license', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        valid: false,
        reason: 'Too many verification attempts. Please wait a minute and try again.',
      });
      return;
    }

    const body = req.body as { licenseKey?: unknown; isActivation?: unknown } | undefined;
    const rawKey = typeof body?.licenseKey === 'string' ? body.licenseKey : '';
    const licenseKey = rawKey.trim();
    const isActivation = body?.isActivation === true;

    if (!licenseKey) {
      res.status(400).json({
        valid: false,
        reason: 'Please enter a valid license key from your Gumroad receipt email.',
      });
      return;
    }

    if (licenseKey.length > 200) {
      res.status(400).json({
        valid: false,
        reason: 'That license key format is invalid.',
      });
      return;
    }

    try {
      let matchedProduct: AllowedProduct | null = null;
      let matchedData: GumroadVerifyResponse | null = null;

      for (const product of ALLOWED_PRODUCTS) {
        const result = await callGumroadVerify(product.id, licenseKey, false);
        if (result.success === true) {
          matchedProduct = product;
          matchedData = result;
          break;
        }
      }

      if (!matchedProduct || !matchedData) {
        res.status(403).json({
          valid: false,
          reason: 'License key not recognized for Maloxie Forge. Please check your Gumroad receipt.',
        });
        return;
      }

      const evaluation = evaluatePurchaseForProduct(matchedProduct, matchedData, isActivation);
      if (!evaluation.valid) {
        res.status(403).json({ valid: false, reason: evaluation.reason });
        return;
      }

      if (isActivation) {
        const incremented = await callGumroadVerify(matchedProduct.id, licenseKey, true);
        if (incremented.success !== true) {
          res.status(403).json({
            valid: false,
            reason: 'Could not activate this license key. Please try again or contact support.',
          });
          return;
        }
      }

      res.status(200).json({
        valid: true,
        planName: matchedProduct.label,
        isSubscription: matchedProduct.isSubscription,
        email: evaluation.email,
      });
    } catch (err) {
      if (err instanceof GumroadUnreachableError) {
        res.status(503).json({
          valid: false,
          reason: 'Could not reach the license server right now. Please check your connection and try again.',
        });
        return;
      }
      res.status(503).json({
        valid: false,
        reason: 'License verification is temporarily unavailable. Please try again shortly.',
      });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maloxie Forge running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Maloxie Forge server:', err);
  process.exit(1);
});
