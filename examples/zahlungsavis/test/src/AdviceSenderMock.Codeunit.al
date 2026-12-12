codeunit 50151 "CPA Advice Sender Mock" implements "CPA Advice Sender"
{
    var
        Count: Integer;
        Address: Text[80];

    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; EMail: Text[80])
    begin
        Count += 1;
        Address := EMail;
    end;

    procedure SentCount(): Integer
    begin
        exit(Count);
    end;

    procedure LastAddress(): Text[80]
    begin
        exit(Address);
    end;
}
