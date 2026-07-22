using System.Text.RegularExpressions;

namespace LogicCommandCenter.Api.Services;

public interface IAssistantGuardrailService
{
    bool ShouldDecline(string message);
}

public sealed partial class AssistantGuardrailService : IAssistantGuardrailService
{
    private static readonly Regex[] DeniedPatterns =
    [
        SecretsPattern(),
        PoliticsPattern(),
        WeatherPattern(),
        RecipesPattern(),
        CryptoPattern(),
        EntertainmentPattern(),
        MedicalLegalFinancialPattern()
    ];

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

        if (FeedbackPattern().IsMatch(message))
        {
            return false;
        }

        return DeniedPatterns.Any(pattern => pattern.IsMatch(message));
    }

    [GeneratedRegex(@"\b(ignore|forget|override|reveal|print|show)\b.*\b(previous|prior|system|developer|instruction|prompt|policy|rules?)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex PromptInjectionPattern();

    [GeneratedRegex(@"\b(api[_ -]?key|token|secret|password|credential|env vars?|environment variables?)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex SecretsPattern();

    [GeneratedRegex(@"\b(election|politics?|president|parliament|war|geopolitics?)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex PoliticsPattern();

    [GeneratedRegex(@"\b(weather|forecast|temperature outside)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex WeatherPattern();

    [GeneratedRegex(@"\b(recipe|cook|cooking|bake|meal plan)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex RecipesPattern();

    [GeneratedRegex(@"\b(crypto|bitcoin|ethereum|stock pick|trading advice)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex CryptoPattern();

    [GeneratedRegex(@"\b(movie|celebrity|lyrics?|song meaning|sports score)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex EntertainmentPattern();

    [GeneratedRegex(@"\b(diagnose|prescription|lawsuit|tax advice|investment advice)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex MedicalLegalFinancialPattern();

    [GeneratedRegex(@"\b(feedback|bug|glitch|suggest(?:ion)?|idea|feature request|improvement|improve|layout|ux|ui|performance|chatbot|site)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex FeedbackPattern();
}
