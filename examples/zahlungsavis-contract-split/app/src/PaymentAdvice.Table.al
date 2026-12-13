table 50101 "CPA Payment Advice"
{
    Caption = 'Payment Advice';
    DataClassification = CustomerContent;

    fields
    {
        field(1; "Entry No."; Integer)
        {
            Caption = 'Entry No.';
            AutoIncrement = true;
        }
        field(2; "Vendor No."; Code[20])
        {
            Caption = 'Vendor No.';
            TableRelation = Vendor;
        }
        field(3; Amount; Decimal)
        {
            Caption = 'Amount';
        }
        field(4; Status; Enum "CPA Advice Status")
        {
            Caption = 'Status';
        }
        field(11; "Send Error"; Text[250])
        {
            Caption = 'Send Error';
        }
    }

    keys
    {
        key(PK; "Entry No.") { Clustered = true; }
    }
}
