namespace LogicCommandCenter.Api.Services;

public sealed class AssistantException : Exception
{
    public AssistantException(string code, string message, int statusCode, Exception? innerException = null)
        : base(message, innerException)
    {
        Code = code;
        StatusCode = statusCode;
    }

    public string Code { get; }
    public int StatusCode { get; }
}
