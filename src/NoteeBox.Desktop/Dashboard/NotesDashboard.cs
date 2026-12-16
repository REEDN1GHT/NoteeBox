using System.Diagnostics;
using System.Net;
using System.Security.Cryptography;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Dashboard;

/// <summary>Serves the notes dashboard only on this computer and only for this app session.</summary>
internal sealed class NotesDashboard(NotesStore store, ILogger<NotesDashboard> log, BoardStore boardStore) : IAsyncDisposable
{
    private readonly SemaphoreSlim _lifecycle = new(1, 1);
    private WebApplication? _server;
    private Uri? _address;
    private bool _disposed;

    public async Task OpenAsync(string language)
    {
        var address = await StartAsync().ConfigureAwait(false);
        var page = new UriBuilder(address) { Query = "lang=" + Uri.EscapeDataString(language) }.Uri;
        Process.Start(new ProcessStartInfo(page.AbsoluteUri) { UseShellExecute = true })?.Dispose();
    }

    internal async Task<Uri> StartAsync()
    {
        await _lifecycle.WaitAsync().ConfigureAwait(false);
        try
        {
            ObjectDisposedException.ThrowIf(_disposed, this);
            if (_address is { } existing)
                return existing;

            var prefix = new PathString("/" + Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(24)));
            var app = BuildServer(prefix);
            try
            {
                await app.StartAsync().ConfigureAwait(false);
                var server = app.Services.GetRequiredService<IServer>();
                var origin = new Uri(server.Features.Get<IServerAddressesFeature>()!.Addresses.Single());
                _server = app;
                _address = new Uri(origin, prefix.Value + "/");
                return _address;
            }
            catch
            {
                await app.DisposeAsync().ConfigureAwait(false);
                throw;
            }
        }
        finally
        {
            _lifecycle.Release();
        }
    }

    private WebApplication BuildServer(PathString prefix)
    {
        var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions
        {
            ContentRootPath = AppContext.BaseDirectory,
            EnvironmentName = "Production"
        });
        // The dashboard binds a single loopback port. Ignore configured endpoints from the host environment.
        builder.Configuration.Sources.Clear();
        // Request paths contain the session secret. Keep them out of the application's logs.
        builder.Logging.ClearProviders();
        builder.WebHost.UseKestrel(options =>
        {
            options.AddServerHeader = false;
            options.Listen(IPAddress.Loopback, 0);
            // JSON can encode one UTF-16 code unit as six bytes.
            options.Limits.MaxRequestBodySize = 128 * 1024;
        });
        builder.Services.ConfigureHttpJsonOptions(options =>
            options.SerializerOptions.TypeInfoResolverChain.Insert(0, NotesDashboardJsonContext.Default));

        var app = builder.Build();
        app.Use(async (context, next) =>
        {
            var request = context.Request;
            var response = context.Response;
            response.Headers.CacheControl = "no-store";
            response.Headers["Referrer-Policy"] = "no-referrer";
            response.Headers.XContentTypeOptions = "nosniff";
            response.Headers.ContentSecurityPolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

            var host = $"127.0.0.1:{context.Connection.LocalPort}";
            if (!string.Equals(request.Host.Value, host, StringComparison.Ordinal))
            {
                response.StatusCode = StatusCodes.Status400BadRequest;
                return;
            }
            if (!request.Path.StartsWithSegments(prefix, StringComparison.Ordinal, out var remaining))
            {
                response.StatusCode = StatusCodes.Status404NotFound;
                return;
            }
            if (!remaining.HasValue && HttpMethods.IsGet(request.Method))
            {
                response.Redirect(prefix.ToUriComponent() + "/" + request.QueryString.ToUriComponent());
                return;
            }
            if (!HttpMethods.IsGet(request.Method) &&
                (!string.Equals(request.Headers["X-Notes-Request"], "1", StringComparison.Ordinal)
                 || (request.Headers.TryGetValue("Origin", out var origin)
                     && !string.Equals(origin, "http://" + host, StringComparison.Ordinal))))
            {
                response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }

            if (HttpMethods.IsPut(request.Method) && remaining.StartsWithSegments("/api/boards") &&
                context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } limit)
            {
                limit.MaxRequestBodySize = 3 * 1024 * 1024;
            }

            await next(context);
        });

        var routes = app.MapGroup(prefix.Value!);
        routes.MapGet("/", () => DashboardPage());
        routes.MapGet("/mark-light.svg", () => Asset("mark-light.svg", "image/svg+xml"));
        routes.MapGet("/mark-dark.svg", () => Asset("mark-dark.svg", "image/svg+xml"));
        routes.MapGet("/style.css", () => Asset("style.css", "text/css; charset=utf-8"));
        routes.MapGet("/app.js", () => Asset("app.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board.css", () => Asset("board.css", "text/css; charset=utf-8"));
        routes.MapGet("/board.js", () => Asset("board.js", "text/javascript; charset=utf-8"));
        var api = routes.MapGroup("/api");
        MapNotesApi(api);
        api.MapGet("/boards", () => ReadOrChange(() => Results.Json(boardStore.List()), "boards"));
        api.MapPost("/boards", (BoardDetails input) => ReadOrChange(() => Results.Json(boardStore.Create(input)), "board"));
        api.MapGet("/boards/{id}", (string id) => ReadOrChange(() => Results.Json(boardStore.Get(id)), "board"));
        api.MapPatch("/boards/{id}", (string id, BoardDetails input) =>
            ReadOrChange(() => Results.Json(boardStore.UpdateDetails(id, input)), "board"));
        api.MapPut("/boards/{id}", (string id, BoardEdit input) =>
            ReadOrChange(() => Results.Json(boardStore.Save(id, input)), "board"));
        api.MapDelete("/boards/{id}", (string id, long revision) => ReadOrChange(() =>
        {
            boardStore.Delete(id, revision);
            return Results.NoContent();
        }, "board"));
        return app;
    }

    private void MapNotesApi(RouteGroupBuilder api)
    {
        api.MapGet("/notes", () => ReadOrChange(() => Results.Json(store.GetSnapshot())));
        api.MapPost("/spaces", (SpaceInput input) => ReadOrChange(() => Results.Json(store.AddSpace(input.Name ?? ""))));
        api.MapPut("/spaces/{id:guid}", (Guid id, SpaceInput input) => ReadOrChange(() => Results.Json(store.RenameSpace(id, input.Name ?? ""))));
        api.MapDelete("/spaces/{id:guid}", (Guid id, [Microsoft.AspNetCore.Mvc.FromBody] SpaceRemovalInput input) =>
            ReadOrChange(() => Results.Json(store.DeleteSpace(id, input.Revision, input.DeleteNotes,
                input.DestinationId, input.NewSpaceName))));
        api.MapPost("/notes", (NoteInput input) => ReadOrChange(() => Results.Json(
            store.AddNote(input.SpaceId, input.Text ?? "", input.ScheduledAt, input.ReminderAt, input.ReminderMuted ?? false))));
        api.MapPut("/notes/{id:guid}", (Guid id, NoteInput input) => ReadOrChange(() => Results.Json(
            store.UpdateNote(id, input.SpaceId, input.Text ?? "", input.ScheduledAt, input.ReminderAt, input.ExpectedUpdatedAt, input.ReminderMuted))));
        api.MapPatch("/notes/{id:guid}", (Guid id, NoteStateInput input) => ReadOrChange(() => Results.Json(
            store.SetNoteState(id, input.ExpectedUpdatedAt, input.IsRead, input.ReminderMuted))));
        api.MapDelete("/notes/{id:guid}", (Guid id, DateTimeOffset expectedUpdatedAt) => ReadOrChange(() =>
        {
            store.DeleteNote(id, expectedUpdatedAt);
            return Results.NoContent();
        }));
    }

    private static IResult DashboardPage()
    {
        using var stream = OpenAsset("index.html");
        if (stream is null)
            return Results.NotFound();
        using var reader = new StreamReader(stream);
        var html = reader.ReadToEnd().Replace("{{productName}}", WebUtility.HtmlEncode(Product.DisplayName), StringComparison.Ordinal);
        return Results.Content(html, "text/html; charset=utf-8");
    }

    private static Stream? OpenAsset(string name) =>
        typeof(NotesDashboard).Assembly.GetManifestResourceStream($"NoteeBox.Desktop.DashboardWeb.{name}");

    private static IResult Asset(string name, string contentType) =>
        OpenAsset(name) is { } stream ? Results.Stream(stream, contentType) : Results.NotFound();

    private IResult ReadOrChange(Func<IResult> action, string area = "notes store")
    {
        try { return action(); }
        catch (ArgumentException ex) { return Error(ex.Message, StatusCodes.Status400BadRequest); }
        catch (KeyNotFoundException ex) { return Error(ex.Message, StatusCodes.Status404NotFound); }
        catch (InvalidOperationException ex) { return Error(ex.Message, StatusCodes.Status409Conflict); }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            log.LogWarning(ex, "Could not access the {Area}", area);
            return Error($"Could not access the {area}.", StatusCodes.Status500InternalServerError);
        }
    }

    private static IResult Error(string message, int statusCode) => Results.Json(new NotesApiError(message), statusCode: statusCode);

    public async ValueTask DisposeAsync()
    {
        await _lifecycle.WaitAsync().ConfigureAwait(false);
        try
        {
            _disposed = true;
            if (_server is not { } server)
                return;
            _server = null;
            _address = null;
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(2));
            try { await server.StopAsync(timeout.Token).ConfigureAwait(false); }
            finally { await server.DisposeAsync().ConfigureAwait(false); }
        }
        finally
        {
            _lifecycle.Release();
        }
    }
}

