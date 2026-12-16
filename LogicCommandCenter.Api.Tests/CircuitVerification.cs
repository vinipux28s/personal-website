using Limiter.Core;
using LogicCommandCenter.Api.Services;
using System.Net;
using System.IO.Pipelines;
using System.Text;

internal static class CircuitVerification
{
    private sealed class Origin(Func<HttpResponseMessage> respond) : HttpMessageHandler
    {
        public int Calls { get; private set; }
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            Calls++;
            return Task.FromResult(respond());
        }
    }

    private static HttpClient Client(Origin origin, CircuitBreaker breaker) =>
        new(new AssistantCircuitHandler(breaker, TimeSpan.FromSeconds(2)) { InnerHandler = origin })
        { BaseAddress = new Uri("https://example.test/") };

    public static async Task RunAsync()
    {
        var policy = new CircuitOptions { MinimumCalls = 1, WindowSize = 1 };
        var gate = new CircuitBreaker(policy);
        var origin = new Origin(() => new HttpResponseMessage(HttpStatusCode.BadGateway));
        using var failing = Client(origin, gate);
        using var first = await failing.GetAsync("/");
        try
        {
            using var unexpected = await failing.GetAsync("/");
            throw new Exception("Open circuit forwarded another request");
        }
        catch (AssistantException ex) when (ex.StatusCode == 503 && origin.Calls == 1) { }

        var streamGate = new CircuitBreaker(policy);
        var pipe = new Pipe();
        using var streaming = Client(new Origin(() => new HttpResponseMessage
            { Content = new StreamContent(pipe.Reader.AsStream()) }), streamGate);
        var pending = streaming.GetAsync("/", HttpCompletionOption.ResponseHeadersRead);
        if (pending.IsCompleted) throw new Exception("Headers alone completed the probe");
        await pipe.Writer.WriteAsync(Encoding.UTF8.GetBytes("data: hello"));
        using var response = await pending.WaitAsync(TimeSpan.FromSeconds(3));
        await pipe.Writer.WriteAsync(Encoding.UTF8.GetBytes("\n\n"));
        await pipe.Writer.CompleteAsync();
        if (await response.Content.ReadAsStringAsync() != "data: hello\n\n")
            throw new Exception("First content bytes lost or duplicated");

        var stalled = new Pipe();
        using var cancelling = Client(new Origin(() => new HttpResponseMessage
            { Content = new StreamContent(stalled.Reader.AsStream()) }), streamGate);
        using var cancel = new CancellationTokenSource();
        var request = cancelling.GetAsync("/", cancel.Token);
        cancel.Cancel();
        try { await request; throw new Exception("Cancellation ignored"); }
        catch (OperationCanceledException) when (cancel.IsCancellationRequested) { }
        await stalled.Writer.CompleteAsync();
        if (streamGate.State != CircuitState.Closed) throw new Exception("Caller cancellation counted as failure");
    }
}
