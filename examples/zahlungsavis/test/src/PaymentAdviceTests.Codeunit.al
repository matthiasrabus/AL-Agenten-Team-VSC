codeunit 50150 "CPA Payment Advice Tests"
{
    Subtype = Test;

    var
        Assert: Codeunit Assert;
        LibraryPurchase: Codeunit "Library - Purchase";
        LibraryERM: Codeunit "Library - ERM";
        AdviceMgt: Codeunit "CPA Payment Advice Mgt.";

    [Test]
    procedure RejectAdviceWithoutBankAccount()
    var
        Vendor: Record Vendor;
        GenJnlLine: Record "Gen. Journal Line";
        PaymentAdvice: Record "CPA Payment Advice";
    begin
        // [SCENARIO ZAV-54428-01] No advice for a vendor without bank account
        // [GIVEN] A vendor without bank account and a payment journal line
        LibraryPurchase.CreateVendor(Vendor);
        CreatePaymentLine(GenJnlLine, Vendor."No.", WorkDate());

        // [WHEN] The advice is created
        asserterror AdviceMgt.CreateFromJournalLine(GenJnlLine, PaymentAdvice);

        // [THEN] The contract error is raised and no advice exists
        Assert.ExpectedError(StrSubstNo('Für Kreditor %1 ist kein Bankkonto hinterlegt.', Vendor."No."));
        PaymentAdvice.SetRange("Vendor No.", Vendor."No.");
        Assert.RecordIsEmpty(PaymentAdvice);
    end;

    [Test]
    procedure CreateAdviceWithBankAccount()
    var
        Vendor: Record Vendor;
        GenJnlLine: Record "Gen. Journal Line";
        PaymentAdvice: Record "CPA Payment Advice";
    begin
        // [SCENARIO ZAV-54428-01] A vendor with bank account gets exactly one advice
        CreateVendorWithBankAccount(Vendor);
        CreatePaymentLine(GenJnlLine, Vendor."No.", WorkDate());

        AdviceMgt.CreateFromJournalLine(GenJnlLine, PaymentAdvice);

        PaymentAdvice.SetRange("Vendor No.", Vendor."No.");
        Assert.RecordCount(PaymentAdvice, 1);
    end;

    [Test]
    procedure AdviceStoresPostingDate()
    var
        Vendor: Record Vendor;
        GenJnlLine: Record "Gen. Journal Line";
        PaymentAdvice: Record "CPA Payment Advice";
    begin
        // [SCENARIO ZAV-54428-02] The advice stores the posting date of the journal line
        CreateVendorWithBankAccount(Vendor);
        CreatePaymentLine(GenJnlLine, Vendor."No.", DMY2Date(15, 12, 2026));

        AdviceMgt.CreateFromJournalLine(GenJnlLine, PaymentAdvice);

        Assert.AreEqual(DMY2Date(15, 12, 2026), PaymentAdvice."Posting Date", 'Posting Date');
    end;

    [Test]
    procedure ReleaseWithoutAddressSetsPrintRequired()
    var
        PaymentAdvice: Record "CPA Payment Advice";
        SenderMock: Codeunit "CPA Advice Sender Mock";
    begin
        // [SCENARIO ZAV-52391-02] Without remittance address: status Print Required, no e-mail
        CreateReleasableAdvice(PaymentAdvice, '');

        AdviceMgt.Release(PaymentAdvice, SenderMock);

        Assert.AreEqual(PaymentAdvice.Status::"Print Required", PaymentAdvice.Status, 'Status');
        Assert.AreEqual(0, SenderMock.SentCount(), 'E-mails sent');
    end;

    [Test]
    procedure ReleaseWithAddressSendsOneMail()
    var
        PaymentAdvice: Record "CPA Payment Advice";
        SenderMock: Codeunit "CPA Advice Sender Mock";
    begin
        // [SCENARIO ZAV-52391-02] With remittance address: exactly one e-mail to that address
        CreateReleasableAdvice(PaymentAdvice, 'ap@vendor.example');

        AdviceMgt.Release(PaymentAdvice, SenderMock);

        Assert.AreEqual(1, SenderMock.SentCount(), 'E-mails sent');
        Assert.AreEqual('ap@vendor.example', SenderMock.LastAddress(), 'Address');
        Assert.AreNotEqual(PaymentAdvice.Status::"Print Required", PaymentAdvice.Status, 'Status');
    end;

    local procedure CreateVendorWithBankAccount(var Vendor: Record Vendor)
    var
        VendorBankAccount: Record "Vendor Bank Account";
    begin
        LibraryPurchase.CreateVendor(Vendor);
        LibraryPurchase.CreateVendorBankAccount(VendorBankAccount, Vendor."No.");
    end;

    local procedure CreatePaymentLine(var GenJnlLine: Record "Gen. Journal Line"; VendorNo: Code[20]; PostingDate: Date)
    var
        GenJnlBatch: Record "Gen. Journal Batch";
    begin
        LibraryERM.SelectGenJnlBatch(GenJnlBatch);
        LibraryERM.CreateGeneralJnlLine(GenJnlLine, GenJnlBatch."Journal Template Name", GenJnlBatch.Name,
            GenJnlLine."Document Type"::Payment, GenJnlLine."Account Type"::Vendor, VendorNo, 100);
        GenJnlLine.Validate("Posting Date", PostingDate);
        GenJnlLine.Modify(true);
    end;

    local procedure CreateReleasableAdvice(var PaymentAdvice: Record "CPA Payment Advice"; RemittanceEMail: Text[80])
    var
        Vendor: Record Vendor;
    begin
        LibraryPurchase.CreateVendor(Vendor);
        Vendor."CPA Remittance E-Mail" := RemittanceEMail;
        Vendor.Modify();
        PaymentAdvice.Init();
        PaymentAdvice."Vendor No." := Vendor."No.";
        PaymentAdvice.Insert(true);
    end;
}
