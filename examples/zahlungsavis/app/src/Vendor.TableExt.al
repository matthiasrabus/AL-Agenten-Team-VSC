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
    }
}
