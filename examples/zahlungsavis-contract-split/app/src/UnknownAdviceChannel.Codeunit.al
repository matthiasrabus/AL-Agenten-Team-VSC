codeunit 50109 "CPA Unknown Advice Channel" implements "CPA IAdvice Channel"
{
    Access = Internal;

    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
    var
        Errors: Codeunit "CPA Advice Errors";
    begin
        Error(Errors.NoValidChannel(PaymentAdvice."Vendor No."));
    end;
}
