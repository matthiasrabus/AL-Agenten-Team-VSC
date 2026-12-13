codeunit 50105 "CPA Advice Dispatch"
{
    /// <summary>Releases the advice over the channel set on the vendor.</summary>
    procedure Release(var PaymentAdvice: Record "CPA Payment Advice")
    var
        Vendor: Record Vendor;
        Channel: Interface "CPA IAdvice Channel";
    begin
        Vendor.Get(PaymentAdvice."Vendor No.");
        Channel := Vendor."CPA Advice Channel";
        Release(PaymentAdvice, Channel);
    end;

    /// <summary>Releases the advice over the given channel. Seam for tests and for callers that pick the channel themselves.</summary>
    procedure Release(var PaymentAdvice: Record "CPA Payment Advice"; Channel: Interface "CPA IAdvice Channel")
    var
        ErrorText: Text;
    begin
        if Channel.Send(PaymentAdvice, ErrorText) then begin
            PaymentAdvice.Status := PaymentAdvice.Status::Sent;
            PaymentAdvice."Send Error" := '';
        end else begin
            PaymentAdvice.Status := PaymentAdvice.Status::"Send Failed";
            PaymentAdvice."Send Error" := CopyStr(ErrorText, 1, MaxStrLen(PaymentAdvice."Send Error"));
        end;
        PaymentAdvice.Modify(true);
    end;
}
