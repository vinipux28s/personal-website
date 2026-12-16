namespace LogicCommandCenter.Api.Services;

// Keep frequently requested facts available even when search returns no matches.
// Only handle complete, standalone questions here. Longer or mixed questions
// and questions with attachments still go through contextual retrieval.
internal static class RecruiterInformation
{
    private const string Email = "viniwell2807@gmail.com";
    private const string Pronunciation = "An approximate English pronunciation is **oh-lek-SAHN-dr vee-nee-CHEN-koh**. Stress SAHN and CHEN.";
    private const string Compensation = "Oleksandr is open to discussing market-aligned compensation based on the role, scope and hours. You can send a range or job description to " + Email + ".";
    private const string Location = "Oleksandr is based in Burgas, Bulgaria, in the EU. His time zone is Europe/Sofia (UTC+2 in winter, UTC+3 in summer).";
    private const string Flexibility = "He’s open to remote work worldwide and to hybrid or on-site work in Burgas. To discuss relocation, email " + Email + ".";
    private const string Eligibility = "Oleksandr is based in Burgas, Bulgaria. His work authorization and sponsorship requirements for a particular country haven’t been published. Please confirm them with him at " + Email + ".";
    private const string Availability = "Oleksandr is looking for full-stack or systems engineering roles. He expects to graduate from VSCPI in 2027. For internship, part-time or full-time hours and a start date, please contact him at " + Email + ".";

    private const string BulgarianGreeting = "Здравей! Какво те интересува — проектите на Олександр, опитът му или как да се свържеш с него?";
    private const string GermanGreeting = "Hallo! Möchtest du mehr über Oleksandrs Projekte und Berufserfahrung erfahren oder ihn kontaktieren?";
    private const string UkrainianGreeting = "Привіт! Що тебе цікавить — проєкти Олександра, його досвід чи як із ним зв’язатися?";
    private const string RussianGreeting = "Привет! Что тебя интересует — проекты Александра, его опыт или как с ним связаться?";

    public const string Context = Pronunciation + "\n" + Compensation + "\n" + Location + "\n" + Flexibility + "\n" + Eligibility + "\n" + Availability;

    public static string? Answer(string question, string? locale)
    {
        var normalized = question.Trim().TrimEnd('?', '.', '!').TrimEnd().ToLowerInvariant().Replace('’', '\'');
        return normalized switch
        {
            "hi" or "hey" or "hello" or "hello there" or "hi there" or "👋" or "hi vini" or "hi vini jr" => locale switch
            {
                "bg" => BulgarianGreeting,
                "de" => GermanGreeting,
                "uk" => UkrainianGreeting,
                "ru" => RussianGreeting,
                _ => "Hi! Want to explore Oleksandr’s projects, his work experience, or how to get in touch?"
            },
            "здравей" or "здрасти" or "здравейте" => BulgarianGreeting,
            "hallo" or "guten tag" => GermanGreeting,
            "привіт" or "вітаю" => UkrainianGreeting,
            "привет" or "здравствуйте" => RussianGreeting,
            "how do i pronounce your name" or "how do you pronounce your name" or
            "how do i pronounce his name" or "how do you pronounce his name" or
            "how do i pronounce oleksandr vinichenko" or "how do you pronounce oleksandr vinichenko" or
            "how do i pronounce oleksandr's name" or "how do you pronounce oleksandr's name" => Pronunciation,
            "what is your expected salary range" or "what's your expected salary range" or
            "what are your salary expectations" or "what are his salary expectations" or
            "what is your expected salary" or "what is his expected salary range" or
            "what is oleksandr's expected salary range" or "what is your salary range" or
            "what are your compensation expectations" => Compensation,
            "where are you based" or "where is he based" or "where is oleksandr based" or
            "what is your time zone" or "what time zone are you in" => Location,
            "are you open to remote work" or "are you willing to relocate" or
            "are you open to relocation" => Location + " " + Flexibility,
            "are you authorized to work in the eu" or "are you authorised to work in the eu" or
            "do you need visa sponsorship" or "what is your work authorization" => Eligibility,
            "are you available full time" or "are you available full-time" or
            "are you available part-time" or "are you available for internships" or
            "when can you start" or "what is your availability" => Availability,
            _ => null
        };
    }
}
