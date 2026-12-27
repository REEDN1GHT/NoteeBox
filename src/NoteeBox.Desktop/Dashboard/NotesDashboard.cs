using System.Diagnostics;
using System.Net;
using System.Security.Cryptography;
using System.Text.Json;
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
using NoteeBox.Desktop.Notes;
using NoteeBox.Desktop.Updates;

namespace NoteeBox.Desktop.Dashboard;

/// <summary>Serves the notes dashboard only on this computer and only for this app session.</summary>
internal sealed class NotesDashboard(NotesStore store, ILogger<NotesDashboard> log, BoardStore boardStore,
    Func<UpdateStatus> updateStatus, Func<Task<UpdateStatus>> checkUpdates, Action openUpdates) : IAsyncDisposable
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

            if (HttpMethods.IsPost(request.Method) && remaining == "/api/boards/import")
            {
                const int max = 12 * 1024 * 1024;
                if (request.ContentLength > max) { response.StatusCode = StatusCodes.Status413PayloadTooLarge; return; }
                if (context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } upload) upload.MaxRequestBodySize = max;
            }
            if (HttpMethods.IsPut(request.Method) && remaining.StartsWithSegments("/api/boards") &&
                context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } limit)
            {
                limit.MaxRequestBodySize = 12 * 1024 * 1024;
            }

            await next(context);
        });

        var routes = app.MapGroup(prefix.Value!);
        routes.MapGet("/", () => DashboardPage());
        routes.MapGet("/mark-light.svg", () => Asset("mark-light.svg", "image/svg+xml"));
        routes.MapGet("/mark-dark.svg", () => Asset("mark-dark.svg", "image/svg+xml"));
        routes.MapGet("/style.css", () => Asset("style.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-backup.js", () => Asset("board-backup.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-kanban.js", () => Asset("board-kanban.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-kanban.css", () => Asset("board-kanban.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-diagrams.js", () => Asset("board-diagrams.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-diagrams.css", () => Asset("board-diagrams.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-task-views.js", () => Asset("board-task-views.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-task-views.css", () => Asset("board-task-views.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-layer-panel.js", () => Asset("board-layer-panel.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-layer-panel.css", () => Asset("board-layer-panel.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-export.js", () => Asset("board-export.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-document.js", () => Asset("board-document.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-panels.js", () => Asset("board-panels.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-workspaces.js", () => Asset("board-workspaces.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-camera-tools.js", () => Asset("board-camera-tools.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-camera-tools.css", () => Asset("board-camera-tools.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-ink-recognition.js", () => Asset("board-ink-recognition.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-shape-style.js", () => Asset("board-shape-style.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-shape-style.css", () => Asset("board-shape-style.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-local-tools.js", () => Asset("board-local-tools.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-local-tools.css", () => Asset("board-local-tools.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-symbols.js", () => Asset("board-symbols.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-symbols.css", () => Asset("board-symbols.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-text-style.js", () => Asset("board-text-style.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-text-style.css", () => Asset("board-text-style.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-connector-tools.js", () => Asset("board-connector-tools.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-connector-tools.css", () => Asset("board-connector-tools.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-code-tools.js", () => Asset("board-code-tools.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-code-tools.css", () => Asset("board-code-tools.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-image-tools.js", () => Asset("board-image-tools.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-image-tools.css", () => Asset("board-image-tools.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-templates.js", () => Asset("board-templates.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-templates.css", () => Asset("board-templates.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-docs.js", () => Asset("board-docs.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-docs.css", () => Asset("board-docs.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-tables.js", () => Asset("board-tables.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-tables.css", () => Asset("board-tables.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-charts.js", () => Asset("board-charts.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-charts.css", () => Asset("board-charts.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-panels.css", () => Asset("board-panels.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-workspaces.css", () => Asset("board-workspaces.css", "text/css; charset=utf-8"));
        routes.MapGet("/graph.js", () => Asset("graph.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/notes.js", () => Asset("notes.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/notes.css", () => Asset("notes.css", "text/css; charset=utf-8"));
        routes.MapGet("/app.js", () => Asset("app.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board.css", () => Asset("board.css", "text/css; charset=utf-8"));
        routes.MapGet("/board.js", () => Asset("board.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-geometry.css", () => Asset("board-geometry.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-geometry.js", () => Asset("board-geometry.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-menu.css", () => Asset("board-menu.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-menu.js", () => Asset("board-menu.js", "text/javascript; charset=utf-8"));
        routes.MapGet("/board-navigation.css", () => Asset("board-navigation.css", "text/css; charset=utf-8"));
        routes.MapGet("/board-navigation.js", () => Asset("board-navigation.js", "text/javascript; charset=utf-8"));
        var api = routes.MapGroup("/api");
        MapNotesApi(api);
        api.MapGet("/updates", () => Results.Json(updateStatus()));
        // POST routes inherit the session prefix, loopback host, request-header and origin guards.
        // Opening the native window never checks, downloads, or installs on its own.
        api.MapPost("/updates/check", async () => Results.Json(await checkUpdates()));
        api.MapPost("/updates/open", () => { openUpdates(); return Results.NoContent(); });
        api.MapGet("/boards", () => ReadOrChange(() => Results.Json(boardStore.List()), "boards"));
        api.MapPost("/boards", (BoardDetails input) => ReadOrChange(() => Results.Json(boardStore.Create(input)), "board"));
        api.MapGet("/boards/{id}/backup", (string id) => ReadOrChange(() => Results.Json(boardStore.Export(id)), "board backup"));
        api.MapPost("/boards/import", async (HttpRequest request) =>
        {
            if (!request.HasJsonContentType()) return Results.StatusCode(StatusCodes.Status415UnsupportedMediaType);
            try
            {
                var backup = await JsonSerializer.DeserializeAsync(request.Body, BoardBackupJsonContext.Default.BoardBackup, request.HttpContext.RequestAborted);
                if (backup is null) return Error("A board backup is required.", 400);
                return ReadOrChange(() => Results.Json(boardStore.Import(backup)), "board import");
            }
            catch (JsonException) { return Error("Invalid board backup JSON.", 400); }
        });
        api.MapGet("/boards/{id}", (string id) => ReadOrChange(() => Results.Json(boardStore.Get(id)), "board"));
        api.MapGet("/boards/{id}/view", (string id) => ReadOrChange(() => Results.Json(boardStore.GetView(id)), "board view"));
        api.MapPut("/boards/{id}/view", (string id, BoardView view) => ReadOrChange(() =>
        {
            boardStore.SaveView(id, view);
            return Results.NoContent();
        }, "board view"));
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
        api.MapPost("/markdown/format", (FormatRequest input) =>
            MarkdownEditing.Format(input) is { } edit ? Results.Json(edit) : Results.BadRequest());
        api.MapPost("/markdown", (MarkdownInput input) => input.Text is { Length: <= NotesStore.MaxNoteTextLength }
            ? Results.Json(NoteMarkdown.Parse(input.Text)) : Results.BadRequest());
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
        var html = reader.ReadToEnd().Replace("{{productName}}", WebUtility.HtmlEncode(Product.DisplayName), StringComparison.Ordinal)
            .Replace("{{version}}", UpdateWindow.CurrentVersion.ToString(), StringComparison.Ordinal);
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

internal sealed record MarkdownInput(string? Text);
internal sealed record SpaceInput(string? Name);
internal sealed record SpaceRemovalInput(Guid Revision, bool DeleteNotes, Guid? DestinationId, string? NewSpaceName);
internal sealed record NoteInput(Guid SpaceId, string? Text, DateTimeOffset? ScheduledAt, DateTimeOffset? ReminderAt,
    DateTimeOffset? ExpectedUpdatedAt, bool? ReminderMuted);
internal sealed record NoteStateInput([property: JsonRequired] DateTimeOffset ExpectedUpdatedAt, bool? IsRead, bool? ReminderMuted);
internal sealed record NotesApiError(string Error);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(UpdateStatus))]
[JsonSerializable(typeof(NotesSnapshot))]
[JsonSerializable(typeof(BoardDetails))]
[JsonSerializable(typeof(BoardSummary))]
[JsonSerializable(typeof(BoardSummary[]))]
[JsonSerializable(typeof(NoteSpace))]
[JsonSerializable(typeof(NoteItem))]
[JsonSerializable(typeof(FormatRequest))]
[JsonSerializable(typeof(TextEdit))]
[JsonSerializable(typeof(MarkdownInput))]
[JsonSerializable(typeof(List<NoteMarkdown.Line>))]
[JsonSerializable(typeof(SpaceInput))]
[JsonSerializable(typeof(NoteInput))]
[JsonSerializable(typeof(NoteStateInput))]
[JsonSerializable(typeof(SpaceRemovalInput))]
[JsonSerializable(typeof(NotesApiError))]
[JsonSerializable(typeof(BoardBackup))]
[JsonSerializable(typeof(BoardSnapshot))]
[JsonSerializable(typeof(BoardEdit))]
[JsonSerializable(typeof(BoardView))]
internal sealed partial class NotesDashboardJsonContext : JsonSerializerContext;

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase, MaxDepth = 32,
    UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow)]
[JsonSerializable(typeof(BoardBackup))]
internal sealed partial class BoardBackupJsonContext : JsonSerializerContext;
