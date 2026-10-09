using System.Net;
using System.Net.Sockets;

namespace LogicCommandCenter.Api.Services.Blog;

public static class BlogPublishingUrls
{
    public static string ArticleUrl(string baseUrl, string slug)
    {
        if (!Uri.TryCreate(baseUrl.Trim(), UriKind.Absolute, out var uri) || uri.Query.Length > 0 || uri.Fragment.Length > 0 ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            throw new InvalidOperationException("Configure FrontendUrl or Blog:PublicSiteBaseUrl as a valid HTTP or HTTPS website URL.");
        }
        return $"{uri.AbsoluteUri.TrimEnd('/')}/blog/{Uri.EscapeDataString(slug)}";
    }

    public static IReadOnlyList<string> MediaUrls(IReadOnlyList<string> images, string? publicMediaBaseUrl)
    {
        var urls = new List<string>();
        for (var index = 0; index < images.Count; index++)
        {
            var url = images[index];
            Uri.TryCreate(url, UriKind.Absolute, out var uri);
            var uploadPath = uri?.AbsolutePath ?? url;
            if ((uri is null || !IsPublicHttpsUrl(uri)) && uploadPath.StartsWith("/blog-images/", StringComparison.Ordinal) &&
                Uri.TryCreate(publicMediaBaseUrl, UriKind.Absolute, out var mediaBase) && IsPublicHttpsUrl(mediaBase))
            {
                uri = new Uri($"{mediaBase.AbsoluteUri.TrimEnd('/')}{uploadPath}");
            }
            if (uri is null || !IsPublicHttpsUrl(uri))
            {
                throw new InvalidOperationException($"Image {index + 1} cannot be shared: host the uploaded file on a public HTTPS API and set Blog:MediaPublicBaseUrl. Buffer cannot fetch local or private images.");
            }
            urls.Add(uri.AbsoluteUri);
        }
        return urls.Distinct(StringComparer.Ordinal).ToList();
    }

    public static bool IsPublicHttpsUrl(Uri uri)
    {
        if (uri.Scheme != Uri.UriSchemeHttps || uri.IsLoopback || !string.IsNullOrEmpty(uri.UserInfo) ||
            uri.Host.EndsWith(".localhost", StringComparison.OrdinalIgnoreCase) || uri.Host.EndsWith(".local", StringComparison.OrdinalIgnoreCase) ||
            uri.Host.EndsWith(".internal", StringComparison.OrdinalIgnoreCase)) return false;
        if (!IPAddress.TryParse(uri.Host.Trim('[', ']'), out var address)) return uri.Host.Contains('.');
        if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();
        if (IPAddress.IsLoopback(address)) return false;
        var bytes = address.GetAddressBytes();
        if (address.AddressFamily == AddressFamily.InterNetworkV6)
            return !address.IsIPv6LinkLocal && !address.IsIPv6Multicast && bytes[0] != 0 && (bytes[0] & 0xfe) != 0xfc;
        return bytes[0] != 0 && bytes[0] != 10 && bytes[0] != 127 && bytes[0] < 224 &&
            !(bytes[0] == 169 && bytes[1] == 254) && !(bytes[0] == 192 && bytes[1] == 168) &&
            !(bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) && !(bytes[0] == 100 && bytes[1] >= 64 && bytes[1] <= 127);
    }
}
