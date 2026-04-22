public class Contract : IAccessPolicy
{
    [PolicyParam(Required = true, Description = "Role required for XRP transaction signing.")]
    public string Role { get; set; }

    [PolicyParam(Required = true, Description = "Resource identifier for role check.")]
    public string Resource { get; set; }

    public PolicyDecision ValidateData(DataContext ctx)
    {
        if (string.IsNullOrWhiteSpace(Role))
            return PolicyDecision.Deny("Role is missing.");

        if (ctx == null || ctx.Data == null || ctx.Data.Length == 0)
            return PolicyDecision.Deny("Transaction data is empty.");

        if (ctx.Data.Length < 30)
            return PolicyDecision.Deny("Transaction data too short to be a valid XRP transaction.");

        if (ctx.Data.Length > 65536)
            return PolicyDecision.Deny("Transaction data exceeds maximum size.");

        return PolicyDecision.Allow();
    }

    public PolicyDecision ValidateApprovers(ApproversContext ctx)
    {
        var approvers = DokenDto.WrapAll(ctx.Dokens);
        return Decision
            .Require(approvers != null && approvers.Count > 0, "No approver dokens provided")
            .RequireAnyWithRole(approvers, Resource, Role);
    }

    public PolicyDecision ValidateExecutor(ExecutorContext ctx)
    {
        var executor = new DokenDto(ctx.Doken);
        return Decision
            .RequireNotExpired(executor)
            .RequireRole(executor, Resource, Role);
    }
}
