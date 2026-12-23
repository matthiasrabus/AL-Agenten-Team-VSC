codeunit 50108 "CPA Bank Portal Channel" implements "CPA IAdvice Channel"
{
    Access = Internal;

    var
        PortalRefusedErr: Label 'Das Bankportal hat das Avis abgelehnt (HTTP %1).', Comment = '%1 = HTTP status code';

    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
    var
        Setup: Record "CPA Advice Setup";
        Client: HttpClient;
        Content: HttpContent;
        Response: HttpResponseMessage;
    begin
        Setup.Get();
        Content.WriteFrom(StrSubstNo('{"vendor":"%1","amount":%2}', PaymentAdvice."Vendor No.", Format(PaymentAdvice.Amount, 0, 9)));
        if not Client.Post(Setup."Bank Portal URL", Content, Response) then begin
            ErrorText := GetLastErrorText();
            exit(false);
        end;
        if not Response.IsSuccessStatusCode() then begin
            ErrorText := StrSubstNo(PortalRefusedErr, Response.HttpStatusCode());
            exit(false);
        end;
        exit(true);
    end;
}