internal sealed record SpaceInput(string? Name);
internal sealed record SpaceRemovalInput(Guid Revision, bool DeleteNotes, Guid? DestinationId, string? NewSpaceName);
internal sealed record NoteInput(Guid SpaceId, string? Text, DateTimeOffset? ScheduledAt, DateTimeOffset? ReminderAt,
    DateTimeOffset? ExpectedUpdatedAt, bool? ReminderMuted);
internal sealed record NoteStateInput([property: JsonRequired] DateTimeOffset ExpectedUpdatedAt, bool? IsRead, bool? ReminderMuted);
internal sealed record NotesApiError(string Error);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(NotesSnapshot))]
[JsonSerializable(typeof(BoardDetails))]
[JsonSerializable(typeof(BoardSummary))]
[JsonSerializable(typeof(BoardSummary[]))]
[JsonSerializable(typeof(NoteSpace))]
[JsonSerializable(typeof(NoteItem))]
[JsonSerializable(typeof(SpaceInput))]
[JsonSerializable(typeof(NoteInput))]
[JsonSerializable(typeof(NoteStateInput))]
[JsonSerializable(typeof(SpaceRemovalInput))]
[JsonSerializable(typeof(NotesApiError))]
[JsonSerializable(typeof(BoardSnapshot))]
[JsonSerializable(typeof(BoardEdit))]
internal sealed partial class NotesDashboardJsonContext : JsonSerializerContext;
