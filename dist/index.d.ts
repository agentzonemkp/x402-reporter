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
    amount: number;
    from: string;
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
/**
 * Configure the reporter globally
 */
export declare function configure(config: ReporterConfig): void;
/**
 * Report a payment to AgentZone
 */
export declare function reportPayment(payment: PaymentReport, config?: ReporterConfig): Promise<{
    success: boolean;
    error?: string;
}>;
/**
 * Report multiple payments in batch
 */
export declare function reportBatch(payments: PaymentReport[], config?: ReporterConfig): Promise<{
    success: boolean;
    results: boolean[];
    errors: (string | null)[];
}>;
/**
 * Verify a payment exists on-chain before reporting
 */
export declare function verifyAndReport(payment: PaymentReport, rpcUrl: string, config?: ReporterConfig): Promise<{
    success: boolean;
    error?: string;
}>;
declare const _default: {
    configure: typeof configure;
    reportPayment: typeof reportPayment;
    reportBatch: typeof reportBatch;
    verifyAndReport: typeof verifyAndReport;
};
export default _default;
