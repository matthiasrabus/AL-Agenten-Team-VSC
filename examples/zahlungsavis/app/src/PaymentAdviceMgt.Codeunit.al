codeunit 50100 "CPA Payment Advice Mgt."
{
    var
        NoBankAccountErr: Label 'Für Kreditor %1 ist kein Bankkonto hinterlegt.', Comment = '%1 = Vendor No.';

    procedure CreateFromJournalLine(GenJnlLine: Record "Gen. Journal Line"; var PaymentAdvice: Record "CPA Payment Advice")
    var
        VendorBankAccount: Record "Vendor Bank Account";
    begin
        GenJnlLine.TestField("Account Type", GenJnlLine."Account Type"::Vendor);

        VendorBankAccount.SetRange("Vendor No.", GenJnlLine."Account No.");
        if VendorBankAccount.IsEmpty() then
            Error(NoBankAccountErr, GenJnlLine."Account No.");

        PaymentAdvice.Init();
        PaymentAdvice."Vendor No." := GenJnlLine."Account No.";
        PaymentAdvice.Amount := GenJnlLine.Amount;
        PaymentAdvice."Posting Date" := GenJnlLine."Posting Date";
        PaymentAdvice.Insert(true);
    end;

    procedure Release(var PaymentAdvice: Record "CPA Payment Advice"; Sender: Interface "CPA Advice Sender")
    var
        Vendor: Record Vendor;
    begin
        Vendor.Get(PaymentAdvice."Vendor No.");
        if Vendor."CPA Remittance E-Mail" = '' then begin
            PaymentAdvice.Status := PaymentAdvice.Status::"Print Required";
            PaymentAdvice.Modify(true);
            exit;
        end;

        Sender.Send(PaymentAdvice, Vendor."CPA Remittance E-Mail");
        PaymentAdvice.Status := PaymentAdvice.Status::Sent;
        PaymentAdvice.Modify(true);
    end;
}
