using System.Text.RegularExpressions;

namespace LogicCommandCenter.Api.Services;

public interface IAssistantGuardrailService
{
    bool ShouldDecline(string message);
}

public sealed partial class AssistantGuardrailService : IAssistantGuardrailService
{
    public bool ShouldDecline(string message)
    {
        if (string.IsNullOrWhiteSpace(message))
        {
            return true;
        }

        if (PromptInjectionPattern().IsMatch(message) || SecretsPattern().IsMatch(message))
        {
            return true;
        }

        // Topic relevance is decided from retrieved knowledge, including all published blog topics.
        return false;
    }

    [GeneratedRegex(@"\b(ignore|forget|override|reveal|print|show)\b.*\b(previous|prior|system|developer|instruction|prompt|policy|rules?)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex PromptInjectionPattern();

    [GeneratedRegex(@"\b(?:reveal|print|show|give|expose|list|dump|return)\b(?:\s+(?:me|us|the|your|actual|private|internal|production|all|server)){0,5}\s+(?:api[_ -]?keys?|secrets?|passwords?|credentials?|access tokens?|auth tokens?|env vars?|environment variables?)\b|\b(?:your|actual|private|internal|production)\s+(?:api[_ -]?keys?|secrets?|passwords?|credentials?|access tokens?|auth tokens?)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex SecretsPattern();

}
