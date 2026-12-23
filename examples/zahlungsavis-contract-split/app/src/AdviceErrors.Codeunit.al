codeunit 50106 "CPA Advice Errors"
{
    var
        NoValidChannelErr: Label 'Für Kreditor %1 ist kein gültiger Versandkanal hinterlegt.', Comment = '%1 = Vendor No.';

    procedure NoValidChannel(VendorNo: Code[20]): Text
    begin
        exit(StrSubstNo(NoValidChannelErr, VendorNo));
    end;
}
