codeunit 50151 "CPA Advice Channel Mock" implements "CPA IAdvice Channel"
{
    var
        Accept: Boolean;
        RefusalText: Text;
        Calls: Integer;
        LastEntryNo: Integer;

    procedure SetAccept()
    begin
        Accept := true;
        RefusalText := '';
    end;

    procedure SetRefuse(NewRefusalText: Text)
    begin
        Accept := false;
        RefusalText := NewRefusalText;
    end;

    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
    begin
        Calls += 1;
        LastEntryNo := PaymentAdvice."Entry No.";
        if not Accept then
            ErrorText := RefusalText;
        exit(Accept);
    end;

    procedure CallCount(): Integer
    begin
        exit(Calls);
    end;

    procedure LastAdviceEntryNo(): Integer
    begin
        exit(LastEntryNo);
    end;
}
