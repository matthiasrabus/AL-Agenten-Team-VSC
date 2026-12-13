table 50110 "CPA Advice Setup"
{
    Caption = 'Payment Advice Setup';
    DataClassification = CustomerContent;

    fields
    {
        field(1; "Primary Key"; Code[10]) { Caption = 'Primary Key'; }
        field(2; "Bank Portal URL"; Text[250])
        {
            Caption = 'Bank Portal URL';
            ExtendedDatatype = URL;
        }
    }

    keys
    {
        key(PK; "Primary Key") { Clustered = true; }
    }
}
