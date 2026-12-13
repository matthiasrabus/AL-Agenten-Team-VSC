interface "CPA Advice Sender"
{
    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; EMail: Text[80])
}
