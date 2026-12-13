enum 50104 "CPA Advice Channel" implements "CPA IAdvice Channel"
{
    Extensible = true;
    DefaultImplementation = "CPA IAdvice Channel" = "CPA Email Advice Channel";
    UnknownValueImplementation = "CPA IAdvice Channel" = "CPA Unknown Advice Channel";

    value(0; Email)
    {
        Caption = 'E-Mail';
        Implementation = "CPA IAdvice Channel" = "CPA Email Advice Channel";
    }
    value(1; "Bank Portal")
    {
        Caption = 'Bank Portal';
        Implementation = "CPA IAdvice Channel" = "CPA Bank Portal Channel";
    }
}
