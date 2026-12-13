interface "CPA IAdvice Channel"
{
    /// <summary>
    /// Sends the payment advice to the vendor over this channel.
    /// Returns true when the channel accepted the advice.
    /// Returns false and sets ErrorText when the channel refuses it; a refusal never raises an error.
    /// </summary>
    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
}
