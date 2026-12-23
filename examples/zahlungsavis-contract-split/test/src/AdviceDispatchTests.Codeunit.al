codeunit 50150 "CPA Advice Dispatch Tests"
{
    Subtype = Test;

    var
        Assert: Codeunit Assert;
        LibraryPurchase: Codeunit "Library - Purchase";
        Dispatch: Codeunit "CPA Advice Dispatch";
        Errors: Codeunit "CPA Advice Errors";

    [Test]
    procedure ReleaseSendsOnceOverChannel()
    var
        PaymentAdvice: Record "CPA Payment Advice";
        ChannelMock: Codeunit "CPA Advice Channel Mock";
    begin
        // [SCENARIO ZAV-52391-02] An accepted send goes out exactly once and sets Sent
        // [GIVEN] An open advice and a channel that accepts
        CreateOpenAdvice(PaymentAdvice);
        ChannelMock.SetAccept();

        // [WHEN] The advice is released over that channel
        Dispatch.Release(PaymentAdvice, ChannelMock);

        // [THEN] The channel got this advice exactly once and the status is Sent
        Assert.AreEqual(1, ChannelMock.CallCount(), 'Sends');
        Assert.AreEqual(PaymentAdvice."Entry No.", ChannelMock.LastAdviceEntryNo(), 'Advice sent');
        PaymentAdvice.Get(PaymentAdvice."Entry No.");
        Assert.AreEqual(PaymentAdvice.Status::Sent, PaymentAdvice.Status, 'Status');
    end;

    [Test]
    procedure FailedSendStoresChannelError()
    var
        PaymentAdvice: Record "CPA Payment Advice";
        ChannelMock: Codeunit "CPA Advice Channel Mock";
    begin
        // [SCENARIO ZAV-54611-01] A refused send stores Send Failed and the channel's text, without an error
        // [GIVEN] An open advice and a channel that refuses with a text
        CreateOpenAdvice(PaymentAdvice);
        ChannelMock.SetRefuse('Portal nicht erreichbar');

        // [WHEN] The advice is released (no asserterror: a refusal must not raise an error)
        Dispatch.Release(PaymentAdvice, ChannelMock);

        // [THEN] Status and send error are stored
        PaymentAdvice.Get(PaymentAdvice."Entry No.");
        Assert.AreEqual(PaymentAdvice.Status::"Send Failed", PaymentAdvice.Status, 'Status');
        Assert.AreEqual('Portal nicht erreichbar', PaymentAdvice."Send Error", 'Send Error');
    end;

    [Test]
    procedure UnknownChannelStopsRelease()
    var
        Vendor: Record Vendor;
        PaymentAdvice: Record "CPA Payment Advice";
        UnknownChannel: Enum "CPA Advice Channel";
    begin
        // [SCENARIO ZAV-54611-02] A channel that no longer exists stops the release with the contract error
        // [GIVEN] A vendor whose channel value has no implementation any more (e.g. its extension was uninstalled)
        CreateOpenAdvice(PaymentAdvice);
        Vendor.Get(PaymentAdvice."Vendor No.");
        UnknownChannel := 99;
        Vendor."CPA Advice Channel" := UnknownChannel;
        Vendor.Modify();

        // [WHEN] The advice is released over the vendor's channel
        asserterror Dispatch.Release(PaymentAdvice);

        // [THEN] The contract error is raised and the advice stays open
        Assert.ExpectedError(Errors.NoValidChannel(Vendor."No."));
        PaymentAdvice.Get(PaymentAdvice."Entry No.");
        Assert.AreEqual(PaymentAdvice.Status::Open, PaymentAdvice.Status, 'Status');
    end;

    local procedure CreateOpenAdvice(var PaymentAdvice: Record "CPA Payment Advice")
    var
        Vendor: Record Vendor;
    begin
        LibraryPurchase.CreateVendor(Vendor);
        PaymentAdvice.Init();
        PaymentAdvice."Vendor No." := Vendor."No.";
        PaymentAdvice.Amount := 100;
        PaymentAdvice.Status := PaymentAdvice.Status::Open;
        PaymentAdvice.Insert(true);
    end;
}
