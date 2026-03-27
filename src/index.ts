/**
 * @agentzone/x402-reporter
 * 
 * Report x402 payments to AgentZone for attribution and reputation tracking.
 * 
 * Usage:
 * ```ts
 * import { reportPayment } from '@agentzone/x402-reporter';
 * 
 * await reportPayment({
 *   agentId: 'your-agent-id',
 *   txHash: '0xabc...',
 *   amount: 1.50,
 *   from: '0x123...',
 *   chain: 'base',
 * });
 * ```
 */

export interface PaymentReport {
  agentId: string;
  txHash: string;
  amount: number; // USDC amount
  from: string; // Payer address
  chain: 'base' | 'arbitrum' | 'ethereum';
  metadata?: {
    service?: string;
    responseTime?: number;
    success?: boolean;
    [key: string]: any;
  };
}

export interface ReporterConfig {
  apiUrl?: string;
  apiKey?: string;
  timeout?: number;
}

const DEFAULT_CONFIG: Required<ReporterConfig> = {
  apiUrl: 'https://agentzone.vercel.app/api/v1/payments/report',
  apiKey: '',
  timeout: 10000,
};

let globalConfig: Required<ReporterConfig> = { ...DEFAULT_CONFIG };

/**
 * Configure the reporter globally
 */
export function configure(config: ReporterConfig) {
  globalConfig = { ...globalConfig, ...config };
}

/**
 * Report a payment to AgentZone
 */
export async function reportPayment(
  payment: PaymentReport,
  config?: ReporterConfig
): Promise<{ success: boolean; error?: string }> {
  const cfg = { ...globalConfig, ...config };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), cfg.timeout);

    const res = await fetch(cfg.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.apiKey && { 'Authorization': `Bearer ${cfg.apiKey}` }),
      },
      body: JSON.stringify({
        agent_id: payment.agentId,
        tx_hash: payment.txHash,
        amount_usdc: payment.amount,
        from_address: payment.from,
        chain: payment.chain,
        metadata: payment.metadata || {},
        timestamp: new Date().toISOString(),
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const error = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${error}` };
    }

    const data = await res.json();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * Report multiple payments in batch
 */
export async function reportBatch(
  payments: PaymentReport[],
  config?: ReporterConfig
): Promise<{ success: boolean; results: boolean[]; errors: (string | null)[] }> {
  const results = await Promise.all(
    payments.map(p => reportPayment(p, config))
  );

  return {
    success: results.every(r => r.success),
    results: results.map(r => r.success),
    errors: results.map(r => r.error || null),
  };
}

/**
 * Verify a payment exists on-chain before reporting
 */
export async function verifyAndReport(
  payment: PaymentReport,
  rpcUrl: string,
  config?: ReporterConfig
): Promise<{ success: boolean; error?: string }> {
  try {
    // Fetch transaction receipt
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getTransactionReceipt',
        params: [payment.txHash],
        id: 1,
      }),
    });

    const data: any = await res.json();
    const receipt = data.result;

    if (!receipt) {
      return { success: false, error: 'Transaction not found' };
    }

    if (receipt.status !== '0x1') {
      return { success: false, error: 'Transaction failed' };
    }

    // Report after verification
    return await reportPayment(payment, config);
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export default {
  configure,
  reportPayment,
  reportBatch,
  verifyAndReport,
};
