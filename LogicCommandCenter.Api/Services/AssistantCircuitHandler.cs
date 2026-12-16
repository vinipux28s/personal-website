using System.Diagnostics;
using System.IO.Pipelines;
using Limiter.Core;

namespace LogicCommandCenter.Api.Services;

public sealed class AssistantCircuitHandler(CircuitBreaker breaker, TimeSpan firstByteTimeout) : DelegatingHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(token);
        deadline.CancelAfter(firstByteTimeout);
        if (!breaker.TryEnter(out var permit))
            throw new AssistantException("server_error", "Assistant provider temporarily unavailable.", 503);

        var start = Stopwatch.GetTimestamp();
        HttpResponseMessage? response = null;
        try
        {
            response = await base.SendAsync(request, deadline.Token);
            // Headers can arrive well before the first token. Peek without consuming
            // any bytes and let the existing SSE/JSON reader drain the same pipe.
            var content = response.Content;
            var pipe = PipeReader.Create(await content.ReadAsStreamAsync(deadline.Token));
            try
            {
                var first = await pipe.ReadAsync(deadline.Token);
                pipe.AdvanceTo(first.Buffer.Start);
                deadline.Token.ThrowIfCancellationRequested();
                response.Content = new ReplayContent(pipe.AsStream(), content);
            }
            catch
            {
                await pipe.CompleteAsync();
                throw;
            }
        }
        catch (Exception ex)
        {
            response?.Dispose();
            if (token.IsCancellationRequested)
            {
                breaker.Abandon(permit);
                token.ThrowIfCancellationRequested();
            }
            breaker.Complete(permit, true, Stopwatch.GetElapsedTime(start));
            if (ex is OperationCanceledException)
                throw new AssistantException("server_error", "Assistant provider timed out.", 504, ex);
            throw;
        }

        // Credentials, throttling and rejected models should not open a shared circuit.
        if ((int)response.StatusCode is >= 400 and < 500) breaker.Abandon(permit);
        else breaker.Complete(permit, (int)response.StatusCode >= 500, Stopwatch.GetElapsedTime(start));
        return response;
    }

    private sealed class ReplayContent : StreamContent
    {
        private readonly HttpContent original;

        public ReplayContent(Stream stream, HttpContent original) : base(stream)
        {
            this.original = original;
            foreach (var header in original.Headers)
                Headers.TryAddWithoutValidation(header.Key, header.Value);
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) original.Dispose();
            base.Dispose(disposing);
        }
    }
}
