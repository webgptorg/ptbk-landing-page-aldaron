/** Only verified paid provider invoices are stored in avatar_invoices. Zero totals can be fully discounted. */
export function isUnrefundedAvatarInvoice(invoice: { amount_paid: number; refunded_amount: number }): boolean {
    return invoice.amount_paid > invoice.refunded_amount || (invoice.amount_paid === 0 && invoice.refunded_amount === 0);
}
