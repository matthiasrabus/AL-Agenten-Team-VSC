tableextension 50103 "CPA Vendor" extends Vendor
{
    fields
    {
        field(50100; "CPA Remittance E-Mail"; Text[80])
        {
            Caption = 'Remittance E-Mail';
            DataClassification = CustomerContent;
            ExtendedDatatype = EMail;
        }
        field(50101; "CPA Advice Channel"; Enum "CPA Advice Channel")
        {
            Caption = 'Advice Channel';
            DataClassification = CustomerContent;
        }
    }
}
