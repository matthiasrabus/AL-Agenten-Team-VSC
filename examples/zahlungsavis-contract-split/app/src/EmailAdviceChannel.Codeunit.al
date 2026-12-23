codeunit 50107 "CPA Email Advice Channel" implements "CPA IAdvice Channel"
{
    Access = Internal;

    var
        NoAddressErr: Label 'Für den Kreditor ist keine Avis-Adresse hinterlegt.';
        SubjectTxt: Label 'Zahlungsavis %1', Comment = '%1 = Entry No.';

    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
    var
        Vendor: Record Vendor;
        EmailMessage: Codeunit "Email Message";
        Email: Codeunit Email;
    begin
        Vendor.Get(PaymentAdvice."Vendor No.");
        if Vendor."CPA Remittance E-Mail" = '' then begin
            ErrorText := NoAddressErr;
            exit(false);
        end;
        EmailMessage.Create(Vendor."CPA Remittance E-Mail", StrSubstNo(SubjectTxt, PaymentAdvice."Entry No."), Format(PaymentAdvice.Amount));
        if not Email.Send(EmailMessage) then begin
            ErrorText := GetLastErrorText();
            exit(false);
        end;
        exit(true);
    end;
}
